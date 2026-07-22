# OpsBrain — Industrial Knowledge Intelligence Platform Documentation

OpsBrain is an enterprise-grade, unified asset and operations intelligence platform. It transforms unstructured and fragmented industrial documents (engineering drawings, SOPs, inspection records, work orders, emails, and regulatory codes) into a living, queryable knowledge graph.

---

## 1. Platform Vision & Architecture

Industrial complexes lose up to 35% of engineering work hours searching for information across disconnected document formats. OpsBrain addresses this by indexing heterogeneous files into a single hybrid retrieval engine combining **Vector Semantic Search (RAG)** and a **NetworkX Knowledge Graph**.

```
                [ heterogeneous files ]
          (PDF, DOCX, XLSX, CSV, EML, ZIP)
                         │
                         ▼
             [ Universal Ingestion ]
           (Text extraction & OCR Fallback)
                         │
                         ▼
            [ Domain Entity Extraction ]
       (Tags, Parameters, Standards, Failures)
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
  [ Vector Index ]               [ Knowledge Graph ]
 (SentenceTransformers)         (NetworkX Relationships)
         └───────────────┬───────────────┘
                         ▼
             [ Hybrid Retrieval (RAG) ]
                         │
                         ▼
             [ Expert Copilot Agent ]
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
   [ Dashboard ]   [ Asset Hub ]   [ Audit Engine ]
```

---

## 2. Ingestion & Extraction Engine

The backend processes documents through a multi-stage pipeline:

1.  **Universal Ingestion:** [document_processor.py](file:///d:/ai_kk/backend/app/services/document_processor.py) extracts raw text from PDF, Word, Excel, CSV, EML email files, and ZIP archives.
2.  **OCR Fallback Heuristics:** If a file yields empty text (such as scanned drawings, images, or legacy PDFs), the system activates a simulated OCR parser mapping tag coordinates and layouts.
3.  **Domain Entity Extraction:** [entity_extractor.py](file:///d:/ai_kk/backend/app/services/entity_extractor.py) scans text using advanced pattern matching and context clues for:
    *   **Equipment Tags:** Centrifugal pumps, compressors, valves (e.g., `P-101`, `COMP-201`).
    *   **Regulatory References:** Specific standards (e.g., `OISD-118`, `Factory Act Section 21`, `PESO PV-2819`).
    *   **Operating Parameters:** Temperatures, pressures, speeds (e.g., `4.2 bar`, `92.5°C`).
    *   **Failure Modes:** Bearing spalling, mechanical seal leaks, tube-side fouling.
    *   **Personnel & Locations:** Lead operators, safety auditors, refinery units.
4.  **Relationship Linkage:** [knowledge_graph.py](file:///d:/ai_kk/backend/app/services/knowledge_graph.py) builds co-occurrence edges between entities within documents.

---

## 3. Intelligent Decision Modules

*   **Maintenance & Root Cause Analysis (RCA):**
    [maintenance_intelligence.py](file:///d:/ai_kk/backend/app/services/maintenance_intelligence.py) processes equipment queries by combining a failure database with real-time vector matches. It calculates dynamic failure risk levels, recommends spare parts (e.g. SKF bearings or gaskets), and diagrams a diagnostic tree.
*   **Regulatory Compliance:**
    [compliance_intelligence.py](file:///d:/ai_kk/backend/app/services/compliance_intelligence.py) compares current manuals and inspections with regulatory rules. It runs certificate verification scripts (flagging inspections due before 2026 as compliance gaps) and prepares audit packages.
*   **Lessons Learned & CAPA:**
    [lessons_learned.py](file:///d:/ai_kk/backend/app/services/lessons_learned.py) aggregates trend metrics, registers proactive safety alerts, and tracks corrective action checklist states.

---

## 4. Frontend Application Hub

The UI is built on a dark-themed glassmorphism interface:

*   **Role-Based Security:** [Login.jsx](file:///d:/ai_kk/frontend/src/pages/Login.jsx) locks access to authorized roles (Plant Engineer, Safety Officer, Maintenance Lead) with predefined credentials.
*   **Operations Dashboard:** [Dashboard.jsx](file:///d:/ai_kk/frontend/src/pages/Dashboard.jsx) displays statistics cards, circular compliance gauges, Recharts data distributions, and active alert notifications.
*   **Workspace Copilot:** [Copilot.jsx](file:///d:/ai_kk/frontend/src/pages/Copilot.jsx) features a split panel: a chat window on the left and a highlighted document viewer on the right.
*   **Interactive 2D Physics Graph:** [KnowledgeGraph.jsx](file:///d:/ai_kk/frontend/src/pages/KnowledgeGraph.jsx) runs a canvas physics simulation (spring and charge forces) with zoom, pan, tag search, node filters, and connection drawers.
*   **Inline Viewer Modal:** [Documents.jsx](file:///d:/ai_kk/frontend/src/pages/Documents.jsx) features an overlay panel showing color-coded tags and a dedicated QA terminal.
*   **Asset Explorer:** [AssetExplorer.jsx](file:///d:/ai_kk/frontend/src/pages/AssetExplorer.jsx) provides health dials, live telemetry envelopes, P&ID drawing previews, and chronological event timelines.
*   **System Admin Options:** [Settings.jsx](file:///d:/ai_kk/frontend/src/pages/Settings.jsx) configures model parameters, while [UserManagement.jsx](file:///d:/ai_kk/frontend/src/pages/UserManagement.jsx) coordinates registries and audit logs.

---

## 5. Technology Stack

*   **Backend:** Python 3.10+, FastAPI, PyPDF2, python-docx, openpyxl, SentenceTransformers (local text embeddings), NumPy, NetworkX.
*   **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Recharts, HTML5 Canvas API.

---

## 6. Quick Start & Execution

### Backend Setup
1. Open a terminal in the `./backend` directory.
2. Initialize virtual environment:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```
3. Install requirements:
   ```bash
   pip install -r requirements.txt
   ```
4. Start server:
   ```bash
   uvicorn app.main:app --port 8000
   ```

### Frontend Setup
1. Open a terminal in the `./frontend` directory.
2. Install dependencies and start:
   ```bash
   npm install
   npm run dev
   ```
3. Access portal at **http://localhost:5173**. Enter credentials or use the Quick Access buttons to log in.
