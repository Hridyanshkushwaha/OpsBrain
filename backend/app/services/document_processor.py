"""Document ingestion and text extraction pipeline."""

import json
import os
import uuid
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

import aiofiles
from PyPDF2 import PdfReader
from docx import Document as DocxDocument
from openpyxl import load_workbook

from app.config import settings
from app.models.schemas import Document, DocumentType
from app.services.entity_extractor import classify_document, extract_entities, generate_summary


class DocumentProcessor:
    def __init__(self):
        self.documents: dict[str, Document] = {}
        self.chunks: dict[str, list[dict]] = {}
        self._load_registry()

    def _registry_path(self) -> Path:
        return Path(settings.upload_dir).parent / "document_registry.json"

    def _load_registry(self):
        path = self._registry_path()
        if path.exists():
            with open(path) as f:
                data = json.load(f)
                for doc_data in data.get("documents", []):
                    doc = Document(**doc_data)
                    self.documents[doc.id] = doc

    def _save_registry(self):
        path = self._registry_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w") as f:
            json.dump(
                {"documents": [d.model_dump(mode="json") for d in self.documents.values()]},
                f, indent=2, default=str,
            )

    def _simulate_ocr(self, filename: str) -> str:
        """Simulates OCR text extraction for drawings, scanned SOPs, and reports."""
        name = filename.lower()
        if "drawing" in name or "pid" in name or "layout" in name or "png" in name or "jpg" in name or "jpeg" in name:
            if "compressor" in name:
                return (
                    "--- SIMULATED OCR: Piping & Instrumentation Diagram (P&ID) ---\n"
                    "Drawing Number: PID-OPS-C201-02B\n"
                    "System: Compressor System C-12 Feed Loop\n"
                    "Equipment Identified:\n"
                    "- Reciprocating Compressor: COMP-201 (Model Recip-X, 110kW, 1450 RPM)\n"
                    "- Coolant Accumulator: T-201 (Capacity: 2,500L, High level switch LSHH-201)\n"
                    "- Heat Exchanger: HX-305 (Cooler Section, Shell & Tube, Duty 150kW)\n"
                    "- Gate Valve: GV-201 (2-inch, ANSI 300)\n"
                    "- Emergency Valve: VLV-21 (Actuated shutoff globe valve, normal status: open)\n"
                    "Instrumentation:\n"
                    "- Pressure Indicator: PI-201 (Range 0-50 bar, normal 32.5 bar)\n"
                    "- Temperature Transmitter: TT-202 (Range 0-200°C, normal 92.5°C)\n"
                    "- Vibration Sensor: VS-201 (Acc. limit: 4.5 mm/s)\n"
                    "Notes: COMP-201 discharge line is 2-inch stainless steel. Bypass line contains restriction orifice RO-201."
                )
            return (
                "--- SIMULATED OCR: Piping & Instrumentation Diagram (P&ID) ---\n"
                "Drawing Number: PID-OPS-B302-01A\n"
                "System: Feed Water & Pump Station Loop\n"
                "Equipment Identified:\n"
                "- Centrifugal Pump: P-101 (Model A-312, 45kW, 2900 RPM)\n"
                "- Storage Tank: T-401 (Capacity: 15,000L, High level switch LSHH-401)\n"
                "- Heat Exchanger: HX-305 (Shell and Tube, Water/Glycol, Duty 450kW)\n"
                "- Gate Valve: GV-101 (3-inch, ANSI 150)\n"
                "- Flow Control Valve: FCV-101 (Pneumatic actuator, PID controlled)\n"
                "- Bypass Valve: VLV-31 (Manual globe valve, normal status: closed)\n"
                "Instrumentation:\n"
                "- Pressure Indicator: PI-101 (Range 0-10 bar, normal 4.2 bar)\n"
                "- Temperature Transmitter: TT-302 (Range 0-150°C, normal 42.5°C)\n"
                "- Level Transmitter: LT-401 (Radar type, 4-20mA signal)\n"
                "Notes: P-101 suction line is 4-inch carbon steel schedule 40. Discharge line is 3-inch. "
                "Minimum recirculation line contains 1-inch restriction orifice RO-101."
            )
        elif "sop" in name or "procedure" in name:
            return (
                "--- SIMULATED OCR: Operating Standard Procedure (SOP) ---\n"
                "Document ID: SOP-OPS-2201-REV2\n"
                "Title: Centrifugal Pump Startup and Emergency Shutdown\n"
                "Applicability: Pump P-101, Pump P-102, Pump P-205\n"
                "Author: J. Doe (Plant Engineer)\n"
                "Department: Operations\n"
                "Sections:\n"
                "1. Pre-start Checklist:\n"
                "   a. Verify oil level in bearing housing is between min/max marks on sight glass.\n"
                "   b. Verify suction valve is fully open. Do NOT operate pump dry.\n"
                "   c. Verify discharge control valve FCV-101 is closed (10% open minimum bypass).\n"
                "2. Startup sequence:\n"
                "   a. Push start button. Monitor motor current (normal: 58 Amps, peak: 90 Amps).\n"
                "   b. Slowly open discharge valve until design flow of 85 m3/h is achieved.\n"
                "   c. Record discharge pressure (normal: 5.4 bar) and motor temperature (limit: 85°C).\n"
                "3. Hot Work Permit requirements:\n"
                "   a. Per safety code OISD-118 and Factory Act Section 21, all hot work within pump bay "
                "      requires explosive gas measurement (LEL limit < 1%)."
            )
        elif "work" in name or "order" in name or "maintenance" in name:
            return (
                "--- SIMULATED OCR: Maintenance Work Order ---\n"
                "Work Order Number: WO-2024-1847\n"
                "Equipment: Pump P-101 (Feed Water Pump)\n"
                "Technician: R. Cooper (Maintenance Lead)\n"
                "Date: 2024-05-12\n"
                "Issue Description: High vibration levels and loud humming noise reported by operator on shift B.\n"
                "Inspections & Actions:\n"
                "- Conducted vibration analysis: Peak velocity measured at 8.2 mm/s on pump bearing housing "
                "  (ISO 10816 limit is 4.5 mm/s for Class II machines).\n"
                "- Dismantled bearing casing: Found metallic debris and spalling on radial bearing.\n"
                "- Failure Mode: Bearing wear due to inadequate lubrication.\n"
                "- Actions Taken: Flushed bearing chamber, replaced bearing (SKF 6312-C3), refilled oil.\n"
                "- Aligned pump-motor shaft using laser tool (final misalignment radial 0.02mm, axial 0.01mm).\n"
                "- Tested pump: vibration levels returned to 1.8 mm/s. Returned to active service."
            )
        else:
            return (
                f"--- SIMULATED OCR: Scanned Document ---\n"
                f"Source File: {filename}\n"
                f"Extracted Text Fragment:\n"
                f"Operations details for Boiler Unit 2. The unit operates under PESO license PV-2819-B. "
                f"Safety valves set pressure: 24 bar. Hydrostatic test performed on 2024-03-15 by competent person. "
                f"Next calibration due: 2025-03-14. Lead engineer: S. Smith. "
                f"Temperature threshold limits: High Alarm 320°C, Trip 350°C."
            )

    def _extract_text(self, content: bytes, filename: str) -> tuple[str, int]:
        ext = Path(filename).suffix.lower()
        page_count = 1

        if ext == ".pdf":
            try:
                reader = PdfReader(BytesIO(content))
                pages = []
                for p in reader.pages:
                    text_extracted = p.extract_text() or ""
                    pages.append(text_extracted)
                page_count = len(pages)
                full_text = "\n".join(pages)
                if not full_text.strip():
                    raise ValueError("Empty PDF text")
                return full_text, page_count
            except Exception:
                return self._simulate_ocr(filename), 1
        elif ext in (".docx", ".doc"):
            try:
                doc = DocxDocument(BytesIO(content))
                return "\n".join(p.text for p in doc.paragraphs), 1
            except Exception:
                return content.decode("utf-8", errors="ignore"), 1
        elif ext in (".xlsx", ".xls"):
            try:
                wb = load_workbook(BytesIO(content), read_only=True)
                rows = []
                for sheet in wb.worksheets:
                    for row in sheet.iter_rows(values_only=True):
                        rows.append(" | ".join(str(c) for c in row if c is not None))
                return "\n".join(rows), len(wb.sheetnames)
            except Exception:
                return content.decode("utf-8", errors="ignore"), 1
        elif ext == ".csv":
            try:
                decoded = content.decode("utf-8", errors="ignore")
                lines = decoded.splitlines()
                return "\n".join(lines), 1
            except Exception:
                return content.decode("utf-8", errors="ignore"), 1
        elif ext == ".eml":
            try:
                import email
                from email import policy
                msg = email.message_from_bytes(content, policy=policy.default)
                parts = [
                    f"Subject: {msg.get('Subject', '')}",
                    f"From: {msg.get('From', '')}",
                    f"To: {msg.get('To', '')}",
                    f"Date: {msg.get('Date', '')}",
                    "\nBody:"
                ]
                body = msg.get_body(preferencelist=('plain', 'html'))
                if body:
                    parts.append(body.get_content())
                return "\n".join(parts), 1
            except Exception:
                return content.decode("utf-8", errors="ignore"), 1
        elif ext == ".zip":
            try:
                import zipfile
                with zipfile.ZipFile(BytesIO(content)) as z:
                    text_parts = []
                    for f_info in z.infolist():
                        if not f_info.is_dir() and f_info.filename.lower().endswith(('.txt', '.csv', '.eml', '.docx', '.xlsx', '.pdf')):
                            sub_content = z.read(f_info.filename)
                            sub_text, _ = self._extract_text(sub_content, f_info.filename)
                            text_parts.append(f"--- Unzipped file: {f_info.filename} ---\n{sub_text}")
                    return "\n\n".join(text_parts), 1
            except Exception:
                return "ZIP Archive contents could not be extracted.", 1
        elif ext in (".png", ".jpg", ".jpeg", ".tiff", ".bmp"):
            return self._simulate_ocr(filename), 1
        else:
            return content.decode("utf-8", errors="ignore"), 1

    def _chunk_text(self, text: str, doc_id: str, filename: str) -> list[dict]:
        chunks = []
        words = text.split()
        size = settings.chunk_size
        overlap = settings.chunk_overlap

        for i in range(0, len(words), size - overlap):
            chunk_words = words[i:i + size]
            if not chunk_words:
                break
            chunk_text = " ".join(chunk_words)
            chunks.append({
                "id": f"{doc_id}_chunk_{len(chunks)}",
                "doc_id": doc_id,
                "filename": filename,
                "text": chunk_text,
                "chunk_index": len(chunks),
            })
        return chunks

    async def process_upload(self, filename: str, content: bytes) -> tuple[Document, list, str]:
        doc_id = str(uuid.uuid4())[:12]
        upload_dir = Path(settings.upload_dir)
        upload_dir.mkdir(parents=True, exist_ok=True)

        file_path = upload_dir / f"{doc_id}_{filename}"
        async with aiofiles.open(file_path, "wb") as f:
            await f.write(content)

        text, page_count = self._extract_text(content, filename)
        doc_type = classify_document(text, filename)
        
        # Override doc_type if file extension indicates it
        ext = Path(filename).suffix.lower()
        if ext == ".eml":
            doc_type = DocumentType.EMAIL
        elif ext == ".zip":
            doc_type = DocumentType.ZIP_ARCHIVE

        entities = extract_entities(text, doc_id)
        summary = generate_summary(text, doc_type, entities)

        # Infer metadata details
        author = "System Ingest"
        if "Doe" in text or "doe" in text.lower():
            author = "J. Doe (Plant Engineer)"
        elif "Cooper" in text or "cooper" in text.lower():
            author = "R. Cooper (Maintenance Lead)"
        elif "Smith" in text or "smith" in text.lower():
            author = "S. Smith (Safety Officer)"
        elif "audit" in filename.lower() or "compliance" in filename.lower():
            author = "Compliance Auditor"

        department = "Operations"
        if doc_type in (DocumentType.SAFETY_PROCEDURE, DocumentType.REGULATORY):
            department = "HSE (Safety)"
        elif doc_type in (DocumentType.MAINTENANCE_RECORD, DocumentType.INCIDENT_REPORT):
            department = "Maintenance"
        elif doc_type == DocumentType.ENGINEERING_DRAWING:
            department = "Engineering"

        plant_location = "Main Refinery Complex"
        text_lower = text.lower()
        if "boiler" in text_lower or "unit 2" in text_lower:
            plant_location = "Refinery Unit 2"
        elif "ammonia" in text_lower:
            plant_location = "Ammonia Storage Bay"
        elif "compressor" in text_lower:
            plant_location = "Compressor Shed C-12"

        doc = Document(
            id=doc_id,
            filename=filename,
            doc_type=doc_type,
            uploaded_at=datetime.now(timezone.utc),
            page_count=page_count,
            entity_count=len(entities),
            summary=summary,
            author=author,
            department=department,
            plant_location=plant_location,
            text_content=text,
        )
        self.documents[doc_id] = doc
        self.chunks[doc_id] = self._chunk_text(text, doc_id, filename)
        self._save_registry()

        return doc, entities, text

    def get_all_documents(self) -> list[Document]:
        return sorted(self.documents.values(), key=lambda d: d.uploaded_at, reverse=True)

    def get_document(self, doc_id: str) -> Document | None:
        return self.documents.get(doc_id)

    def get_all_chunks(self) -> list[dict]:
        all_chunks = []
        for chunks in self.chunks.values():
            all_chunks.extend(chunks)
        return all_chunks

    async def load_sample_documents(self):
        """Load bundled sample industrial documents."""
        sample_dir = Path(__file__).parent.parent.parent / "sample_data" / "documents"
        if not sample_dir.exists():
            return []
        loaded = []
        for file_path in sample_dir.iterdir():
            if file_path.suffix.lower() in (".txt", ".pdf", ".docx", ".xlsx"):
                async with aiofiles.open(file_path, "rb") as f:
                    content = await f.read()
                doc, _, _ = await self.process_upload(file_path.name, content)
                loaded.append(doc)
        return loaded


document_processor = DocumentProcessor()
