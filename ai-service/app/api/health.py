"""
health.py — endpoint فحص حالة الخدمة
"""
from fastapi import APIRouter
from loguru import logger
import ollama as ollama_client
import httpx

from app.core.config import settings
from app.services.embedding_service import EmbeddingService
from app.services.mongo_service import MongoService
from app.models.schemas import HealthResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="فحص حالة كل مكونات النظام",
)
async def health_check() -> HealthResponse:
    """
    يفحص:
    - Ollama: هل يعمل وهل النموذج متاح
    - Embedding model: هل محمل
    - ChromaDB: هل يعمل
    - MongoDB: هل الاتصال موجود
    """
    # 1. فحص Ollama
    ollama_ok = False
    try:
        models_resp = ollama_client.list()
        available = [m["name"] for m in models_resp.get("models", [])]
        ollama_ok = any(
            settings.ollama_model in name for name in available
        )
        if not ollama_ok:
            logger.warning(
                f"Model '{settings.ollama_model}' not found. "
                f"Available: {available}. "
                f"Run: ollama pull {settings.ollama_model}"
            )
    except Exception as e:
        logger.error(f"Ollama not reachable: {e}")

    # 2. فحص Embedding model
    embedding_status = "not loaded"
    try:
        if EmbeddingService._model is not None:
            embedding_status = "loaded"
    except Exception:
        embedding_status = "error"

    # 3. فحص ChromaDB
    chroma_status = "not initialized"
    try:
        stats = EmbeddingService.get_stats()
        chroma_status = f"ok ({stats.get('total_chunks', 0)} chunks)"
    except Exception as e:
        chroma_status = f"error: {str(e)}"

    # 4. فحص MongoDB
    mongo_status = "not connected"
    try:
        db = MongoService.get_db()
        await db.command("ping")
        mongo_status = "connected"
    except Exception as e:
        mongo_status = f"error: {str(e)}"

    overall = (
        "healthy"
        if ollama_ok and embedding_status == "loaded"
        else "degraded"
    )

    return HealthResponse(
        status=overall,
        ollama_available=ollama_ok,
        ollama_model=settings.ollama_model,
        embedding_model=settings.embedding_model,
        chroma_db=chroma_status,
        mongodb=mongo_status,
    )
