from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    ComplianceCheckRequest,
    ComplianceReport,
    DashboardStats,
    Document,
    KnowledgeGraph,
    MaintenanceQuery,
    MaintenanceRecommendation,
)
from app.services.compliance_intelligence import compliance_intelligence
from app.services.document_processor import document_processor
from app.services.knowledge_graph import knowledge_graph
from app.services.lessons_learned import lessons_learned
from app.services.maintenance_intelligence import maintenance_intelligence
from app.services.rag_engine import rag_engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not document_processor.get_all_documents():
        sample_dir = __import__("pathlib").Path(__file__).parent.parent / "sample_data" / "documents"
        if sample_dir.exists():
            import aiofiles
            from app.services.entity_extractor import extract_entities
            for file_path in sample_dir.iterdir():
                if file_path.suffix.lower() in (".txt",):
                    async with aiofiles.open(file_path, "rb") as f:
                        content = await f.read()
                    doc, entities, _ = await document_processor.process_upload(file_path.name, content)
                    knowledge_graph.add_document_entities(doc.id, doc.filename, entities)
                    rag_engine.index_chunks(document_processor.chunks.get(doc.id, []))
    yield


app = FastAPI(
    title="Industrial Knowledge Intelligence Platform",
    description="Unified Asset & Operations Brain — AI-powered industrial document intelligence",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "healthy", "service": "industrial-knowledge-intelligence"}


@app.get("/api/dashboard", response_model=DashboardStats)
async def get_dashboard():
    docs = document_processor.get_all_documents()
    total_entities = sum(d.entity_count for d in docs)
    return DashboardStats(
        total_documents=len(docs),
        total_entities=total_entities,
        graph_nodes=knowledge_graph.node_count,
        graph_edges=knowledge_graph.edge_count,
        avg_query_time_ms=rag_engine.avg_query_time,
        compliance_score=compliance_intelligence.overall_compliance_score(),
        recent_uploads=docs[:5],
    )


@app.get("/api/documents", response_model=list[Document])
async def list_documents():
    return document_processor.get_all_documents()


@app.post("/api/documents/upload", response_model=Document)
async def upload_document(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(400, "Empty file")
    doc, entities, _ = await document_processor.process_upload(file.filename, content)
    knowledge_graph.add_document_entities(doc.id, doc.filename, entities)
    chunks = document_processor.chunks.get(doc.id, [])
    rag_engine.index_chunks(chunks)
    return doc


@app.post("/api/documents/load-samples")
async def load_samples():
    loaded = await document_processor.load_sample_documents()
    for doc in loaded:
        chunks = document_processor.chunks.get(doc.id, [])
        rag_engine.index_chunks(chunks)
    return {"loaded": len(loaded), "documents": [d.filename for d in loaded]}


@app.get("/api/knowledge-graph", response_model=KnowledgeGraph)
async def get_knowledge_graph(max_nodes: int = 80):
    return knowledge_graph.get_graph(max_nodes=max_nodes)


@app.get("/api/knowledge-graph/entity/{entity_name}")
async def get_entity_connections(entity_name: str):
    return knowledge_graph.get_entity_connections(entity_name)


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    return rag_engine.query(request.message, request.conversation_history)


@app.post("/api/maintenance/analyze", response_model=MaintenanceRecommendation)
async def analyze_maintenance(query: MaintenanceQuery):
    return maintenance_intelligence.analyze(query)


@app.post("/api/compliance/check", response_model=ComplianceReport)
async def check_compliance(request: ComplianceCheckRequest):
    return compliance_intelligence.check_compliance(request)


@app.get("/api/compliance/regulations")
async def list_regulations():
    return compliance_intelligence.get_all_regulations()


@app.get("/api/lessons-learned/patterns")
async def get_patterns():
    return lessons_learned.get_systemic_patterns()


@app.get("/api/lessons-learned/warnings")
async def get_warnings(equipment_tag: str = None):
    return lessons_learned.get_proactive_warnings(equipment_tag)


@app.get("/api/lessons-learned/trends")
async def get_trends():
    return lessons_learned.analyze_incident_trends()
