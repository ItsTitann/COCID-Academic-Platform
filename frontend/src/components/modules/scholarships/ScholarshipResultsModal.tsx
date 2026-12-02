import React, { useMemo, useState } from 'react';
import {
  X,
  Calendar,
  MapPin,
  Award,
  ExternalLink,
  Sparkles,
  Search,
  Building2,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  BookOpen,
  Wifi,
  Layers,
  Globe,
} from 'lucide-react';
import type {
  RecommendationResultPayload,
  ScholarshipOpportunity,
  ScholarshipProfileForm,
  StudyModality,
} from '../../../types/scholarships.types';

interface ScholarshipResultsModalProps {
  isOpen: boolean;
  results: RecommendationResultPayload | null;
  profile: ScholarshipProfileForm;
  onClose: () => void;
  onSelectDetail: (item: ScholarshipOpportunity) => void;
  onChangeModality?: (modality: StudyModality) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  BECA: 'Beca',
  POSGRADO: 'Posgrado',
  CURSO: 'Curso',
};

function getModalityBadgeInfo(item: ScholarshipOpportunity): {
  label: string;
  className: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  if (item.modality === 'ONLINE') {
    return {
      label: item.isCocid ? 'Online · En vivo + 24/7' : 'Online / Virtual',
      className: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      Icon: Wifi,
    };
  }
  if (item.modality === 'PRESENCIAL') {
    return {
      label: 'Presencial',
      className: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      Icon: Building2,
    };
  }
  return {
    label: 'Híbrido',
    className: 'bg-teal-50 text-teal-800 border-teal-200',
    Icon: Layers,
  };
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'N/D';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const ScholarshipResultsModal: React.FC<ScholarshipResultsModalProps> = ({
  isOpen,
  results,
  profile,
  onClose,
  onSelectDetail,
  onChangeModality,
}) => {
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'COCID' | 'BECA' | 'POSGRADO' | 'CURSO'>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredRecommendations = useMemo(() => {
    const list = results?.recommendations || [];
    return list.filter((item) => {
      if (sourceFilter === 'COCID' && !item.isCocid) return false;
      if (sourceFilter === 'BECA' && item.category !== 'BECA' && !item.alsoAppliesToBecas) return false;
      if (sourceFilter === 'POSGRADO' && item.category !== 'POSGRADO') return false;
      if (sourceFilter === 'CURSO' && item.category !== 'CURSO') return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const blob = `${item.title} ${item.institution} ${item.description} ${item.country} ${item.modality} ${item.rvoe || ''} ${item.studyAreas.join(' ')}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [results, sourceFilter, searchTerm]);

  if (!isOpen || !results) return null;

  const modalityHeaderLabel =
    profile.modality === 'ALL'
      ? 'Todas'
      : profile.modality === 'ONLINE'
        ? 'Online'
        : profile.modality === 'PRESENCIAL'
          ? 'Presencial'
          : 'Híbrido';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-cocid-fade-up bg-slate-50 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado Institucional COCID */}
        <div className="bg-gradient-to-r from-[#08172C] via-[#0B1F3A] to-[#16345E] text-white px-6 py-5 shrink-0 border-b border-[#D4AF37]/30">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-[#D4AF37]/50 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/assets/images/escudo cocid 26.png"
                  alt="Escudo Colegio COCID"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                    Opciones Estratégicas COCID para tu Perfil
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37] text-[#0B1F3A]">
                    <Sparkles className="w-3 h-3" />
                    Prioridad Institucional Activa
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  {results.recommendations.length} convocatorias vigentes compatibles ({results.cocidCount} del Colegio COCID) · Validado al {formatShortDate(results.serverDate)}
                  {results.expiredFilteredCount > 0 && (
                    <span className="text-emerald-300 ml-1">
                      · {results.expiredFilteredCount} convocatorias vencidas excluidas automáticamente
                    </span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar resultados"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Resumen compacto del perfil buscado + Selector rápido sincronizado de Modalidad */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-slate-100 font-medium">
                Promedio: <strong className="text-[#D4AF37]">{profile.gpa || '8.5'}</strong>
              </span>
              {profile.studyField && (
                <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-slate-100 font-medium">
                  Área: <strong className="text-teal-300">{profile.studyField}</strong>
                </span>
              )}
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-slate-100 font-medium">
                Destino: <strong>{profile.targetRegion === 'ALL' ? 'Cualquier región' : profile.targetRegion}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-300/35 text-cyan-100 font-semibold">
                Modalidad activa: <strong>{modalityHeaderLabel}</strong>
              </span>
            </div>

            {onChangeModality && (
              <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/15">
                {(
                  [
                    { id: 'ALL', label: 'Todas', Icon: Globe },
                    { id: 'ONLINE', label: 'Online', Icon: Wifi },
                    { id: 'PRESENCIAL', label: 'Presencial', Icon: Building2 },
                    { id: 'HIBRIDO', label: 'Híbrido', Icon: Layers },
                  ] as { id: StudyModality; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                ).map(({ id, label, Icon }) => {
                  const active = profile.modality === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeModality(id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all duration-200 cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-[#D4AF37] text-[#0B1F3A] shadow-sm'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Barra de Filtros Rápidos */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `Todas (${results.recommendations.length})` },
                { id: 'COCID', label: `Colegio COCID (${results.cocidCount})` },
                { id: 'BECA', label: 'Becas' },
                { id: 'POSGRADO', label: 'Posgrados' },
                { id: 'CURSO', label: 'Cursos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer ${
                  sourceFilter === tab.id
                    ? tab.id === 'COCID'
                      ? 'bg-[#D4AF37] text-[#0B1F3A] shadow-md shadow-amber-500/20'
                      : 'bg-[#0B1F3A] text-white shadow-md shadow-[#0B1F3A]/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por institución, RVOE o área..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
          </div>
        </div>

        {/* Listado de Tarjetas */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredRecommendations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 animate-cocid-fade-up">
              <SlidersHorizontal className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">
                No hay coincidencias con este filtro específico
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {profile.modality === 'PRESENCIAL' && sourceFilter === 'COCID'
                  ? 'Los 5 posgrados oficiales del Colegio COCID se imparten en modalidad Online (Sesiones en vivo + Plataforma 24/7). Cambia la modalidad a "Online" o "Todas" para visualizarlos.'
                  : 'Prueba seleccionando "Todas" o cambiando la modalidad en la barra superior.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredRecommendations.map((item, idx) => {
                const fallbackImg = item.isCocid
                  ? '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg'
                  : '/assets/scholarships/external-online-course.svg';
                const isClosingSoon = item.validityStatus === 'CLOSING_SOON';
                const modBadge = getModalityBadgeInfo(item);
                const ModIcon = modBadge.Icon;
                const pct = Math.min(100, Math.max(0, Math.round(item.matchScore)));

                return (
                  <article
                    key={item.id}
                    style={{ animationDelay: `${Math.min(idx * 65, 450)}ms` }}
                    className={`animate-cocid-fade-up group bg-white rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 ${
                      item.isCocid
                        ? 'border-2 border-[#D4AF37] shadow-md ring-1 ring-[#D4AF37]/25 hover:shadow-[0_18px_38px_-12px_rgba(212,175,55,0.45)]'
                        : 'border border-slate-200 shadow-sm hover:border-cyan-400 hover:shadow-[0_18px_38px_-12px_rgba(37,99,235,0.28)]'
                    }`}
                  >
                    {/* Barra Superior de Badges (sin tapar el cartel) */}
                    <div
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-2 border-b ${
                        item.isCocid
                          ? 'bg-gradient-to-r from-[#08172C] to-[#112A4E] border-[#D4AF37]/40'
                          : 'bg-slate-100 border-slate-200'
                      }`}
                    >
                      {item.isCocid ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#D4AF37] text-[#0B1F3A] shadow-sm">
                          <img
                            src="/assets/images/escudo cocid 26.png"
                            alt="COCID"
                            className="w-3.5 h-3.5 object-contain"
                          />
                          OFERTA OFICIAL COCID
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-700 border border-slate-200">
                          <Building2 className="w-3 h-3 text-blue-600" />
                          Institución Externa
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-sm ${
                          pct >= 85
                            ? 'bg-emerald-500 text-white'
                            : pct >= 70
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-700 text-white'
                        }`}
                      >
                        {pct}% Compatibilidad
                      </span>
                    </div>

                    {/* Barra animada de % Compatibilidad */}
                    <div className="h-1 w-full bg-slate-200 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full transition-all duration-700 ease-out ${
                          item.isCocid
                            ? 'bg-gradient-to-r from-[#D4AF37] via-amber-400 to-emerald-400'
                            : 'bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500'
                        }`}
                      />
                    </div>

                    {/* Contenedor de Cartel / Imagen (object-contain sin recortar texto ni QR) */}
                    <button
                      type="button"
                      onClick={() => onSelectDetail(item)}
                      className={`relative w-full h-60 flex items-center justify-center p-2 cursor-pointer overflow-hidden ${
                        item.isCocid ? 'bg-slate-900' : 'bg-slate-950'
                      }`}
                      title="Clic para ampliar cartel y ver tabulador"
                    >
                      <img
                        src={item.imageUrl || fallbackImg}
                        alt={item.title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = fallbackImg;
                        }}
                        className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </button>

                    {/* Franja de Categoría, Modalidad y Vigencia */}
                    <div className="px-3.5 py-2 bg-slate-50 border-y border-slate-100 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-blue-100 text-blue-800">
                          {CATEGORY_LABELS[item.category] || item.category}
                          {item.alsoAppliesToBecas && ' · Beca 50–70%'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${modBadge.className}`}
                        >
                          <ModIcon className="w-3 h-3" />
                          {modBadge.label}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isClosingSoon
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isClosingSoon ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {item.validityLabel}
                      </span>
                    </div>

                    {/* Cuerpo de Tarjeta */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 truncate">
                            {item.institution}
                          </p>
                          {item.rvoe && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                              RVOE {item.rvoe}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#0B1F3A] transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {item.description}
                        </p>
                      </div>

                      {/* Metadatos Académicos y Beneficios */}
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        {(item.duration || item.credits || item.startDateLabel) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-700">
                            <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            {item.duration && <span>{item.duration}</span>}
                            {item.credits && <span>· {item.credits} créditos</span>}
                            {item.startDateLabel && <span>· Inicio {item.startDateLabel}</span>}
                          </div>
                        )}
                        <div className="flex items-start gap-1.5 text-xs text-slate-700">
                          <Award className="w-3.5 h-3.5 text-[#D4AF37] mt-0.5 shrink-0" />
                          <span className="line-clamp-2 font-medium">{item.coverage}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {item.country}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {formatShortDate(item.deadline)}
                          </span>
                        </div>
                      </div>

                      {/* Acciones */}
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectDetail(item)}
                          className={`cocid-shimmer-btn flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                            item.isCocid
                              ? 'bg-gradient-to-r from-[#0B1F3A] to-[#1E3A8A] hover:from-[#08172C] hover:to-[#2563EB] text-white shadow-md shadow-[#0B1F3A]/20'
                              : 'bg-gradient-to-r from-[#2563EB] to-blue-700 hover:from-blue-600 hover:to-indigo-700 text-white shadow-md shadow-blue-600/20'
                          }`}
                        >
                          Ver Detalles del Programa
                        </button>
                        <a
                          href={item.applicationUrl?.trim() || (item.isCocid ? 'https://www.posgrados.cocid.edu.mx' : '#')}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Ir a convocatoria oficial: ${item.applicationUrl}`}
                          className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-600 hover:text-blue-700 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-500">
            Haz clic en cualquier cartel o en &ldquo;Ver Detalles del Programa&rdquo; para consultar requisitos, QR y tabulador oficial de becas.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
          >
            Ajustar Perfil
          </button>
        </div>
      </div>
    </div>
  );
};
