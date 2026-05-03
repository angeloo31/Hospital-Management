import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Hospitalization, User, IImagingFile, IDicomSeries, IDicomSeriesFile } from '../types';
import {
  X, Printer, Edit2, FileText,
  RotateCw, ChevronLeft, ChevronRight,
  Download, RefreshCw, Play, Pause, Film,
} from 'lucide-react';

const API_BASE = (import.meta as any).env.VITE_API_URL || 'http://localhost:5005';

// ─── CHU Oran Logo (inline so it prints) ─────────────────────────────────────
const ChuLogo = () => (
  <svg width="70" height="70" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg">
    <circle cx="70" cy="70" r="66" fill="#1a3a6b" stroke="#c8a84b" strokeWidth="4"/>
    <circle cx="70" cy="70" r="58" fill="none" stroke="#c8a84b" strokeWidth="1.5"/>
    <rect x="62" y="32" width="16" height="52" rx="3" fill="white"/>
    <rect x="42" y="52" width="56" height="16" rx="3" fill="white"/>
    <path d="M28 100 Q70 118 112 100" stroke="#c8a84b" strokeWidth="2" fill="none"/>
    <text x="70" y="128" textAnchor="middle" fontFamily="Arial" fontSize="8" fontWeight="bold" fill="#c8a84b">CHU · ORAN</text>
  </svg>
);

// ─────────────────────────────────────────────────────────────────────────────
//  INTERFACES
// ─────────────────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fdate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const ageStr = (b?: string) =>
  b ? `${new Date().getFullYear() - new Date(b).getFullYear()} ans` : '';
const v = (x?: string | number | null) =>
  x !== undefined && x !== null && String(x).trim() !== '' ? String(x) : '';

// ─────────────────────────────────────────────────────────────────────────────
//  PRINT COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────
const SH: React.FC<{ children: React.ReactNode; ul?: boolean; mt?: string }> = ({ children, ul, mt }) => (
  <div className="sh" style={{ marginTop: mt ?? '0', textDecoration: ul ? 'underline' : 'none' }}>{children}</div>
);
const F: React.FC<{ label: string; value?: string; flex?: number }> = ({ label, value, flex }) => (
  <div className="f-field" style={flex ? { flex } : {}}>
    <span className="f-label">{label} :</span>
    <span className="f-value">{v(value)}</span>
  </div>
);
const FL: React.FC<{ label: string; value?: string }> = ({ label, value }) => (
  <div className="f-row"><F label={label} value={value}/></div>
);
const FR: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="f-row">{children}</div>
);
const TextBlock: React.FC<{ text?: string; minLines?: number; indent?: boolean }> = ({ text, minLines = 4, indent }) => {
  const lines = text ? text.split('\n').map(l => l.trim()) : [];
  const total = Math.max(lines.length, minLines);
  return (
    <div className="tb-wrap">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="tb-line" style={indent ? { paddingLeft: '18pt' } : {}}>
          {lines[i] || ''}
        </div>
      ))}
    </div>
  );
};
const Bullet: React.FC<{ label: string; value?: string; minLines?: number }> = ({ label, value, minLines = 3 }) => {
  const lines = value ? value.split('\n').map(l => l.trim()) : [];
  const total = Math.max(lines.length, minLines);
  return (
    <div className="bullet-wrap">
      <div className="bullet-head">• {label} :</div>
      <div>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} className="tb-line" style={{ paddingLeft: '18pt' }}>{lines[i] || ''}</div>
        ))}
      </div>
    </div>
  );
};
const PB: React.FC<{ n: number }> = ({ n }) => (
  <div className="pb-divider screen-only">
    <span className="pb-label">— Page {n} —</span>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
//  SINGLE FILE VIEWER  (images, PDF)
//  DICOM single files get a download prompt — full DICOM decode requires WASM
// ─────────────────────────────────────────────────────────────────────────────
type Tool = 'pan' | 'zoom' | 'ww' | 'crosshair';

interface SingleViewerProps {
  file: IImagingFile;
  allFiles: IImagingFile[];
  currentIndex: number;
  modality: string;
  patientName: string;
  onClose: () => void;
  onNavigate: (i: number) => void;
}

const SingleFileViewer: React.FC<SingleViewerProps> = ({
  file, allFiles, currentIndex, modality, patientName, onClose, onNavigate,
}) => {
  const cvs  = useRef<HTMLCanvasElement>(null);
  const cont = useRef<HTMLDivElement>(null);
  const imgR = useRef<HTMLImageElement | null>(null);

  const [zoom, setZoom]   = useState(1);
  const [rot,  setRot]    = useState(0);
  const [bri,  setBri]    = useState(100);
  const [con,  setCon]    = useState(100);
  const [fH,   setFH]     = useState(false);
  const [inv,  setInv]    = useState(false);
  const [tool, setTool]   = useState<Tool>('pan');
  const [px,   setPx]     = useState(0);
  const [py,   setPy]     = useState(0);
  const [drag, setDrag]   = useState(false);
  const [ds,   setDs]     = useState({ x: 0, y: 0 });
  const [ws,   setWs]     = useState({ x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const [err,    setErr]    = useState('');

  const isDicom = /\.(dcm|dicom)$/i.test(file.originalName || '') || file.fileType === 'application/dicom';
  const isPdf   = file.fileType?.includes('pdf') || /\.pdf$/i.test(file.originalName || '');
  const isImg   = !isDicom && !isPdf;
  const fu      = `${API_BASE}/${file.filePath}`;

  useEffect(() => {
    setZoom(1); setPx(0); setPy(0); setRot(0); setBri(100); setCon(100);
    setFH(false); setInv(false); setLoaded(false); setErr('');
  }, [file.fileId]);

  const draw = useCallback(() => {
    const c = cvs.current; const im = imgR.current;
    if (!c || !im || !loaded) return;
    const cx = c.getContext('2d'); if (!cx) return;
    cx.clearRect(0, 0, c.width, c.height);
    cx.save();
    cx.translate(c.width / 2 + px, c.height / 2 + py);
    cx.rotate((rot * Math.PI) / 180);
    cx.scale(zoom * (fH ? -1 : 1), zoom);
    cx.filter = [`brightness(${bri}%)`, `contrast(${con}%)`, inv ? 'invert(1)' : ''].filter(Boolean).join(' ');
    cx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
    cx.restore();
  }, [zoom, px, py, rot, bri, con, fH, inv, loaded]);

  useEffect(() => {
    if (!isImg) return;
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload  = () => { imgR.current = im; setLoaded(true); };
    im.onerror = () => setErr('Impossible de charger l\'image');
    im.src = fu;
  }, [fu, isImg]);

  useEffect(() => {
    const el = cont.current;
    if (!el || !cvs.current) return;
    const resize = () => {
      cvs.current!.width  = el.clientWidth;
      cvs.current!.height = el.clientHeight;
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => { draw(); }, [draw]);

  const mDown = (e: React.MouseEvent) => {
    setDrag(true);
    setDs({ x: e.clientX - px, y: e.clientY - py });
    setWs({ x: e.clientX, y: e.clientY });
  };
  const mMove = (e: React.MouseEvent) => {
    if (!drag) return;
    if (tool === 'pan')  { setPx(e.clientX - ds.x); setPy(e.clientY - ds.y); }
    else if (tool === 'zoom') { setZoom(z => Math.max(0.1, Math.min(10, z - (e.clientY - ws.y) * 0.005))); setWs({ x: e.clientX, y: e.clientY }); }
    else if (tool === 'ww')   { setBri(b => Math.max(10, Math.min(400, b + (e.clientX - ws.x) * 0.5))); setCon(c => Math.max(10, Math.min(400, c - (e.clientY - ws.y) * 0.5))); setWs({ x: e.clientX, y: e.clientY }); }
  };
  const mUp   = () => setDrag(false);
  const wheel = (e: React.WheelEvent) => { e.preventDefault(); setZoom(z => Math.max(0.1, Math.min(10, z - e.deltaY * 0.001))); };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape')      onClose();
      if (e.key === 'ArrowLeft')   onNavigate(Math.max(0, currentIndex - 1));
      if (e.key === 'ArrowRight')  onNavigate(Math.min(allFiles.length - 1, currentIndex + 1));
      if (e.key === '+')           setZoom(z => Math.min(10, z + 0.25));
      if (e.key === '-')           setZoom(z => Math.max(0.1, z - 0.25));
      if (e.key === 'r')           setRot(r => (r + 90) % 360);
      if (e.key === 'i')           setInv(v => !v);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [currentIndex, allFiles.length, onNavigate, onClose]);

  const reset = () => { setZoom(1); setPx(0); setPy(0); setRot(0); setBri(100); setCon(100); setFH(false); setInv(false); };
  const cm: Record<Tool, string> = { pan: drag ? 'grabbing' : 'grab', zoom: 'ns-resize', ww: 'crosshair', crosshair: 'crosshair' };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', flexDirection: 'column', background: 'black', userSelect: 'none' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', background: '#111', borderBottom: '1px solid #222', flexShrink: 0 }}>
        <div>
          <p style={{ color: 'white', fontSize: '11px', fontWeight: 'bold', margin: 0 }}>{patientName}</p>
          <p style={{ color: '#888', fontSize: '9px', margin: 0 }}>{modality} — {file.notes || file.originalName}</p>
        </div>
        <div style={{ display: 'flex', gap: '4px', background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px', padding: '4px' }}>
          {(['pan', 'zoom', 'ww'] as Tool[]).map(id => (
            <button key={id} onClick={() => setTool(id)}
              style={{ padding: '6px 8px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: tool === id ? '#2563eb' : 'transparent', color: tool === id ? 'white' : '#888', fontSize: '10px' }}>
              {id}
            </button>
          ))}
          <button onClick={() => setRot(r => (r + 90) % 360)} style={{ padding: '6px 8px', border: 'none', background: 'transparent', color: '#888', cursor: 'pointer', borderRadius: '6px' }}>
            <RotateCw style={{ width: '13px', height: '13px' }} />
          </button>
          <button onClick={() => setFH(v => !v)} style={{ padding: '6px 8px', border: 'none', background: fH ? '#1e3a5f' : 'transparent', color: fH ? '#7bb3e8' : '#888', cursor: 'pointer', borderRadius: '6px' }}>⇆</button>
          <button onClick={() => setInv(v => !v)} style={{ padding: '6px 8px', border: 'none', background: inv ? '#555' : 'transparent', color: inv ? 'white' : '#888', cursor: 'pointer', borderRadius: '6px', fontSize: '10px', fontWeight: 'bold' }}>INV</button>
          <button onClick={reset} style={{ padding: '6px 8px', border: 'none', background: 'transparent', color: '#888', cursor: 'pointer', borderRadius: '6px' }}>
            <RefreshCw style={{ width: '13px', height: '13px' }} />
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <a href={fu} download={file.originalName} style={{ padding: '6px 8px', color: '#888', textDecoration: 'none', borderRadius: '6px' }}>
            <Download style={{ width: '15px', height: '15px' }} />
          </a>
          <button onClick={onClose} style={{ padding: '6px 8px', border: 'none', background: 'transparent', color: '#888', cursor: 'pointer', borderRadius: '6px' }}>
            <X style={{ width: '15px', height: '15px' }} />
          </button>
        </div>
      </div>

      {/* Main area */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Filmstrip */}
        {allFiles.length > 1 && (
          <div style={{ width: 68, flexShrink: 0, background: '#0a0a0a', borderRight: '1px solid #1e1e1e', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: 6 }}>
            {allFiles.map((f, i) => (
              <button key={f.fileId} onClick={() => onNavigate(i)}
                style={{ border: `2px solid ${i === currentIndex ? '#2563eb' : 'transparent'}`, borderRadius: 4, overflow: 'hidden', background: 'none', padding: 0, cursor: 'pointer', opacity: i === currentIndex ? 1 : 0.4, flexShrink: 0 }}>
                {f.fileType?.includes('image') ? (
                  <img src={`${API_BASE}/${f.filePath}`} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <div style={{ width: '100%', aspectRatio: '1', background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 8, color: '#555', fontWeight: 'bold' }}>{(f.originalName?.split('.').pop() || 'DCM').toUpperCase()}</span>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Canvas / PDF / DICOM area */}
        <div ref={cont}
          style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#080808', cursor: isImg ? cm[tool] : 'default' }}
          onMouseDown={isImg ? mDown : undefined}
          onMouseMove={isImg ? mMove : undefined}
          onMouseUp={isImg ? mUp : undefined}
          onMouseLeave={isImg ? mUp : undefined}
          onWheel={isImg ? wheel : undefined}>

          {isImg && <canvas ref={cvs} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />}
          {isImg && !loaded && !err && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 32, height: 32, border: '2px solid #2563eb', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            </div>
          )}
          {err && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <p style={{ color: 'red', fontSize: 13 }}>{err}</p>
            </div>
          )}
          {isDicom && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <div style={{ padding: '12px 16px', background: '#161b22', borderRadius: 12, border: '1px solid #30363d', textAlign: 'center', maxWidth: 320 }}>
                <p style={{ color: '#58a6ff', fontSize: 13, fontWeight: 700, margin: '0 0 6px' }}>Fichier DICOM</p>
                <p style={{ color: '#8b949e', fontSize: 11, margin: '0 0 12px', lineHeight: 1.5 }}>
                  Le rendu DICOM natif nécessite un logiciel spécialisé (OsiriX, 3D Slicer).<br/>
                  Téléchargez le fichier pour le visualiser localement.
                </p>
                <a href={fu} download={file.originalName}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#1a3a5c', color: '#7bb3e8', fontSize: 12, borderRadius: 6, textDecoration: 'none', border: '1px solid #1e3a5c' }}>
                  <Download style={{ width: 13, height: 13 }} /> Télécharger {file.originalName}
                </a>
              </div>
            </div>
          )}
          {isPdf && (
            <iframe src={`${fu}#toolbar=1`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }} />
          )}

          {/* Overlay labels */}
          {isImg && loaded && (
            <>
              <span style={{ position: 'absolute', top: 8, left: 8, fontSize: 10, color: '#444', fontFamily: 'monospace' }}>
                {patientName} · {modality} · Zoom {Math.round(zoom * 100)}%
              </span>
              <span style={{ position: 'absolute', left: 8,  top: '50%', transform: 'translateY(-50%)', color: '#2a2a2a', fontWeight: 'bold', fontSize: 14 }}>R</span>
              <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: '#2a2a2a', fontWeight: 'bold', fontSize: 14 }}>L</span>
            </>
          )}

          {/* Prev / Next arrows */}
          {allFiles.length > 1 && (
            <>
              <button onClick={() => onNavigate(Math.max(0, currentIndex - 1))} disabled={currentIndex === 0}
                style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', padding: 8, background: 'rgba(17,17,17,.8)', border: '1px solid #222', borderRadius: 4, color: '#888', cursor: 'pointer' }}>
                <ChevronLeft style={{ width: 15, height: 15 }} />
              </button>
              <button onClick={() => onNavigate(Math.min(allFiles.length - 1, currentIndex + 1))} disabled={currentIndex === allFiles.length - 1}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', padding: 8, background: 'rgba(17,17,17,.8)', border: '1px solid #222', borderRadius: 4, color: '#888', cursor: 'pointer' }}>
                <ChevronRight style={{ width: 15, height: 15 }} />
              </button>
            </>
          )}
        </div>

        {/* Controls panel */}
        <div style={{ width: 150, flexShrink: 0, background: '#0d0d0d', borderLeft: '1px solid #1e1e1e', display: 'flex', flexDirection: 'column', gap: 16, padding: 12, overflowY: 'auto' }}>
          {([
            ['Zoom',      zoom * 100, 10,  1000, (e: any) => setZoom(+e.target.value / 100)],
            ['Luminosité', bri,       10,  400,  (e: any) => setBri(+e.target.value)],
            ['Contraste',  con,       10,  400,  (e: any) => setCon(+e.target.value)],
            ['Rotation',   rot,       0,   360,  (e: any) => setRot(+e.target.value)],
          ] as [string, number, number, number, (e: any) => void][]).map(([lbl, val, min, max, cb]) => (
            <div key={lbl}>
              <p style={{ fontSize: 9, color: '#444', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 'bold', marginBottom: 4 }}>{lbl}</p>
              <input type="range" min={min} max={max} value={val} onChange={cb} style={{ width: '100%', height: 2, cursor: 'pointer', accentColor: '#2563eb' }} />
              <p style={{ fontSize: 9, color: '#555', textAlign: 'center', marginTop: 2 }}>
                {Math.round(val)}{lbl === 'Zoom' ? '%' : lbl === 'Rotation' ? '°' : ''}
              </p>
            </div>
          ))}
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button onClick={reset} style={{ width: '100%', padding: '4px 0', fontSize: 9, color: '#666', background: '#1a1a1a', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Reset</button>
            <a href={fu} download={file.originalName}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '4px 0', fontSize: 9, color: '#555', background: '#1a1a1a', borderRadius: 4, textDecoration: 'none' }}>
              <Download style={{ width: 11, height: 11 }} /> Télécharger
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
//  DICOM SERIES VIEWER
//  Cine-loop viewer for series of images (CT / MRI slices).
//  Supports: scroll wheel, arrow keys, play/pause, speed control, filmstrip.
//  Non-image files (.dcm without pre-rendered preview) show download prompt.
// ─────────────────────────────────────────────────────────────────────────────
interface SeriesViewerProps {
  series: IDicomSeries;
  patientName: string;
  onClose: () => void;
}

const DicomSeriesViewer: React.FC<SeriesViewerProps> = ({ series, patientName, onClose }) => {
  const files = series.files as IDicomSeriesFile[];
  const [idx,     setIdx]     = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fps,     setFps]     = useState(8);
  const [zoom,    setZoom]    = useState(1);
  const [rot,     setRot]     = useState(0);
  const [bri,     setBri]     = useState(100);
  const [con,     setCon]     = useState(100);
  const [inv,     setInv]     = useState(false);
  const [px,      setPx]      = useState(0);
  const [py,      setPy]      = useState(0);
  const [drag,    setDrag]    = useState(false);
  const [ds,      setDs]      = useState({ x: 0, y: 0 });

  const cvs       = useRef<HTMLCanvasElement>(null);
  const cont      = useRef<HTMLDivElement>(null);
  const filmRef   = useRef<HTMLDivElement>(null);
  const imgCache  = useRef<Map<string, HTMLImageElement>>(new Map());
  const playRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const [loadedSet, setLoadedSet] = useState<Set<number>>(new Set());

  const currentFile = files[idx];
  const isDicomFile = (f: IDicomSeriesFile) =>
    /\.(dcm|dicom)$/i.test(f.originalName || '') || f.fileType === 'application/dicom' || !f.fileType;
  const isImageFile = (f: IDicomSeriesFile) =>
    !isDicomFile(f) && (f.fileType?.startsWith('image/') || /\.(jpe?g|png|gif|webp)$/i.test(f.originalName || ''));

  // Preload images around current slice (±10)
  useEffect(() => {
    const toLoad = Array.from({ length: Math.min(files.length, 20) }, (_, i) =>
      Math.min(files.length - 1, Math.max(0, idx - 10 + i))
    );
    toLoad.forEach(i => {
      const f = files[i];
      if (!f || imgCache.current.has(f.filePath) || isDicomFile(f) || !isImageFile(f)) return;
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        imgCache.current.set(f.filePath, im);
        setLoadedSet(s => new Set(s).add(i));
      };
      im.src = `${API_BASE}/${f.filePath}`;
    });
  }, [idx, files]);

  const draw = useCallback(() => {
    const c = cvs.current; if (!c) return;
    const cx = c.getContext('2d'); if (!cx) return;
    const f = files[idx];
    if (!f || isDicomFile(f) || !isImageFile(f)) {
      cx.clearRect(0, 0, c.width, c.height);
      return;
    }
    const im = imgCache.current.get(f.filePath);
    if (!im) return;
    cx.clearRect(0, 0, c.width, c.height);
    cx.save();
    cx.translate(c.width / 2 + px, c.height / 2 + py);
    cx.rotate((rot * Math.PI) / 180);
    cx.scale(zoom, zoom);
    cx.filter = [`brightness(${bri}%)`, `contrast(${con}%)`, inv ? 'invert(1)' : ''].filter(Boolean).join(' ');
    cx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
    cx.restore();
  }, [idx, zoom, px, py, rot, bri, con, inv, loadedSet, files]);

  useEffect(() => {
    const el = cont.current; if (!el || !cvs.current) return;
    const resize = () => {
      cvs.current!.width  = el.clientWidth;
      cvs.current!.height = el.clientHeight;
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => { draw(); }, [draw]);

  // Auto-scroll filmstrip to keep current slice visible
  useEffect(() => {
    const strip = filmRef.current;
    if (!strip) return;
    const btn = strip.children[idx] as HTMLElement;
    if (btn) btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [idx]);

  // Play/pause cine loop
  useEffect(() => {
    if (playing) {
      playRef.current = setInterval(() => {
        setIdx(i => (i + 1) % files.length);
      }, 1000 / fps);
    } else {
      if (playRef.current) clearInterval(playRef.current);
    }
    return () => { if (playRef.current) clearInterval(playRef.current); };
  }, [playing, fps, files.length]);

  // Keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape')      { onClose(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')    setIdx(i => Math.max(0, i - 1));
      if (e.key === 'ArrowRight'|| e.key === 'ArrowDown')  setIdx(i => Math.min(files.length - 1, i + 1));
      if (e.key === ' ')           { e.preventDefault(); setPlaying(p => !p); }
      if (e.key === '+')           setZoom(z => Math.min(10, z + 0.25));
      if (e.key === '-')           setZoom(z => Math.max(0.1, z - 0.25));
      if (e.key === 'r')           setRot(r => (r + 90) % 360);
      if (e.key === 'i')           setInv(v => !v);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [files.length, onClose]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      setZoom(z => Math.max(0.1, Math.min(10, z - e.deltaY * 0.001)));
    } else {
      setIdx(i => e.deltaY > 0
        ? Math.min(files.length - 1, i + 1)
        : Math.max(0, i - 1));
    }
  };

  const mDown = (e: React.MouseEvent) => { setDrag(true); setDs({ x: e.clientX - px, y: e.clientY - py }); };
  const mMove = (e: React.MouseEvent) => { if (drag) { setPx(e.clientX - ds.x); setPy(e.clientY - ds.y); } };
  const mUp   = () => setDrag(false);

  const reset = () => { setZoom(1); setPx(0); setPy(0); setRot(0); setBri(100); setCon(100); setInv(false); };

  const hasDicomFiles = files.some(isDicomFile);
  const hasImageFiles = files.some(isImageFile);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', flexDirection: 'column', background: '#050505', userSelect: 'none' }}>

      {/* ── Top bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', background: '#0d1117', borderBottom: '1px solid #21262d', flexShrink: 0, gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ color: 'white', fontSize: '12px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Film style={{ width: 14, height: 14, color: '#58a6ff' }} />
            {series.seriesLabel}
          </p>
          <p style={{ color: '#8b949e', fontSize: '10px', margin: 0 }}>
            {patientName} · {series.modality} · {files.length} coupe(s) · Slice {idx + 1}/{files.length}
          </p>
        </div>

        {/* Playback controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => setIdx(i => Math.max(0, i - 1))} disabled={idx === 0}
            style={{ padding: '5px 8px', border: 'none', background: '#21262d', color: '#8b949e', borderRadius: 6, cursor: 'pointer' }}>
            <ChevronLeft style={{ width: 14, height: 14 }} />
          </button>
          <button onClick={() => setPlaying(p => !p)}
            style={{ padding: '5px 12px', border: 'none', background: playing ? '#1f6feb' : '#238636', color: 'white', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}>
            {playing ? <><Pause style={{ width: 12, height: 12 }} /> Pause</> : <><Play style={{ width: 12, height: 12 }} /> Lecture</>}
          </button>
          <button onClick={() => setIdx(i => Math.min(files.length - 1, i + 1))} disabled={idx === files.length - 1}
            style={{ padding: '5px 8px', border: 'none', background: '#21262d', color: '#8b949e', borderRadius: 6, cursor: 'pointer' }}>
            <ChevronRight style={{ width: 14, height: 14 }} />
          </button>

          {/* Slider */}
          <input type="range" min={0} max={files.length - 1} value={idx}
            onChange={e => { setPlaying(false); setIdx(+e.target.value); }}
            style={{ width: 160, accentColor: '#1f6feb', cursor: 'pointer' }} />

          {/* FPS */}
          <label style={{ color: '#8b949e', fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>FPS:</span>
            <input type="number" min={1} max={30} value={fps}
              onChange={e => setFps(Math.max(1, Math.min(30, +e.target.value)))}
              style={{ width: 40, background: '#161b22', border: '1px solid #30363d', color: 'white', borderRadius: 4, padding: '2px 4px', fontSize: 10 }} />
          </label>

          {/* Image controls */}
          <button onClick={() => setRot(r => (r + 90) % 360)} style={{ padding: '5px 8px', border: 'none', background: '#21262d', color: '#8b949e', borderRadius: 6, cursor: 'pointer' }}>
            <RotateCw style={{ width: 13, height: 13 }} />
          </button>
          <button onClick={() => setInv(v => !v)} style={{ padding: '5px 8px', border: 'none', background: inv ? '#555' : '#21262d', color: inv ? 'white' : '#8b949e', borderRadius: 6, cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>INV</button>
          <button onClick={reset} style={{ padding: '5px 8px', border: 'none', background: '#21262d', color: '#8b949e', borderRadius: 6, cursor: 'pointer' }}>
            <RefreshCw style={{ width: 13, height: 13 }} />
          </button>
        </div>

        <button onClick={onClose} style={{ padding: '6px', border: 'none', background: 'transparent', color: '#8b949e', cursor: 'pointer', borderRadius: 6 }}>
          <X style={{ width: 16, height: 16 }} />
        </button>
      </div>

      {/* ── Main content ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Filmstrip — left sidebar */}
        <div ref={filmRef}
          style={{ width: 72, flexShrink: 0, background: '#0a0a0a', borderRight: '1px solid #1e1e1e', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, padding: 4 }}>
          {files.map((f, i) => (
            <button key={f.fileId} onClick={() => { setPlaying(false); setIdx(i); }}
              title={f.originalName}
              style={{ border: `2px solid ${i === idx ? '#1f6feb' : 'transparent'}`, borderRadius: 4, overflow: 'hidden', background: '#0d0d0d', padding: 0, cursor: 'pointer', opacity: i === idx ? 1 : 0.45, flexShrink: 0, position: 'relative' }}>
              {isImageFile(f) ? (
                <img src={`${API_BASE}/${f.filePath}`} alt=""
                  style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block', background: '#111' }} />
              ) : (
                <div style={{ width: '100%', aspectRatio: '1', background: '#161b22', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                  <span style={{ fontSize: 7, color: '#58a6ff', fontWeight: 'bold' }}>{series.modality}</span>
                  <span style={{ fontSize: 7, color: '#444' }}>{i + 1}</span>
                </div>
              )}
              {/* Slice number badge */}
              <span style={{ position: 'absolute', bottom: 1, right: 2, fontSize: 7, color: 'rgba(255,255,255,.5)', fontFamily: 'monospace' }}>{i + 1}</span>
            </button>
          ))}
        </div>

        {/* Canvas area */}
        <div ref={cont}
          style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#080808', cursor: drag ? 'grabbing' : 'grab' }}
          onMouseDown={mDown} onMouseMove={mMove} onMouseUp={mUp} onMouseLeave={mUp}
          onWheel={onWheel}>

          <canvas ref={cvs} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />

          {/* Loading spinner for current slice */}
          {currentFile && isImageFile(currentFile) && !imgCache.current.has(currentFile.filePath) && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
              <div style={{ width: 32, height: 32, border: '2px solid #1f6feb', borderTopColor: 'transparent', borderRadius: '50%', animation: 'seriesSpin 0.8s linear infinite' }} />
            </div>
          )}

          {/* DICOM-only series — download prompt */}
          {currentFile && isDicomFile(currentFile) && !isImageFile(currentFile) && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <div style={{ padding: '20px 24px', background: '#0d1117', border: '1px solid #30363d', borderRadius: 12, textAlign: 'center', maxWidth: 380 }}>
                <Film style={{ width: 32, height: 32, color: '#58a6ff', margin: '0 auto 12px' }} />
                <p style={{ color: '#e6edf3', fontSize: 14, fontWeight: 700, margin: '0 0 8px' }}>Série DICOM — {files.length} fichier(s)</p>
                <p style={{ color: '#8b949e', fontSize: 12, margin: '0 0 16px', lineHeight: 1.6 }}>
                  Cette série contient des fichiers DICOM binaires.<br/>
                  Le rendu in-browser nécessite une bibliothèque WASM (Cornerstone.js).<br/>
                  <strong style={{ color: '#58a6ff' }}>Téléchargez le dossier complet</strong> pour l'ouvrir dans OsiriX, RadiAnt ou 3D Slicer.
                </p>
                <a href={`${API_BASE}/hospitalizations/${series.seriesId}/download`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#1a3a5c', color: '#58a6ff', fontSize: 12, borderRadius: 6, textDecoration: 'none', border: '1px solid #1e3a5c', marginBottom: 8 }}>
                  <Download style={{ width: 13, height: 13 }} /> Télécharger la série complète
                </a>
                <p style={{ color: '#6e7681', fontSize: 10, margin: '8px 0 0' }}>
                  Ou naviguez dans le filmstrip à gauche pour télécharger des fichiers individuels.
                </p>
              </div>
            </div>
          )}

          {/* Overlay: zoom & slice info */}
          <div style={{ position: 'absolute', top: 8, left: 8, pointerEvents: 'none' }}>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,.3)', fontFamily: 'monospace' }}>
              {series.modality} · {idx + 1}/{files.length} · Zoom {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Hint */}
          <div style={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>
            <span style={{ fontSize: 9, color: 'rgba(255,255,255,.2)', background: 'rgba(0,0,0,.4)', padding: '2px 8px', borderRadius: 20 }}>
              Molette pour changer de coupe · Ctrl+Molette pour zoomer · Espace pour lecture
            </span>
          </div>

          {/* Prev / Next */}
          <button onClick={() => setIdx(i => Math.max(0, i - 1))} disabled={idx === 0}
            style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', padding: 8, background: 'rgba(13,17,23,.85)', border: '1px solid #21262d', borderRadius: 6, color: '#8b949e', cursor: 'pointer' }}>
            <ChevronLeft style={{ width: 16, height: 16 }} />
          </button>
          <button onClick={() => setIdx(i => Math.min(files.length - 1, i + 1))} disabled={idx === files.length - 1}
            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', padding: 8, background: 'rgba(13,17,23,.85)', border: '1px solid #21262d', borderRadius: 6, color: '#8b949e', cursor: 'pointer' }}>
            <ChevronRight style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* Right panel: controls */}
        <div style={{ width: 160, flexShrink: 0, background: '#0d0d0d', borderLeft: '1px solid #1e1e1e', padding: 12, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {([
            ['Zoom',      zoom * 100, 10, 500,  (e: any) => setZoom(+e.target.value / 100)],
            ['Luminosité', bri,       10, 400,  (e: any) => setBri(+e.target.value)],
            ['Contraste',  con,       10, 400,  (e: any) => setCon(+e.target.value)],
            ['Rotation',   rot,       0,  360,  (e: any) => setRot(+e.target.value)],
          ] as [string, number, number, number, (e: any) => void][]).map(([lbl, val, min, max, cb]) => (
            <div key={lbl}>
              <p style={{ fontSize: 9, color: '#444', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 'bold', marginBottom: 4 }}>{lbl}</p>
              <input type="range" min={min} max={max} value={val} onChange={cb}
                style={{ width: '100%', height: 2, cursor: 'pointer', accentColor: '#1f6feb' }} />
              <p style={{ fontSize: 9, color: '#555', textAlign: 'center', marginTop: 2 }}>
                {Math.round(val)}{lbl === 'Zoom' ? '%' : lbl === 'Rotation' ? '°' : ''}
              </p>
            </div>
          ))}

          {/* Series info */}
          <div style={{ marginTop: 8, padding: '8px', background: '#161b22', borderRadius: 6, border: '1px solid #21262d' }}>
            <p style={{ fontSize: 9, color: '#444', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: 4 }}>Série</p>
            <p style={{ fontSize: 9, color: '#8b949e', margin: '0 0 2px' }}>{series.seriesLabel}</p>
            <p style={{ fontSize: 9, color: '#6e7681', margin: 0 }}>{series.modality} · {files.length} coupes</p>
            {series.notes && <p style={{ fontSize: 9, color: '#6e7681', marginTop: 4, fontStyle: 'italic' }}>{series.notes}</p>}
          </div>

          <button onClick={reset}
            style={{ width: '100%', padding: '5px 0', fontSize: 9, color: '#666', background: '#161b22', border: '1px solid #21262d', borderRadius: 4, cursor: 'pointer', marginTop: 'auto' }}>
            Reset vue
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
//  IMAGING THUMBNAILS (screen only)
// ─────────────────────────────────────────────────────────────────────────────
const ImagingThumb: React.FC<{
  files: IImagingFile[]; label: string; modality: string;
  onOpen: (files: IImagingFile[], idx: number, mod: string) => void;
}> = ({ files, label, modality, onOpen }) => {
  if (!files?.length) return null;
  return (
    <div className="screen-only" style={{ marginBottom: '10px' }}>
      <p style={{ fontSize: '10px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '6px' }}>
        {label} — {files.length} fichier(s)
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px' }}>
        {files.map((f, idx) => (
          <div key={f.fileId} onClick={() => onOpen(files, idx, modality)}
            style={{ border: '1px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer' }}>
            <div style={{ height: '64px', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {f.fileType?.includes('image')
                ? <img src={`${API_BASE}/${f.filePath}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <FileText style={{ width: '20px', height: '20px', color: '#555' }} />}
            </div>
            <div style={{ padding: '4px 6px', background: 'white' }}>
              <p style={{ fontSize: '9px', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{f.originalName}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
//  DICOM SERIES THUMBNAILS (screen only)
// ─────────────────────────────────────────────────────────────────────────────
const SeriesThumbs: React.FC<{
  seriesList: IDicomSeries[];
  onOpenSeries: (s: IDicomSeries) => void;
}> = ({ seriesList, onOpenSeries }) => {
  if (!seriesList?.length) return null;

  const modalityColors: Record<string, string> = {
    CT: '#1f6feb', MR: '#8b5cf6', RX: '#16a34a', US: '#d97706',
  };

  return (
    <div className="screen-only" style={{ marginBottom: '12px' }}>
      <p style={{ fontSize: '10px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Film style={{ width: 12, height: 12 }} />
        Séries DICOM ({seriesList.length})
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {seriesList.map((s) => {
          const previewFile = (s.files as IDicomSeriesFile[]).find(f =>
            f.fileType?.startsWith('image/') || /\.(jpe?g|png)$/i.test(f.originalName || '')
          );
          const color = modalityColors[s.modality] || '#6b7280';
          return (
            <div key={s.seriesId}
              onClick={() => onOpenSeries(s)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#0d1117', border: '1px solid #21262d', borderRadius: 10, cursor: 'pointer', transition: 'border-color .15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = color)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '#21262d')}>
              {/* Preview thumbnail or modality badge */}
              <div style={{ width: 52, height: 52, borderRadius: 6, overflow: 'hidden', flexShrink: 0, background: '#161b22', border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {previewFile ? (
                  <img src={`${API_BASE}/${previewFile.filePath}`} alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: 13, fontWeight: 'bold', color }}>{s.modality}</span>
                )}
              </div>
              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ color: '#e6edf3', fontSize: 13, fontWeight: 600, margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.seriesLabel}</p>
                <p style={{ color: '#8b949e', fontSize: 11, margin: '0 0 2px' }}>
                  <span style={{ color, fontWeight: 700 }}>{s.modality}</span>
                  {' · '}{s.frameCount} coupe(s)
                  {s.notes ? ` · ${s.notes}` : ''}
                </p>
                <p style={{ color: '#6e7681', fontSize: 10, margin: 0 }}>
                  Uploadé le {fdate(s.uploadedAt)}
                </p>
              </div>
              {/* Play button */}
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: color + '22', border: `1px solid ${color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Play style={{ width: 14, height: 14, color, marginLeft: 2 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const HospitalizationDetail: React.FC<Props> = ({ hospitalization: h, patientData: pd, onClose, onEdit }) => {
  // Single-file viewer state
  const [svOpen, setSvOpen]   = useState(false);
  const [svFiles, setSvFiles] = useState<IImagingFile[]>([]);
  const [svIdx,   setSvIdx]   = useState(0);
  const [svMod,   setSvMod]   = useState('');

  // Series viewer state
  const [seriesOpen,   setSeriesOpen]   = useState(false);
  const [activeSeries, setActiveSeries] = useState<IDicomSeries | null>(null);

  const openSingleViewer = (files: IImagingFile[], idx: number, mod: string) => {
    setSvFiles(files); setSvIdx(idx); setSvMod(mod); setSvOpen(true);
  };
  const openSeriesViewer = (s: IDicomSeries) => {
    setActiveSeries(s); setSeriesOpen(true);
  };

  const doc = () => {
    if (h.chirurgienTraitantNom) return h.chirurgienTraitantNom;
    if (h.chirurgienTraitantId && typeof h.chirurgienTraitantId === 'object') {
      const d = h.chirurgienTraitantId as User;
      return `Dr. ${d.firstName} ${d.lastName}`;
    }
    return '';
  };

  const ec  = (h.examenClinique  ?? {}) as Record<string, string>;
  const bio = (h.bilanBiologique ?? {}) as any;
  const fns = (bio.fns           ?? {}) as any;
  const po  = (h.protocoleOperatoire ?? {}) as any;
  const bm  = h.bilanMorphologique  ?? {};
  const seriesList: IDicomSeries[] = (bm as any).series || [];

  const morphoLines: string[] = [];
  if (bm.radiographie?.length) morphoLines.push(`Radiographie : ${bm.radiographie.length} fichier(s)`);
  if (bm.echographie?.length)  morphoLines.push(`Échographie : ${bm.echographie.length} fichier(s)`);
  if (bm.scanner?.length)      morphoLines.push(`Scanner (TDM) : ${bm.scanner.length} fichier(s)`);
  if (bm.irm?.length)          morphoLines.push(`IRM : ${bm.irm.length} fichier(s)`);
  if (seriesList.length)       morphoLines.push(`Séries DICOM : ${seriesList.length} série(s)`);

  return (
    <>
      {/* ── Single-file viewer ── */}
      {svOpen && svFiles.length > 0 && (
        <SingleFileViewer
          file={svFiles[svIdx]} allFiles={svFiles} currentIndex={svIdx}
          modality={svMod} patientName={`${pd.firstName} ${pd.lastName}`}
          onClose={() => setSvOpen(false)} onNavigate={setSvIdx}
        />
      )}

      {/* ── DICOM Series viewer ── */}
      {seriesOpen && activeSeries && (
        <DicomSeriesViewer
          series={activeSeries}
          patientName={`${pd.firstName} ${pd.lastName}`}
          onClose={() => { setSeriesOpen(false); setActiveSeries(null); }}
        />
      )}

      {/* ── Modal shell ── */}
      <div className="modal-wrap">
        <div className="modal-box">

          {/* Toolbar */}
          <div className="toolbar screen-only">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ padding: '8px', background: 'rgba(255,255,255,.1)', borderRadius: '10px' }}>
                <FileText style={{ width: '20px', height: '20px', color: 'white' }} />
              </div>
              <div>
                <p style={{ fontWeight: 'bold', fontSize: '15px', color: 'white', margin: 0 }}>Dossier d'Hospitalisation</p>
                <p style={{ fontSize: '11px', opacity: .6, color: 'white', margin: 0 }}>{pd.firstName} {pd.lastName} — {pd.dossierNumber}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => window.print()} className="btn-print">
                <Printer style={{ width: '16px', height: '16px' }} /> Imprimer le dossier
              </button>
              {onEdit && (
                <button onClick={onEdit} className="btn-edit">
                  <Edit2 style={{ width: '15px', height: '15px' }} /> Modifier
                </button>
              )}
              <button onClick={onClose} className="btn-close">
                <X style={{ width: '18px', height: '18px' }} />
              </button>
            </div>
          </div>

          {/* Scrollable document */}
          <div className="doc-scroll">

            {/* ══ PAGE 1 ══ */}
            <div className="doc-page">
              <div className="inst-header">
                <p className="inst-line1">REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE MINISTERE DE LA SANTE</p>
                <p className="inst-line1">DE LA POPULATION ET DE LA &nbsp; REFORME &nbsp; HOSPITALIERE</p>
                <div className="inst-logo-row">
                  <div style={{ flex: 1 }} />
                  <p className="inst-arabic">المركز الاستشفائي الجامعي بوهران</p>
                  <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <ChuLogo />
                  </div>
                </div>
                <p className="inst-chu">CENTRE HOSPITALO UNIVERSITAIRE D'ORAN</p>
                <p className="inst-service">SERVICE DE CHIRURGIE GENERALE ET CANCEROLOGIE EX PAVILLON 14</p>
                <p className="inst-prof">Pr. K. BELKHARROUBI</p>
              </div>
              <div className="title-box-wrap"><div className="title-box">DOSSIER MEDICAL</div></div>
              <div className="year-row">
                <div className="year-box">Année : <strong>{v(h.annee)}</strong></div>
                <div className="year-box">Dossier n : <strong style={{ fontFamily: 'monospace' }}>{v(h.dossierN ?? pd.dossierNumber)}</strong></div>
              </div>
              <div className="fields-block">
                <FR><F label="N° de billet de salle" value={h.noBilletSalle} /><F label="N° de lit" value={h.noLit} /><F label="Groupage" value={h.groupage} /><F label="Rh" value={h.rh} /></FR>
                <FR><F label="Nom" value={pd.lastName} /><F label="Prénom" value={pd.firstName} /><F label="Age" value={ageStr(pd.birthDate)} /></FR>
                <FR><F label="Adresse" value={pd.address} flex={2} /><F label="N° TEL" value={pd.phone} /></FR>
                <FL label="Profession" value={h.profession} />
                <FR><F label="Date d'entrée" value={fdate(h.dateEntree)} /><F label="Date de sortie" value={fdate(h.dateSortie)} /></FR>
                <FR><F label="Transfert" value={h.transfert} /><F label="Décès" value={h.deces} /></FR>
                <FL label="Motif d'admission" value={h.motifAdmission} />
              </div>
              <SH ul mt="12pt">DIAGNOSTIC :</SH>
              <TextBlock text={h.diagnostic} minLines={8} />
              <SH mt="10pt">Chirurgien Traitant :</SH>
              <TextBlock text={doc()} minLines={2} />
              <SH mt="18pt">Examen Clinique :</SH>
            </div>

            <PB n={2} />

            {/* ══ PAGE 2 ══ */}
            <div className="doc-page">
              <Bullet label="Etat général"                 value={ec.etatGeneral}               minLines={3} />
              <Bullet label="Appareil cardio-respiratoire" value={ec.appareilCardioRespiratoire} minLines={3} />
              <Bullet label="Appareil génito-urinaire"     value={ec.appareilGenitoUrinaire}     minLines={3} />
              <Bullet label="Systéme nerveux"              value={ec.systemeNerveux}             minLines={3} />
              <Bullet label="Appareil digestif"            value={ec.appareilDigestif}           minLines={3} />
              <SH mt="18pt">Motif d'hospitalisation :</SH>
            </div>

            <PB n={3} />

            {/* ══ PAGE 3 ══ */}
            <div className="doc-page">
              <TextBlock text={h.motifHospitalisation} minLines={3} />
              <SH mt="14pt">Histoire de la maladie :</SH>
              <TextBlock text={h.histoireMaladie} minLines={5} />
              <SH mt="14pt">Antécédents :</SH>
              <Bullet label="Médicaux"    value={h.antecedentsMedicaux}     minLines={3} />
              <Bullet label="Chirugicaux" value={h.antecedentsChirurgicaux} minLines={3} />
              <Bullet label="Allergie"    value={h.allergies}               minLines={2} />
              <SH mt="14pt">Bilan biologique :</SH>
            </div>

            <PB n={4} />

            {/* ══ PAGE 4 ══ */}
            <div className="doc-page">
              <div className="bio-grid">
                {([
                  ['GB',         fns.gb  !== undefined ? `${fns.gb} /mm³`  : ''],
                  ['HB',         fns.hb  !== undefined ? `${fns.hb} g/dL`  : ''],
                  ['HT',         fns.ht  !== undefined ? `${fns.ht} %`     : ''],
                  ['PLQ',        fns.plq !== undefined ? `${fns.plq} /mm³` : ''],
                  ['Urée',       bio.uree       !== undefined ? `${bio.uree} g/L`        : ''],
                  ['Créatinine', bio.creatinine !== undefined ? `${bio.creatinine} mg/L` : ''],
                  ['Positif',    v(bio.positif)],
                  ['Négatif',    v(bio.negatif)],
                ] as [string, string][]).map(([k, val]) => (
                  <div key={k} className="bio-row">
                    <span className="bio-key">{k} :</span>
                    <span className="bio-val">{val}</span>
                  </div>
                ))}
              </div>
              {bio.formuleLeuco && Object.values(bio.formuleLeuco).some((x: any) => x !== undefined) && (
                <div className="tb-line" style={{ marginTop: '4pt' }}>
                  {['neutrophiles','lymphocytes','monocytes','eosinophiles','basophiles'].map(k => {
                    const val = (bio.formuleLeuco as any)[k];
                    return val !== undefined
                      ? <span key={k} style={{ marginRight: '12pt', fontSize: '9pt' }}>{k.charAt(0).toUpperCase() + k.slice(1)}: {val}%</span>
                      : null;
                  })}
                </div>
              )}

              <SH mt="14pt">Bilan Morphologique :</SH>

              {/* Screen: image thumbnails + DICOM series */}
              <div className="screen-only">
                {/* Series DICOM */}
                <SeriesThumbs seriesList={seriesList} onOpenSeries={openSeriesViewer} />

                {/* Single files */}
                <ImagingThumb files={bm.radiographie || []} label="Radiographie (RX)" modality="RX" onOpen={openSingleViewer} />
                <ImagingThumb files={bm.echographie  || []} label="Échographie"       modality="US" onOpen={openSingleViewer} />
                <ImagingThumb files={bm.scanner      || []} label="Scanner (TDM)"     modality="CT" onOpen={openSingleViewer} />
                <ImagingThumb files={bm.irm          || []} label="IRM"               modality="MR" onOpen={openSingleViewer} />

                {seriesList.length === 0 && Object.values(bm).every((a: any) => !a || !a.length) && (
                  <div style={{ padding: '10px', border: '1px dashed #e5e7eb', borderRadius: '8px', textAlign: 'center', marginBottom: '8px' }}>
                    <p style={{ fontSize: '11px', color: '#9ca3af', margin: 0 }}>Aucune image enregistrée</p>
                  </div>
                )}
              </div>

              {/* Print: text summary */}
              <div className="print-only">
                <TextBlock text={morphoLines.length ? morphoLines.join('\n') : undefined} minLines={4} />
              </div>

              <SH mt="14pt">Évolution du jour :</SH>
              <div className="tb-wrap">
                {(() => {
                  const evs = [...(h.dailyFollowups ?? [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                  const total = Math.max(evs.length, 5);
                  return Array.from({ length: total }).map((_, i) => {
                    const ev = evs[i];
                    return (
                      <div key={i} className="tb-line">
                        {ev && <><strong>{fdate(ev.date)}{ev.evolution ? ` — ${ev.evolution}` : ''} : </strong>{ev.notes}</>}
                      </div>
                    );
                  });
                })()}
              </div>
              <div className="arabic-footer">
                <p>المركز الاستشفائي الجامعي بوهران</p>
                <p style={{ fontSize: '10pt', fontWeight: 'bold' }}>CENTRE HOSPITALO-UNIVERSITAIRE D'ORAN</p>
              </div>
            </div>

            <PB n={5} />

            {/* ══ PAGE 5 — Protocole Opératoire ══ */}
            <div className="doc-page">
              <div className="po-header">
                <p className="po-main">CENTRE HOSPITALO-UNIVERSITAIRE D'ORAN</p>
                <p className="po-sub">Clinique Chirurgicale « A »</p>
                <p className="po-sub">Ex. PAVILLON « 14 »</p>
                <p className="po-sub">SERVICE DU Pr. K. &nbsp; BELKHARROUBI</p>
              </div>
              <div className="po-title-wrap"><div className="po-title-box"><em>Protocole Opératoire</em></div></div>
              <div className="fields-block" style={{ marginTop: '14pt' }}>
                <FL label="Nom"                value={pd.lastName} />
                <FL label="Prénom"             value={pd.firstName} />
                <FL label="Age"                value={ageStr(pd.birthDate)} />
                <FL label="Diagnostic"         value={v(po.diagnosticOperatoire ?? h.diagnostic)} />
                <FL label="Nom de l'opérateur" value={v(po.nomOperateur ?? doc())} />
                <FL label="Aide"               value={po.aide} />
                <FL label="Anesthésistes"      value={po.anesthesistes} />
              </div>
              <TextBlock text={po.contenuProtocole} minLines={16} />
            </div>

          </div>{/* end doc-scroll */}
        </div>
      </div>

      {/* ═══════════ STYLES ═══════════ */}
      <style>{`
        @keyframes spin       { to { transform: rotate(360deg); } }
        @keyframes seriesSpin { to { transform: rotate(360deg); } }

        .doc-page * { box-sizing: border-box; }

        .modal-wrap {
          position: fixed; inset: 0; z-index: 50;
          display: flex; align-items: flex-start; justify-content: center;
          padding: 16px 24px;
          background: rgba(0,0,0,.55);
          backdrop-filter: blur(4px);
          overflow-y: auto;
        }
        .modal-box {
          background: white; border-radius: 16px;
          box-shadow: 0 24px 64px rgba(0,0,0,.35);
          width: 100%; max-width: 860px;
          margin: 8px 0; overflow: hidden;
          display: flex; flex-direction: column; max-height: 95vh;
        }
        .toolbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 20px;
          background: linear-gradient(135deg,#1e293b,#0f172a);
          flex-shrink: 0;
        }
        .btn-print {
          display: flex; align-items: center; gap: 6px;
          padding: 8px 16px; background: #2563eb; color: white;
          border: none; border-radius: 10px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;
        }
        .btn-print:hover { background: #1d4ed8; }
        .btn-edit {
          display: flex; align-items: center; gap: 6px;
          padding: 8px 14px; background: rgba(255,255,255,.1); color: white;
          border: 1px solid rgba(255,255,255,.15); border-radius: 10px;
          font-size: 13px; cursor: pointer; font-family: inherit;
        }
        .btn-close { padding: 8px; background: transparent; color: white; border: none; border-radius: 8px; cursor: pointer; }

        .doc-scroll { overflow-y: auto; background: #f1f5f9; flex: 1; padding: 20px; }
        .doc-page {
          background: white; margin: 0 auto 20px; padding: 28px 36px;
          max-width: 790px; box-shadow: 0 2px 8px rgba(0,0,0,.09);
          border-radius: 6px; font-family: Arial, sans-serif;
          font-size: 10pt; color: #111; line-height: 1.5;
        }

        .inst-header    { text-align: center; margin-bottom: 10pt; }
        .inst-line1     { font-size: 7.5pt; font-weight: bold; margin: 0; line-height: 1.4; }
        .inst-logo-row  { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 8pt 0 4pt; }
        .inst-arabic    { font-size: 18pt; font-weight: bold; text-align: center; flex: 0; white-space: nowrap; }
        .inst-chu       { font-size: 11pt; font-weight: bold; margin: 3pt 0 0; }
        .inst-service   { font-size: 10pt; font-weight: bold; margin: 2pt 0 0; }
        .inst-prof      { font-size: 11pt; font-weight: bold; text-decoration: underline; margin: 6pt 0 0; }

        .title-box-wrap { display: flex; justify-content: center; margin: 12pt 0; }
        .title-box      { border: 2px solid #333; padding: 6pt 32pt; font-size: 12pt; font-weight: bold; letter-spacing: 1px; }

        .year-row { display: flex; justify-content: space-between; margin-bottom: 10pt; gap: 8pt; }
        .year-box { border: 1.5px solid #555; padding: 4pt 10pt; font-size: 10pt; }

        .fields-block { margin-bottom: 6pt; }
        .f-row {
          display: flex; align-items: flex-end;
          border-bottom: 1px dotted #999; min-height: 19pt;
          margin-bottom: 3pt; padding-bottom: 1.5pt; gap: 0;
        }
        .f-field { display: flex; align-items: flex-end; gap: 4pt; flex: 1; padding-right: 6pt; }
        .f-label { font-weight: bold; font-size: 9.5pt; white-space: nowrap; line-height: 1; }
        .f-value { font-size: 9.5pt; flex: 1; line-height: 1; }

        .sh { font-weight: bold; font-size: 10.5pt; margin-bottom: 4pt; }
        .tb-wrap { margin-bottom: 4pt; }
        .tb-line {
          display: flex; align-items: flex-end;
          border-bottom: 1px dotted #999; min-height: 19pt;
          padding-bottom: 1.5pt; font-size: 9.5pt; line-height: 1;
        }

        .bullet-wrap { margin-bottom: 8pt; }
        .bullet-head { font-weight: bold; font-size: 10pt; margin-bottom: 2pt; }

        .bio-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20pt; margin-bottom: 4pt; }
        .bio-row  { display: flex; align-items: flex-end; border-bottom: 1px dotted #999; min-height: 17pt; padding-bottom: 1.5pt; gap: 4pt; }
        .bio-key  { font-weight: bold; font-size: 9pt; white-space: nowrap; min-width: 55pt; line-height: 1; }
        .bio-val  { font-size: 9pt; line-height: 1; }

        .arabic-footer { text-align: center; margin-top: 24pt; padding-top: 8pt; }
        .arabic-footer p:first-child { font-size: 15pt; font-weight: bold; margin: 0; }
        .arabic-footer p:last-child  { font-size: 10pt; font-weight: bold; margin: 2pt 0 0; }

        .po-header  { margin-bottom: 8pt; }
        .po-main    { font-size: 12pt; font-weight: bold; text-align: center; margin-bottom: 8pt; }
        .po-sub     { font-size: 10.5pt; font-weight: bold; margin: 2pt 0; }
        .po-title-wrap { display: flex; justify-content: center; margin: 10pt 0 8pt; }
        .po-title-box  { border: 2px dashed #555; padding: 6pt 40pt; font-size: 13pt; font-weight: bold; font-style: italic; }

        .screen-only { display: block; }
        .print-only  { display: none; }
        .pb-divider  { display: flex; align-items: center; justify-content: center; margin: 4px 0; }
        .pb-label    { font-size: 9px; font-weight: 600; color: #94a3b8; background: #f1f5f9; padding: 2px 12px; border-radius: 20px; text-transform: uppercase; letter-spacing: .06em; }

        @media print {
          .modal-wrap { position: static !important; background: none !important; backdrop-filter: none !important; padding: 0 !important; overflow: visible !important; display: block !important; inset: auto !important; }
          .modal-box  { max-height: none !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; background: white !important; display: block !important; }
          .doc-scroll { overflow: visible !important; background: white !important; padding: 0 !important; flex: none !important; }
          .doc-page   { padding: 1.4cm 1.8cm !important; margin: 0 !important; max-width: 100% !important; box-shadow: none !important; border-radius: 0 !important; background: white !important; page-break-after: always; break-after: page; }
          .doc-page:last-of-type { page-break-after: auto; break-after: auto; }
          .screen-only { display: none !important; }
          .print-only  { display: block !important; }
          .toolbar     { display: none !important; }
          .pb-divider  { display: none !important; }
          @page { size: A4 portrait; margin: 1.2cm 1.5cm; }
        }
      `}</style>
    </>
  );
};

export default HospitalizationDetail;
