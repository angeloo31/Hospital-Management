"""
rag_service.py — قلب نظام RAG

يجمع بين:
1. Retrieval  — البحث عن أقرب chunks من ChromaDB
2. Generation — إرسالها إلى Ollama مع prompt طبي
3. Parsing    — تحويل الناتج إلى JSON منظم
"""
import time
import json
import re
from typing import Optional, List
from loguru import logger

import ollama as ollama_client

from app.core.config import settings
from app.services.embedding_service import EmbeddingService
from app.services.mongo_service import MongoService
from app.services.text_processor import TextProcessor
from app.models.schemas import (
    AnalyzeRequest,
    AnalysisResult,
    DiagnosticSuggestion,
)


# ── Prompts ───────────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """Tu es un assistant médical expert qui analyse des dossiers médicaux.
Tu travailles au Centre Hospitalo-Universitaire d'Oran, service du Pr. K. Belkharroubi.

Tes responsabilités:
1. Lire et comprendre les informations médicales du dossier
2. Produire un résumé clinique clair et précis
3. Suggérer des diagnostics différentiels basés sur les données disponibles
4. Identifier les points clés qui nécessitent attention

RÈGLES IMPORTANTES:
- Base-toi UNIQUEMENT sur les informations fournies dans le contexte
- Ne fabrique jamais de données qui ne sont pas dans le dossier
- Si une information manque, indique-le clairement
- Tes suggestions diagnostiques sont à titre indicatif, pas définitif
- Réponds toujours en JSON valide dans le format demandé
"""

ANALYSIS_PROMPT_FR = """Voici le contexte médical du dossier du patient:

{context}

---

En te basant UNIQUEMENT sur ce contexte, génère une analyse médicale complète.

Réponds UNIQUEMENT avec ce JSON valide (sans texte avant ou après):

{{
  "summary": "Résumé clinique complet en 3-5 phrases claires",
  "key_findings": [
    "Constatation clinique importante 1",
    "Constatation clinique importante 2",
    "Constatation clinique importante 3"
  ],
  "diagnostic_suggestions": [
    {{
      "condition": "Nom du diagnostic",
      "confidence": "élevé|moyen|faible",
      "reasoning": "Explication basée sur les données du dossier",
      "recommended_tests": ["Examen recommandé 1", "Examen recommandé 2"]
    }}
  ]
}}"""

ANALYSIS_PROMPT_AR = """فيما يلي السياق الطبي لملف المريض:

{context}

---

بناءً على هذا السياق فقط، أنشئ تحليلاً طبياً شاملاً.

أجب فقط بهذا الـ JSON الصالح (بدون أي نص قبله أو بعده):

{{
  "summary": "ملخص سريري شامل في 3-5 جمل واضحة",
  "key_findings": [
    "ملاحظة سريرية مهمة 1",
    "ملاحظة سريرية مهمة 2",
    "ملاحظة سريرية مهمة 3"
  ],
  "diagnostic_suggestions": [
    {{
      "condition": "اسم التشخيص",
      "confidence": "عالي|متوسط|منخفض",
      "reasoning": "تفسير مبني على بيانات الملف",
      "recommended_tests": ["فحص مقترح 1", "فحص مقترح 2"]
    }}
  ]
}}"""


class RAGService:
    """
    خدمة RAG الكاملة

    Pipeline:
    patientId → MongoDB → TextProcessor → ChromaDB → Ollama → JSON
    """

    def __init__(self):
        self.text_processor = TextProcessor()

    # ── Step 1: تحضير الدوسية وفهرستها ─────────────────────────────────────

    async def prepare_dossier(
        self,
        patient_id: str,
        hospitalization_id: Optional[str] = None,
        force_reindex: bool = False,
    ) -> dict:
        """
        يقرأ الدوسية من MongoDB ويفهرسها في ChromaDB
        يُستدعى قبل أي عملية تحليل
        """
        # 1. قراءة المريض
        patient = await MongoService.get_patient(patient_id)
        if not patient:
            raise ValueError(f"Patient not found: {patient_id}")

        # 2. قراءة الاستشفاء
        hosp = await MongoService.get_hospitalization(patient_id, hospitalization_id)
        if not hosp:
            raise ValueError(f"No hospitalization found for patient: {patient_id}")

        # 3. معالجة النص وتقسيمه
        chunks = self.text_processor.process_dossier(patient, hosp)
        if not chunks:
            raise ValueError("Could not extract text from dossier")

        # 4. فهرسة في ChromaDB
        indexed = EmbeddingService.index_chunks(chunks, force_reindex=force_reindex)

        return {
            "patient": patient,
            "hospitalization": hosp,
            "chunks_count": len(chunks),
            "newly_indexed": indexed,
            "hospitalization_id": hosp.id,
        }

    # ── Step 2: Retrieval ─────────────────────────────────────────────────────

    def retrieve_context(
        self,
        query: str,
        patient_id: str,
        hospitalization_id: str,
        top_k: int = None,
    ) -> str:
        """
        يبحث عن أقرب chunks لموضوع التحليل
        ويجمعها في نص واحد جاهز للـ prompt
        """
        results = EmbeddingService.search(
            query=query,
            patient_id=patient_id,
            hospitalization_id=hospitalization_id,
            top_k=top_k or settings.rag_top_k,
        )

        if not results:
            logger.warning(f"No chunks found for patient {patient_id}")
            return ""

        # ترتيب حسب القسم الطبي لمنطقية أفضل
        section_order = {
            "informations_generales": 0,
            "examen_clinique": 1,
            "anamnese": 2,
            "bilan_biologique": 3,
            "suivi_journalier": 4,
            "general": 5,
        }

        sorted_results = sorted(
            results,
            key=lambda x: section_order.get(x["metadata"].get("section", "general"), 5)
        )

        # دمج الـ chunks في نص واحد مع فصل واضح
        context_parts = []
        for r in sorted_results:
            section = r["metadata"].get("section", "general")
            score = r["similarity_score"]
            context_parts.append(
                f"[Section: {section} | Relevance: {score:.2f}]\n{r['text']}"
            )

        return "\n\n---\n\n".join(context_parts)

    # ── Step 3: Generation (Ollama) ───────────────────────────────────────────

    def generate_with_ollama(
        self,
        context: str,
        language: str = "fr",
    ) -> dict:
        """
        يرسل الـ context إلى Ollama ويحصل على التحليل
        يدعم العربية والفرنسية
        """
        # اختيار الـ prompt حسب اللغة
        if language == "ar":
            user_prompt = ANALYSIS_PROMPT_AR.format(context=context)
        else:
            user_prompt = ANALYSIS_PROMPT_FR.format(context=context)

        logger.info(f"Sending to Ollama ({settings.ollama_model})...")
        logger.info(f"Context length: {len(context)} chars")

        try:
            response = ollama_client.chat(
                model=settings.ollama_model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user",   "content": user_prompt},
                ],
                options={
                    "temperature": 0.3,    # منخفض للدقة الطبية
                    "top_p": 0.9,
                    "num_ctx": 4096,       # حجم السياق
                    "num_predict": 1024,   # الحد الأقصى للإجابة
                },
                stream=False,
            )

            raw_text = response["message"]["content"]
            logger.info(f"Ollama response received ({len(raw_text)} chars)")
            return self._parse_llm_response(raw_text)

        except Exception as e:
            logger.error(f"Ollama error: {e}")
            raise RuntimeError(
                f"Failed to communicate with Ollama. "
                f"Make sure Ollama is running: ollama serve\n"
                f"And the model is pulled: ollama pull {settings.ollama_model}\n"
                f"Error: {str(e)}"
            )

    def _parse_llm_response(self, raw_text: str) -> dict:
        """
        يستخرج JSON من إجابة الـ LLM
        يتعامل مع حالات الإجابة غير المنسقة
        """
        # محاولة 1: استخراج JSON مباشر
        try:
            return json.loads(raw_text.strip())
        except json.JSONDecodeError:
            pass

        # محاولة 2: البحث عن JSON بين ```json ... ```
        json_pattern = r"```(?:json)?\s*([\s\S]*?)\s*```"
        matches = re.findall(json_pattern, raw_text, re.IGNORECASE)
        for match in matches:
            try:
                return json.loads(match.strip())
            except json.JSONDecodeError:
                continue

        # محاولة 3: البحث عن أول { ... }
        brace_start = raw_text.find("{")
        brace_end   = raw_text.rfind("}")
        if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
            try:
                return json.loads(raw_text[brace_start:brace_end + 1])
            except json.JSONDecodeError:
                pass

        # Fallback: بناء رد افتراضي من النص الخام
        logger.warning("Could not parse JSON from LLM response, using fallback")
        return {
            "summary": raw_text[:500] if raw_text else "Analyse non disponible",
            "key_findings": ["Voir le texte brut de la réponse"],
            "diagnostic_suggestions": [],
        }

    # ── Main Pipeline ─────────────────────────────────────────────────────────

    async def analyze(self, request: AnalyzeRequest) -> AnalysisResult:
        """
        Pipeline RAG كامل من البداية للنهاية

        1. تحضير وفهرسة الدوسية
        2. Retrieval حسب نوع التحليل
        3. Generation بـ Ollama
        4. إرجاع النتيجة المنظمة
        """
        start_time = time.time()

        logger.info(f"Starting RAG analysis for patient: {request.patient_id}")

        # ── 1. تحضير الدوسية ──────────────────────────────────────────────────
        prep = await self.prepare_dossier(
            patient_id=request.patient_id,
            hospitalization_id=request.hospitalization_id,
        )
        patient  = prep["patient"]
        hosp     = prep["hospitalization"]
        hosp_id  = prep["hospitalization_id"]

        patient_name = (
            f"{patient.first_name or ''} {patient.last_name or ''}".strip()
            or "Patient inconnu"
        )

        # ── 2. Retrieval — اختيار الـ query حسب نوع التحليل ──────────────────
        query_map = {
            "full":        "diagnostic clinique analyses biologiques histoire maladie examen",
            "summary":     "résumé état général diagnostic motif hospitalisation",
            "diagnostics": "diagnostic différentiel symptômes analyses signes cliniques",
            "followup":    "évolution quotidienne suivi post-opératoire complications",
        }
        query = query_map.get(request.analysis_type, query_map["full"])

        context = self.retrieve_context(
            query=query,
            patient_id=request.patient_id,
            hospitalization_id=hosp_id,
        )

        if not context:
            # إذا لم يجد شيئاً في ChromaDB، نبني النص يدوياً
            logger.warning("No context from ChromaDB, building from dossier directly")
            context = self.text_processor.build_dossier_text(patient, hosp)

        # ── 3. Generation ──────────────────────────────────────────────────────
        llm_output = self.generate_with_ollama(
            context=context,
            language=request.language,
        )

        # ── 4. بناء النتيجة المنظمة ────────────────────────────────────────────
        suggestions = [
            DiagnosticSuggestion(
                condition=s.get("condition", ""),
                confidence=s.get("confidence", "faible"),
                reasoning=s.get("reasoning", ""),
                recommended_tests=s.get("recommended_tests", []),
            )
            for s in llm_output.get("diagnostic_suggestions", [])
            if s.get("condition")
        ]

        elapsed = round(time.time() - start_time, 2)
        logger.info(f"Analysis completed in {elapsed}s for patient {patient_name}")

        return AnalysisResult(
            patient_id=request.patient_id,
            hospitalization_id=hosp_id,
            patient_name=patient_name,
            summary=llm_output.get("summary", ""),
            diagnostic_suggestions=suggestions,
            key_findings=llm_output.get("key_findings", []),
            retrieved_context=context[:500] + "..." if len(context) > 500 else context,
            model_used=settings.ollama_model,
            processing_time_seconds=elapsed,
            language=request.language,
        )
