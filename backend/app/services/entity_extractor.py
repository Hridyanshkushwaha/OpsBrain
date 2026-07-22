"""Industrial entity extraction using pattern matching and domain ontology."""

import re
import uuid
from typing import Any

from app.models.schemas import DocumentType, Entity, EntityType

# Industrial domain patterns
EQUIPMENT_PATTERNS = [
    r"\b(?:P|PUMP|COMP|HX|V|T|R|E|VLV|FCV|FV|LT|TT|PI|VS|LSHH|MTR)-?\d{2,4}[A-Z]?\b",
    r"\b(?:Pump|Compressor|Heat Exchanger|Valve|Tank|Reactor|Motor)\s+#?\d+\b",
    r"\b(?:TAG|Equipment)\s*[:=]\s*([A-Z0-9-]+)\b",
]

REGULATORY_PATTERNS = [
    r"\b(?:Factory Act|OISD|PESO|ISO\s*\d+|ASME|API\s*\d+|BIS\s*\d+)\b",
    r"\b(?:OISD[-\s]?\d{3,4}[A-Z]?)\b",
    r"\b(?:PESO\s*(?:Rules|Guidelines)?|PV-\d+-\w+)\b",
]

FAILURE_PATTERNS = [
    r"\b(?:bearing failure|seal leak|vibration|corrosion|cavitation|overheating|trip|shutdown|spalling|metallic debris|fouling|tube leak|gauge failure|overflow)\b",
    r"\b(?:root cause|failure mode|near.?miss|incident|abnormal temperature|fouling factor)\b",
]

PROCESS_PARAM_PATTERNS = [
    r"\b(?:pressure|temperature|flow|level|vibration|current)\s*[:=]?\s*[\d.]+\s*(?:bar|psi|°C|°F|m³/h|mm/s|%|Amps|Amperes|RPM)\b",
    r"\b(?:setpoint|alarm|trip point|vibration limit)\s*[:=]?\s*[\d.]+\b",
]

DATE_PATTERNS = [
    r"\b(?:\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b",
    r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b",
]

LOCATION_PATTERNS = [
    r"\b(?:Refinery Unit \d+|Ammonia Storage(?: Bay)?|Compressor Shed C-\d+|Boiler Unit|Pump station|Control Room|Storage Tank Area|Main Refinery Complex)\b",
]

PERSONNEL_PATTERNS = [
    r"\b(?:J\.\s+Doe|S\.\s+Smith|R\.\s+Cooper|Plant Engineer|Maintenance Lead|Safety Officer|Operator|Compliance Auditor)\b",
]

DOC_TYPE_KEYWORDS = {
    DocumentType.MAINTENANCE_RECORD: ["work order", "maintenance", "repair", "overhaul", "spare parts"],
    DocumentType.SAFETY_PROCEDURE: ["safety", "hazard", "ppe", "lockout", "permit to work"],
    DocumentType.INSPECTION_REPORT: ["inspection", "ndt", "thickness", "ultrasonic", "radiography"],
    DocumentType.OPERATING_INSTRUCTION: ["operating procedure", "sop", "startup", "shutdown", "normal operation"],
    DocumentType.ENGINEERING_DRAWING: ["p&id", "piping", "instrumentation", "drawing", "isometric"],
    DocumentType.REGULATORY: ["regulation", "compliance", "factory act", "oisd", "peso", "audit"],
    DocumentType.INCIDENT_REPORT: ["incident", "near miss", "accident", "root cause analysis", "rca"],
    DocumentType.PROJECT_FILE: ["project", "milestone", "commissioning", "handover"],
}


def classify_document(text: str, filename: str) -> DocumentType:
    combined = (text + " " + filename).lower()
    scores: dict[DocumentType, int] = {}
    for doc_type, keywords in DOC_TYPE_KEYWORDS.items():
        scores[doc_type] = sum(1 for kw in keywords if kw in combined)
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else DocumentType.UNKNOWN


def _extract_matches(text: str, patterns: list[str], entity_type: EntityType, doc_id: str) -> list[Entity]:
    entities = []
    seen = set()
    for pattern in patterns:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            name = match.group(0).strip()
            key = (name.lower(), entity_type)
            if key not in seen:
                seen.add(key)
                entities.append(Entity(
                    id=str(uuid.uuid4())[:8],
                    name=name,
                    type=entity_type,
                    source_doc_id=doc_id,
                    confidence=0.85,
                ))
    return entities


def extract_entities(text: str, doc_id: str) -> list[Entity]:
    entities: list[Entity] = []
    entities.extend(_extract_matches(text, EQUIPMENT_PATTERNS, EntityType.EQUIPMENT, doc_id))
    entities.extend(_extract_matches(text, REGULATORY_PATTERNS, EntityType.REGULATORY_REF, doc_id))
    entities.extend(_extract_matches(text, FAILURE_PATTERNS, EntityType.FAILURE_MODE, doc_id))
    entities.extend(_extract_matches(text, PROCESS_PARAM_PATTERNS, EntityType.PROCESS_PARAMETER, doc_id))
    entities.extend(_extract_matches(text, DATE_PATTERNS, EntityType.DATE, doc_id))
    entities.extend(_extract_matches(text, LOCATION_PATTERNS, EntityType.LOCATION, doc_id))
    entities.extend(_extract_matches(text, PERSONNEL_PATTERNS, EntityType.PERSONNEL, doc_id))

    # Extract procedure references
    for match in re.finditer(r"\b(?:SOP|WI|PROC)[-\s]?\d{3,5}\b", text, re.IGNORECASE):
        entities.append(Entity(
            id=str(uuid.uuid4())[:8],
            name=match.group(0),
            type=EntityType.PROCEDURE,
            source_doc_id=doc_id,
            confidence=0.9,
        ))

    return entities


def generate_summary(text: str, doc_type: DocumentType, entities: list[Entity]) -> str:
    equipment = [e.name for e in entities if e.type == EntityType.EQUIPMENT][:3]
    eq_str = ", ".join(equipment) if equipment else "various equipment"
    preview = text[:200].replace("\n", " ").strip()
    return f"{doc_type.value.replace('_', ' ').title()} covering {eq_str}. {preview}..."
