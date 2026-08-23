"""RAG retrieval service using ChromaDB."""
from typing import List, Optional
import hashlib
import chromadb
from chromadb.config import Settings
from langchain_openai import OpenAIEmbeddings

from app.config import settings


def _short_hash(user_id: str, kb_id: str, length: int = 20) -> str:
    return hashlib.md5(f"{user_id}:{kb_id}".encode()).hexdigest()[:length]


class RAGService:
    def __init__(self):
        self.client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIR,
            settings=Settings(anonymized_telemetry=False),
        )
        self.embeddings = OpenAIEmbeddings(
            model=settings.OPENAI_EMBEDDING_MODEL,
            api_key=settings.OPENAI_API_KEY,
        )

    def _get_document_collection(self, user_id: str, kb_id: str):
        name = f"rag_{_short_hash(user_id, kb_id)}"
        return self.client.get_or_create_collection(
            name=name,
            metadata={"hnsw:space": "cosine", "user_id": user_id, "kb_id": kb_id},
        )

    async def ingest_chunks(self, user_id: str, kb_id: str, doc_id: str, chunks: List[str]) -> int:
        """Ingest text chunks into ChromaDB. Returns number of chunks ingested."""
        if not chunks:
            return 0
        collection = self._get_document_collection(user_id, kb_id)
        embeddings = await self.embeddings.aembed_documents(chunks)
        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=[{"doc_id": doc_id, "user_id": user_id, "kb_id": kb_id} for _ in chunks],
        )
        return len(chunks)

    async def search(self, user_id: str, kb_id: str, query: str, top_k: int = 5) -> List[dict]:
        """Search across a specific knowledge base."""
        collection = self._get_document_collection(user_id, kb_id)
        collection_count = collection.count()
        if collection_count == 0:
            return []
        query_emb = await self.embeddings.aembed_query(query)
        results = collection.query(
            query_embeddings=[query_emb],
            n_results=min(top_k, collection_count),
            include=["documents", "metadatas", "distances"],
        )
        facts = []
        for i, doc in enumerate(results["documents"][0]):
            facts.append({
                "content": doc,
                "doc_id": results["metadatas"][0][i].get("doc_id"),
                "relevance": 1 - results["distances"][0][i],
            })
        return facts

    async def search_all_user_kbs(self, user_id: str, query: str, top_k: int = 5) -> List[dict]:
        """Search across all knowledge bases for a user (for agent RAG context)."""
        collections = []
        try:
            all_collections = self.client.list_collections()
            for col in all_collections:
                if not col.name.startswith("rag_"):
                    continue
                try:
                    metadata = col.metadata or {}
                    if metadata.get("user_id") == user_id:
                        collections.append(col)
                except Exception:
                    continue
        except Exception:
            pass

        if not collections:
            return []

        query_emb = await self.embeddings.aembed_query(query)
        all_results = []
        for col in collections:
            try:
                collection_count = col.count()
                if collection_count == 0:
                    continue
                results = col.query(
                    query_embeddings=[query_emb],
                    n_results=min(top_k, collection_count),
                    include=["documents", "metadatas", "distances"],
                )
                for i, doc in enumerate(results["documents"][0]):
                    all_results.append({
                        "content": doc,
                        "doc_id": results["metadatas"][0][i].get("doc_id"),
                        "relevance": 1 - results["distances"][0][i],
                        "kb_id": results["metadatas"][0][i].get("kb_id"),
                    })
            except Exception:
                continue

        all_results.sort(key=lambda x: x["relevance"], reverse=True)
        return all_results[:top_k]

    def delete_document_chunks(self, user_id: str, kb_id: str, doc_id: str) -> bool:
        """Delete all chunks for a document."""
        try:
            collection = self._get_document_collection(user_id, kb_id)
            collection.delete(where={"doc_id": doc_id})
            return True
        except Exception:
            return False


rag_service = RAGService()
