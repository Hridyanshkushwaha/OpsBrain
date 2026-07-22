from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    embedding_model: str = "all-MiniLM-L6-v2"
    chroma_persist_dir: str = "./data/vectors"
    graph_persist_path: str = "./data/knowledge_graph.json"
    upload_dir: str = "./data/uploads"
    chunk_size: int = 800
    chunk_overlap: int = 150
    top_k_retrieval: int = 6

    class Config:
        env_file = ".env"


settings = Settings()
