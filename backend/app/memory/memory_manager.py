"""Memory management using ChromaDB for vector storage."""
import uuid
from typing import Optional, List
import chromadb
from chromadb.config import Settings
from langchain_openai import OpenAIEmbeddings

from app.config import settings


class MemoryManager:
    def __init__(self):
        self.client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIR,
            settings=Settings(anonymized_telemetry=False),
        )
        self.embeddings = OpenAIEmbeddings(
            model=settings.OPENAI_EMBEDDING_MODEL,
            api_key=settings.OPENAI_API_KEY,
        )

    def _get_collection(self, user_id: str):
        return self.client.get_or_create_collection(
            name=f"user_{user_id.replace('-', '_')}",
            metadata={"hnsw:space": "cosine"},
        )

    async def add_fact(self, user_id: str, fact: str, category: str = "general") -> str:
        """Add a memory fact for a user. Returns the fact ID."""
        fact_id = str(uuid.uuid4())
        collection = self._get_collection(user_id)
        embedding = await self.embeddings.aembed_query(fact)
        collection.add(
            ids=[fact_id],
            embeddings=[embedding],
            documents=[fact],
            metadatas=[{"category": category, "user_id": user_id}],
        )
        return fact_id

    async def search_memory(self, user_id: str, query: str, top_k: int = 5) -> List[dict]:
        """Search user memory by semantic similarity."""
        collection = self._get_collection(user_id)
        collection_count = collection.count()
        if collection_count == 0:
            return []

        query_embedding = await self.embeddings.aembed_query(query)
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, collection_count),
            include=["documents", "metadatas", "distances"],
        )

        facts = []
        for i, doc in enumerate(results["documents"][0]):
            facts.append({
                "id": results["ids"][0][i],
                "fact": doc,
                "category": results["metadatas"][0][i].get("category", "general"),
                "relevance": 1 - results["distances"][0][i],
            })
        return facts

    async def get_memory_context(self, user_id: str, query: str) -> Optional[str]:
        """Get formatted memory context string for injection into agent prompt."""
        facts = await self.search_memory(user_id, query, top_k=5)
        if not facts:
            return None
        lines = ["Relevant facts I know about the user:"]
        for f in facts:
            if f["relevance"] > 0.5:
                lines.append(f"- [{f['category']}] {f['fact']}")
        return "\n".join(lines) if len(lines) > 1 else None

    def delete_fact(self, user_id: str, fact_id: str) -> bool:
        """Delete a specific memory fact."""
        try:
            collection = self._get_collection(user_id)
            collection.delete(ids=[fact_id])
            return True
        except Exception:
            return False

    def list_facts(self, user_id: str) -> List[dict]:
        """List all memory facts for a user."""
        collection = self._get_collection(user_id)
        if collection.count() == 0:
            return []
        results = collection.get(include=["documents", "metadatas"])
        return [
            {
                "id": results["ids"][i],
                "fact": results["documents"][i],
                "category": results["metadatas"][i].get("category", "general"),
            }
            for i in range(len(results["ids"]))
        ]


memory_manager = MemoryManager()
