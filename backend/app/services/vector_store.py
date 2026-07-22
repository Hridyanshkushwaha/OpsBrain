"""Lightweight in-memory vector store using sentence-transformers and numpy."""

import json
import pickle
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer

from app.config import settings


class VectorStore:
    def __init__(self):
        self.model = SentenceTransformer(settings.embedding_model)
        self.chunks: list[dict] = []
        self.embeddings: np.ndarray | None = None
        self._persist_path = Path(settings.chroma_persist_dir) / "vector_store.pkl"
        self._load()

    def _load(self):
        if self._persist_path.exists():
            with open(self._persist_path, "rb") as f:
                data = pickle.load(f)
                self.chunks = data.get("chunks", [])
                self.embeddings = data.get("embeddings")

    def _save(self):
        self._persist_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self._persist_path, "wb") as f:
            pickle.dump({"chunks": self.chunks, "embeddings": self.embeddings}, f)

    def upsert(self, chunks: list[dict]):
        if not chunks:
            return
        existing_ids = {c["id"] for c in self.chunks}
        new_chunks = [c for c in chunks if c["id"] not in existing_ids]
        if not new_chunks:
            return

        texts = [c["text"] for c in new_chunks]
        new_embeddings = self.model.encode(texts, normalize_embeddings=True)

        self.chunks.extend(new_chunks)
        if self.embeddings is None:
            self.embeddings = new_embeddings
        else:
            self.embeddings = np.vstack([self.embeddings, new_embeddings])
        self._save()

    def query(self, query_text: str, top_k: int = 6) -> list[dict]:
        if not self.chunks or self.embeddings is None:
            return []

        query_emb = self.model.encode([query_text], normalize_embeddings=True)
        scores = (self.embeddings @ query_emb.T).flatten()
        top_indices = np.argsort(scores)[::-1][:top_k]

        results = []
        for idx in top_indices:
            chunk = self.chunks[idx]
            results.append({
                "text": chunk["text"],
                "doc_id": chunk["doc_id"],
                "filename": chunk["filename"],
                "chunk_index": chunk.get("chunk_index", 0),
                "score": float(scores[idx]),
            })
        return results

    @property
    def count(self) -> int:
        return len(self.chunks)


vector_store = VectorStore()
