"""Main NexusAI agent using LangGraph."""
import json
import time
from typing import AsyncGenerator, List, Optional
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage, ToolMessage
from langchain.tools import BaseTool
from langgraph.prebuilt import create_react_agent

from app.config import settings
from app.agents.tools.web_search import web_search
from app.agents.tools.utilities import calculator, wikipedia_search, get_weather

SYSTEM_PROMPT = """You are NexusAI, an intelligent assistant with real-time internet access.

You have the following tools:
- web_search: Search the internet for current information, news, prices, recent events
- calculator: Evaluate mathematical expressions
- wikipedia_search: Look up factual information about topics
- get_weather: Get current weather for any city

Guidelines:
- Always use web_search when asked about current events, recent news, or time-sensitive information
- Be transparent about which sources you used
- If memory context is provided, reference it naturally without being obvious
- Provide accurate, well-organized responses
- After searching, synthesize information clearly
- Cite your sources at the end of responses when you used web search"""

TOOLS: List[BaseTool] = [web_search, calculator, wikipedia_search, get_weather]


def get_llm():
    return ChatOpenAI(
        model=settings.OPENAI_MODEL,
        api_key=settings.OPENAI_API_KEY,
        streaming=True,
        temperature=0.7,
    )


async def run_agent_stream(
    user_message: str,
    conversation_history: List[dict],
    memory_context: Optional[str] = None,
    enable_web_search: bool = True,
) -> AsyncGenerator[dict, None]:
    """Run the agent and yield SSE-compatible events."""
    llm = get_llm()

    # Build tools list
    active_tools = [calculator, wikipedia_search, get_weather]
    if enable_web_search:
        active_tools.append(web_search)

    agent = create_react_agent(llm, active_tools)

    # Build messages
    messages = []
    system_content = SYSTEM_PROMPT
    if memory_context:
        system_content += f"\n\nUser Memory Context:\n{memory_context}"
    messages.append(SystemMessage(content=system_content))

    # Add conversation history
    for msg in conversation_history[-10:]:  # last 10 messages for context
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            messages.append(AIMessage(content=msg["content"]))

    messages.append(HumanMessage(content=user_message))

    start_time = time.time()
    full_response = ""
    sources = []
    tool_calls_made = []

    try:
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
                # Extract URLs from search results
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
                        full_response += content
                        yield {"type": "token", "content": content}
                    elif isinstance(content, list):
                        for item in content:
                            if isinstance(item, dict) and item.get("type") == "text":
                                text = item["text"]
                                full_response += text
                                yield {"type": "token", "content": text}

    except Exception as e:
        yield {"type": "error", "message": str(e)}
        return

    latency_ms = int((time.time() - start_time) * 1000)
    yield {
        "type": "done",
        "full_response": full_response,
        "sources": sources,
        "tool_calls": tool_calls_made,
        "latency_ms": latency_ms,
    }
