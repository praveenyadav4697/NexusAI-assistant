"""Main NexusAI agent using LangGraph."""
import time
from typing import AsyncGenerator, List, Optional
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langgraph.prebuilt import create_react_agent

from app.config import settings
from app.agents.tools.web_search import web_search
from app.agents.tools.utilities import calculator, wikipedia_search, get_weather
from app.services.rag_service import rag_service

SYSTEM_PROMPT = """You are NexusAI, an intelligent assistant with real-time internet access and access to knowledge bases.

You have the following tools:
- web_search: Search the internet for current information, news, prices, recent events
- calculator: Evaluate mathematical expressions
- wikipedia_search: Look up factual information about topics
- get_weather: Get current weather for any city

Guidelines:
- Always use web_search when asked about current events, recent news, or time-sensitive information
- Be transparent about which sources you used
- If memory context or knowledge base context is provided, reference it naturally without being obvious
- Provide accurate, well-organized responses
- After searching, synthesize information clearly
- Cite your sources at the end of responses when you used web search"""

_agent_cache = {}


def get_llm():
    return ChatOpenAI(
        model=settings.OPENAI_MODEL,
        api_key=settings.OPENAI_API_KEY,
        streaming=True,
        temperature=0.7,
    )


def _format_provider_error(error: Exception) -> dict:
    error_body = getattr(error, "body", {}) or {}
    provider_error = error_body.get("error", {}) if isinstance(error_body, dict) else {}
    code = provider_error.get("code") if isinstance(provider_error, dict) else None
    error_text = str(error).lower()

    if code in {
        "insufficient_quota",
        "credit_balance_exhausted",
        "organization_spend_limit_exceeded",
        "project_spend_limit_exceeded",
        "organization_usage_limit_exceeded",
    } or "insufficient_quota" in error_text or "quota" in error_text:
        return {
            "code": "quota_exceeded",
            "message": (
                "OpenAI usage is unavailable because the account or project has reached "
                "its credits or usage limit. Add credits or increase the limit, then try again."
            ),
            "retryable": False,
        }

    if "rate limit" in error_text or code == "rate_limit_exceeded":
        return {
            "code": "rate_limit_exceeded",
            "message": "OpenAI is temporarily rate-limiting requests. Wait briefly and try again.",
            "retryable": True,
        }

    return {
        "code": "provider_error",
        "message": "The AI provider could not complete this request. Check the server logs and try again.",
        "retryable": True,
    }


def get_agent(enable_web_search: bool):
    cache_key = enable_web_search
    if cache_key not in _agent_cache:
        active_tools = [calculator, wikipedia_search, get_weather]
        if enable_web_search:
            active_tools.append(web_search)
        _agent_cache[cache_key] = create_react_agent(get_llm(), active_tools)
    return _agent_cache[cache_key]


async def run_agent_stream(
    user_message: str,
    conversation_history: List[dict],
    memory_context: Optional[str] = None,
    enable_web_search: bool = True,
    user_id: Optional[str] = None,
    kb_id: Optional[str] = None,
) -> AsyncGenerator[dict, None]:
    """Run the agent and yield SSE-compatible events."""
    try:
        agent = get_agent(enable_web_search)

        # Build messages
        messages = []
        system_content = SYSTEM_PROMPT
        if memory_context:
            system_content += f"\n\nUser Memory Context:\n{memory_context}"

        # Inject RAG context from knowledge bases
        if user_id:
            rag_results = []
            if kb_id:
                rag_results = await rag_service.search(user_id, kb_id, user_message, top_k=5)
            else:
                rag_results = await rag_service.search_all_user_kbs(user_id, user_message, top_k=5)

            if rag_results:
                lines = ["Relevant Knowledge Base Context:"]
                for r in rag_results:
                    lines.append(f"- [{r.get('kb_id', 'general')}] {r['content'][:500]}")
                system_content += f"\n\n{chr(10).join(lines)}"

        messages.append(SystemMessage(content=system_content))

        # Add conversation history
        for msg in conversation_history[-10:]:
            if msg["role"] == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                messages.append(AIMessage(content=msg["content"]))

        messages.append(HumanMessage(content=user_message))

        start_time = time.time()
        response_parts = []
        sources = []
        tool_calls_made = []
        token_buffer = ""
        BATCH_SIZE = 4

        async for event in agent.astream_events({"messages": messages}, version="v2"):
            kind = event["event"]

            if kind == "on_tool_start":
                tool_name = event["name"]
                tool_input = event["data"].get("input", {})
                tool_calls_made.append({"tool": tool_name, "input": tool_input})
                yield {
                    "type": "tool_call",
                    "tool": tool_name,
                    "query": str(tool_input),
                }

            elif kind == "on_tool_end":
                tool_output = str(event["data"].get("output", ""))
                if "URL:" in tool_output:
                    for line in tool_output.split("\n"):
                        if line.startswith("URL:"):
                            url = line.replace("URL:", "").strip()
                            if url not in [s.get("url") for s in sources]:
                                sources.append({"url": url})
                yield {
                    "type": "tool_result",
                    "tool": event["name"],
                    "sources": sources,
                }

            elif kind == "on_chat_model_stream":
                chunk = event["data"]["chunk"]
                if hasattr(chunk, "content") and chunk.content:
                    content = chunk.content
                    if isinstance(content, str):
                        response_parts.append(content)
                        token_buffer += content
                    elif isinstance(content, list):
                        for item in content:
                            if isinstance(item, dict) and item.get("type") == "text":
                                response_parts.append(item["text"])
                                token_buffer += item["text"]

                    if len(token_buffer) >= BATCH_SIZE:
                        yield {"type": "token", "content": token_buffer}
                        token_buffer = ""

        if token_buffer:
            yield {"type": "token", "content": token_buffer}

        latency_ms = int((time.time() - start_time) * 1000)
        full_response = "".join(response_parts)
        yield {
            "type": "done",
            "full_response": full_response,
            "sources": sources,
            "tool_calls": tool_calls_made,
            "latency_ms": latency_ms,
        }

    except Exception as e:
        error = _format_provider_error(e)
        yield {"type": "error", **error}
        return
