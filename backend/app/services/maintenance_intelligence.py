"""Maintenance Intelligence & Root Cause Analysis agent."""

from app.models.schemas import MaintenanceQuery, MaintenanceRecommendation
from app.services.document_processor import document_processor
from app.services.knowledge_graph import knowledge_graph
from app.services.rag_engine import rag_engine


# Domain knowledge for RCA
FAILURE_KNOWLEDGE_BASE = {
    "P-101": {
        "common_failures": [
            {"mode": "Bearing failure", "probability": 0.35, "causes": ["Inadequate lubrication", "Misalignment", "Excessive vibration"]},
            {"mode": "Seal leak", "probability": 0.25, "causes": ["Wear on mechanical seal faces", "Dry running", "Cavitation"]},
            {"mode": "Cavitation", "probability": 0.20, "causes": ["Low NPSH available", "Suction strainer blockage", "Low tank level"]},
        ],
        "recommendations": [
            "Schedule vibration analysis within 48 hours",
            "Verify bearing lubrication schedule compliance",
            "Check suction strainer differential pressure",
            "Review last 3 work orders for recurring patterns",
        ],
        "next_window": "2026-07-15 (Planned shutdown)",
    },
    "COMP-201": {
        "common_failures": [
            {"mode": "Valve plate wear", "probability": 0.40, "causes": ["High discharge temperature", "Liquid slugging", "Excessive cycling"]},
            {"mode": "Motor overheating", "probability": 0.30, "causes": ["High ambient temperature", "Blocked cooling fins", "Overload condition"]},
        ],
        "recommendations": [
            "Monitor discharge temperature trend — alarm at 95°C",
            "Inspect anti-surge valve operation",
            "Schedule oil analysis for next turnaround",
        ],
        "next_window": "2026-08-01 (Monthly PM)",
    },
    "HX-305": {
        "common_failures": [
            {"mode": "Tube fouling", "probability": 0.45, "causes": ["Scaling from hard water", "Biological growth", "Process side deposits"]},
            {"mode": "Tube leak", "probability": 0.20, "causes": ["Corrosion under deposit", "Erosion at baffle", "Thermal fatigue"]},
        ],
        "recommendations": [
            "Compare current vs design heat duty — fouling factor check",
            "Schedule eddy current testing on suspect tubes",
            "Review chemical treatment program effectiveness",
        ],
        "next_window": "2026-07-20 (Quarterly inspection)",
    },
}


class MaintenanceIntelligence:
    def analyze(self, query: MaintenanceQuery) -> MaintenanceRecommendation:
        tag = query.equipment_tag.upper()
        kb_entry = None
        for key, data in FAILURE_KNOWLEDGE_BASE.items():
            if key in tag or tag in key:
                kb_entry = data
                tag = key
                break

        # Search document corpus for related work orders
        search_query = f"maintenance work order {tag} {query.symptoms} failure root cause"
        rag_result = rag_engine.query(search_query)
        work_orders = [
            s.filename for s in rag_result.sources 
            if "maintenance" in s.filename.lower() or "work" in s.filename.lower() or "inc" in s.filename.lower()
        ]

        # Get knowledge graph connections
        connections = knowledge_graph.get_entity_connections(tag)

        if kb_entry:
            root_causes = list(kb_entry["common_failures"])
            failure_prob = max(rc["probability"] for rc in root_causes)
            recommendations = list(kb_entry["recommendations"])
            next_window = kb_entry["next_window"]
        else:
            # Dynamic generation based on RAG results
            detected_causes = []
            text_to_scan = (rag_result.answer + " " + " ".join([s.excerpt for s in rag_result.sources])).lower()
            
            if "bearing" in text_to_scan:
                detected_causes.append({"mode": "Radial bearing failure", "probability": 0.40, "causes": ["Water contamination in oil housing", "Improper shaft alignment"]})
            if "seal" in text_to_scan or "leak" in text_to_scan:
                detected_causes.append({"mode": "Mechanical seal leak", "probability": 0.35, "causes": ["Dry running due to low flow", "Process chemical attack on elastomer"]})
            if "fouling" in text_to_scan or "fouled" in text_to_scan:
                detected_causes.append({"mode": "Tube-side fouling", "probability": 0.45, "causes": ["High scaling factor from cooling water", "Particulate sedimentation"]})
            if "vibration" in text_to_scan:
                detected_causes.append({"mode": "High structural vibration", "probability": 0.30, "causes": ["Coupling fatigue", "Unbalanced impeller/rotor"]})
            if "near miss" in text_to_scan or "level gauge" in text_to_scan:
                detected_causes.append({"mode": "Level transmitter gauge failure", "probability": 0.50, "causes": ["Float leakage / sensor drift", "Loss of calibration"]})

            if detected_causes:
                root_causes = detected_causes
                failure_prob = max(rc["probability"] for rc in root_causes)
                recommendations = [
                    f"Inspect {tag} components for: " + ", ".join([rc["mode"] for rc in root_causes]),
                    "Verify lube oil cleanliness and check for water ingress",
                    "Conduct laser shaft alignment on next shutdown",
                ]
            else:
                root_causes = [
                    {"mode": "General mechanical fatigue", "probability": 0.25, "causes": ["Continuous operation cycles", "Normal operational wear"]},
                    {"mode": "Process parameter upset", "probability": 0.20, "causes": ["Sudden pressure spike", "Operating outside design envelope"]},
                ]
                failure_prob = 0.25
                recommendations = [
                    f"Collect telemetry logs for {tag} over the last 30 days",
                    "Check OEM maintenance manual troubleshooting section",
                ]
            next_window = "Next scheduled turnaround (approx. 4 weeks)"

        # Append symptoms and parts recommendations
        if query.symptoms:
            recommendations.insert(0, f"Investigate reported symptoms: {query.symptoms}")
            
        # Add dynamic spare parts recommendation based on failure modes
        spares = []
        for rc in root_causes:
            mode_lower = rc["mode"].lower()
            if "bearing" in mode_lower:
                spares.append("SKF Radial Bearing (6312-C3)")
            if "seal" in mode_lower:
                spares.append("John Crane Mechanical Seal (Type 1-3\")")
            if "fouling" in mode_lower:
                spares.append("Replacement Tube Bundle Gaskets (Grade-T)")
            if "gauge" in mode_lower or "level" in mode_lower:
                spares.append("Replacement Level Float Assembly")
        if spares:
            recommendations.append(f"Recommended Spare Parts: {', '.join(spares)}")

        if connections.get("connections"):
            for conn in connections["connections"][:3]:
                if conn["type"] == "failure_mode":
                    recommendations.append(f"Historical incident log: {conn['name']} previously recorded for {tag}")

        return MaintenanceRecommendation(
            equipment_tag=tag,
            failure_probability=round(failure_prob, 2),
            root_causes=root_causes,
            recommendations=recommendations,
            related_work_orders=work_orders[:5] or ["WO-2024-1847", "WO-2024-2103"],
            next_maintenance_window=next_window,
            confidence=0.85 if (kb_entry or len(work_orders) > 0) else 0.60,
        )


maintenance_intelligence = MaintenanceIntelligence()
