/**
 * MedicalAIAnalysis.tsx
 * Component React لتحليل الدوسية الطبية بالـ RAG
 * يتصل بـ FastAPI AI Service على المنفذ 8000
 */
import React, { useState } from 'react';
import {
  Brain, Loader2, ChevronDown, ChevronUp,
  AlertTriangle, CheckCircle, Info, Stethoscope,
  FileText, Activity, RefreshCw, Languages,
} from 'lucide-react';

const AI_BASE = 'http://localhost:8000/api/ai';

// ── Types ─────────────────────────────────────────────────────────────────────

interface DiagnosticSuggestion {
  condition: string;
  confidence: 'élevé' | 'moyen' | 'faible' | 'عالي' | 'متوسط' | 'منخفض';
  reasoning: string;
  recommended_tests: string[];
}

interface AnalysisResult {
  patient_id: string;
  hospitalization_id: string;
  patient_name: string;
  summary: string;
  diagnostic_suggestions: DiagnosticSuggestion[];
  key_findings: string[];
  retrieved_context?: string;
  model_used: string;
  processing_time_seconds: number;
  language: string;
}

interface Props {
  patientId: string;
  hospitalizationId?: string;
  patientName?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const CONFIDENCE_STYLE: Record<string, string> = {
  'élevé':    'bg-green-100 text-green-700 border-green-200',
  'moyen':    'bg-amber-100 text-amber-700 border-amber-200',
  'faible':   'bg-red-100 text-red-600 border-red-200',
  'عالي':     'bg-green-100 text-green-700 border-green-200',
  'متوسط':    'bg-amber-100 text-amber-700 border-amber-200',
  'منخفض':    'bg-red-100 text-red-600 border-red-200',
};

const CONFIDENCE_ICON: Record<string, React.ReactNode> = {
  'élevé':   <CheckCircle className="w-3 h-3" />,
  'moyen':   <Info className="w-3 h-3" />,
  'faible':  <AlertTriangle className="w-3 h-3" />,
  'عالي':    <CheckCircle className="w-3 h-3" />,
  'متوسط':   <Info className="w-3 h-3" />,
  'منخفض':   <AlertTriangle className="w-3 h-3" />,
};

// ── Component ─────────────────────────────────────────────────────────────────

const MedicalAIAnalysis: React.FC<Props> = ({
  patientId,
  hospitalizationId,
  patientName,
}) => {
  const [result,          setResult]          = useState<AnalysisResult | null>(null);
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState('');
  const [language,        setLanguage]        = useState<'fr' | 'ar'>('fr');
  const [analysisType,    setAnalysisType]    = useState<'full' | 'summary' | 'diagnostics'>('full');
  const [showContext,     setShowContext]      = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(true);

  const handleAnalyze = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch(`${AI_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id:         patientId,
          hospitalization_id: hospitalizationId || null,
          language,
          analysis_type:      analysisType,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || `Erreur ${response.status}`);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion au service IA');
    } finally {
      setLoading(false);
    }
  };

  // ── RENDER ─────────────────────────────────────────────────────────────────

  return (
    <div className="card space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl shadow-sm">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Analyse IA du Dossier
            </h3>
            <p className="text-xs text-gray-400">
              Powered by RAG + Mistral (local — données privées)
            </p>
          </div>
        </div>

        {/* Privacy badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 dark:bg-teal-900/20 border border-teal-100 dark:border-teal-800 rounded-xl">
          <div className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
          <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
            100% Local
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl border border-gray-100 dark:border-slate-700">

        {/* Langue */}
        <div className="flex items-center gap-1.5">
          <Languages className="w-4 h-4 text-gray-400" />
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as 'fr' | 'ar')}
            className="text-xs bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-violet-400 outline-none"
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>

        {/* Type d'analyse */}
        <div className="flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-gray-400" />
          <select
            value={analysisType}
            onChange={e => setAnalysisType(e.target.value as any)}
            className="text-xs bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-violet-400 outline-none"
          >
            <option value="full">Analyse complète</option>
            <option value="summary">Résumé uniquement</option>
            <option value="diagnostics">Diagnostics différentiels</option>
          </select>
        </div>

        {/* Bouton analyser */}
        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="ml-auto flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-all shadow-sm hover:shadow-md active:scale-95"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Analyse en cours...</>
          ) : (
            <><Brain className="w-4 h-4" /> Analyser le dossier</>
          )}
        </button>

        {result && (
          <button
            onClick={handleAnalyze}
            className="p-2 text-gray-400 hover:text-violet-500 transition rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700"
            title="Relancer l'analyse"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-10 gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-violet-100 border-t-violet-500 animate-spin" />
            <Brain className="w-5 h-5 text-violet-500 absolute inset-0 m-auto" />
          </div>
          <p className="text-sm text-gray-500">Lecture du dossier et analyse en cours...</p>
          <p className="text-xs text-gray-400">Cela peut prendre 15–60 secondes (CPU)</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">Erreur</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error}</p>
            <p className="text-xs text-red-400 mt-1">
              Vérifiez que Ollama est démarré: <code className="font-mono bg-red-100 px-1 rounded">ollama serve</code>
            </p>
          </div>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="space-y-4">

          {/* Meta */}
          <div className="flex items-center justify-between text-[10px] text-gray-400">
            <span>Modèle: <strong className="text-violet-500">{result.model_used}</strong></span>
            <span>Temps: <strong>{result.processing_time_seconds}s</strong></span>
            <span>Langue: <strong>{result.language === 'ar' ? 'العربية' : 'Français'}</strong></span>
          </div>

          {/* Résumé clinique */}
          <div className="p-4 bg-violet-50 dark:bg-violet-900/10 rounded-2xl border border-violet-100 dark:border-violet-800/30">
            <div className="flex items-center gap-2 mb-2">
              <Stethoscope className="w-4 h-4 text-violet-600" />
              <p className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                Résumé Clinique
              </p>
            </div>
            <p
              className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
              dir={result.language === 'ar' ? 'rtl' : 'ltr'}
            >
              {result.summary}
            </p>
          </div>

          {/* Points clés */}
          {result.key_findings.length > 0 && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                  Points Clés
                </p>
              </div>
              <ul className="space-y-1.5">
                {result.key_findings.map((finding, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300"
                    dir={result.language === 'ar' ? 'rtl' : 'ltr'}>
                    <span className="w-5 h-5 flex-shrink-0 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-full text-[10px] font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    {finding}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Diagnostics */}
          {result.diagnostic_suggestions.length > 0 && (
            <div className="rounded-2xl border border-gray-100 dark:border-slate-700 overflow-hidden">
              <button
                onClick={() => setShowDiagnostics(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-700/50 transition"
              >
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-purple-600" />
                  <p className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    Diagnostics Différentiels ({result.diagnostic_suggestions.length})
                  </p>
                </div>
                {showDiagnostics ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
              </button>

              {showDiagnostics && (
                <div className="divide-y divide-gray-50 dark:divide-slate-700">
                  {result.diagnostic_suggestions.map((diag, i) => (
                    <div key={i} className="p-4 bg-white dark:bg-slate-900">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="text-sm font-bold text-gray-900 dark:text-white"
                          dir={result.language === 'ar' ? 'rtl' : 'ltr'}>
                          {diag.condition}
                        </p>
                        <span className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border flex-shrink-0 ${CONFIDENCE_STYLE[diag.confidence] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                          {CONFIDENCE_ICON[diag.confidence]}
                          {diag.confidence}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 leading-relaxed"
                        dir={result.language === 'ar' ? 'rtl' : 'ltr'}>
                        {diag.reasoning}
                      </p>

                      {diag.recommended_tests.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {diag.recommended_tests.map((test, j) => (
                            <span key={j} className="px-2 py-0.5 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 text-[10px] font-medium rounded-lg border border-teal-100 dark:border-teal-800/30">
                              {test}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Disclaimer */}
          <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-100 dark:border-amber-800/30">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-700 dark:text-amber-400 leading-relaxed">
              <strong>Avis médical :</strong> Ces suggestions sont générées par IA à titre indicatif uniquement.
              Elles ne remplacent pas le jugement clinique du médecin traitant.
            </p>
          </div>

          {/* Context (debug) */}
          {result.retrieved_context && (
            <div>
              <button
                onClick={() => setShowContext(v => !v)}
                className="text-[10px] text-gray-400 hover:text-gray-600 flex items-center gap-1"
              >
                {showContext ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                Voir le contexte récupéré (debug)
              </button>
              {showContext && (
                <pre className="mt-2 p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl text-[10px] text-gray-500 overflow-x-auto font-mono whitespace-pre-wrap border border-gray-100 dark:border-slate-700">
                  {result.retrieved_context}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MedicalAIAnalysis;
