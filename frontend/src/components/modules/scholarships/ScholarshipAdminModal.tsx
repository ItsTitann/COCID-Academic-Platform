import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  ShieldCheck,
  Calendar,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  Image as ImageIcon,
  Save,
} from 'lucide-react';
import { scholarshipsService } from '../../../services/scholarshipsService';
import type {
  AcademicLevel,
  OpportunityCategory,
  ScholarshipCreateInput,
  ScholarshipOpportunity,
  StudyModality,
} from '../../../types/scholarships.types';

interface ScholarshipAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCatalogUpdated: () => void;
}

const IMAGE_PRESETS = [
  { label: 'MEDDATA Health Data COCID', url: '/assets/scholarships/cocid/especialidad-meddata-health-data-science.jpeg' },
  { label: 'Data Science Exp. COCID', url: '/assets/scholarships/cocid/especialidad-data-science-experimental-research.jpeg' },
  { label: 'Maestría Diseño/Datos COCID', url: '/assets/scholarships/cocid/maestria-diseno-investigacion-analisis-datos.jpeg' },
  { label: 'Maestría ML e IA COCID', url: '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg' },
  { label: 'Doctorado Inv. e IA COCID', url: '/assets/scholarships/cocid/doctorado-investigacion-ia.jpeg' },
  { label: 'Tabulador Becas COCID', url: '/assets/scholarships/cocid/tabulador-becas-cocid.jpeg' },
  { label: 'México / Investigación', url: '/assets/scholarships/external-mexico-research.svg' },
  { label: 'Europa / Internacional', url: '/assets/scholarships/external-europe.svg' },
  { label: 'Norteamérica / OEA', url: '/assets/scholarships/external-northamerica.svg' },
  { label: 'Curso Global Online', url: '/assets/scholarships/external-online-course.svg' },
];

const getDefaultForm = (): ScholarshipCreateInput => {
  const today = new Date().toISOString().slice(0, 10);
  const defaultDeadline = '2027-09-15';

  return {
    title: '',
    institution: 'Colegio COCID',
    isCocid: true,
    category: 'POSGRADO',
    academicLevel: 'MASTER',
    country: 'México',
    region: 'México',
    modality: 'ONLINE',
    minGpa: 8.0,
    studyAreas: ['Ciencia de Datos', 'Inteligencia Artificial'],
    languages: ['Español'],
    coverage: 'Beca institucional COCID del 50%, 60% o 70% según tabulador oficial',
    description: '',
    openingDate: today,
    deadline: defaultDeadline,
    requirements: ['Título o carta de pasante de licenciatura', 'Bootcamp de nivelación incluido'],
    applicationUrl: 'https://www.posgrados.cocid.edu.mx',
    imageUrl: '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg',
    isActive: true,
  };
};

export const ScholarshipAdminModal: React.FC<ScholarshipAdminModalProps> = ({
  isOpen,
  onClose,
  onCatalogUpdated,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [items, setItems] = useState<ScholarshipOpportunity[]>([]);
  const [includeExpired, setIncludeExpired] = useState<boolean>(true);
  const [serverDate, setServerDate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ScholarshipCreateInput>(getDefaultForm);
  const [areasText, setAreasText] = useState<string>('Ciencia de Datos, Inteligencia Artificial');
  const [languagesText, setLanguagesText] = useState<string>('Español');
  const [requirementsText, setRequirementsText] = useState<string>(
    'Promedio mínimo requerido\nConstancia de estudios vigente'
  );

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await scholarshipsService.getAllOpportunities(includeExpired);
      setItems(res.items || []);
      setServerDate(res.serverDate || '');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al cargar el catálogo de convocatorias.');
    } finally {
      setLoading(false);
    }
  }, [includeExpired]);

  useEffect(() => {
    if (isOpen) {
      loadCatalog();
    }
  }, [isOpen, loadCatalog]);

  const handleOpenCreate = () => {
    const base = getDefaultForm();
    setEditingId(null);
    setForm(base);
    setAreasText(base.studyAreas.join(', '));
    setLanguagesText(base.languages.join(', '));
    setRequirementsText(base.requirements.join('\n'));
    setErrorMsg(null);
    setSuccessMsg(null);
    setViewMode('form');
  };

  const handleOpenEdit = (item: ScholarshipOpportunity) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      institution: item.institution,
      isCocid: item.isCocid,
      category: item.category,
      academicLevel: item.academicLevel,
      country: item.country,
      region: item.region,
      modality: item.modality,
      minGpa: item.minGpa,
      studyAreas: item.studyAreas,
      languages: item.languages,
      coverage: item.coverage,
      description: item.description,
      openingDate: item.openingDate,
      deadline: item.deadline,
      requirements: item.requirements,
      applicationUrl: item.applicationUrl,
      imageUrl: item.imageUrl,
      isActive: item.isActive,
    });
    setAreasText(item.studyAreas.join(', '));
    setLanguagesText(item.languages.join(', '));
    setRequirementsText(item.requirements.join('\n'));
    setErrorMsg(null);
    setSuccessMsg(null);
    setViewMode('form');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.title.trim() || !form.institution.trim() || !form.coverage.trim() || !form.description.trim()) {
      setErrorMsg('Completa título, institución, beneficios y descripción de la convocatoria.');
      return;
    }
    if (form.deadline < form.openingDate) {
      setErrorMsg('La fecha de cierre (deadline) debe ser posterior o igual a la fecha de apertura.');
      return;
    }
    if (!form.applicationUrl.trim().startsWith('http')) {
      setErrorMsg('La URL oficial debe iniciar con https:// o http://.');
      return;
    }

    const payload: ScholarshipCreateInput = {
      ...form,
      studyAreas: areasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      languages: languagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: requirementsText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (editingId) {
        await scholarshipsService.updateOpportunity(editingId, payload);
        setSuccessMsg('Convocatoria actualizada correctamente y sincronizada con el motor IA.');
      } else {
        await scholarshipsService.createOpportunity(payload);
        setSuccessMsg('Nueva convocatoria publicada e integrada automáticamente al buscador.');
      }
      await loadCatalog();
      onCatalogUpdated();
      setViewMode('list');
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo guardar la convocatoria.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ScholarshipOpportunity) => {
    if (!window.confirm(`¿Eliminar la convocatoria "${item.title}" del catálogo?`)) return;
    setErrorMsg(null);
    try {
      await scholarshipsService.deleteOpportunity(item.id);
      setSuccessMsg(`Convocatoria "${item.title}" eliminada.`);
      await loadCatalog();
      onCatalogUpdated();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al eliminar convocatoria.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Admin */}
        <div className="bg-[#0B1F3A] text-white px-6 py-4 flex items-center justify-between shrink-0 border-b border-[#D4AF37]/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Administración de Convocatorias (Becas, Posgrados y Cursos)</h2>
              <p className="text-xs text-slate-300">
                Catálogo dinámico persistente · Fecha de servidor: {serverDate || 'Hoy'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navegación */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Catálogo Completo ({items.length})
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'form' && !editingId
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <Plus className="w-4 h-4" />
              Registrar Nueva Convocatoria
            </button>
          </div>

          {viewMode === 'list' && (
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeExpired}
                  onChange={(e) => setIncludeExpired(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Mostrar vencidas e inactivas
              </label>
              <button
                type="button"
                onClick={loadCatalog}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                title="Recargar catálogo"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>

        {/* Mensajes */}
        {(errorMsg || successMsg) && (
          <div className="px-6 pt-3 shrink-0">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Contenido Principal */}
        <div className="flex-1 overflow-y-auto p-6">
          {viewMode === 'list' ? (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    item.validityStatus === 'EXPIRED'
                      ? 'bg-red-50/40 border-red-200 opacity-85'
                      : item.isCocid
                        ? 'bg-amber-50/30 border-[#D4AF37]/60'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg';
                      }}
                      className="w-16 h-20 rounded-lg object-contain bg-slate-900 border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {item.isCocid ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AF37] text-[#0B1F3A]">
                            OFERTA OFICIAL COCID
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                            Externa
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          {item.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.validityStatus === 'EXPIRED'
                              ? 'bg-red-100 text-red-700'
                              : item.validityStatus === 'CLOSING_SOON'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {item.validityLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 truncate">{item.title}</h3>
                      <p className="text-xs text-slate-500">
                        {item.institution} · {item.country} ({item.modality}) · Apertura {item.openingDate} → Cierre {item.deadline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <a
                      href={item.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                      title="Abrir URL oficial"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="p-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                      title="Editar convocatoria"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                      title="Eliminar convocatoria"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Switch Oferta COCID */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-[#D4AF37]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0B1F3A]">
                    ¿Pertenece al Colegio COCID (Oferta Oficial)?
                  </p>
                  <p className="text-xs text-slate-600">
                    Las convocatorias marcadas recibirán prioridad automática y la insignia &ldquo;OFERTA OFICIAL COCID&rdquo; en las búsquedas.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-amber-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={form.isCocid}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((prev) => ({
                        ...prev,
                        isCocid: checked,
                        institution: checked ? 'Colegio COCID' : prev.institution === 'Colegio COCID' ? '' : prev.institution,
                        imageUrl: checked
                          ? '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg'
                          : '/assets/scholarships/external-online-course.svg',
                      }));
                    }}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span className="text-xs font-bold text-[#0B1F3A]">Prioridad Colegio COCID</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Título del Programa / Beca / Curso *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ej. Beca de Posgrado en Ciencia de Datos COCID 2027"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Institución Convocante *</label>
                  <input
                    type="text"
                    required
                    value={form.institution}
                    onChange={(e) => setForm({ ...form, institution: e.target.value })}
                    placeholder="Colegio COCID, SECIHTI, Fundación Carolina..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Categoría *</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value as OpportunityCategory })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="BECA">Beca</option>
                      <option value="POSGRADO">Posgrado</option>
                      <option value="CURSO">Curso / Diplomado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Modalidad *</label>
                    <select
                      value={form.modality}
                      onChange={(e) => setForm({ ...form, modality: e.target.value as Exclude<StudyModality, 'ALL'> })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="PRESENCIAL">Presencial</option>
                      <option value="ONLINE">Online / Virtual</option>
                      <option value="HIBRIDO">Híbrido</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nivel Académico</label>
                    <select
                      value={form.academicLevel}
                      onChange={(e) => setForm({ ...form, academicLevel: e.target.value as AcademicLevel })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="ALL">Todos los niveles</option>
                      <option value="UNDERGRADUATE">Licenciatura / Ingeniería</option>
                      <option value="MASTER">Maestría / Especialidad</option>
                      <option value="DOCTORATE">Doctorado</option>
                      <option value="CONTINUING">Educación Continua</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Promedio Mínimo (0–10)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      value={form.minGpa}
                      onChange={(e) => setForm({ ...form, minGpa: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">País</label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      placeholder="México, España, Global..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Región</label>
                    <select
                      value={form.region}
                      onChange={(e) => setForm({ ...form, region: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="México">México</option>
                      <option value="Norteamérica">Norteamérica</option>
                      <option value="Europa">Europa</option>
                      <option value="Latinoamérica">Latinoamérica</option>
                      <option value="Global">Global</option>
                    </select>
                  </div>
                </div>

                {/* Fechas de Vigencia */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    Fecha de Apertura *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.openingDate}
                    onChange={(e) => setForm({ ...form, openingDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    Fecha de Cierre (Deadline) *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cobertura / Beneficios *</label>
                  <input
                    type="text"
                    required
                    value={form.coverage}
                    onChange={(e) => setForm({ ...form, coverage: e.target.value })}
                    placeholder="Ej. Beca del 100% en colegiatura + apoyo de manutención"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Descripción Completa *</label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe el objetivo de la beca, posgrado o curso y a quién está dirigido..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Áreas de Especialidad (separadas por coma)</label>
                  <input
                    type="text"
                    value={areasText}
                    onChange={(e) => setAreasText(e.target.value)}
                    placeholder="Ciencia de Datos, Inteligencia Artificial, Software"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Idiomas Requeridos (separados por coma)</label>
                  <input
                    type="text"
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    placeholder="Español, Inglés B2 (TOEFL / IELTS)"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Requisitos (uno por línea)</label>
                  <textarea
                    rows={3}
                    value={requirementsText}
                    onChange={(e) => setRequirementsText(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL Oficial de Registro o Convocatoria *</label>
                  <input
                    type="url"
                    required
                    value={form.applicationUrl}
                    onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })}
                    placeholder="https://cocid.edu.mx/convocatoria"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                {/* Imagen Representativa */}
                <div className="md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <span>Imagen Representativa del Programa</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setForm({ ...form, imageUrl: preset.url })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          form.imageUrl === preset.url
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                    <input
                      type="text"
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder="URL de imagen o ruta /assets/scholarships/..."
                      className="flex-1 w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                    />
                    <img
                      src={form.imageUrl}
                      alt="Vista previa"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg';
                      }}
                      className="w-24 h-24 rounded-lg object-contain bg-slate-900 border border-slate-300 shrink-0"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-lg shadow-blue-600/20 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Publicar Convocatoria'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
