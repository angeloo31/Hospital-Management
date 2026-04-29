import React, { useState, useRef, useEffect } from 'react';
import { Hospitalization, User, IImagingFile, IProtocoleOperatoire } from '../types';
import {
  X, Printer, Edit2, FileText, Heart, Brain, FlaskConical,
  Image as ImageIcon, Calendar, User as UserIcon, Bed,
  ZoomIn, ZoomOut, RotateCw, Maximize2, ChevronLeft, ChevronRight,
  Download, Layers, Scissors,
} from 'lucide-react';

const API_BASE = (import.meta as any).env.VITE_API_URL || 'http://localhost:5005';

interface Props {
  hospitalization: Hospitalization;
  patientData: {
    firstName: string; lastName: string; dossierNumber: string;
    bloodGroup?: string; gender?: string; birthDate?: string;
    phone?: string; address?: string;
  };
  onClose: () => void;
  onEdit?: () => void;
}

// ── Viewer image/PDF/DICOM ────────────────────────────────────────────────────
interface ViewerProps {
  file: IImagingFile; allFiles: IImagingFile[];
  currentIndex: number; onClose: ()=>void; onPrev: ()=>void; onNext: ()=>void;
}
const ImageViewer: React.FC<ViewerProps> = ({ file, allFiles, currentIndex, onClose, onPrev, onNext }) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const isDicom = /\.(dcm|dicom)$/i.test(file.originalName || '');
  const isPdf   = file.fileType?.includes('pdf') || /\.pdf$/i.test(file.originalName || '');
  const isImage = !isDicom && !isPdf;
  const fileUrl = `${API_BASE}/${file.filePath}`;

  useEffect(() => { setZoom(1); setRotation(0); setBrightness(100); setContrast(100); }, [file.fileId]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key==='ArrowLeft') onPrev();
      if (e.key==='ArrowRight') onNext();
      if (e.key==='Escape') onClose();
      if (e.key==='+') setZoom(z=>Math.min(z+.25,5));
      if (e.key==='-') setZoom(z=>Math.max(z-.25,.25));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onPrev, onNext, onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700 flex-shrink-0">
        <div className="text-white">
          <p className="text-xs font-bold truncate max-w-[200px]">{file.originalName}</p>
          <p className="text-[10px] text-gray-400">{currentIndex+1}/{allFiles.length}</p>
        </div>
        {isImage && (
          <div className="flex items-center gap-1 flex-wrap">
            <button onClick={()=>setZoom(z=>Math.max(z-.25,.25))} className="p-1.5 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg"><ZoomOut className="w-4 h-4"/></button>
            <span className="text-xs text-gray-400 w-12 text-center">{Math.round(zoom*100)}%</span>
            <button onClick={()=>setZoom(z=>Math.min(z+.25,5))} className="p-1.5 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg"><ZoomIn className="w-4 h-4"/></button>
            <button onClick={()=>setRotation(r=>(r+90)%360)} className="p-1.5 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg"><RotateCw className="w-4 h-4"/></button>
            <button onClick={()=>{setZoom(1);setRotation(0);setBrightness(100);setContrast(100);}} className="px-2 py-1 text-gray-300 hover:text-white text-[10px] font-bold">Reset</button>
            <span className="text-[10px] text-gray-400">Lum.</span>
            <input type="range" min={20} max={300} value={brightness} onChange={e=>setBrightness(+e.target.value)} className="w-16 accent-blue-400 h-1"/>
            <span className="text-[10px] text-gray-400">Cont.</span>
            <input type="range" min={20} max={300} value={contrast} onChange={e=>setContrast(+e.target.value)} className="w-16 accent-purple-400 h-1"/>
          </div>
        )}
        <div className="flex items-center gap-2">
          <a href={fileUrl} download={file.originalName} className="p-1.5 text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg"><Download className="w-4 h-4"/></a>
          <button onClick={onClose} className="p-1.5 text-gray-300 hover:text-white hover:bg-red-700 rounded-lg"><X className="w-4 h-4"/></button>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-black">
        {allFiles.length>1 && <>
          <button onClick={onPrev} className="absolute left-3 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 text-white rounded-xl"><ChevronLeft className="w-5 h-5"/></button>
          <button onClick={onNext} className="absolute right-3 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 text-white rounded-xl"><ChevronRight className="w-5 h-5"/></button>
        </>}
        {isImage ? (
          <img src={fileUrl} alt={file.originalName} draggable={false}
            className="max-h-full max-w-full object-contain select-none"
            style={{ transform:`scale(${zoom}) rotate(${rotation}deg)`, filter:`brightness(${brightness}%) contrast(${contrast}%)`, transition:'transform .15s ease', cursor:zoom>1?'grab':'default' }} />
        ) : isDicom ? (
          <div className="flex flex-col items-center gap-6 text-center p-8">
            <div className="w-20 h-20 bg-blue-900/30 rounded-2xl flex items-center justify-center"><Layers className="w-10 h-10 text-blue-400"/></div>
            <div><p className="text-white font-bold text-lg">Fichier DICOM</p><p className="text-gray-400 text-sm mt-1">{file.originalName}</p></div>
            <div className="flex flex-col sm:flex-row gap-3">
              <a href={fileUrl} download={file.originalName} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition">
                <Download className="w-4 h-4"/> Télécharger DICOM
              </a>
            </div>
            <p className="text-gray-500 text-xs max-w-sm">Utilisez <span className="text-blue-400">RadiAnt DICOM Viewer</span> ou <span className="text-blue-400">OsiriX</span> pour visualiser.</p>
          </div>
        ) : isPdf ? (
          <iframe src={`${fileUrl}#toolbar=1&view=FitH`} className="w-full h-full border-0" title={file.originalName}/>
        ) : (
          <div className="text-gray-400 text-center"><FileText className="w-12 h-12 mx-auto mb-3"/><a href={fileUrl} download className="mt-3 btn-primary text-sm">Télécharger</a></div>
        )}
      </div>

      {allFiles.length>1 && (
        <div className="flex gap-2 px-4 py-2 bg-gray-900 border-t border-gray-700 overflow-x-auto flex-shrink-0">
          {allFiles.map((f,idx)=>(
            <div key={f.fileId} className={`flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition ${idx===currentIndex?'border-blue-400':'border-transparent opacity-50'}`}>
              {f.fileType?.includes('image')
                ? <img src={`${API_BASE}/${f.filePath}`} className="w-full h-full object-cover" alt=""/>
                : <div className="w-full h-full bg-gray-700 flex items-center justify-center"><FileText className="w-4 h-4 text-gray-400"/></div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const fd = (d?: string) => d ? new Date(d).toLocaleDateString('fr-FR', { day:'2-digit', month:'long', year:'numeric' }) : '—';

const PrintLine: React.FC<{ label: string; value?: string|number; dotted?: boolean }> = ({ label, value, dotted=true }) => (
  <div className={`flex gap-2 text-sm ${dotted?'border-b border-dotted border-gray-300 dark:border-slate-600 pb-0.5':''} min-h-[1.5rem]`}>
    <span className="font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">{label} :</span>
    <span className="flex-1 text-gray-800 dark:text-gray-200">{value ?? ''}</span>
  </div>
);

const PageBreak = () => <div className="border-t-4 border-dashed border-gray-300 dark:border-slate-600 my-8 print:border-gray-400" />;

const PageHeader: React.FC<{ title?: string }> = ({ title }) => (
  <div className="text-center mb-6 pb-3 border-b-2 border-gray-300 dark:border-slate-600">
    <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">République Algérienne Démocratique et Populaire — Ministère de la Santé, de la Population et de la Réforme Hospitalière</p>
    <p className="text-sm font-bold text-gray-800 dark:text-gray-100 mt-1">Centre Hospitalo-Universitaire d'Oran</p>
    <p className="text-xs text-gray-500">Service de Chirurgie Générale — Ex Pavillon 14 et Cancérologie — Pr. K. BELKHARROUBI</p>
    {title && (
      <div className="mt-2 inline-block px-5 py-1 border-2 border-gray-700 dark:border-gray-400 rounded">
        <span className="text-sm font-black tracking-widest text-gray-800 dark:text-gray-100">{title}</span>
      </div>
    )}
  </div>
);

// ── Main ──────────────────────────────────────────────────────────────────────
const HospitalizationDetail: React.FC<Props> = ({ hospitalization: h, patientData, onClose, onEdit }) => {
  const [viewerFile, setViewerFile]   = useState<IImagingFile|null>(null);
  const [viewerFiles, setViewerFiles] = useState<IImagingFile[]>([]);
  const [viewerIndex, setViewerIndex] = useState(0);
  // Which section to print
  const [printTarget, setPrintTarget] = useState<'all'|'protocole'>('all');

  const openViewer = (files: IImagingFile[], i: number) => { setViewerFiles(files); setViewerIndex(i); setViewerFile(files[i]); };
  const closeViewer = () => setViewerFile(null);
  const prevFile = () => { const i=(viewerIndex-1+viewerFiles.length)%viewerFiles.length; setViewerIndex(i); setViewerFile(viewerFiles[i]); };
  const nextFile = () => { const i=(viewerIndex+1)%viewerFiles.length; setViewerIndex(i); setViewerFile(viewerFiles[i]); };

  const getDoctorName = () => {
    if (h.chirurgienTraitantNom) return h.chirurgienTraitantNom;
    if (h.chirurgienTraitantId && typeof h.chirurgienTraitantId === 'object') {
      const d = h.chirurgienTraitantId as User;
      return `Dr. ${d.firstName} ${d.lastName}`;
    }
    return '—';
  };

  const handlePrint = (target: 'all'|'protocole') => {
    setPrintTarget(target);
    setTimeout(() => window.print(), 100);
  };

  const renderImagingSection = (files: IImagingFile[], label: string) => {
    if (!files?.length) return null;
    return (
      <div className="mb-4 print:break-inside-avoid">
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">{label} ({files.length})</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {files.map((f, idx) => {
            const isDicom = /\.(dcm|dicom)$/i.test(f.originalName||'');
            const isPdf   = f.fileType?.includes('pdf') || /\.pdf$/i.test(f.originalName||'');
            return (
              <div key={f.fileId} onClick={() => openViewer(files, idx)}
                className="group relative rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm hover:shadow-md hover:border-blue-300 cursor-pointer transition-all print:cursor-default">
                {f.fileType?.includes('image') ? (
                  <div className="w-full h-24 overflow-hidden">
                    <img src={`${API_BASE}/${f.filePath}`} alt={f.originalName} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                ) : isDicom ? (
                  <div className="w-full h-24 bg-gradient-to-br from-blue-900 to-slate-900 flex flex-col items-center justify-center">
                    <Layers className="w-7 h-7 text-blue-300 mb-1"/><span className="text-[10px] text-blue-200 font-bold">DICOM</span>
                  </div>
                ) : isPdf ? (
                  <div className="w-full h-24 bg-gradient-to-br from-red-900/80 to-slate-900 flex flex-col items-center justify-center">
                    <FileText className="w-7 h-7 text-red-300 mb-1"/><span className="text-[10px] text-red-200 font-bold">PDF</span>
                  </div>
                ) : (
                  <div className="w-full h-24 bg-gray-100 dark:bg-slate-700 flex flex-col items-center justify-center">
                    <FileText className="w-7 h-7 text-gray-400 mb-1"/>
                    <span className="text-[10px] text-gray-400 font-bold">{f.originalName?.split('.').pop()?.toUpperCase()}</span>
                  </div>
                )}
                <div className="absolute inset-0 h-24 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-all print:hidden">
                  <div className="opacity-0 group-hover:opacity-100 bg-white/90 rounded-full p-2"><Maximize2 className="w-4 h-4 text-gray-800"/></div>
                </div>
                <div className="p-2">
                  <p className="text-[10px] font-medium text-gray-600 dark:text-gray-300 truncate">{f.originalName}</p>
                  {f.notes && <p className="text-[9px] text-blue-500 truncate">{f.notes}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <>
      {viewerFile && (
        <ImageViewer file={viewerFile} allFiles={viewerFiles} currentIndex={viewerIndex}
          onClose={closeViewer} onPrev={prevFile} onNext={nextFile} />
      )}

      <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-4xl my-4 overflow-hidden" style={{maxHeight:'95vh'}}>

          {/* Header (masqué à l'impression) */}
          <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-700 to-slate-900 text-white print:hidden flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-xl"><Bed className="w-5 h-5"/></div>
              <div>
                <h2 className="text-base font-bold">Dossier d'Hospitalisation</h2>
                <p className="text-xs opacity-70">{patientData.firstName} {patientData.lastName} — {patientData.dossierNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => handlePrint('all')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm transition">
                <Printer className="w-4 h-4"/> Imprimer tout
              </button>
              <button onClick={() => handlePrint('protocole')} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/80 hover:bg-amber-500 rounded-xl text-sm transition">
                <Scissors className="w-4 h-4"/> Protocole Opératoire
              </button>
              {onEdit && (
                <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-500/80 hover:bg-teal-500 rounded-xl text-sm transition">
                  <Edit2 className="w-4 h-4"/> Modifier
                </button>
              )}
              <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl"><X className="w-5 h-5"/></button>
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              CONTENU IMPRIMABLE — structure fidèle aux 5 pages du formulaire CHU
          ═══════════════════════════════════════════════════════════════════ */}
          <div className="overflow-y-auto px-8 py-6" style={{maxHeight:'calc(95vh - 80px)'}}>

            {/* ────────────────────────────────────────────────────────────────
                PAGE 1 — En-tête CHU + Infos générales + Diagnostic + Chirurgien
                Conforme image 1 du formulaire
            ──────────────────────────────────────────────────────────────── */}
            <div className={`print-section ${printTarget==='protocole'?'print:hidden':''}`}>
              <PageHeader title="DOSSIER MÉDICAL" />

              {/* Ligne Année / Dossier N° */}
              <div className="flex items-center justify-between mb-4 gap-4">
                <div className="border border-gray-400 dark:border-slate-500 px-4 py-1.5 rounded text-sm">
                  Année : <strong>{h.annee || '______'}</strong>
                </div>
                <div className="border border-gray-400 dark:border-slate-500 px-4 py-1.5 rounded text-sm">
                  Dossier n° : <strong className="font-mono text-teal-700">{h.dossierN || '______'}</strong>
                </div>
              </div>

              <div className="space-y-2 mb-5">
                <PrintLine label="N° de billet de salle" value={h.noBilletSalle} />
                <div className="flex gap-6">
                  <PrintLine label="N° de lit" value={h.noLit} />
                  <PrintLine label="Groupage" value={h.groupage} />
                  <PrintLine label="Rh" value={h.rh} />
                </div>
                <div className="flex gap-6">
                  <PrintLine label="Nom" value={patientData.lastName} />
                  <PrintLine label="Prénom" value={patientData.firstName} />
                </div>
                <PrintLine label="Adresse" value={patientData.address} />
                <PrintLine label="Profession" value={h.profession} />
                <div className="flex gap-6">
                  <PrintLine label="Date d'entrée" value={fd(h.dateEntree)} />
                  <PrintLine label="Date de sortie" value={fd(h.dateSortie)} />
                </div>
                <div className="flex gap-6">
                  <PrintLine label="Transfert" value={h.transfert} />
                  <PrintLine label="Décès" value={h.deces} />
                </div>
                <PrintLine label="Motif d'admission" value={h.motifAdmission} />
              </div>

              {/* DIAGNOSTIC — section encadrée */}
              <div className="border-l-4 border-gray-700 dark:border-gray-400 pl-4 mb-4">
                <p className="text-[10px] font-black text-gray-700 dark:text-gray-300 uppercase tracking-widest mb-2">DIAGNOSTIC :</p>
                <div className="space-y-1">
                  {(h.diagnostic || '').split('\n').map((line, i) => (
                    <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.5rem] text-sm">{line}</div>
                  ))}
                  {/* Lignes vides pour l'impression */}
                  {Array.from({length: Math.max(0, 7 - (h.diagnostic||'').split('\n').length)}).map((_,i)=>(
                    <div key={`empty-${i}`} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.5rem]"/>
                  ))}
                </div>
              </div>

              <PrintLine label="Chirurgien Traitant" value={getDoctorName()} />
            </div>

            <PageBreak />

            {/* ────────────────────────────────────────────────────────────────
                PAGE 2 — Examen clinique
                Conforme image 2
            ──────────────────────────────────────────────────────────────── */}
            <div className={`print-section ${printTarget==='protocole'?'print:hidden':''}`}>
              <div className="mb-4 pb-2 border-b-2 border-gray-300 dark:border-slate-600">
                <p className="text-sm font-black text-gray-800 dark:text-gray-100 uppercase tracking-wider">Examen clinique :</p>
              </div>

              {[
                { key:'etatGeneral',             label:'État général'                  },
                { key:'appareilCardioRespiratoire', label:'Appareil cardio-respiratoire' },
                { key:'appareilGenitoUrinaire',  label:'Appareil génito-urinaire'     },
                { key:'systemeNerveux',          label:'Système nerveux'              },
                { key:'appareilDigestif',        label:'Appareil digestif'            },
              ].map(({key,label})=>{
                const val = (h.examenClinique as any)?.[key];
                return (
                  <div key={key} className="mb-4">
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">• {label} :</p>
                    <div className="space-y-1 pl-4">
                      {val ? (
                        val.split('\n').map((l:string, i:number) => (
                          <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm">{l}</div>
                        ))
                      ) : (
                        Array.from({length:3}).map((_,i)=>(
                          <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem]"/>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <PageBreak />

            {/* ────────────────────────────────────────────────────────────────
                PAGE 3 — Motif d'hospitalisation + Histoire de la maladie + Antécédents
                Conforme image 3
            ──────────────────────────────────────────────────────────────── */}
            <div className={`print-section ${printTarget==='protocole'?'print:hidden':''}`}>
              {[
                { title:'Motif d\'hospitalisation :', value: h.motifHospitalisation, lines:3 },
                { title:'Histoire de la maladie :',   value: h.histoireMaladie,       lines:6 },
              ].map(({title, value, lines})=>(
                <div key={title} className="mb-6">
                  <p className="text-sm font-black text-gray-800 dark:text-gray-100 mb-2">{title}</p>
                  <div className="space-y-1 pl-2">
                    {(value||'').split('\n').map((l, i)=>(
                      <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm">{l}</div>
                    ))}
                    {Array.from({length:Math.max(0,lines-(value||'').split('\n').length)}).map((_,i)=>(
                      <div key={`e${i}`} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem]"/>
                    ))}
                  </div>
                </div>
              ))}

              <div className="mb-2">
                <p className="text-sm font-black text-gray-800 dark:text-gray-100 mb-3">Antécédents :</p>
                {[
                  { label:'• Médicaux :', value: h.antecedentsMedicaux,    lines:3 },
                  { label:'• Chirurgicaux :', value: h.antecedentsChirurgicaux, lines:3 },
                  { label:'• Allergie :', value: h.allergies,              lines:2 },
                ].map(({label, value, lines})=>(
                  <div key={label} className="mb-4 pl-2">
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">{label}</p>
                    <div className="space-y-1 pl-4">
                      {(value||'').split('\n').map((l,i)=>(
                        <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm">{l}</div>
                      ))}
                      {Array.from({length:Math.max(0,lines-(value||'').split('\n').length)}).map((_,i)=>(
                        <div key={`e${i}`} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem]"/>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <PageBreak />

            {/* ────────────────────────────────────────────────────────────────
                PAGE 4 — Bilan biologique + Bilan morphologique + Évolution du jour
                Conforme image 4
            ──────────────────────────────────────────────────────────────── */}
            <div className={`print-section ${printTarget==='protocole'?'print:hidden':''}`}>
              {/* Bilan Biologique */}
              <div className="mb-6">
                <p className="text-sm font-black text-gray-800 dark:text-gray-100 mb-3">— Bilan Biologique :</p>

                <div className="grid grid-cols-2 gap-x-8 gap-y-2 pl-4 mb-4">
                  {/* FNS colonne gauche */}
                  <div>
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">FNS:</p>
                    {[
                      { k:'GB',   v:h.bilanBiologique?.fns?.gb,   u:'/mm³'  },
                      { k:'HB',   v:h.bilanBiologique?.fns?.hb,   u:'g/dL'  },
                      { k:'HT',   v:h.bilanBiologique?.fns?.ht,   u:'%'     },
                      { k:'PLQ',  v:h.bilanBiologique?.fns?.plq,  u:'/mm³'  },
                    ].map(({k,v,u})=>(
                      <div key={k} className="flex gap-3 border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm mb-0.5">
                        <span className="font-semibold w-14">{k} :</span>
                        <span className="flex-1">{v!==undefined?`${v} ${u}`:''}</span>
                      </div>
                    ))}
                  </div>
                  {/* Urée / Créat colonne droite */}
                  <div>
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-2">Biochimie:</p>
                    {[
                      { k:'Urée',        v:h.bilanBiologique?.uree,       u:'g/L'  },
                      { k:'Créat.',      v:h.bilanBiologique?.creatinine, u:'mg/L' },
                      { k:'Positif',     v:h.bilanBiologique?.positif,    u:''     },
                      { k:'Négatif',     v:h.bilanBiologique?.negatif,    u:''     },
                    ].map(({k,v,u})=>(
                      <div key={k} className="flex gap-3 border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm mb-0.5">
                        <span className="font-semibold w-20">{k} :</span>
                        <span className="flex-1">{v!==undefined&&v!==''?`${v} ${u}`:''}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Formule leucocytaire */}
                {h.bilanBiologique?.formuleLeuco && (
                  <div className="pl-4 mb-3">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Formule leucocytaire:</p>
                    <div className="flex flex-wrap gap-4">
                      {[
                        ['Neutrophiles', h.bilanBiologique.formuleLeuco.neutrophiles],
                        ['Lymphocytes', h.bilanBiologique.formuleLeuco.lymphocytes],
                        ['Monocytes', h.bilanBiologique.formuleLeuco.monocytes],
                        ['Éosinophiles', h.bilanBiologique.formuleLeuco.eosinophiles],
                        ['Basophiles', h.bilanBiologique.formuleLeuco.basophiles],
                      ].filter(([,v])=>v!==undefined).map(([k,v])=>(
                        <span key={k as string} className="text-sm">{k}: <strong>{v}%</strong></span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bilan Morphologique */}
              <div className="mb-6">
                <p className="text-sm font-black text-gray-800 dark:text-gray-100 mb-3">— Bilan Morphologique :</p>
                <div className="pl-2">
                  {h.bilanMorphologique && (
                    <>
                      {renderImagingSection(h.bilanMorphologique.radiographie||[], 'Radiographie (RX)')}
                      {renderImagingSection(h.bilanMorphologique.echographie||[], 'Échographie')}
                      {renderImagingSection(h.bilanMorphologique.scanner||[], 'Scanner (TDM/CT)')}
                      {renderImagingSection(h.bilanMorphologique.irm||[], 'IRM')}
                      {Object.values(h.bilanMorphologique).every(a=>!a||(a as any[]).length===0) && (
                        <div className="text-center py-6 bg-gray-50 dark:bg-slate-800/30 rounded-xl border border-dashed border-gray-200 dark:border-slate-700">
                          <ImageIcon className="w-7 h-7 text-gray-300 mx-auto mb-1"/>
                          <p className="text-xs text-gray-400">Aucune image médicale. Ajoutez-en dans l'onglet "Page 5 — Imagerie".</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Évolution du jour */}
              <div>
                <p className="text-sm font-black text-gray-800 dark:text-gray-100 mb-3">— Évolution du jour :</p>
                <div className="space-y-3 pl-2">
                  {(!h.dailyFollowups || h.dailyFollowups.length===0) ? (
                    Array.from({length:4}).map((_,i)=>(
                      <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem]"/>
                    ))
                  ) : (
                    [...h.dailyFollowups]
                      .sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime())
                      .map((f,idx)=>(
                        <div key={f._id||idx} className="border-b border-dotted border-gray-300 dark:border-slate-600 pb-1">
                          <span className="text-xs font-bold text-gray-600">
                            {new Date(f.date).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})}
                            {f.evolution && ` — ${f.evolution}`} :
                          </span>
                          <span className="text-sm ml-2">{f.notes}</span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            <PageBreak />

            {/* ────────────────────────────────────────────────────────────────
                PAGE 5 — PROTOCOLE OPÉRATOIRE
                Conforme image 5 (CHU Oran — Clinique Chirurgicale A)
            ──────────────────────────────────────────────────────────────── */}
            <div className="print-section">
              {/* En-tête spécifique au protocole */}
              <div className="text-center mb-6 pb-3 border-b-2 border-gray-300 dark:border-slate-600">
                <p className="text-[10px] text-gray-500">المركز الاستشفائي الجامعي بوهران</p>
                <p className="text-sm font-bold text-gray-800 dark:text-gray-100">CENTRE HOSPITALO-UNIVERSITAIRE D'ORAN</p>
                <p className="text-xs text-gray-500 italic">Clinique Chirurgicale « A »</p>
                <p className="text-xs text-gray-500">Ex. PAVILLON « 14 »</p>
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">SERVICE DU Pr. K. BELKHARROUBI</p>
                <div className="mt-2 inline-block px-5 py-1 border-2 border-gray-700 dark:border-gray-400 rounded">
                  <span className="text-sm font-black tracking-widest italic text-gray-800 dark:text-gray-100">Protocole Opératoire</span>
                </div>
              </div>

              {/* Identité */}
              <div className="grid grid-cols-1 gap-2 mb-6">
                <PrintLine label="Nom" value={patientData.lastName} />
                <PrintLine label="Prénom" value={patientData.firstName} />
                <PrintLine label="Âge" value={patientData.birthDate ? `${new Date().getFullYear()-new Date(patientData.birthDate).getFullYear()} ans` : undefined} />
                <PrintLine label="Diagnostic" value={h.protocoleOperatoire?.diagnosticOperatoire || h.diagnostic} />
                <PrintLine label="Nom de l'opérateur" value={h.protocoleOperatoire?.nomOperateur || getDoctorName()} />
                <PrintLine label="Aide" value={h.protocoleOperatoire?.aide} />
                <PrintLine label="Anesthésistes" value={h.protocoleOperatoire?.anesthesistes} />
              </div>

              {/* Contenu libre */}
              <div className="space-y-1">
                {h.protocoleOperatoire?.contenuProtocole
                  ? h.protocoleOperatoire.contenuProtocole.split('\n').map((l,i)=>(
                      <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem] text-sm">{l}</div>
                    ))
                  : Array.from({length:16}).map((_,i)=>(
                      <div key={i} className="border-b border-dotted border-gray-300 dark:border-slate-600 min-h-[1.4rem]"/>
                    ))
                }
              </div>
            </div>

            {/* Pied de page */}
            <div className="mt-8 pt-4 border-t border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs text-gray-400 print:text-gray-600">
              <span>Dossier créé le : {fd(h.createdAt)}</span>
              <span>Chirurgien : {getDoctorName()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CSS d'impression */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-section, .print-section * { visibility: visible; }
          .print\\:hidden { display: none !important; }
          @page { margin: 1.5cm; }
        }
      `}</style>
    </>
  );
};

export default HospitalizationDetail;
