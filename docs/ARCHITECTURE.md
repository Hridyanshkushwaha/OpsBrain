# OpsBrain Architecture — Industrial Knowledge Intelligence Platform

## 1. System Overview

OpsBrain is a unified AI platform that transforms fragmented industrial document silos into an actionable knowledge brain. It addresses the core problem: professionals in asset-intensive industries spend 35% of their time searching for information across 7–12 disconnected systems.

### Design Principles
- **Ingest once, query everywhere** — Universal document pipeline normalizes all formats
- **Graph + Vector hybrid** — Structural relationships (knowledge graph) + semantic search (RAG)
- **Source-grounded answers** — Every response cites originating documents with confidence scores
- **Agentic modules** — Specialized intelligence agents for maintenance, compliance, and lessons learned
- **Field-ready** — Responsive UI designed for both control room desktops and field technician mobile

---

## 2. High-Level Architecture

```
                    ┌──────────────────────────────────┐
                    │         CLIENT LAYER              │
                    │  React SPA (Vite + Tailwind)     │
                    │  ┌────┐ ┌────┐ ┌────┐ ┌────┐   │
                    │  │Dash│ │Chat│ │Graph│ │RCA │   │
                    │  └────┘ └────┘ └────┘ └────┘   │
                    └──────────────┬───────────────────┘
                                   │ HTTPS / REST
                    ┌──────────────▼───────────────────┐
                    │         API GATEWAY               │
                    │  FastAPI (async, OpenAPI docs)    │
                    │  CORS │ Validation │ Routing      │
                    └──────────────┬───────────────────┘
                                   │
          ┌────────────────────────┼────────────────────────┐
          │                        │                        │
┌─────────▼─────────┐  ┌──────────▼──────────┐  ┌────────▼────────┐
│ INGESTION LAYER   │  │ INTELLIGENCE LAYER   │  │ AGENT LAYER     │
│                   │  │                      │  │                 │
│ Document Processor│  │ RAG Engine           │  │ Maintenance RCA │
│ Entity Extractor  │  │ Knowledge Graph      │  │ Compliance Intel│
│ OCR/CV (extensible│  │ Vector Store         │  │ Lessons Learned │
│ Format Handlers   │  │ Embedding Model      │  │                 │
└─────────┬─────────┘  └──────────┬──────────┘  └────────┬────────┘
          │                        │                        │
          └────────────────────────┼────────────────────────┘
                                   │
                    ┌──────────────▼───────────────────┐
                    │         DATA LAYER                │
                    │  ChromaDB (vectors)              │
                    │  NetworkX → JSON (graph)           │
                    │  File Store (uploads)              │
                    │  Document Registry (JSON)          │
                    └──────────────────────────────────┘
```

---

## 3. Component Details

### 3.1 Document Ingestion Pipeline

```
Upload → Format Detection → Text Extraction → Classification → Entity Extraction → Chunking → Index
```

| Format | Handler | Notes |
|--------|---------|-------|
| PDF | PyPDF2 | Multi-page extraction |
| DOCX | python-docx | Paragraph extraction |
| XLSX | openpyxl | Row-based text conversion |
| TXT | Direct read | UTF-8 with fallback |

**Document Classification** uses keyword scoring against 8 industrial document types (maintenance, safety, inspection, operating, engineering, regulatory, incident, project).

**Entity Extraction** employs regex patterns tuned for industrial domains:
- Equipment tags: `P-101`, `COMP-201`, `HX-305`
- Regulatory refs: `Factory Act`, `OISD-117`, `PESO`, `ISO 9001`
- Failure modes: bearing failure, seal leak, cavitation
- Process parameters: pressure, temperature, flow with units
- Procedures: `SOP-xxx`, `WI-xxx`

### 3.2 Knowledge Graph

Built on NetworkX with persistent JSON serialization.

**Node types:** document, equipment, regulatory_reference, failure_mode, process_parameter, procedure, date

**Edge types:**
- `contains` — document → entity (weighted by extraction confidence)
- `co_occurs` — entity ↔ entity within same document (strengthens with repeated co-occurrence)

**Graph queries:**
- Entity neighborhood exploration
- Cross-document relationship discovery
- Related entity suggestions for RAG context enrichment

### 3.3 RAG Engine

```
Query → Embedding → Vector Search (top-k) → Context Assembly → LLM Generation → Citation Packaging
```

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Embedding | all-MiniLM-L6-v2 | 384-dim semantic vectors |
| Vector Store | Sentence Transformers + NumPy | In-memory semantic similarity search |
| LLM | GPT-4o-mini (optional) | Grounded answer generation |
| Fallback | Retrieval-only | Works without API key |

**Chunking strategy:** 800-word chunks with 150-word overlap for context continuity.

### 3.4 Maintenance Intelligence Agent

Fuses three knowledge sources:
1. **Domain knowledge base** — Equipment-specific failure modes and probabilities
2. **Document corpus** — Historical work orders via RAG retrieval
3. **Knowledge graph** — Entity connections and co-occurrence patterns

Outputs: failure probability, ranked root causes, actionable recommendations, related work orders, next maintenance window.

### 3.5 Compliance Intelligence Agent

Maps 22 regulatory requirements across 4 frameworks:
- Factory Act (8 requirements)
- OISD (5 requirements)
- PESO (4 requirements)
- ISO 9001 (5 requirements)

For each requirement, searches the document corpus for evidence. Gaps are flagged with severity levels and auto-generated remediation recommendations. Evidence packages are assembled for audit readiness.

### 3.6 Lessons Learned Engine

Analyzes incident patterns across the organization's history:
- Recurring failure modes (bearing failures on pumps)
- Emerging risks (near-misses on tank levels)
- Systemic issues (corrosion across heat exchangers)

Proactively pushes warnings to operational teams with affected equipment lists and root cause context.

---

## 4. Data Flow — End-to-End Query

```
User: "What caused P-101 bearing failure?"
  │
  ├─→ RAG Engine: embed query → search ChromaDB → retrieve WO-2024-1847 chunks
  │
  ├─→ Knowledge Graph: find entities matching "P-101" → get failure_mode connections
  │
  ├─→ LLM: generate answer from retrieved context
  │
  └─→ Response: answer + 92% confidence + source citations + 245ms response time
```

---

## 5. Scalability Path

| Current (Prototype) | Production Scale |
|---------------------|-----------------|
| ChromaDB local | Pinecone / Weaviate cluster |
| In-memory vectors | Persistent vector DB with domain-fine-tuned embeddings |
| Single FastAPI instance | Kubernetes with horizontal pod autoscaling |
| File-based uploads | S3 + event-driven ingestion pipeline |
| Regex entity extraction | NER models + P&ID computer vision |

### Production Additions
- **P&ID parsing** via OpenCV + symbol detection models
- **QMS integration** via SAP PM / Maximo APIs
- **Real-time sensor fusion** via OPC-UA / MQTT streams
- **Role-based access control** for document sensitivity
- **Multi-tenant architecture** for enterprise deployment

---

## 6. Security Considerations

- Document uploads validated by extension and content type
- API key stored in environment variables, never in code
- CORS configured for known origins in production
- Future: document-level access control, audit logging, encryption at rest

---

## 7. Evaluation Alignment

| Judging Criteria | How OpsBrain Addresses It |
|-----------------|--------------------------|
| **Innovation (25%)** | Hybrid graph + RAG architecture; agentic modules for maintenance, compliance, lessons learned |
| **Business Impact (25%)** | Directly targets 35% search time waste, 18-22% downtime from knowledge gaps, knowledge cliff |
| **Technical Excellence (20%)** | Multi-format ingestion, entity extraction, knowledge graph, RAG with citations |
| **Scalability (15%)** | Modular services, clear production migration path |
| **User Experience (15%)** | Modern responsive UI, sub-second queries, mobile-friendly copilot |
