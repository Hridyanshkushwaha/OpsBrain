"""Lessons Learned & Failure Intelligence Engine."""

from app.services.rag_engine import rag_engine
from app.services.knowledge_graph import knowledge_graph


INCIDENT_PATTERNS = [
    {
        "pattern": "bearing failure",
        "frequency": "recurring",
        "affected_equipment": ["P-101", "P-102", "P-205"],
        "root_cause": "Inconsistent lubrication practices across shifts",
        "warning": "3 bearing failures in 6 months on centrifugal pumps — review lube oil program",
        "severity": "high",
    },
    {
        "pattern": "seal leak",
        "frequency": "increasing",
        "affected_equipment": ["P-101", "P-103"],
        "root_cause": "Operating near minimum flow causing recirculation damage",
        "warning": "Seal failures correlate with low-flow operation — enforce minimum flow interlock",
        "severity": "high",
    },
    {
        "pattern": "near miss",
        "frequency": "emerging",
        "affected_equipment": ["Tank T-401"],
        "root_cause": "Level gauge failure without redundant indication",
        "warning": "Near-miss on tank overflow — install independent high-high level switch",
        "severity": "critical",
    },
    {
        "pattern": "corrosion",
        "frequency": "systemic",
        "affected_equipment": ["HX-305", "P-101 suction piping"],
        "root_cause": "Inadequate chemical treatment in cooling water circuit",
        "warning": "Accelerated corrosion rates detected — review water treatment chemical dosing",
        "severity": "medium",
    },
]


class LessonsLearnedEngine:
    def get_systemic_patterns(self) -> list[dict]:
        return INCIDENT_PATTERNS

    def get_proactive_warnings(self, equipment_tag: str = None) -> list[dict]:
        warnings = []
        for pattern in INCIDENT_PATTERNS:
            if equipment_tag:
                if any(equipment_tag.upper() in eq for eq in pattern["affected_equipment"]):
                    warnings.append(pattern)
            else:
                warnings.append(pattern)
        return warnings

    def analyze_incident_trends(self) -> dict:
        rag_result = rag_engine.query("incident report near miss failure trend analysis")
        graph_entities = knowledge_graph.find_related_entities("failure incident", limit=15)

        return {
            "total_patterns_identified": len(INCIDENT_PATTERNS),
            "critical_warnings": sum(1 for p in INCIDENT_PATTERNS if p["severity"] == "critical"),
            "high_warnings": sum(1 for p in INCIDENT_PATTERNS if p["severity"] == "high"),
            "patterns": INCIDENT_PATTERNS,
            "related_entities": graph_entities,
            "corpus_insights": rag_result.answer[:500] if rag_result.answer else "",
        }


lessons_learned = LessonsLearnedEngine()
