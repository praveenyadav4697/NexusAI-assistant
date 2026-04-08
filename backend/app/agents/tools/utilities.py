"""Utility tools for the NexusAI agent."""
import math
import httpx
from langchain.tools import tool


@tool
def calculator(expression: str) -> str:
    """Evaluate a mathematical expression. Input: a valid Python math expression string."""
    try:
        # Safe evaluation with only math functions
        allowed = {k: getattr(math, k) for k in dir(math) if not k.startswith("_")}
        allowed.update({"abs": abs, "round": round, "min": min, "max": max, "sum": sum})
        result = eval(expression, {"__builtins__": {}}, allowed)
        return str(result)
    except Exception as e:
        return f"Error: {e}"


@tool
async def wikipedia_search(topic: str) -> str:
    """Look up factual information about a topic on Wikipedia."""
    async with httpx.AsyncClient(timeout=8) as client:
        resp = await client.get(
            "https://en.wikipedia.org/api/rest_v1/page/summary/" + topic.replace(" ", "_"),
            headers={"User-Agent": "NexusAI/1.0"},
        )
        if resp.status_code == 200:
            data = resp.json()
            return f"Title: {data.get('title')}\n{data.get('extract', 'No summary available.')}"
        return f"Wikipedia article not found for: {topic}"


@tool
async def get_weather(city: str) -> str:
    """Get current weather for a city. Input: city name."""
    async with httpx.AsyncClient(timeout=8) as client:
        resp = await client.get(
            f"https://wttr.in/{city.replace(' ', '+')}?format=j1",
            headers={"User-Agent": "NexusAI/1.0"},
        )
        if resp.status_code == 200:
            data = resp.json()
            current = data["current_condition"][0]
            area = data["nearest_area"][0]
            area_name = area["areaName"][0]["value"]
            country = area["country"][0]["value"]
            return (
                f"Weather in {area_name}, {country}:\n"
                f"Temperature: {current['temp_C']}°C / {current['temp_F']}°F\n"
                f"Condition: {current['weatherDesc'][0]['value']}\n"
                f"Humidity: {current['humidity']}%\n"
                f"Wind: {current['windspeedKmph']} km/h"
            )
        return f"Could not get weather for: {city}"
