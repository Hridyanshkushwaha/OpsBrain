# OpsBrain — Industrial Knowledge Intelligence Platform

**Unified Asset & Operations Brain** — AI-powered platform that ingests heterogeneous industrial documents and makes their collective intelligence queryable, actionable, and continuously updated.

## Problem Solved

Asset-intensive industries lose **35% of working hours** searching for information across **7–12 disconnected document systems**. This fragmentation contributes to **18–22% of unplanned downtime** and a looming **knowledge cliff** as 25% of experienced engineers retire within a decade.

OpsBrain unifies engineering drawings, maintenance records, safety procedures, inspection reports, and regulatory documents into a single intelligent knowledge layer.

## Core Modules

| Module | Description |
|--------|-------------|
| **Universal Document Ingestion** | Processes PDFs, DOCX, XLSX, TXT — extracts equipment tags, process parameters, regulatory refs, failure modes |
| **Knowledge Graph Agent** | Builds unified entity-relationship graph across all document types, auto-updates on new uploads |
| **Expert Knowledge Copilot** | RAG-powered conversational AI with source citations, confidence scores, and sub-second response times |
| **Maintenance Intelligence & RCA** | Fuses work order history, failure records, and OEM data for predictive maintenance recommendations |
| **Compliance Intelligence** | Maps Factory Act, OISD, PESO, ISO 9001 requirements against current procedures and inspection records |
| **Lessons Learned Engine** | Identifies systemic failure patterns and proactively pushes warnings to operational teams |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React Frontend (OpsBrain UI)             │
│  Dashboard │ Copilot │ Knowledge Graph │ Maintenance │ ...  │
└──────────────────────────┬──────────────────────────────────┘
                           │ REST API
┌──────────────────────────▼──────────────────────────────────┐
│                   FastAPI Backend                           │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────────────┐ │
│  │  Document    │ │   Entity     │ │   Knowledge Graph     ││
│  │  Processor   │ │  Extractor   │ │   (NetworkX)          ││
│  └──────┬───────┘ └──────┬───────┘ └───────────┬───────────┘│
│         │                │                      │           │
│  ┌──────▼────────────────▼──────────────────────▼─────────┐ │
│  │              RAG Engine (ChromaDB + LLM)                │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌──────────────┐ ┌──────────────┐ ┌───────────────────────┐ │
│  │ Maintenance  │ │  Compliance  │ │  Lessons Learned      │ │
│  │ Intelligence │ │ Intelligence │ │  Engine               │ │
│  └──────────────┘ └──────────────┘ └───────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Tech Stack

- **Backend:** Python, FastAPI, ChromaDB, NetworkX, Sentence Transformers
- **Frontend:** React, Vite, Tailwind CSS, Recharts
- **AI:** RAG with vector embeddings, optional OpenAI GPT-4o-mini integration
- **Storage:** In-memory vector store (Sentence Transformers + NumPy), JSON (graph + document registry)

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env       # Optional: add OpenAI API key
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** — sample documents auto-load on first startup.

### Optional: OpenAI Integration

Add your API key to `backend/.env` for full LLM-powered responses:
```
OPENAI_API_KEY=sk-your-key-here
```

Without an API key, the system uses intelligent retrieval-based fallback responses.

## Sample Benchmark Queries

Try these in the Expert Copilot to validate answer quality:

1. *"What was the root cause of P-101 bearing failure?"*
2. *"What compliance gaps exist for PESO regulations?"*
3. *"Describe the T-401 near-miss incident"*
4. *"What are the hot work safety requirements per OISD-118?"*
5. *"What is the fouling status of HX-305?"*

## Evaluation Metrics

| Metric | OpsBrain Performance |
|--------|---------------------|
| Entity extraction | Equipment tags, regulations, failure modes, procedures |
| Query response time | < 500ms (retrieval), < 3s (with LLM) |
| Knowledge graph linkage | Cross-document entity co-occurrence |
| Compliance gap detection | Factory Act, OISD, PESO, ISO 9001 |
| Source citation | Every answer linked to originating documents |

## Project Structure

```
OpsBrain/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI routes
│   │   ├── config.py            # Settings
│   │   ├── models/schemas.py    # Pydantic models
│   │   └── services/            # Core intelligence modules
│   └── sample_data/documents/   # 7 industrial sample docs
├── frontend/
│   └── src/
│       ├── pages/               # Dashboard, Copilot, Graph, etc.
│       └── api.js               # API client
├── docs/
│   └── ARCHITECTURE.md          # Detailed architecture
└── README.md
```

## License

Enterprise prototype — Industrial Knowledge Intelligence Challenge 2026.
