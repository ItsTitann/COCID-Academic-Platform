import React, { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Globe,
  Languages,
  Plus,
  Trash2,
  RotateCcw,
  Search,
  ShieldCheck,
  Award,
  Clock,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
  Building2,
  Wifi,
  Layers,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { scholarshipsService } from '../../services/scholarshipsService';
import { ScholarshipResultsModal } from '../../components/modules/scholarships/ScholarshipResultsModal';
import { ScholarshipDetailModal } from '../../components/modules/scholarships/ScholarshipDetailModal';
import { ScholarshipAdminModal } from '../../components/modules/scholarships/ScholarshipAdminModal';
import type {
  AcademicLevel,
  LanguageCertification,
  OpportunityFilterType,
  RecommendationResultPayload,
  ScholarshipOpportunity,
  ScholarshipProfileForm,
  StudyModality,
} from '../../types/scholarships.types';

const SUGGESTED_AREAS = [
  'Inteligencia Artificial',
  'Ciencia de Datos',
  'Ingeniería de Software',
  'Educación Inclusiva / LSM',
  'Sustentabilidad y Energía',
  'Administración y Finanzas',
  'Ciencias Sociales',
  'Salud y Biotecnología',
];

const LANGUAGE_OPTIONS = [
  'Español',
  'Inglés',
  'Francés',
  'Alemán',
  'LSM (Lengua de Señas Mexicana)',
  'Portugués',
];

const CERTIFICATION_PRESETS: Record<string, string[]> = {
  Español: ['Nativo', 'C2 Académico'],
  Inglés: ['TOEFL iBT 95+', 'IELTS 7.0', 'Cambridge B2 / C1', 'Comprensión de Lectura'],
  Francés: ['DELF B2', 'DALF C1'],
  Alemán: ['Goethe B1', 'TestDaF B2'],
  'LSM (Lengua de Señas Mexicana)': ['Nivel Básico / Inicial', 'Nivel Intermedio', 'Certificación COCID'],
  Portugués: ['CELPE-Bras Intermedio'],
};

const createEmptyProfile = (): ScholarshipProfileForm => ({
  academicLevel: 'UNDERGRADUATE',
  gpa: '8.8',
  studyField: '',
  interests: ['Inteligencia Artificial', 'Ciencia de Datos'],
  targetRegion: 'ALL',
  modality: 'ALL',
  languageCertifications: [
    { id: 'lang-es', language: 'Español', certification: 'Nativo' },
    { id: 'lang-en', language: 'Inglés', certification: 'Cambridge B2 / C1' },
  ],
  opportunityType: 'ALL',
});

export const ScholarshipsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';

  const [profileForm, setProfileForm] = useState<ScholarshipProfileForm>(createEmptyProfile);
  const [newInterestInput, setNewInterestInput] = useState<string>('');
  const [newLang, setNewLang] = useState<string>('Inglés');
  const [newCert, setNewCert] = useState<string>('TOEFL iBT 95+');

  const [searching, setSearching] = useState<boolean>(false);
  const [results, setResults] = useState<RecommendationResultPayload | null>(null);
  const [isResultsOpen, setIsResultsOpen] = useState<boolean>(false);
  const [selectedDetail, setSelectedDetail] = useState<ScholarshipOpportunity | null>(null);
  const [isTabuladorOpen, setIsTabuladorOpen] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [catalogStats, setCatalogStats] = useState<{
    activeCount: number;
    expiredCount: number;
    cocidCount: number;
    serverDate: string;
  }>({ activeCount: 0, expiredCount: 0, cocidCount: 0, serverDate: '' });

  const loadCatalogSummary = useCallback(async () => {
    try {
      const cat = await scholarshipsService.getAllOpportunities(false);
      setCatalogStats({
        activeCount: cat.activeCount,
        expiredCount: cat.expiredCount,
        cocidCount: (cat.items || []).filter((i) => i.isCocid).length,
        serverDate: cat.serverDate,
      });
    } catch {
      // Silencioso en carga inicial
    }
  }, []);

  useEffect(() => {
    loadCatalogSummary();
    scholarshipsService.getProfilePrefill().then((prefill) => {
      if (prefill) {
        setProfileForm((prev) => ({
          ...prev,
          academicLevel: prefill.academicLevel || prev.academicLevel,
          gpa: prefill.gpa ? String(prefill.gpa) : prev.gpa,
          studyField: prefill.studyField || prev.studyField,
          interests:
            prefill.researchInterests && prefill.researchInterests.length > 0
              ? prefill.researchInterests
              : prev.interests,
        }));
      }
    });
  }, [loadCatalogSummary]);

  const handleAddInterest = (tagValue?: string) => {
    const clean = (tagValue ?? newInterestInput).trim();
    if (!clean) return;
    if (!profileForm.interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setProfileForm((prev) => ({
        ...prev,
        interests: [...prev.interests, clean],
      }));
    }
    if (!tagValue) setNewInterestInput('');
  };

  const handleRemoveInterest = (tag: string) => {
    setProfileForm((prev) => ({
      ...prev,
      interests: prev.interests.filter((i) => i !== tag),
    }));
  };

  const handleAddLanguage = () => {
    const langClean = newLang.trim();
    const certClean = newCert.trim() || 'Certificado';
    if (!langClean) return;
    const item: LanguageCertification = {
      id: `lang-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      language: langClean,
      certification: certClean,
    };
    setProfileForm((prev) => ({
      ...prev,
      languageCertifications: [...prev.languageCertifications, item],
    }));
  };

  const handleRemoveLanguage = (id: string) => {
    setProfileForm((prev) => ({
      ...prev,
      languageCertifications: prev.languageCertifications.filter((l) => l.id !== id),
    }));
  };

  const handleClearForm = () => {
    setProfileForm({
      academicLevel: 'UNDERGRADUATE',
      gpa: '',
      studyField: '',
      interests: [],
      targetRegion: 'ALL',
      modality: 'ALL',
      languageCertifications: [],
      opportunityType: 'ALL',
    });
    setNewInterestInput('');
    setErrorMsg(null);
  };

  const executeSearchWithModality = async (modalityOverride?: StudyModality) => {
    setErrorMsg(null);
    const activeModality = modalityOverride ?? profileForm.modality;
    if (modalityOverride) {
      setProfileForm((prev) => ({ ...prev, modality: modalityOverride }));
    }

    const parsedGpa = parseFloat(profileForm.gpa);
    const validGpa = Number.isFinite(parsedGpa) ? Math.min(10, Math.max(0, parsedGpa)) : 8.5;

    const languageStrings = profileForm.languageCertifications.map(
      (lc) => `${lc.language} - ${lc.certification}`
    );

    setSearching(true);
    try {
      const response = await scholarshipsService.getRecommendations({
        gpa: validGpa,
        academicLevel: profileForm.academicLevel,
        studyField: profileForm.studyField.trim(),
        interests: profileForm.interests,
        targetRegion: profileForm.targetRegion,
        modality: activeModality,
        languages: languageStrings,
        opportunityType: profileForm.opportunityType,
      });
      setResults(response);
      setIsResultsOpen(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al consultar el motor de recomendación.');
    } finally {
      setSearching(false);
    }
  };

  const runSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await executeSearchWithModality();
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Encabezado del Módulo */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                Becas, Cursos y Posgrados
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0B1F3A] text-[#D4AF37]">
                <Sparkles className="w-3 h-3" />
                Prioridad Colegio COCID
              </span>
            </div>
            <p className="text-slate-600 text-sm mt-0.5">
              Encuentra oportunidades vigentes compatibles con tu perfil académico, dando prioridad a la oferta institucional del Colegio COCID.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {results && (
            <button
              type="button"
              onClick={() => setIsResultsOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-50 shadow-sm transition-colors cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#D4AF37]" />
              <span>Ver Últimos Resultados ({results.recommendations.length})</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-bold shadow-md border border-[#D4AF37]/40 transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Administrar Convocatorias (Admin)</span>
            </button>
          )}
        </div>
      </div>

      {/* Tarjeta Principal: Configuración de Perfil para Becas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={runSearch}
          className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
        >
          {/* Título del Cuestionario */}
          <div className="px-6 py-4 bg-gradient-to-r from-[#0B1F3A] to-[#16345E] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-5 h-5 text-[#D4AF37]" />
              <div>
                <h2 className="text-lg font-bold">Configuración de Perfil para Becas</h2>
                <p className="text-xs text-slate-300">
                  Personaliza tu trayectoria e intereses para generar las Opciones Estratégicas COCID.
                </p>
              </div>
            </div>
            {catalogStats.activeCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/20 text-emerald-300 self-start sm:self-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {catalogStats.activeCount} convocatorias vigentes
              </span>
            )}
          </div>

          <div className="p-6 space-y-7">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* 1. Información Académica Base */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  1. Información Académica Base
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nivel Académico Actual
                  </label>
                  <select
                    value={profileForm.academicLevel}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        academicLevel: e.target.value as AcademicLevel,
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="UNDERGRADUATE">Licenciatura / Ingeniería</option>
                    <option value="MASTER">Maestría / Especialidad</option>
                    <option value="DOCTORATE">Doctorado / Posdoctorado</option>
                    <option value="CONTINUING">Bachillerato / Educación Continua</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Promedio Global / GPA
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      value={profileForm.gpa}
                      onChange={(e) => setProfileForm({ ...profileForm, gpa: e.target.value })}
                      placeholder="Ej. 8.8"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                      / 10.0
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Área de Especialidad de Interés
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={profileForm.studyField}
                    onChange={(e) => setProfileForm({ ...profileForm, studyField: e.target.value })}
                    placeholder="Ej. Ingeniería en Ciencia de Datos, Inclusión Educativa..."
                    className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newInterestInput}
                      onChange={(e) => setNewInterestInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddInterest();
                        }
                      }}
                      placeholder="Agregar etiqueta..."
                      className="w-44 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddInterest()}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Etiqueta
                    </button>
                  </div>
                </div>

                {/* Etiquetas seleccionadas */}
                {profileForm.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {profileForm.interests.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveInterest(tag)}
                          className="text-blue-500 hover:text-blue-900 cursor-pointer"
                          aria-label={`Eliminar ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Sugerencias rápidas */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-medium text-slate-400 mr-1">Sugeridas:</span>
                  {SUGGESTED_AREAS.map((area) => {
                    const active = profileForm.interests.some(
                      (i) => i.toLowerCase() === area.toLowerCase()
                    );
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => (active ? handleRemoveInterest(area) : handleAddInterest(area))}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0B1F3A] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 2. Preferencias de Destino */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Globe className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  2. Preferencias de Destino
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Región o País Objetivo
                  </label>
                  <select
                    value={profileForm.targetRegion}
                    onChange={(e) => setProfileForm({ ...profileForm, targetRegion: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">Todas las regiones / Cualquier destino</option>
                    <option value="México">México (Nacional / Colegio COCID)</option>
                    <option value="Norteamérica">Norteamérica (EE. UU. / Canadá)</option>
                    <option value="Europa">Europa (España / Reino Unido / Alemania)</option>
                    <option value="Latinoamérica">Latinoamérica / Iberoamérica</option>
                    <option value="Global">Global (Modalidad Internacional Online)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Modalidad de Estudio
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'ALL', label: 'Todas', Icon: Globe },
                        { id: 'PRESENCIAL', label: 'Presencial', Icon: Building2 },
                        { id: 'ONLINE', label: 'Online', Icon: Wifi },
                        { id: 'HIBRIDO', label: 'Híbrido', Icon: Layers },
                      ] as { id: StudyModality; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                    ).map(({ id, label, Icon }) => {
                      const active = profileForm.modality === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setProfileForm({ ...profileForm, modality: id })}
                          className={`group py-2.5 px-2.5 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 hover:-translate-y-0.5 active:scale-[0.98] ${
                            active
                              ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white border-[#2563EB] shadow-md shadow-blue-600/25 ring-2 ring-blue-500/30'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:border-blue-300 hover:text-slate-900'
                          }`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 ${
                              active ? 'text-cyan-200' : 'text-slate-400 group-hover:text-blue-600'
                            }`}
                          />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Dominio de Idiomas */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Languages className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  3. Dominio de Idiomas y Certificaciones
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={newLang}
                  onChange={(e) => {
                    const selected = e.target.value;
                    setNewLang(selected);
                    const firstPreset = CERTIFICATION_PRESETS[selected]?.[0] || 'Intermedio B1/B2';
                    setNewCert(firstPreset);
                  }}
                  className="sm:w-52 px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  list="cert-presets-list"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  placeholder="Certificación o nivel (ej. TOEFL iBT 95, DELF B2, IELTS 7.0)"
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="cert-presets-list">
                  {(CERTIFICATION_PRESETS[newLang] || []).map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>

                <button
                  type="button"
                  onClick={handleAddLanguage}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar</span>
                </button>
              </div>

              {profileForm.languageCertifications.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Sin certificaciones agregadas. Puedes añadir idiomas como TOEFL, IELTS o DELF arriba.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {profileForm.languageCertifications.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{item.language}</p>
                        <p className="text-[11px] text-slate-500 truncate">{item.certification}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLanguage(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Eliminar certificación"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Tipo de Oportunidad Buscada */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  4. Tipo de oportunidad buscada (Filtro Rápido)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'ALL', label: 'Todas las oportunidades' },
                    { id: 'BECA', label: 'Becas' },
                    { id: 'POSGRADO', label: 'Posgrados' },
                    { id: 'CURSO', label: 'Cursos y Certificaciones' },
                  ] as { id: OpportunityFilterType; label: string }[]
                ).map((typeOpt) => (
                  <button
                    key={typeOpt.id}
                    type="button"
                    onClick={() => setProfileForm({ ...profileForm, opportunityType: typeOpt.id })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98] ${
                      profileForm.opportunityType === typeOpt.id
                        ? 'bg-[#0B1F3A] text-[#D4AF37] border-[#D4AF37]/60 shadow-md shadow-[#0B1F3A]/20 ring-2 ring-[#D4AF37]/25'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    {typeOpt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Botones de Acción */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              {searching && (
                <div className="p-3 rounded-xl bg-blue-50/90 border border-blue-200 space-y-2 animate-cocid-fade-up">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0B1F3A]">
                    <span className="inline-flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-blue-600 animate-spin" />
                      Escaneando compatibilidad IA, prioridad Colegio COCID y vigencia...
                    </span>
                    <span className="text-blue-700">En curso</span>
                  </div>
                  <div className="h-1.5 w-full bg-blue-100 rounded-full overflow-hidden">
                    <div className="h-full w-1/2 bg-gradient-to-r from-[#2563EB] via-[#14B8A6] to-[#D4AF37] rounded-full animate-cocid-scan" />
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Limpiar formulario</span>
                </button>

                <button
                  type="submit"
                  disabled={searching}
                  className="cocid-shimmer-btn inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#0B1F3A] hover:from-blue-600 hover:to-slate-900 disabled:opacity-70 text-white text-sm font-bold shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                >
                  <Search className={`w-4 h-4 ${searching ? 'animate-pulse' : ''}`} />
                  <span>{searching ? 'Analizando compatibilidad...' : 'Buscar opciones'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* Panel Lateral Informativo: Reglas COCID & Vigencia */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Tarjeta Prioridad Colegio COCID */}
          <div className="bg-gradient-to-br from-[#08172C] via-[#0B1F3A] to-[#16345E] text-white rounded-2xl p-5 border border-[#D4AF37]/40 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-[#D4AF37]/60 p-1.5 shrink-0">
                <img
                  src="/assets/images/escudo cocid 26.png"
                  alt="Escudo Colegio COCID"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  Motor Estratégico COCID
                </span>
                <h3 className="text-base font-bold leading-snug">
                  Prioridad a Oferta Oficial COCID
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Cuando tu perfil académico coincide con una beca, curso o posgrado propio del{' '}
              <strong className="text-white">Colegio COCID</strong>, el motor asigna prioridad automática para posicionarlo en los primeros resultados con la insignia{' '}
              <span className="text-[#D4AF37] font-bold">OFERTA OFICIAL COCID</span>.
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="p-3 rounded-xl bg-white/10 border border-white/10">
                <p className="text-[11px] text-slate-300">Posgrados COCID</p>
                <p className="text-xl font-extrabold text-[#D4AF37] mt-0.5">
                  {catalogStats.cocidCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/10 border border-white/10">
                <p className="text-[11px] text-slate-300">Total Vigentes</p>
                <p className="text-xl font-extrabold text-teal-300 mt-0.5">
                  {catalogStats.activeCount}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsTabuladorOpen(true)}
              className="cocid-shimmer-btn w-full py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-amber-300 text-[#0B1F3A] text-xs font-extrabold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-amber-500/20"
            >
              <Award className="w-4 h-4" />
              <span>Ver Tabulador Oficial de Becas (50%–70%)</span>
            </button>
          </div>

          {/* Tarjeta Validación de Vigencia y Fuentes Externas */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Control Automático de Vigencia</h3>
                <p className="text-[11px] text-slate-500">
                  Verificación diaria frente al reloj del servidor
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Excluye automáticamente las convocatorias cuya fecha límite (<em>deadline</em>) ya venció
                  {catalogStats.expiredCount > 0 && ` (${catalogStats.expiredCount} cerradas filtradas)`}.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Destaca convocatorias <strong>Próximas a cerrar</strong> indicando los días restantes exactos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Integra oportunidades externas oficiales: <strong>SECIHTI (CONAHCYT), Fundación Carolina, Santander, OEA, COMEXUS, UNAM, Chevening y DAAD</strong>.
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Modal de Resultados Estratégicos */}
      <ScholarshipResultsModal
        isOpen={isResultsOpen}
        results={results}
        profile={profileForm}
        onClose={() => setIsResultsOpen(false)}
        onSelectDetail={(item) => setSelectedDetail(item)}
        onChangeModality={(mod) => executeSearchWithModality(mod)}
      />

      {/* Modal de Detalles del Programa + Enlace Directo */}
      <ScholarshipDetailModal
        opportunity={selectedDetail}
        onClose={() => setSelectedDetail(null)}
      />

      {/* Modal Rápido de Tabulador Oficial de Becas COCID */}
      {isTabuladorOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setIsTabuladorOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0B1F3A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <h3 className="text-sm font-bold">
                    Tabulador Oficial de Becas Colegio COCID (Especialidad, Maestría y Doctorado)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Beca 70%, 60% y 50% en Inscripción, 24 Mensualidades y Titulación
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTabuladorOpen(false)}
                className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="p-4 bg-slate-50">
              <img
                src="/assets/scholarships/cocid/tabulador-becas-cocid.jpeg"
                alt="Tabulador Oficial de Becas Colegio COCID"
                className="w-full max-h-[75vh] object-contain mx-auto rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Administración (Exclusivo ADMIN) */}
      {isAdmin && (
        <ScholarshipAdminModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          onCatalogUpdated={() => {
            loadCatalogSummary();
            if (results) {
              runSearch();
            }
          }}
        />
      )}
    </div>
  );
};
