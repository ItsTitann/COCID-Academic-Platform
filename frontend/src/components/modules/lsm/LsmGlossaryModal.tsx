import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Search, 
  BookOpen, 
  Sparkles, 
  HandMetal, 
  GraduationCap, 
  MessageSquare, 
  HelpCircle, 
  CheckCircle, 
  Play, 
  Video, 
  ExternalLink, 
  Globe 
} from 'lucide-react';
import type { LsmGlossaryItem } from '../../../types/lsm.types';
import { lsmService } from '../../../services/lsmService';
import {
  findVideoBySignName,
  LSM_VIDEO_CATALOG,
  LSM_OFFICIAL_ATTRIBUTION,
  LSM_OFFICIAL_PORTAL_URL,
} from '../../../utils/lsmVideoCatalog';
import type { LsmVideoReference } from '../../../utils/lsmVideoCatalog';

const LSM_ALPHABET_ORDER = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 
  'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'
];

interface LsmGlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSign?: (sign: string) => void;
  initialSign?: string | null;
}

export const LsmGlossaryModal: React.FC<LsmGlossaryModalProps> = ({
  isOpen,
  onClose,
  onSelectSign,
  initialSign,
}) => {
  const [glossary, setGlossary] = useState<LsmGlossaryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('alphabet');
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [onlyWithVideo, setOnlyWithVideo] = useState<boolean>(false);
  const [activeVideo, setActiveVideo] = useState<LsmVideoReference | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Cargar catálogo del backend y sincronizar con selección inicial
  useEffect(() => {
    if (!isOpen) return;

    const fetchGlossary = async () => {
      setIsLoading(true);
      try {
        const items = await lsmService.getGlossary();
        setGlossary(items);
      } catch (err) {
        console.error('[LsmGlossaryModal] Error al obtener glosario:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchGlossary();

    if (initialSign) {
      const clean = initialSign.trim().toUpperCase();
      if (clean.length === 1 && LSM_ALPHABET_ORDER.includes(clean)) {
        setSelectedLetter(clean);
        setSelectedCategory('alphabet');
      }
      const matchedVid = findVideoBySignName(clean);
      if (matchedVid) {
        setActiveVideo(matchedVid);
      }
    } else {
      setActiveVideo(null);
    }
  }, [isOpen, initialSign]);

  // Consolidar catálogo base con las 81 referencias oficiales en video de INDISC CDMX
  const consolidatedItems = useMemo<LsmGlossaryItem[]>(() => {
    const merged: LsmGlossaryItem[] = [...glossary];
    const existingNames = new Set(glossary.map((g) => g.name.toUpperCase()));

    for (const v of LSM_VIDEO_CATALOG) {
      if (!existingNames.has(v.signName.toUpperCase())) {
        merged.push({
          id: v.id,
          name: v.signName,
          category: v.category,
          description: `Referencia oficial en video de la seña '${v.signName}', acervo público de INDISCAPACIDAD CDMX.`,
          signType: v.category === 'alphabet' ? 'STATIC' : 'DYNAMIC',
          difficulty: v.category === 'alphabet' ? 'Básico' : 'Intermedio',
          videoUrl: v.videoUrl || undefined,
        });
        existingNames.add(v.signName.toUpperCase());
      }
    }
    return merged;
  }, [glossary]);

  if (!isOpen) return null;

  const categories = [
    { id: 'alphabet', label: 'Abecedario Oficial (A - Z + Ñ)', icon: HandMetal, count: 27 },
    { id: 'academic_vocabulary', label: 'Vocabulario Académico', icon: GraduationCap, count: 37 },
    { id: 'greetings', label: 'Cortesía y Saludos', icon: MessageSquare, count: 11 },
    { id: 'inclusive_education', label: 'Educación Inclusiva (INDISC)', icon: Sparkles, count: 10 },
    { id: 'ALL', label: 'Todo el Glosario', icon: BookOpen, count: consolidatedItems.length },
  ];

  // Filtrado y ordenamiento de elementos
  const filteredItems = consolidatedItems
    .filter((item) => {
      const matchCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchLetter = !selectedLetter || item.name.toUpperCase() === selectedLetter.toUpperCase();
      const videoRef = findVideoBySignName(item.name);
      const matchVideoFilter = !onlyWithVideo || Boolean(videoRef);

      const matchSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.handConfiguration && item.handConfiguration.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchCategory && matchLetter && matchVideoFilter && matchSearch;
    })
    .sort((a, b) => {
      // Ordenamiento especial para el abecedario oficial
      if (a.category === 'alphabet' && b.category === 'alphabet') {
        const idxA = LSM_ALPHABET_ORDER.indexOf(a.name.toUpperCase());
        const idxB = LSM_ALPHABET_ORDER.indexOf(b.name.toUpperCase());
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      }
      return a.name.localeCompare(b.name, 'es');
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* 1. Encabezado Oficial Compacto y Fijo Superior */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#0B1F3A] text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-0.5">
                <h3 className="text-sm sm:text-base font-black text-slate-100 tracking-tight">
                  Diccionario Oficial y Abecedario LSM
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  Norma Dactilológica Mexicana
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 items-center space-x-1">
                  <Video className="w-3 h-3" />
                  <span>Acervo INDISC CDMX</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                27 letras oficiales (A - Z + Ñ), vocabulario académico y videos de referencia pública.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Contenedor Único Desplazable (Scroll Completo: Filtros + Video + Tarjetas + Pie) */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-100/60 flex flex-col">
          {/* Sección de Filtros, Búsqueda y Selector Rápido */}
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 space-y-3 shrink-0">
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Buscador de texto */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Buscar por letra o seña (ej. A, B, Ñ, Universidad, Escuela, Examen)..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    if (selectedLetter) setSelectedLetter(null);
                  }}
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2563EB] shadow-sm"
                />
              </div>

              {/* Toggle para filtrar señas con Video Oficial */}
              <button
                type="button"
                onClick={() => setOnlyWithVideo(!onlyWithVideo)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shrink-0 ${
                  onlyWithVideo
                    ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/40'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
                title="Filtrar únicamente términos que cuentan con video oficial de referencia"
              >
                <Video className={`w-3.5 h-3.5 ${onlyWithVideo ? 'text-white' : 'text-rose-600'}`} />
                <span>Con Video Oficial CDMX</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${onlyWithVideo ? 'bg-rose-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {LSM_VIDEO_CATALOG.length}
                </span>
              </button>
            </div>

            {/* Selector de Categorías Principales */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const Icon = c.icon;
                const isSelected = selectedCategory === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCategory(c.id);
                      setSelectedLetter(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                      isSelected
                        ? 'bg-[#2563EB] text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Cinta Interactiva Rápida del Abecedario Completo (27 Letras: A - Z + Ñ) */}
            {(selectedCategory === 'alphabet' || selectedCategory === 'ALL') && (
              <div className="pt-1.5 border-t border-slate-200/80">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center space-x-1">
                    <HandMetal className="w-3.5 h-3.5 text-blue-600" />
                    <span>Índice Rápido de Dactilología Oficial (27 Letras con Video):</span>
                  </span>
                  {selectedLetter && (
                    <button
                      onClick={() => setSelectedLetter(null)}
                      className="text-[10px] text-blue-600 hover:underline font-bold"
                    >
                      Mostrar todas las letras
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
                  {LSM_ALPHABET_ORDER.map((letter) => {
                    const isLetterActive = selectedLetter === letter;
                    const isDynamic = ['J', 'Ñ', 'Z'].includes(letter);
                    return (
                      <button
                        key={letter}
                        onClick={() => {
                          const newSelection = isLetterActive ? null : letter;
                          setSelectedLetter(newSelection);
                          setSearchTerm('');
                          if (newSelection) {
                            const v = findVideoBySignName(newSelection);
                            if (v) setActiveVideo(v);
                          }
                        }}
                        className={`min-w-[28px] h-7 rounded-lg text-xs font-mono font-bold transition-all flex items-center justify-center relative ${
                          isLetterActive
                            ? 'bg-[#0B1F3A] text-white shadow-md ring-2 ring-[#2563EB]'
                            : isDynamic
                            ? 'bg-blue-100/70 text-blue-700 hover:bg-blue-200 border border-blue-200'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                        title={isDynamic ? `Letra ${letter} (Dinámica / Movimiento)` : `Letra ${letter} (Estática)`}
                      >
                        {letter}
                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-rose-500 rounded-full" title="Cuenta con video oficial" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Área Principal de Contenido: Reproductor de Video Integrado y Cuadrícula de Señas */}
          <div className="p-4 sm:p-5 flex-1 space-y-5">
            {/* Panel de Reproductor de Video Integrado (con relación de aspecto 16:9 completa sin recorte) */}
            {activeVideo && (
              <div className="p-4 sm:p-5 rounded-3xl bg-slate-900 border border-slate-700/80 text-white shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center space-x-2.5 flex-wrap gap-y-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                    <h4 className="text-sm sm:text-base font-bold text-white flex items-center space-x-2">
                      <span>Video Oficial de Referencia:</span>
                      <span className="text-emerald-400 font-mono font-black text-lg">{activeVideo.signName}</span>
                    </h4>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {activeVideo.categoryLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Ocultar reproductor"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Contenedor de Video con relación de aspecto completa (aspect-video / 16:9) */}
                <div className="mt-3.5">
                  {activeVideo.allowEmbed && activeVideo.playerType === 'iframe' && activeVideo.embedUrl ? (
                    <div className="relative aspect-video w-full max-w-3xl mx-auto rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-800">
                      <iframe
                        src={activeVideo.embedUrl}
                        title={`Video oficial LSM ${activeVideo.signName} - INDISCAPACIDAD CDMX`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  ) : (
                    /* Respaldo Automático hacia la Fuente Oficial */
                    <div className="relative aspect-video w-full max-w-3xl mx-auto rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex flex-col items-center justify-center p-6 text-center space-y-3">
                      {activeVideo.thumbnailUrl && (
                        <img
                          src={activeVideo.thumbnailUrl}
                          alt={activeVideo.signName}
                          className="absolute inset-0 w-full h-full object-cover opacity-20 filter blur-sm"
                        />
                      )}
                      <div className="relative z-10 space-y-2">
                        <div className="p-3 bg-amber-500/20 border border-amber-500/40 rounded-full inline-flex text-amber-400">
                          <ExternalLink className="w-6 h-6" />
                        </div>
                        <h5 className="text-sm font-bold text-slate-100">
                          Consulta Directa en el Portal Oficial del Gobierno de la CDMX
                        </h5>
                        <p className="text-xs text-slate-300 max-w-md">
                          Este recurso se encuentra alojado y protegido institucionalmente en el portal del Instituto de las Personas con Discapacidad (INDISC).
                        </p>
                        <a
                          href={activeVideo.officialSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-2 px-4 py-2 bg-[#2563EB] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-md mt-2"
                        >
                          <span>Abrir fuente oficial en INDISCAPACIDAD CDMX</span>
                          <ExternalLink className="w-3.5 h-3.5 ml-1" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Pie del Video Activo: Atribución, Fuente Oficial y Botón de Práctica */}
                <div className="mt-3.5 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-2 text-slate-300 text-[11px] flex-wrap gap-y-1">
                    <span className="font-semibold text-slate-400">Atribución Institucional:</span>
                    <span className="text-slate-300">{activeVideo.attribution}</span>
                    <a
                      href={activeVideo.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 hover:underline flex items-center space-x-1 ml-1 font-bold"
                      title="Visitar origen oficial"
                    >
                      <span>Fuente Oficial</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex items-center space-x-2">
                    {onSelectSign && activeVideo.category === 'alphabet' && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSign(activeVideo.signName);
                          onClose();
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                      >
                        <HandMetal className="w-3.5 h-3.5" />
                        <span>Practicar Letra {activeVideo.signName} en Cámara</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Cuadrícula de Tarjetas de Señas del Catálogo */}
            {isLoading ? (
              <div className="text-center py-20 text-slate-400 text-xs font-medium space-y-2">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p>Cargando catálogo oficial de Lengua de Señas Mexicana...</p>
              </div>
            ) : filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredItems.map((item) => {
                  const isAlphabet = item.category === 'alphabet';
                  const isDynamic = item.signType === 'DYNAMIC';
                  const videoRef = findVideoBySignName(item.name);
                  const isCurrentActiveVideo = activeVideo?.signName.toUpperCase() === item.name.toUpperCase();

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (videoRef) {
                          setActiveVideo(videoRef);
                        } else if (onSelectSign) {
                          onSelectSign(item.name);
                        }
                      }}
                      className={`p-4 rounded-2xl border bg-white transition-all space-y-3 cursor-pointer group flex flex-col justify-between ${
                        isCurrentActiveVideo
                          ? 'border-emerald-500 ring-2 ring-emerald-400/40 shadow-lg'
                          : 'border-slate-200/90 hover:border-[#2563EB] hover:shadow-lg'
                      }`}
                    >
                      <div>
                        {/* Cabecera de la Tarjeta */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-black text-lg border shadow-sm transition-transform group-hover:scale-105 ${
                              isAlphabet
                                ? 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}>
                              {item.name.length <= 2 ? item.name : <Sparkles className="w-5 h-5 text-blue-600" />}
                            </div>
                            <div>
                              <h4 className="text-base font-extrabold text-slate-900 font-mono group-hover:text-[#2563EB] transition-colors">
                                {item.name}
                              </h4>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {isAlphabet ? 'Abecedario Oficial LSM' :
                                 item.category === 'academic_vocabulary' ? 'Vocabulario Académico' :
                                 item.category === 'greetings' ? 'Cortesía y Saludos' : 'Educación Inclusiva'}
                              </span>
                            </div>
                          </div>

                          {/* Badges de Tipo y Dificultad */}
                          <div className="flex items-center space-x-1.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isDynamic
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              {isDynamic ? 'Cinemática / Dinámica' : 'Postura Estática'}
                            </span>
                            {item.difficulty && (
                              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                                {item.difficulty}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Descripción Pormenorizada */}
                        <p className="text-xs text-slate-600 leading-relaxed font-normal">
                          {item.description}
                        </p>
                      </div>

                      {/* Previsualización de Configuración Manual o Barra de Video */}
                      <div className="space-y-2 pt-1 border-t border-slate-100">
                        {item.handConfiguration && (
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex items-start space-x-2">
                            <HandMetal className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <span className="font-bold text-slate-900 block text-[10px] uppercase tracking-wider">
                                Configuración Manual y Postura:
                              </span>
                              <span className="text-slate-600 leading-tight block">
                                {item.handConfiguration}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Botón y Badge de Video Oficial INDISC */}
                        <div className="flex items-center justify-between pt-1">
                          {videoRef ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveVideo(videoRef);
                              }}
                              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm ${
                                isCurrentActiveVideo
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700'
                              }`}
                            >
                              <Play className={`w-3.5 h-3.5 ${isCurrentActiveVideo ? 'text-white fill-white' : 'text-rose-600 fill-rose-600'}`} />
                              <span>{isCurrentActiveVideo ? 'Reproduciendo' : 'Ver Video Oficial CDMX'}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">
                              Guía dactilológica estándar
                            </span>
                          )}

                          {onSelectSign && isAlphabet && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectSign(item.name);
                                onClose();
                              }}
                              className="text-[11px] text-[#2563EB] hover:text-blue-800 font-bold hover:underline"
                            >
                              Practicar con cámara →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-20 text-slate-400 space-y-3">
                <HelpCircle className="w-10 h-10 mx-auto text-slate-300" />
                <div>
                  <p className="text-sm font-bold text-slate-700">No se encontraron señas para este criterio.</p>
                  <p className="text-xs text-slate-500 mt-1">Prueba seleccionando otra categoría o limpiando el término de búsqueda.</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategory('alphabet');
                    setSelectedLetter(null);
                    setSearchTerm('');
                    setOnlyWithVideo(false);
                  }}
                  className="px-4 py-2 bg-[#2563EB] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
                >
                  Ver Abecedario Completo (27 Letras)
                </button>
              </div>
            )}
          </div>

          {/* Pie con Resumen de Catálogo y Créditos Institucionales Visibles */}
          <div className="p-3.5 sm:p-4 bg-slate-900 border-t border-slate-800 text-white flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 mt-auto">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <div className="flex items-center space-x-2 text-emerald-400 font-medium">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>
                  Mostrando <strong className="text-white">{filteredItems.length}</strong> de <strong className="text-white">{consolidatedItems.length}</strong> señas registradas
                  {selectedCategory === 'alphabet' && ` (27 letras oficiales)`}
                </span>
              </div>

              {/* Crédito Institucional Oficial INDISC / CDMX */}
              <div className="flex items-center space-x-1.5 text-slate-400 text-[11px] border-l border-slate-700 pl-3">
                <Globe className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <span>
                  Fuente pública oficial: <strong>{LSM_OFFICIAL_ATTRIBUTION}</strong>
                </span>
                <a
                  href={LSM_OFFICIAL_PORTAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 hover:underline flex items-center space-x-1 ml-1 font-semibold"
                  title="Abrir portal oficial de INDISCAPACIDAD CDMX"
                >
                  <span>Portal LSM</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all shadow-sm border border-slate-700"
            >
              Cerrar Diccionario
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
