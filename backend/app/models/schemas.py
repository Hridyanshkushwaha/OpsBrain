from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class DocumentType(str, Enum):
    ENGINEERING_DRAWING = "engineering_drawing"
    MAINTENANCE_RECORD = "maintenance_record"
    SAFETY_PROCEDURE = "safety_procedure"
    INSPECTION_REPORT = "inspection_report"
    OPERATING_INSTRUCTION = "operating_instruction"
    PROJECT_FILE = "project_file"
    REGULATORY = "regulatory"
    INCIDENT_REPORT = "incident_report"
    EMAIL = "email"
    ZIP_ARCHIVE = "zip_archive"
    UNKNOWN = "unknown"


class EntityType(str, Enum):
    EQUIPMENT = "equipment"
    PROCESS_PARAMETER = "process_parameter"
    REGULATORY_REF = "regulatory_reference"
    PERSONNEL = "personnel"
    DATE = "date"
    LOCATION = "location"
    FAILURE_MODE = "failure_mode"
    PROCEDURE = "procedure"


class Entity(BaseModel):
    id: str
    name: str
    type: EntityType
    source_doc_id: str
    confidence: float = Field(ge=0.0, le=1.0)
    metadata: dict[str, Any] = {}


class Document(BaseModel):
    id: str
    filename: str
    doc_type: DocumentType
    uploaded_at: datetime
    page_count: int = 0
    entity_count: int = 0
    status: str = "processed"
    summary: str = ""
    author: Optional[str] = "System"
    department: Optional[str] = "Operations"
    plant_location: Optional[str] = "Main Refinery"
    text_content: Optional[str] = ""


class GraphNode(BaseModel):
    id: str
    label: str
    type: str
    doc_count: int = 0


class GraphEdge(BaseModel):
    source: str
    target: str
    relation: str
    weight: float = 1.0


class KnowledgeGraph(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    conversation_history: list[ChatMessage] = []


class SourceCitation(BaseModel):
    doc_id: str
    filename: str
    excerpt: str
    relevance_score: float
    page: Optional[int] = None


class ChatResponse(BaseModel):
    answer: str
    confidence: float
    sources: list[SourceCitation]
    response_time_ms: int
    related_entities: list[str] = []


class MaintenanceQuery(BaseModel):
    equipment_tag: str
    symptoms: str = ""


class MaintenanceRecommendation(BaseModel):
    equipment_tag: str
    failure_probability: float
    root_causes: list[dict[str, Any]]
    recommendations: list[str]
    related_work_orders: list[str]
    next_maintenance_window: str
    confidence: float


class ComplianceCheckRequest(BaseModel):
    regulation: str = "Factory Act"
    scope: str = "all"


class ComplianceGap(BaseModel):
    requirement: str
    regulation: str
    status: str
    severity: str
    evidence_docs: list[str]
    recommendation: str


class ComplianceReport(BaseModel):
    regulation: str
    compliance_score: float
    gaps: list[ComplianceGap]
    evidence_package: list[str]


class DashboardStats(BaseModel):
    total_documents: int
    total_entities: int
    graph_nodes: int
    graph_edges: int
    avg_query_time_ms: float
    compliance_score: float
    recent_uploads: list[Document]
