import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  Calendar,
  MapPin,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  Languages,
  Sparkles,
  ShieldCheck,
  Building2,
  BookOpen,
  ZoomIn,
  Mail,
  Phone,
  Cpu,
  Layers,
  Wifi,
} from 'lucide-react';
import type { ScholarshipOpportunity } from '../../../types/scholarships.types';

interface ScholarshipDetailModalProps {
  opportunity: ScholarshipOpportunity | null;
  onClose: () => void;
}

const LEVEL_LABELS: Record<string, string> = {
  UNDERGRADUATE: 'Licenciatura / Ingeniería',
  MASTER: 'Especialidad / Maestría (Posgrado)',
  DOCTORATE: 'Doctorado (Posgrado)',
  CONTINUING: 'Educación Continua',
  ALL: 'Todos los niveles',
};

const CATEGORY_LABELS: Record<string, string> = {
  BECA: 'Beca',
  POSGRADO: 'Posgrado',
  CURSO: 'Curso / Certificación',
};

const MODALITY_LABELS: Record<string, string> = {
  PRESENCIAL: 'Presencial',
  ONLINE: 'Online · En vivo + 24/7',
  HIBRIDO: 'Híbrido',
};

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return 'Por definir';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const ScholarshipDetailModal: React.FC<ScholarshipDetailModalProps> = ({
  opportunity,
  onClose,
}) => {
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);

  if (!opportunity) return null;

  const fallbackImg = opportunity.isCocid
    ? '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg'
    : '/assets/scholarships/external-online-course.svg';

  const isClosingSoon = opportunity.validityStatus === 'CLOSING_SOON';
  const isExpired = opportunity.validityStatus === 'EXPIRED';
  const hasCocidMeta = Boolean(
    opportunity.isCocid ||
      opportunity.rvoe ||
      opportunity.duration ||
      opportunity.credits ||
      (opportunity.scholarshipTiers && opportunity.scholarshipTiers.length > 0)
  );
  const tabuladorUrl =
    opportunity.tabuladorImageUrl ||
    (opportunity.isCocid ? '/assets/scholarships/cocid/tabulador-becas-cocid.jpeg' : null);
  const officialUrl =
    opportunity.applicationUrl?.trim() ||
    (opportunity.isCocid ? 'https://www.posgrados.cocid.edu.mx' : '#');

  return (
    <>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5"
        onClick={onClose}
      >
        <div
          className="animate-cocid-fade-up bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Encabezado Compacto Institucional */}
          <div className="bg-gradient-to-r from-[#08172C] via-[#0B1F3A] to-[#16345E] text-white px-6 py-4 flex items-start justify-between gap-4 shrink-0 border-b border-[#D4AF37]/40">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {opportunity.isCocid ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37] text-[#0B1F3A]">
                    <img
                      src="/assets/images/escudo cocid 26.png"
                      alt="Escudo COCID"
                      className="w-3.5 h-3.5 object-contain"
                    />
                    OFERTA OFICIAL COCID
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white">
                    <Building2 className="w-3.5 h-3.5 text-blue-300" />
                    Institución Externa
                  </span>
                )}

                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-600 text-white">
                  {CATEGORY_LABELS[opportunity.category] || opportunity.category}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">
                  {opportunity.modality === 'ONLINE' ? (
                    <Wifi className="w-3 h-3" />
                  ) : opportunity.modality === 'HIBRIDO' ? (
                    <Layers className="w-3 h-3" />
                  ) : (
                    <Building2 className="w-3 h-3" />
                  )}
                  {opportunity.modality === 'ONLINE'
                    ? opportunity.isCocid
                      ? 'Online · En vivo + 24/7'
                      : 'Online / Virtual'
                    : MODALITY_LABELS[opportunity.modality] || opportunity.modality}
                </span>

                {opportunity.rvoe && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 text-amber-200 border border-amber-300/40">
                    RVOE: {opportunity.rvoe}
                  </span>
                )}

                {opportunity.matchScore > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-white">
                    {Math.round(opportunity.matchScore)}% Compatibilidad
                  </span>
                )}
              </div>

              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {opportunity.institution}
              </p>
              <h2 className="text-lg sm:text-xl font-bold leading-snug">{opportunity.title}</h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalles del programa"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Contenido Scrolleable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Cartel / Imagen Completa con object-contain + Botón Ampliar */}
            <div className="bg-slate-950 rounded-2xl border border-slate-200 overflow-hidden">
              <div className="relative h-72 sm:h-96 flex items-center justify-center p-2">
                <img
                  src={opportunity.imageUrl || fallbackImg}
                  alt={opportunity.title}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = fallbackImg;
                  }}
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    setZoomedImage({
                      src: opportunity.imageUrl || fallbackImg,
                      alt: opportunity.title,
                    })
                  }
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-black text-white text-xs font-bold border border-white/20 shadow-lg cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4 text-[#D4AF37]" />
                  <span>Ampliar cartel y código QR</span>
                </button>
              </div>
            </div>

            {/* Estado de Vigencia y Fechas */}
            <div
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                isExpired
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : isClosingSoon
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    isExpired
                      ? 'bg-red-100 text-red-700'
                      : isClosingSoon
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide">
                    Estado de Convocatoria: {opportunity.validityLabel}
                    {opportunity.startDateLabel ? ` · Inicio de clases: ${opportunity.startDateLabel}` : ''}
                  </p>
                  <p className="text-xs opacity-90 mt-0.5">
                    Apertura: {formatDisplayDate(opportunity.openingDate)} · Cierre oficial:{' '}
                    <span className="font-semibold">{formatDisplayDate(opportunity.deadline)}</span>
                  </p>
                </div>
              </div>
              {!isExpired && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-white/80 border border-current/20 self-start sm:self-center">
                  <Calendar className="w-3.5 h-3.5" />
                  {opportunity.daysRemaining >= 0
                    ? `${opportunity.daysRemaining} días restantes`
                    : 'Vigente'}
                </span>
              )}
            </div>

            {/* Motivos de Compatibilidad IA */}
            {opportunity.matchReasons && opportunity.matchReasons.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  <span>Análisis de Compatibilidad con tu Perfil</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {opportunity.matchReasons.map((reason, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg font-medium ${
                        reason.includes('COCID')
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-blue-50 text-blue-800 border border-blue-200'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      {reason}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Descripción y Beneficios */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1.5 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Descripción del Programa
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{opportunity.description}</p>
              </div>

              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 mb-1 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-blue-600" />
                  Cobertura y Beneficios
                </h4>
                <p className="text-sm font-medium text-blue-950">{opportunity.coverage}</p>
              </div>
            </div>

            {/* Ficha Técnica Oficial COCID (si aplica) */}
            {hasCocidMeta && (
              <div className="rounded-2xl border border-[#D4AF37]/50 bg-amber-50/25 p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-bold text-[#0B1F3A] uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#D4AF37]" />
                    Detalles Académicos del Colegio COCID
                  </h3>
                  {opportunity.bootcampNote && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-100 text-teal-900 border border-teal-200">
                      {opportunity.bootcampNote}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {opportunity.rvoe && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Validez Oficial SEP</p>
                      <p className="font-bold text-slate-900 mt-0.5">RVOE {opportunity.rvoe}</p>
                      {opportunity.dgpCode && (
                        <p className="text-[10px] text-slate-500 mt-0.5">{opportunity.dgpCode}</p>
                      )}
                    </div>
                  )}
                  {opportunity.duration && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Duración</p>
                      <p className="font-bold text-slate-900 mt-0.5">{opportunity.duration}</p>
                    </div>
                  )}
                  {opportunity.credits && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Créditos</p>
                      <p className="font-bold text-slate-900 mt-0.5">{opportunity.credits} créditos</p>
                    </div>
                  )}
                  {opportunity.schedule && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Sesiones Online</p>
                      <p className="font-bold text-slate-900 mt-0.5">{opportunity.schedule}</p>
                    </div>
                  )}
                  {opportunity.platform && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Espacio Académico</p>
                      <p className="font-bold text-slate-900 mt-0.5">{opportunity.platform}</p>
                    </div>
                  )}
                  {opportunity.startDateLabel && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Próximo Inicio</p>
                      <p className="font-bold text-slate-900 mt-0.5">{opportunity.startDateLabel}</p>
                    </div>
                  )}
                </div>

                {/* Herramientas Tecnológicas */}
                {opportunity.tools && opportunity.tools.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-blue-600" />
                      Herramientas y Tecnologías del Programa
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {opportunity.tools.map((tool) => (
                        <span
                          key={tool}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-700"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Contacto Directo COCID */}
                {(opportunity.whatsapp || opportunity.contactEmail || opportunity.isCocid) && (
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    {opportunity.whatsapp && (
                      <a
                        href={`https://wa.me/52${opportunity.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>WhatsApp: {opportunity.whatsapp}</span>
                      </a>
                    )}
                    {opportunity.contactEmail && (
                      <a
                        href={`mailto:${opportunity.contactEmail}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold"
                      >
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        <span>{opportunity.contactEmail}</span>
                      </a>
                    )}
                    {opportunity.isCocid && (
                      <a
                        href="https://www.posgrados.cocid.edu.mx"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#0B1F3A]" />
                        <span>Portal General Posgrados COCID</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Tabulador Oficial de Becas y Costos Institucionales COCID */}
            {((opportunity.scholarshipTiers && opportunity.scholarshipTiers.length > 0) || tabuladorUrl) && (
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-[#0B1F3A] text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#D4AF37]" />
                    <div>
                      <h3 className="text-sm font-bold">
                        Tabulador Oficial de Becas y Costos Institucionales COCID
                      </h3>
                      <p className="text-[11px] text-slate-300">
                        Aplicable para Especialidad, Maestría y Doctorado (Beca 70%, 60% y 50%)
                      </p>
                    </div>
                  </div>
                  {tabuladorUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setZoomedImage({
                          src: tabuladorUrl,
                          alt: 'Tabulador Oficial de Becas Colegio COCID',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0B1F3A] text-xs font-bold cursor-pointer hover:bg-amber-300 shrink-0"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Ver imagen oficial</span>
                    </button>
                  )}
                </div>

                {opportunity.scholarshipTiers && opportunity.scholarshipTiers.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                          <th className="py-2.5 px-4 font-bold">Concepto (Especialidad / Maestría / Doctorado)</th>
                          {opportunity.scholarshipTiers.map((tier) => (
                            <th
                              key={tier.label}
                              className={`py-2.5 px-4 font-bold text-center ${
                                tier.discountPercent === 70
                                  ? 'bg-amber-100 text-amber-900'
                                  : tier.discountPercent === 60
                                    ? 'bg-blue-50 text-blue-900'
                                    : tier.discountPercent === 50
                                      ? 'bg-teal-50 text-teal-900'
                                      : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {tier.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-800">
                            Inscripción <span className="text-slate-500 font-normal">(Semestral)</span>
                          </td>
                          {opportunity.scholarshipTiers.map((tier) => (
                            <td key={tier.label} className="py-2.5 px-4 text-center font-bold text-slate-900">
                              {tier.enrollmentFee}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-800">
                            Mensualidades <span className="text-slate-500 font-normal">(24 mensualidades)</span>
                          </td>
                          {opportunity.scholarshipTiers.map((tier) => (
                            <td key={tier.label} className="py-2.5 px-4 text-center font-bold text-slate-900">
                              {tier.monthlyFee}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-800">
                            Titulación y Certificado <span className="text-slate-500 font-normal">(Un solo pago)</span>
                          </td>
                          {opportunity.scholarshipTiers.map((tier) => (
                            <td key={tier.label} className="py-2.5 px-4 text-center font-bold text-slate-900">
                              {tier.graduationFee}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {tabuladorUrl && (
                  <div className="p-4 bg-slate-50 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() =>
                        setZoomedImage({
                          src: tabuladorUrl,
                          alt: 'Tabulador Oficial de Becas Colegio COCID',
                        })
                      }
                      className="w-full rounded-xl overflow-hidden border border-slate-200 bg-white hover:ring-2 hover:ring-[#D4AF37] transition-all cursor-pointer"
                    >
                      <img
                        src={tabuladorUrl}
                        alt="Tabulador Oficial de Becas Colegio COCID"
                        className="w-full max-h-80 object-contain mx-auto"
                      />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Ficha Técnica General */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Nivel y Promedio Mínimo</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {LEVEL_LABELS[opportunity.academicLevel] || opportunity.academicLevel} · Min.{' '}
                    {opportunity.minGpa.toFixed(1)}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                <MapPin className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Ubicación y Modalidad</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {opportunity.country} ({MODALITY_LABELS[opportunity.modality] || opportunity.modality})
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-white flex items-start gap-3 sm:col-span-2">
                <Languages className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Idiomas y Áreas Afines</p>
                  <p className="text-xs text-slate-700 mt-0.5">
                    <span className="font-semibold">Idiomas:</span> {opportunity.languages.join(', ')}
                  </p>
                  {opportunity.studyAreas.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {opportunity.studyAreas.map((area) => (
                        <span
                          key={area}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Plan de Estudios Real y Perfil de Egreso */}
            {((opportunity.curriculum && opportunity.curriculum.length > 0) ||
              (opportunity.graduateProfile && opportunity.graduateProfile.length > 0) ||
              (opportunity.degreeRequirements && opportunity.degreeRequirements.length > 0) ||
              opportunity.cotutelaNote) && (
              <div className="space-y-4">
                {opportunity.cotutelaNote && (
                  <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 space-y-1">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      Doble Título Internacional · Cotutela España
                    </p>
                    <p className="text-xs leading-relaxed">{opportunity.cotutelaNote}</p>
                  </div>
                )}

                {opportunity.curriculum && opportunity.curriculum.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      Plan de Estudios Oficial por Semestre
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {opportunity.curriculum.map((sem, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2"
                        >
                          <div>
                            <p className="text-xs font-extrabold text-[#0B1F3A]">{sem.semester}</p>
                            {sem.focus && <p className="text-[11px] text-slate-500">{sem.focus}</p>}
                          </div>
                          <ul className="space-y-1">
                            {sem.subjects.map((subj, sIdx) => (
                              <li key={sIdx} className="text-xs text-slate-700 flex items-start gap-1.5">
                                <span className="text-[#D4AF37] font-bold">•</span>
                                <span>{subj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {opportunity.graduateProfile && opportunity.graduateProfile.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-teal-600" />
                      Perfil de Egreso y Campo Laboral
                    </h3>
                    <ul className="space-y-1.5">
                      {opportunity.graduateProfile.map((item, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {opportunity.degreeRequirements && opportunity.degreeRequirements.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Requisitos para Obtención de Grado y Cédula Federal
                    </h4>
                    <ul className="space-y-1">
                      {opportunity.degreeRequirements.map((req, idx) => (
                        <li key={idx} className="text-xs text-emerald-950 flex items-start gap-1.5">
                          <span className="font-bold">✓</span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Requisitos */}
            {opportunity.requirements.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                  Requisitos de Postulación
                </h3>
                <ul className="space-y-2">
                  {opportunity.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Pie con Enlace Directo Oficial */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500 truncate max-w-full sm:max-w-md">
              Página oficial del programa:{' '}
              <a
                href={officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-700 hover:underline"
              >
                {officialUrl}
              </a>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <a
                href={officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cocid-shimmer-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-blue-600 hover:to-indigo-700 text-white text-sm font-bold shadow-lg shadow-blue-600/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <span>Ir a Convocatoria Oficial</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox de Vista Previa Ampliada (sin recorte para leer cartel / QR / tabulador) */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoomedImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="Cerrar vista ampliada"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedImage.src}
            alt={zoomedImage.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[92vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </>
  );
};
