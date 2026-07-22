"""RAG engine with in-memory vector store and LLM generation."""

import time

from app.config import settings
from app.models.schemas import ChatResponse, SourceCitation
from app.services.knowledge_graph import knowledge_graph
from app.services.vector_store import vector_store


class RAGEngine:
    def __init__(self):
        self._query_times: list[int] = []

    def index_chunks(self, chunks: list[dict]):
        vector_store.upsert(chunks)

    def _retrieve(self, query: str, top_k: int = None) -> list[dict]:
        k = top_k or settings.top_k_retrieval
        return vector_store.query(query, top_k=k)

    def _generate_with_openai(self, query: str, context: str, history: list) -> tuple[str, float]:
        try:
            import httpx
            if not settings.openai_api_key or settings.openai_api_key == "your_openai_api_key_here":
                return self._generate_fallback(query, context), 0.75

            messages = [
                {"role": "system", "content": (
                    "You are an Industrial Knowledge Intelligence copilot for asset-intensive industries. "
                    "Answer questions about equipment, maintenance, safety, compliance, and operations. "
                    "Always cite specific source documents. Be precise with equipment tags, procedures, and regulations. "
                    "If information is insufficient, say so clearly."
                )},
            ]
            for msg in history[-4:]:
                messages.append({"role": msg.role, "content": msg.content})
            messages.append({"role": "user", "content": f"Context from documents:\n{context}\n\nQuestion: {query}"})

            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json={"model": settings.openai_model, "messages": messages, "temperature": 0.3},
                timeout=30,
            )
            resp.raise_for_status()
            answer = resp.json()["choices"][0]["message"]["content"]
            return answer, 0.92
        except Exception:
            return self._generate_fallback(query, context), 0.7

    def _generate_fallback(self, query: str, context: str) -> str:
        if not context:
            return (
                "I don't have sufficient document context to answer this query. "
                "Please upload relevant maintenance records, procedures, or engineering documents first."
            )

        query_lower = query.lower()
        lines = context.split("\n")
        relevant = []
        for line in lines:
            if any(word in line.lower() for word in query_lower.split() if len(word) > 3):
                relevant.append(line)

        focus = "\n".join(relevant[:8]) if relevant else context[:2000]

        return (
            f"**Answer based on industrial document corpus:**\n\n"
            f"{focus}\n\n"
            f"**Summary for:** \"{query}\"\n\n"
            f"The retrieved documents contain relevant information from your maintenance records, "
            f"safety procedures, and inspection reports. Review the cited source documents for complete details. "
            f"Add an OpenAI API key in `.env` for full AI-generated analysis."
        )

    def query(self, message: str, conversation_history: list = None) -> ChatResponse:
        start = time.time()
        retrieved = self._retrieve(message)
        context = "\n---\n".join(
            f"[{r['filename']}] {r['text']}" for r in retrieved
        )
        answer, confidence = self._generate_with_openai(message, context, conversation_history or [])

        sources = [
            SourceCitation(
                doc_id=r["doc_id"],
                filename=r["filename"],
                excerpt=r["text"][:300],
                relevance_score=round(r["score"], 3),
                page=r.get("chunk_index"),
            )
            for r in retrieved
        ]

        related = knowledge_graph.find_related_entities(message)
        elapsed = int((time.time() - start) * 1000)
        self._query_times.append(elapsed)

        return ChatResponse(
            answer=answer,
            confidence=confidence,
            sources=sources,
            response_time_ms=elapsed,
            related_entities=related,
        )

    @property
    def avg_query_time(self) -> float:
        return sum(self._query_times) / len(self._query_times) if self._query_times else 0


rag_engine = RAGEngine()
