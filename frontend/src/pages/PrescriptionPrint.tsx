import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ordonnanceApi } from '../services/api';
import { Ordonnance, Patient, User } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Printer, ChevronLeft, Loader2, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/* ─── CHU Oran Blue ────────────────────────────────────────────────────────── */
const BLUE = '#1A5276';

const PrescriptionPrint: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const { data: ordonnance, isLoading, error } = useQuery({
        queryKey: ['ordonnance', id],
        queryFn: () => ordonnanceApi.getById(id!).then(r => r.data.ordonnance as Ordonnance),
        enabled: !!id,
    });

    useEffect(() => {
        if (ordonnance) {
            document.title = `Ordonnance_${(ordonnance.patient as Patient).lastName}_${format(new Date(ordonnance.date), 'ddMMyyyy')}`;
        }
    }, [ordonnance]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
                <Loader2 className="w-10 h-10 animate-spin mb-4" style={{ color: BLUE }} />
                <p className="text-gray-500 font-medium">{t('common.loading')}</p>
            </div>
        );
    }

    if (error || !ordonnance) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center p-6 bg-gray-50">
                <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-6">
                    <FileText className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Ordonnance introuvable</h2>
                <p className="text-gray-500 mb-8 max-w-md">L'ordonnance que vous recherchez n'existe pas.</p>
                <button onClick={() => navigate(-1)} className="btn-primary">{t('common.back')}</button>
            </div>
        );
    }

    const patient = ordonnance.patient as Patient;
    const medecin = ordonnance.medecin as User & { specialite?: string; grade?: string; numeroOrdre?: string };
    const dateStr = format(new Date(ordonnance.date), 'd MMMM yyyy', { locale: fr });

    const getAge = (dob?: string | Date) => {
        if (!dob) return '—';
        const birth = new Date(dob);
        if (isNaN(birth.getTime())) return '—';
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return `${age} ans`;
    };

    return (
        <div className="min-h-screen bg-gray-100 print:bg-white">

            {/* ── Toolbar (screen only) ── */}
            <div className="print:hidden max-w-3xl mx-auto pt-6 pb-4 px-4 flex items-center justify-between">
                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium text-sm transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                    Retour
                </button>
                <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm shadow-lg hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: BLUE }}
                >
                    <Printer className="w-4 h-4" />
                    Imprimer
                </button>
            </div>

            {/* ══════════════════════════════════════════════
                A4 PRESCRIPTION PAD — CHU d'Oran
                ══════════════════════════════════════════════ */}
            <div
                className="bg-white mx-auto shadow-2xl print:shadow-none print:m-0"
                style={{
                    width: '210mm',
                    minHeight: '297mm',
                    padding: '14mm 18mm 10mm',
                    fontFamily: "'Arial', 'Helvetica Neue', sans-serif",
                    color: '#1a1a1a',
                    position: 'relative',
                    boxSizing: 'border-box',
                }}
            >

                {/* ── TOP BLUE BORDER ── */}
                <div style={{ height: '4px', backgroundColor: BLUE, marginBottom: '10px' }} />

                {/* ── HEADER ── */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    {/* Left: Serial Number */}
                    <div style={{ minWidth: '90px' }}>
                        <p style={{ fontSize: '11px', color: BLUE, fontWeight: '700', letterSpacing: '0.04em' }}>
                            N° <span style={{ fontSize: '13px' }}>214461</span>
                        </p>
                    </div>

                    {/* Center: Hospital Name Bilingual */}
                    <div style={{ textAlign: 'center', flex: 1 }}>
                        <p style={{
                            fontFamily: "'Traditional Arabic', 'Amiri', serif",
                            fontSize: '18px',
                            fontWeight: '700',
                            color: BLUE,
                            marginBottom: '2px',
                            lineHeight: '1.4',
                            direction: 'rtl',
                        }}>
                            المركز الإستشفائي الجامعي بوهران
                        </p>
                        <p style={{ fontSize: '13px', fontWeight: '800', color: BLUE, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                            CENTRE HOSPITALO UNIVERSITAIRE D'ORAN
                        </p>
                        <p style={{ fontSize: '10px', color: BLUE, marginTop: '3px' }}>
                            Tél : 041.41.39.26 / 28 / 38
                        </p>
                    </div>

                    {/* Right: Date */}
                    <div style={{ minWidth: '90px', textAlign: 'right' }}>
                        <p style={{ fontSize: '10px', color: BLUE, fontWeight: '600' }}>Oran le :</p>
                        <p style={{ fontSize: '11px', color: '#1a1a1a', fontWeight: '600', marginTop: '2px' }}>{dateStr}</p>
                    </div>
                </div>

                {/* ── DIVIDER ── */}
                <div style={{ height: '2px', backgroundColor: BLUE, marginBottom: '14px' }} />

                {/* ── DOCTOR & PATIENT INFO FIELDS ── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 24px', marginBottom: '14px' }}>
                    <InfoField label="Nom du Médecin" value={`Dr. ${medecin.firstName} ${medecin.lastName}`} blue={BLUE} />
                    <InfoField label="Nom et Prénom" value={`${patient.lastName} ${patient.firstName}`} blue={BLUE} />
                    <InfoField label="Service" value={medecin.specialite || 'Médecine'} blue={BLUE} />
                    <InfoField label="Age" value={getAge(patient.birthDate)} blue={BLUE} />
                    <InfoField label="Visa N°" value={medecin.numeroOrdre || '—'} blue={BLUE} />
                    <InfoField label="Mlle (Matricule)" value={patient.dossierNumber} blue={BLUE} />
                </div>

                {/* ── LIGHT DIVIDER ── */}
                <div style={{ height: '1px', backgroundColor: BLUE, opacity: 0.3, marginBottom: '16px' }} />

                {/* ── Rp. HEADER ── */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                    <div style={{ flex: 1, height: '1px', backgroundColor: '#ccc' }} />
                    <span style={{ fontFamily: 'Georgia, serif', fontSize: '22px', fontStyle: 'italic', color: '#aaa' }}>Rp.</span>
                    <div style={{ flex: 1, height: '1px', backgroundColor: '#ccc' }} />
                </div>

                {/* ── MEDICATIONS ── */}
                <div style={{ minHeight: '240px', marginBottom: '20px' }}>
                    {ordonnance.medications.map((med, index) => (
                        <div key={index} style={{ marginBottom: '18px', paddingLeft: '14px', borderLeft: `3px solid ${BLUE}` }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                                <span style={{ fontSize: '13px', fontWeight: '800', color: '#1a1a1a' }}>
                                    {index + 1}. {med.name}
                                </span>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: BLUE,
                                    backgroundColor: '#EBF5FB',
                                    padding: '1px 8px',
                                    borderRadius: '4px',
                                }}>
                                    {med.dosage}
                                </span>
                            </div>
                            <p style={{ fontSize: '11.5px', color: '#444', margin: '0 0 2px' }}>
                                <span style={{ fontWeight: '600' }}>Durée :</span> {med.duration}
                            </p>
                            {med.instructions && (
                                <p style={{ fontSize: '11px', color: '#666', fontStyle: 'italic', margin: 0 }}>
                                    {med.instructions}
                                </p>
                            )}
                        </div>
                    ))}
                </div>

                {/* ── NOTES ── */}
                {ordonnance.notes && (
                    <div style={{ marginBottom: '20px', padding: '10px 14px', backgroundColor: '#f8fafc', border: `1px solid ${BLUE}20`, borderRadius: '6px' }}>
                        <p style={{ fontSize: '10px', fontWeight: '700', color: BLUE, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                            Conseils / Observations
                        </p>
                        <p style={{ fontSize: '11.5px', color: '#444', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{ordonnance.notes}</p>
                    </div>
                )}

                {/* ── SIGNATURE AREA ── */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
                    <div style={{ textAlign: 'center', minWidth: '160px' }}>
                        <p style={{ fontSize: '10px', fontWeight: '700', color: BLUE, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '40px' }}>
                            Cachet &amp; Signature
                        </p>
                        <div style={{
                            width: '160px',
                            height: '2px',
                            borderTop: `2px solid ${BLUE}`,
                            marginTop: '4px',
                        }} />
                        <p style={{ fontSize: '10px', color: '#666', marginTop: '4px' }}>Dr. {medecin.lastName}</p>
                    </div>
                </div>

                {/* ── FOOTER DIVIDER ── */}
                <div style={{ height: '2px', backgroundColor: BLUE, marginTop: 'auto' }} />

                {/* ── SLOGAN ── */}
                <div style={{ textAlign: 'center', paddingTop: '8px' }}>
                    <p style={{
                        fontSize: '10px',
                        fontWeight: '800',
                        color: BLUE,
                        textTransform: 'uppercase',
                        letterSpacing: '0.15em',
                    }}>
                        PAR LE DON DE VOTRE SANG, OFFREZ LA VIE
                    </p>
                </div>

            </div>

            {/* ── PRINT STYLES ── */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&display=swap');

                @media print {
                    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    body { background: white !important; margin: 0 !important; padding: 0 !important; }
                    .print\\:hidden { display: none !important; }
                    @page {
                        size: A4 portrait;
                        margin: 0;
                    }
                }

                @media screen {
                    .print-preview {
                        margin-bottom: 40px;
                    }
                }
            `}</style>
        </div>
    );
};

/* ── Helper: Info Field Row ──────────────────────────────────────────────── */
const InfoField: React.FC<{ label: string; value: string; blue: string }> = ({ label, value, blue }) => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', paddingBottom: '5px', borderBottom: `1px dotted ${blue}60` }}>
        <span style={{ fontSize: '11px', fontWeight: '700', color: blue, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {label} :
        </span>
        <span style={{ fontSize: '11.5px', color: '#1a1a1a', fontWeight: '500', flex: 1 }}>
            {value}
        </span>
    </div>
);

export default PrescriptionPrint;
