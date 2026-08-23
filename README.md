# NexusAI — Live AI Assistant with Web Intelligence

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![LangGraph](https://img.shields.io/badge/LangGraph-0.1-1C3C5A)](https://langchain-ai.github.io/langgraph)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A production-grade AI assistant with **real-time web search**, **persistent memory**, **tool calling**, and **token-by-token SSE streaming**.

## ✨ Features
- 🌐 **Live web search** via Tavily — every answer grounded in current data
- 🧠 **Persistent memory** — ChromaDB vector store remembers facts across sessions
- 🔧 **Tool calling** — calculator, Wikipedia, weather, web search
- 💬 **SSE streaming** — real-time token-by-token response display
- 🔐 **JWT auth** with refresh tokens
- 📊 **Usage dashboard** — token counts and cost tracking
- 🐳 **Fully dockerized** — one command startup

## 🏗 Architecture
```
Next.js 14 → FastAPI → LangGraph Agent → [Tavily | Calculator | Wikipedia | Weather]
                    ↓                  ↓
              PostgreSQL          ChromaDB (memory)
              (sessions)          Redis (rate limiting)
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- OpenAI API key
- Tavily API key (free tier available)

```bash
git clone https://github.com/yourusername/nexusai
cd nexusai
cp backend/.env.example backend/.env
# Edit backend/.env and add your API keys
docker-compose up -d
```

Open http://localhost:3000

### Local Development
```bash
# Backend
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## 📁 Project Structure
```
nexusai/
├── backend/
│   ├── app/
│   │   ├── agents/          # LangGraph agent + tools
│   │   ├── api/v1/          # FastAPI routes
│   │   ├── memory/          # ChromaDB vector memory
│   │   ├── models/          # SQLAlchemy models
│   │   └── services/        # Auth, streaming services
│   ├── tests/
│   └── requirements.txt
└── frontend/
    ├── app/                 # Next.js app router pages
    ├── components/          # React components
    ├── hooks/               # useChat SSE hook
    └── store/               # Zustand state
```

## ⚙️ Environment Variables
| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | OpenAI API key for the configured chat model |
| `OPENAI_MODEL` | Chat model, defaulting to `gpt-4o-mini` |
| `TAVILY_API_KEY` | Tavily search API key |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis URL |
| `JWT_SECRET` | Secret for JWT signing |

## 🧪 Running Tests
```bash
cd backend
pip install pytest pytest-asyncio httpx aiosqlite
pytest tests/ -v
```

## 📝 License
MIT © 2025
