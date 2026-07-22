"""Quality & Regulatory Compliance Intelligence agent."""

from app.models.schemas import ComplianceCheckRequest, ComplianceGap, ComplianceReport
from app.services.document_processor import document_processor
from app.services.rag_engine import rag_engine


REGULATORY_REQUIREMENTS = {
    "Factory Act": [
        {"id": "FA-01", "requirement": "Adequate ventilation in hazardous areas", "severity": "high"},
        {"id": "FA-02", "requirement": "Emergency exit routes clearly marked and unobstructed", "severity": "critical"},
        {"id": "FA-03", "requirement": "Personal protective equipment provided and enforced", "severity": "high"},
        {"id": "FA-04", "requirement": "Machinery guarding on all rotating equipment", "severity": "critical"},
        {"id": "FA-05", "requirement": "Annual safety audit documentation maintained", "severity": "medium"},
        {"id": "FA-06", "requirement": "Hazardous chemical storage per MSDS requirements", "severity": "high"},
        {"id": "FA-07", "requirement": "Worker training records for 24 months minimum", "severity": "medium"},
        {"id": "FA-08", "requirement": "Incident reporting within 48 hours of occurrence", "severity": "high"},
    ],
    "OISD": [
        {"id": "OISD-117", "requirement": "Fire water ring main pressure test annually", "severity": "critical"},
        {"id": "OISD-118", "requirement": "Hazardous area classification drawings current", "severity": "high"},
        {"id": "OISD-144", "requirement": "LPG storage separation distances per code", "severity": "critical"},
        {"id": "OISD-163", "requirement": "Pipeline integrity management program active", "severity": "high"},
        {"id": "OISD-226", "requirement": "Cathodic protection survey every 6 months", "severity": "medium"},
    ],
    "PESO": [
        {"id": "PESO-01", "requirement": "Valid license for pressure vessel operation", "severity": "critical"},
        {"id": "PESO-02", "requirement": "Hydrostatic test certificates current", "severity": "critical"},
        {"id": "PESO-03", "requirement": "Competent person inspection records", "severity": "high"},
        {"id": "PESO-04", "requirement": "Safety relief valve test records within 12 months", "severity": "high"},
    ],
    "ISO 9001": [
        {"id": "ISO-01", "requirement": "Documented quality management system", "severity": "high"},
        {"id": "ISO-02", "requirement": "Management review conducted annually", "severity": "medium"},
        {"id": "ISO-03", "requirement": "Corrective action closure within 30 days", "severity": "high"},
        {"id": "ISO-04", "requirement": "Calibration records for measuring equipment", "severity": "high"},
        {"id": "ISO-05", "requirement": "Internal audit program with defined frequency", "severity": "medium"},
    ],
}


class ComplianceIntelligence:
    def check_compliance(self, request: ComplianceCheckRequest) -> ComplianceReport:
        regulation = request.regulation
        requirements = REGULATORY_REQUIREMENTS.get(regulation, REGULATORY_REQUIREMENTS["Factory Act"])
        gaps: list[ComplianceGap] = []
        evidence_package: list[str] = []
        compliant_count = 0

        for req in requirements:
            search_result = rag_engine.query(f"{req['requirement']} compliance evidence {regulation}")
            has_evidence = len(search_result.sources) > 0 and search_result.sources[0].relevance_score > 0.3
            
            is_expired = False
            expiry_msg = ""
            evidence_docs = []
            
            if has_evidence:
                evidence_docs = [s.filename for s in search_result.sources[:3]]
                # Check for certificate expiration dates (Current year is 2026)
                for doc_name in evidence_docs:
                    doc = next((d for d in document_processor.get_all_documents() if d.filename == doc_name), None)
                    if doc and doc.text_content:
                        text_lower = doc.text_content.lower()
                        # Simple patterns to scan for due dates
                        import re
                        match = re.search(r"due:?\s*(\d{4})", text_lower)
                        if not match:
                            match = re.search(r"due\s+in\s+(\d{4})", text_lower)
                        if match:
                            due_year = int(match.group(1))
                            if due_year < 2026:
                                is_expired = True
                                expiry_msg = f" (Expired: Inspection was due in {due_year})"

            if has_evidence and not is_expired:
                status = "compliant"
                compliant_count += 1
                evidence_package.extend(evidence_docs)
                recommendation = "Evidence found — verify currency and completeness"
            else:
                status = "gap"
                recommendation = self._gap_recommendation(req["id"], req["requirement"])
                if is_expired:
                    recommendation = f"Certificate renewal required immediately!{expiry_msg}. " + recommendation

            if status == "gap" or req["severity"] in ("critical", "high"):
                gaps.append(ComplianceGap(
                    requirement=req["requirement"],
                    regulation=regulation,
                    status=status,
                    severity=req["severity"],
                    evidence_docs=evidence_docs if has_evidence else [],
                    recommendation=recommendation,
                ))

        score = round((compliant_count / len(requirements)) * 100, 1) if requirements else 0

        return ComplianceReport(
            regulation=regulation,
            compliance_score=score,
            gaps=gaps,
            evidence_package=list(set(evidence_package)),
        )

    def _gap_recommendation(self, req_id: str, requirement: str) -> str:
        recommendations = {
            "FA-02": "Conduct walkthrough audit of all exit routes; install photoluminescent signage",
            "FA-04": "Complete machinery guarding survey; install guards on P-101, COMP-201 drive couplings",
            "OISD-117": "Schedule fire water ring main pressure test; document results per OISD-117 format",
            "PESO-01": "Renew PESO license before expiry; submit Form IV to Chief Controller",
            "PESO-02": "Retrieve hydrostatic test certificates from pressure vessel files",
            "ISO-03": "Review open corrective actions; escalate items beyond 30-day closure target",
        }
        return recommendations.get(req_id, f"Develop procedure and evidence documentation for: {requirement}")

    def get_all_regulations(self) -> list[str]:
        return list(REGULATORY_REQUIREMENTS.keys())

    def overall_compliance_score(self) -> float:
        total = 0
        count = 0
        for reg in REGULATORY_REQUIREMENTS:
            report = self.check_compliance(ComplianceCheckRequest(regulation=reg))
            total += report.compliance_score
            count += 1
        return round(total / count, 1) if count else 0


compliance_intelligence = ComplianceIntelligence()
