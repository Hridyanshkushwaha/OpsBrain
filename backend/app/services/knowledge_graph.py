"""Knowledge graph construction and persistence using NetworkX."""

import json
import uuid
from pathlib import Path

import networkx as nx

from app.config import settings
from app.models.schemas import Entity, GraphEdge, GraphNode, KnowledgeGraph


class KnowledgeGraphService:
    def __init__(self):
        self.graph = nx.Graph()
        self._load()

    def _load(self):
        path = Path(settings.graph_persist_path)
        if path.exists():
            with open(path) as f:
                data = json.load(f)
                self.graph = nx.node_link_graph(data, edges="links")

    def _save(self):
        path = Path(settings.graph_persist_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        data = nx.node_link_data(self.graph, edges="links")
        with open(path, "w") as f:
            json.dump(data, f, indent=2)

    def add_document_entities(self, doc_id: str, filename: str, entities: list[Entity]):
        doc_node = f"doc:{doc_id}"
        if not self.graph.has_node(doc_node):
            self.graph.add_node(doc_node, label=filename, type="document", doc_count=1)

        for entity in entities:
            entity_node = f"{entity.type.value}:{entity.name.lower()}"
            if not self.graph.has_node(entity_node):
                self.graph.add_node(
                    entity_node,
                    label=entity.name,
                    type=entity.type.value,
                    doc_count=0,
                )
            self.graph.nodes[entity_node]["doc_count"] = self.graph.nodes[entity_node].get("doc_count", 0) + 1
            self.graph.add_edge(doc_node, entity_node, relation="contains", weight=entity.confidence)

        # Link co-occurring entities within same document
        entity_nodes = [
            f"{e.type.value}:{e.name.lower()}" for e in entities
        ]
        for i, n1 in enumerate(entity_nodes):
            for n2 in entity_nodes[i + 1:]:
                if self.graph.has_edge(n1, n2):
                    self.graph[n1][n2]["weight"] = self.graph[n1][n2].get("weight", 1) + 0.5
                else:
                    self.graph.add_edge(n1, n2, relation="co_occurs", weight=1.0)

        self._save()

    def get_graph(self, max_nodes: int = 100) -> KnowledgeGraph:
        nodes = []
        edges = []
        degree_sorted = sorted(self.graph.nodes(), key=lambda n: self.graph.degree(n), reverse=True)

        included = set(degree_sorted[:max_nodes])
        for node in included:
            attrs = self.graph.nodes[node]
            nodes.append(GraphNode(
                id=node,
                label=attrs.get("label", node),
                type=attrs.get("type", "unknown"),
                doc_count=attrs.get("doc_count", 0),
            ))

        for u, v, data in self.graph.edges(data=True):
            if u in included and v in included:
                edges.append(GraphEdge(
                    source=u,
                    target=v,
                    relation=data.get("relation", "related"),
                    weight=data.get("weight", 1.0),
                ))

        return KnowledgeGraph(nodes=nodes, edges=edges)

    def find_related_entities(self, query: str, limit: int = 10) -> list[str]:
        query_lower = query.lower()
        related = []
        for node, attrs in self.graph.nodes(data=True):
            label = attrs.get("label", "").lower()
            if query_lower in label or any(w in label for w in query_lower.split()):
                related.append(attrs.get("label", node))
        return related[:limit]

    def get_entity_connections(self, entity_name: str) -> dict:
        target = None
        for node, attrs in self.graph.nodes(data=True):
            if entity_name.lower() in attrs.get("label", "").lower():
                target = node
                break
        if not target:
            return {"entity": entity_name, "connections": []}

        connections = []
        for neighbor in self.graph.neighbors(target):
            attrs = self.graph.nodes[neighbor]
            edge_data = self.graph[target][neighbor]
            connections.append({
                "name": attrs.get("label", neighbor),
                "type": attrs.get("type", "unknown"),
                "relation": edge_data.get("relation", "related"),
            })
        return {"entity": entity_name, "connections": connections}

    @property
    def node_count(self) -> int:
        return self.graph.number_of_nodes()

    @property
    def edge_count(self) -> int:
        return self.graph.number_of_edges()


knowledge_graph = KnowledgeGraphService()
