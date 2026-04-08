"""Web search tool using Tavily API."""
import httpx
from langchain.tools import tool
from app.config import settings


@tool
async def web_search(query: str) -> str:
    """Search the internet for current information. Use for facts, news, prices, recent events."""
    if not settings.TAVILY_API_KEY:
        return "Web search unavailable: TAVILY_API_KEY not configured."

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": settings.TAVILY_API_KEY,
                "query": query,
                "search_depth": "basic",
                "include_answer": True,
                "max_results": 5,
            },
        )
        if response.status_code != 200:
            return f"Search failed: {response.status_code}"

        data = response.json()
        results = []

        if data.get("answer"):
            results.append(f"Summary: {data['answer']}\n")

        for r in data.get("results", [])[:4]:
            results.append(
                f"Source: {r.get('title', 'Unknown')}\n"
                f"URL: {r.get('url', '')}\n"
                f"Content: {r.get('content', '')[:400]}\n"
            )

        return "\n---\n".join(results) if results else "No results found."
