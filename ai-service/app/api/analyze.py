"""
analyze.py — endpoints التحليل الطبي بالـ RAG
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from loguru import logger

from app.models.schemas import (
    AnalyzeRequest,
    AnalysisResult,
    IndexDossierRequest,
)
from app.services.rag_service import RAGService
from app.services.embedding_service import EmbeddingService
from app.services.mongo_service import MongoService

router = APIRouter()

# Singleton للـ RAG service
_rag_service = RAGService()


# ── POST /api/ai/analyze ──────────────────────────────────────────────────────

@router.post(
    "/analyze",
    response_model=AnalysisResult,
    summary="تحليل الدوسية الطبية بالـ RAG",
    description="""
    يقرأ دوسية المريض من MongoDB،
    يفهرسها في ChromaDB (مرة واحدة فقط),
    ثم يولد تحليلاً طبياً بـ Ollama.
    
    analysis_type:
    - full: تحليل شامل (افتراضي)
    - summary: ملخص فقط
    - diagnostics: تشخيصات مقترحة فقط
    - followup: تحليل المتابعة اليومية
    """,
)
async def analyze_dossier(request: AnalyzeRequest) -> AnalysisResult:
    """
    Endpoint رئيسي للتحليل الطبي
    
    مثال الطلب:
    {
        "patient_id": "64abc123...",
        "language": "fr",
        "analysis_type": "full"
    }
    """
    try:
        logger.info(
            f"Analyze request: patient={request.patient_id} "
            f"type={request.analysis_type} lang={request.language}"
        )
        result = await _rag_service.analyze(request)
        return result

    except ValueError as e:
        # خطأ في البيانات (مريض غير موجود, دوسية فارغة...)
        raise HTTPException(status_code=404, detail=str(e))

    except RuntimeError as e:
        # خطأ في Ollama
        raise HTTPException(status_code=503, detail=str(e))

    except Exception as e:
        logger.error(f"Unexpected error in analyze: {e}")
        raise HTTPException(status_code=500, detail=f"Internal error: {str(e)}")


# ── POST /api/ai/index ────────────────────────────────────────────────────────

@router.post(
    "/index",
    summary="فهرسة دوسية في ChromaDB",
    description="يفهرس الدوسية مسبقاً بدون تحليل — مفيد للـ pre-indexing",
)
async def index_dossier(request: IndexDossierRequest):
    """
    فهرسة دوسية مسبقة
    يمكن استدعاؤها في background عند إنشاء/تعديل الدوسية
    """
    try:
        prep = await _rag_service.prepare_dossier(
            patient_id=request.patient_id,
            hospitalization_id=request.hospitalization_id,
            force_reindex=request.force_reindex,
        )
        return {
            "success": True,
            "patient_id": request.patient_id,
            "hospitalization_id": prep["hospitalization_id"],
            "chunks_count": prep["chunks_count"],
            "newly_indexed": prep["newly_indexed"],
            "message": (
                f"Indexed {prep['newly_indexed']} new chunks"
                if prep["newly_indexed"] > 0
                else "Already indexed, skipped"
            ),
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Index error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── DELETE /api/ai/patient/{patient_id} ───────────────────────────────────────

@router.delete(
    "/patient/{patient_id}",
    summary="حذف بيانات مريض من ChromaDB",
    description="مهم للـ GDPR — يحذف كل vectors المريض من قاعدة البيانات",
)
async def delete_patient_data(patient_id: str):
    """حذف كامل لبيانات مريض من ChromaDB"""
    deleted = EmbeddingService.delete_patient_data(patient_id)
    return {
        "success": True,
        "patient_id": patient_id,
        "deleted_chunks": deleted,
        "message": f"Deleted {deleted} chunks for patient {patient_id}",
    }


# ── GET /api/ai/stats ─────────────────────────────────────────────────────────

@router.get(
    "/stats",
    summary="إحصائيات ChromaDB",
)
async def get_stats():
    """إحصائيات قاعدة البيانات الـ vectorielle"""
    return EmbeddingService.get_stats()


# ── POST /api/ai/search ───────────────────────────────────────────────────────

@router.post(
    "/search",
    summary="بحث مباشر في ChromaDB",
    description="للتطوير والاختبار — يبحث في الـ vectors مباشرة",
)
async def search_chunks(
    query: str,
    patient_id: str = None,
    top_k: int = 5,
):
    """بحث مباشر — مفيد لاختبار جودة الـ retrieval"""
    results = EmbeddingService.search(
        query=query,
        patient_id=patient_id,
        top_k=top_k,
    )
    return {
        "query": query,
        "results_count": len(results),
        "results": results,
    }
