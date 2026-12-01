import React, { useState, useRef, useCallback } from 'react';
import { 
  HandMetal, 
  Sparkles, 
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Trophy,
  Lock,
  Layers,
  Check,
  Lightbulb,
  Wand2,
  Video,
  Eye,
  EyeOff,
  ExternalLink,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { LsmCameraFeed } from '../../components/modules/lsm/LsmCameraFeed';
import { LsmSessionHistory } from '../../components/modules/lsm/LsmSessionHistory';
import { LsmGlossaryModal } from '../../components/modules/lsm/LsmGlossaryModal';
import { LsmManualPostureModal } from '../../components/modules/lsm/LsmManualPostureModal';
import type { LsmGesturePrediction, LsmReadingMode } from '../../types/lsm.types';
import { LSM_ALPHABET, LSM_LETTER_INFO } from '../../utils/lsmHandTemplates';
import { findVideoBySignName } from '../../utils/lsmVideoCatalog';
import { lsmService } from '../../services/lsmService';

export const LsmPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';

  const [isActive, setIsActive] = useState<boolean>(false);
  const [currentPrediction, setCurrentPrediction] = useState<LsmGesturePrediction | null>(null);
  const [readingMode, setReadingMode] = useState<LsmReadingMode>('practice');
  const [history, setHistory] = useState<LsmGesturePrediction[]>([]);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState<boolean>(false);
  const [isManualPostureOpen, setIsManualPostureOpen] = useState<boolean>(false);
  const [glossaryInitialSign, setGlossaryInitialSign] = useState<string | null>(null);
  const [lastRegisteredSign, setLastRegisteredSign] = useState<string>('');

  // Estados de persistencia de letras refinadas con cámara o configuradas manualmente
  const [refinedLetters, setRefinedLetters] = useState<Set<string>>(new Set());
  const [manualPostures, setManualPostures] = useState<Record<string, any>>({});

  // Estados del Modo Guiado del Abecedario Oficial (27 Letras: A - Z + Ñ)
  const [currentLetterIndex, setCurrentLetterIndex] = useState<number>(0);
  const [completedLetters, setCompletedLetters] = useState<Set<string>>(new Set());
  const [isLetterCompleted, setIsLetterCompleted] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'challenge' | 'history'>('challenge');
  const [showLoopVideo, setShowLoopVideo] = useState<boolean>(true);

  // Estados para Refinamiento Personalizado de Letra con la Cámara
  const [isRefining, setIsRefining] = useState<boolean>(false);
  const [refineCount, setRefineCount] = useState<number>(0);
  const [refineSuccessMessage, setRefineSuccessMessage] = useState<string | null>(null);
  const isRefiningRef = useRef<boolean>(false);
  const refineBufferRef = useRef<number[][]>([]);

  const autoAdvanceTimeoutRef = useRef<number | null>(null);

  // Cargar estado de letras refinadas guardadas de forma persistente en disco
  const fetchRefinementStatus = useCallback(() => {
    lsmService.getRefinementStatus()
      .then((res) => {
        if (res) {
          if (res.refined_letters) {
            setRefinedLetters(new Set(res.refined_letters.map((l: string) => l.toUpperCase())));
          }
          if (res.manual_postures) {
            setManualPostures(res.manual_postures);
          }
        }
      })
      .catch((err) => {
        console.warn('[LSM] No se pudo cargar estado de refinamiento persistente:', err);
      });
  }, []);

  React.useEffect(() => {
    fetchRefinementStatus();
  }, [fetchRefinementStatus]);

  const currentLetter = LSM_ALPHABET[currentLetterIndex];
  const currentLetterInfo = LSM_LETTER_INFO[currentLetter] || {
    letter: currentLetter,
    name: `Letra ${currentLetter}`,
    category: 'Abecedario',
    description: 'Configuración oficial de la postura en LSM.',
    handConfig: 'Configuración de mano estándar.',
    tip: 'Mantén la mano firme y centrada en la cámara.'
  };

  const currentVideoRef = findVideoBySignName(currentLetter);
  const loopEmbedUrl = currentVideoRef?.videoId
    ? `https://www.youtube.com/embed/${currentVideoRef.videoId}?autoplay=1&mute=1&loop=1&playlist=${currentVideoRef.videoId}&controls=1&modestbranding=1&rel=0`
    : null;

  // Navegación de Letras
  const handleSelectLetter = (index: number) => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    setCurrentLetterIndex(index);
    setIsLetterCompleted(false);
    setIsRefining(false);
    isRefiningRef.current = false;
    refineBufferRef.current = [];
  };

  const handleNextLetter = useCallback(() => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    setCurrentLetterIndex((prev) => (prev + 1) % LSM_ALPHABET.length);
    setIsLetterCompleted(false);
    setIsRefining(false);
    isRefiningRef.current = false;
    refineBufferRef.current = [];
  }, []);

  const handlePrevLetter = () => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    setCurrentLetterIndex((prev) => (prev - 1 + LSM_ALPHABET.length) % LSM_ALPHABET.length);
    setIsLetterCompleted(false);
    setIsRefining(false);
    isRefiningRef.current = false;
    refineBufferRef.current = [];
  };

  const handleRetryLetter = () => {
    if (autoAdvanceTimeoutRef.current) {
      clearTimeout(autoAdvanceTimeoutRef.current);
      autoAdvanceTimeoutRef.current = null;
    }
    setIsLetterCompleted(false);
    setIsRefining(false);
    isRefiningRef.current = false;
    refineBufferRef.current = [];
  };

  const handleResetProgress = () => {
    if (window.confirm('¿Deseas reiniciar el progreso de todas las letras del abecedario?')) {
      setCompletedLetters(new Set());
      setCurrentLetterIndex(0);
      setIsLetterCompleted(false);
    }
  };

  // Iniciar refinamiento con la cámara del usuario (18 fotogramas)
  const handleStartRefine = () => {
    if (!isActive) {
      alert('Por favor enciende primero la cámara haciendo clic en "Iniciar Reconocimiento".');
      return;
    }
    refineBufferRef.current = [];
    setRefineCount(0);
    setRefineSuccessMessage(null);
    isRefiningRef.current = true;
    setIsRefining(true);
  };

  // Manejador de predicciones provenientes del motor de visión por computadora
  const handlePrediction = (pred: LsmGesturePrediction) => {
    setCurrentPrediction(pred);

    // Flujo de captura para refinamiento personalizado de la letra actual
    if (isRefiningRef.current && pred.landmarks && pred.landmarks.length >= 21) {
      const lms = pred.landmarks;
      const w = lms[0];
      const m = lms[9];
      const scale = Math.max(0.01, Math.sqrt((m.x - w.x)**2 + (m.y - w.y)**2 + (m.z - w.z)**2));
      const feat: number[] = [];
      for (const pt of lms) {
        feat.push((pt.x - w.x) / scale, (pt.y - w.y) / scale, (pt.z - w.z) / scale);
      }
      refineBufferRef.current.push(feat);
      setRefineCount(refineBufferRef.current.length);

      if (refineBufferRef.current.length >= 18) {
        isRefiningRef.current = false;
        setIsRefining(false);
        const captured = [...refineBufferRef.current];

        lsmService.retrainModel(currentLetter, captured, 15)
          .then(() => {
            setRefineSuccessMessage(`✓ ¡Letra ${currentLetter} adaptada a tu mano y guardada en disco exitosamente!`);
            setRefinedLetters((prev) => new Set(prev).add(currentLetter));
            if ('speechSynthesis' in window) {
              const utter = new SpeechSynthesisUtterance(`Letra ${currentLetter} adaptada a tu mano`);
              utter.lang = 'es-MX';
              window.speechSynthesis.speak(utter);
            }
            setTimeout(() => setRefineSuccessMessage(null), 4500);
          })
          .catch((err) => {
            console.error('Error al reentrenar:', err);
            setRefineSuccessMessage('No se pudo reentrenar el modelo. Intenta nuevamente.');
            setTimeout(() => setRefineSuccessMessage(null), 4000);
          });
      }
    }

    // Telemetría y diagnóstico en consola para desarrolladores y usuarios
    if (pred.sign && !pred.sign.includes('SIN MANO')) {
      const diagMatches = pred.diag?.target_matches ?? (pred.target_matched ? 6 : 0);
      const diagReq = pred.diag?.target_required ?? 6;
      console.log(
        `[LSM Telemetría] Predicción: '${pred.sign}' (${pred.confidence.toFixed(1)}%) | Calibrado: ${pred.is_calibrated ? 'SÍ' : 'NO'} | Target: '${currentLetter}' [Consistencia: ${diagMatches}/${diagReq}, Progreso: ${Math.round((pred.target_progress || 0) * 100)}%, Confirmada: ${pred.target_matched ? 'SÍ' : 'NO'}]`
      );
    }

    // Validación y registro permitidos SÓLO tras finalizar la calibración biométrica inicial
    const isCalibrated = pred.is_calibrated === true && !pred.sign.includes('CALIBR') && pred.mode !== 'calibration';

    if (!isCalibrated) {
      return;
    }

    // 1. Registro general en el historial de sesión (señas confirmadas y estables con confianza >= 75%)
    if (pred.confidence >= 75.0 && pred.sign) {
      const isPlaceholder = 
        pred.sign.includes('ESPERANDO') || 
        pred.sign.includes('DETECTANDO') || 
        pred.sign.includes('ANALIZANDO') ||
        pred.sign.includes('AJUSTA') ||
        pred.sign.includes('SIN MANO') ||
        pred.sign.includes('MANTÉN') ||
        pred.sign.includes('TRANSICIÓN') ||
        pred.sign.includes('CALIBR');

      const isFullyStable = pred.stability_progress === undefined || pred.stability_progress >= 1.0;

      if (!isPlaceholder && isFullyStable && pred.sign !== lastRegisteredSign) {
        setHistory((prev) => [pred, ...prev.slice(0, 49)]);
        setLastRegisteredSign(pred.sign);
      }
    }

    // 2. Validación Enfocada en la Letra Objetivo del Reto Activo (requiere alta certeza y consistencia consecutiva)
    if (!isLetterCompleted && !isRefiningRef.current) {
      const isTargetMatched = 
        pred.target_matched === true || 
        (pred.sign.toUpperCase() === currentLetter && 
         pred.confidence >= 78.0 && 
         (pred.stability_progress === undefined || pred.stability_progress >= 1.0) &&
         (pred.target_progress === undefined || pred.target_progress >= 1.0));

      if (isTargetMatched) {
        setIsLetterCompleted(true);
        setCompletedLetters((prev) => new Set(prev).add(currentLetter));

        // Síntesis auditiva TTS de felicitación
        if ('speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(`¡Excelente! Letra ${currentLetter} superada`);
            utter.lang = 'es-MX';
            utter.rate = 1.0;
            window.speechSynthesis.speak(utter);
          } catch (e) {
            console.warn('TTS error:', e);
          }
        }

        // Transición automática a la siguiente letra después de 1.8 segundos
        if (autoAdvanceTimeoutRef.current) {
          clearTimeout(autoAdvanceTimeoutRef.current);
        }
        autoAdvanceTimeoutRef.current = window.setTimeout(() => {
          handleNextLetter();
        }, 1800);
      }
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setLastRegisteredSign('');
  };

  const handleToggleActive = () => {
    setIsActive((prev) => !prev);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Encabezado de la Página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 shadow-sm">
            <HandMetal className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black text-[#0B1F3A] tracking-tight">
                Lengua de Señas Mexicana (LSM)
              </h1>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
                MediaPipe Vision
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-0.5">
              Modo guiado paso a paso por el abecedario oficial, silueta de referencia interactiva y traducción neuronal en tiempo real.
            </p>
          </div>
        </div>

        {/* Acciones Rápidas */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsGlossaryOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 flex items-center space-x-2 shadow-sm transition-all"
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Consultar Diccionario</span>
          </button>
        </div>
      </div>

      {/* Banner de Guía durante Calibración Inicial */}
      {isActive && (!currentPrediction?.is_calibrated || currentPrediction?.mode === 'calibration' || currentPrediction?.sign.includes('CALIBR')) && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-amber-900 text-xs font-semibold shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span>⏳ Muestra tu mano abierta o en puño frente a la cámara para calibrar el sistema</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-mono font-bold bg-amber-500/20 px-2 py-0.5 rounded-lg text-amber-900">
              Calibrando Escala Biométrica
            </span>
          </div>
        </div>
      )}

      {/* 2. Distribución en Pantalla Dividida (Split Screen) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[640px]">
        {/* Panel Izquierdo: Cámara Web con Silueta Guía, Enfoque Limpio y Telemetría */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col space-y-4">
          <LsmCameraFeed
            onPrediction={handlePrediction}
            currentPrediction={currentPrediction}
            isActive={isActive}
            onToggleActive={handleToggleActive}
            readingMode={readingMode}
            onModeChange={setReadingMode}
            targetLetter={currentLetter}
            isLetterCompleted={isLetterCompleted}
            onNextLetter={handleNextLetter}
            officialLandmarks={manualPostures[currentLetter]?.landmarks}
          />

          {/* Guía Rápida de Señas Académicas Recomendadas */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Señas Recomendadas para Practicar
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Motor COCID-LSM-V2.1</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {[
                { name: 'UNIVERSIDAD', type: 'Académico', color: 'border-blue-200 bg-blue-50/50 text-[#2563EB]' },
                { name: 'PROFESOR', type: 'Académico', color: 'border-blue-200 bg-blue-50/50 text-[#2563EB]' },
                { name: 'GRACIAS', type: 'Cortesía', color: 'border-amber-200 bg-amber-50/50 text-amber-800' },
                { name: 'HOLA', type: 'Saludo', color: 'border-amber-200 bg-amber-50/50 text-amber-800' },
                { name: 'L', type: 'Dactilología', color: 'border-emerald-200 bg-emerald-50/50 text-emerald-800' },
                { name: 'V', type: 'Dactilología', color: 'border-emerald-200 bg-emerald-50/50 text-emerald-800' },
              ].map((item) => (
                <div
                  key={item.name}
                  onClick={() => setIsGlossaryOpen(true)}
                  className={`p-2.5 rounded-xl border text-center cursor-pointer hover:shadow-sm transition-all ${item.color}`}
                >
                  <span className="text-xs font-bold font-mono block truncate">{item.name}</span>
                  <span className="text-[9px] opacity-75">{item.type}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel Derecho: Selector Reubicado + Reto de la Letra Objetivo vs Historial */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col space-y-4">
          {/* Selector de Pestañas de Panel */}
          <div className="flex items-center p-1 bg-slate-200/70 rounded-2xl border border-slate-300 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('challenge')}
              className={`flex-1 py-2 rounded-xl flex items-center justify-center space-x-2 transition-all ${
                activeTab === 'challenge'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trophy className="w-4 h-4 text-[#D4AF37]" />
              <span>Reto del Abecedario</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-2 rounded-xl flex items-center justify-center space-x-2 transition-all ${
                activeTab === 'history'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Historial ({history.length})</span>
            </button>
          </div>

          {/* Contenido según pestaña activa */}
          {activeTab === 'challenge' ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col justify-between space-y-4 flex-1">
              <div className="space-y-4">
                {/* 1. Selector Compacto del Abecedario Oficial (27 Letras) */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-black text-slate-800 uppercase tracking-wider text-[11px] block">
                        Progresión del Abecedario LSM
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {completedLetters.size} de 27 superadas ({Math.round((completedLetters.size / 27) * 100)}%)
                      </span>
                    </div>

                    {completedLetters.size > 0 && (
                      <button
                        onClick={handleResetProgress}
                        className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
                        title="Reiniciar progreso del abecedario"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Barra de Progreso Compacta */}
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-blue-500 via-emerald-400 to-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${(completedLetters.size / 27) * 100}%` }}
                    />
                  </div>

                  {/* Cuadrícula Compacta de 27 Letras (3 filas de 9 columnas) */}
                  <div className="grid grid-cols-9 gap-1 pt-0.5">
                    {LSM_ALPHABET.map((letter, idx) => {
                      const isCompleted = completedLetters.has(letter);
                      const isCurrent = letter === currentLetter;
                      const isRefined = refinedLetters.has(letter);

                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => handleSelectLetter(idx)}
                          className={`relative py-1 sm:py-1.5 rounded-lg text-center font-mono font-bold text-[11px] sm:text-xs transition-all flex flex-col items-center justify-center ${
                            isCurrent
                              ? 'bg-[#2563EB] text-white shadow-sm ring-2 ring-blue-400 z-10 scale-105'
                              : isCompleted
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 font-extrabold'
                              : isRefined
                              ? 'bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 font-bold'
                              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                          }`}
                          title={`Letra ${letter}${isCompleted ? ' (Completada)' : ''}${isRefined ? ' (Calibración adaptada activa)' : ''}`}
                        >
                          <span>{letter}</span>
                          {isCompleted ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-0.5" />
                          ) : isRefined ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-0.5" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Encabezado del Reto Activo de la Letra */}
                <div className="flex items-start justify-between pt-1">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                      Reto Paso a Paso ({currentLetterIndex + 1} de 27)
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-[#0B1F3A] tracking-tight">
                      {currentLetterInfo.name}
                    </h3>
                  </div>

                  {/* Badge de Estado de la Letra */}
                  <div>
                    {completedLetters.has(currentLetter) ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Superada</span>
                      </span>
                    ) : isLetterCompleted ? (
                      <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold shadow-sm animate-bounce">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>¡Completada!</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
                        <span>Pendiente</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Tarjeta Visual de la Letra Objetivo */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-[#0B1F3A] to-slate-950 text-white flex items-center justify-between border border-slate-800 shadow-md">
                  <div className="space-y-1 min-w-0 pr-2">
                    <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest">
                      Postura Objetivo
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2">
                      {currentLetterInfo.handConfig}
                    </h4>
                    <div className="flex items-center space-x-2 pt-0.5">
                      <span className="text-[9px] px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold truncate">
                        {currentLetterInfo.isDynamic ? 'Dinámica' : 'Estática'}
                      </span>
                      <span className="text-[9px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold truncate">
                        63 Puntos Clave
                      </span>
                      {refinedLetters.has(currentLetter) && (
                        <span className="text-[9px] px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 font-semibold flex items-center space-x-1 truncate">
                          <Sparkles className="w-2.5 h-2.5 text-indigo-300" />
                          <span>Refinada</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-tr from-blue-600 to-emerald-400 flex items-center justify-center text-3xl sm:text-4xl font-mono font-black text-white shadow-xl shrink-0">
                    {currentLetter}
                  </div>
                </div>

                {/* Reproductor de Referencia en Bucle Sincronizado (Oficial INDISC CDMX) */}
                {currentVideoRef && (
                  <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm space-y-0">
                    {/* Barra Superior con Estado y Botón Discreto para Ocultar / Mostrar */}
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                        <span className="font-bold text-slate-800 flex items-center space-x-1.5 truncate">
                          <Video className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>Guía Oficial en Bucle ({currentLetter})</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowLoopVideo(!showLoopVideo)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center space-x-1 transition-colors px-2 py-0.5 rounded-lg hover:bg-slate-200/60 shrink-0"
                        title={showLoopVideo ? 'Ocultar video para ahorrar espacio' : 'Mostrar video en bucle'}
                      >
                        {showLoopVideo ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            <span>Ocultar</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-blue-600 font-bold">Ver Video</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Contenedor del Video en Bucle con Autoplay y Mute */}
                    {showLoopVideo ? (
                      <div className="p-2.5 bg-slate-950 space-y-2">
                        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800 shadow-inner">
                          {loopEmbedUrl ? (
                            <iframe
                              key={`loop-${currentLetter}-${currentVideoRef.videoId}`}
                              src={loopEmbedUrl}
                              title={`Referencia LSM en bucle Letra ${currentLetter} - INDISC CDMX`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="w-full h-full"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                              Video no disponible
                            </div>
                          )}
                        </div>

                        {/* Créditos Oficiales Visibles y Enlace */}
                        <div className="flex items-center justify-between text-[11px] text-slate-400 px-0.5">
                          <div className="flex items-center space-x-1.5 truncate">
                            <Globe className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">Fuente: <strong className="text-slate-300">INDISCAPACIDAD CDMX</strong></span>
                          </div>
                          <a
                            href={currentVideoRef.officialSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 hover:underline flex items-center space-x-1 font-semibold shrink-0 ml-2"
                            title="Ver en portal oficial de INDISCAPACIDAD CDMX"
                          >
                            <span>Portal Oficial</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      /* Vista colapsada discreta preservando créditos oficiales */
                      <div className="px-3 py-1.5 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="flex items-center space-x-1.5 truncate">
                          <Globe className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">Fuente: <strong className="text-slate-700">INDISCAPACIDAD CDMX</strong></span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowLoopVideo(true)}
                          className="text-[#2563EB] hover:underline font-bold text-[10px] shrink-0 ml-2"
                        >
                          Mostrar video
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Medidor de Verificación y Estabilidad de la Letra en Tiempo Real */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                      <span>Alineación de Postura</span>
                    </span>

                    {/* Estado o Porcentaje */}
                    <span className={`font-mono font-extrabold ${
                      !currentPrediction?.is_calibrated 
                        ? 'text-amber-600' 
                        : isLetterCompleted || (currentPrediction?.target_matched)
                        ? 'text-emerald-600'
                        : 'text-slate-500'
                    }`}>
                      {!currentPrediction?.is_calibrated 
                        ? 'Bloqueado' 
                        : isLetterCompleted 
                        ? '100%' 
                        : currentPrediction?.target_progress !== undefined
                        ? `${Math.round(currentPrediction.target_progress * 100)}%`
                        : (currentPrediction?.sign?.toUpperCase() === currentLetter 
                           ? `${Math.round((currentPrediction?.stability_progress || 0.5) * 100)}%` 
                           : '0%')}
                    </span>
                  </div>

                  {/* Barra de Progreso */}
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-150 ${
                        !currentPrediction?.is_calibrated 
                          ? 'bg-amber-400 w-0'
                          : isLetterCompleted || currentPrediction?.target_matched
                          ? 'bg-emerald-500'
                          : currentPrediction?.sign?.toUpperCase() === currentLetter
                          ? 'bg-amber-500'
                          : 'bg-blue-400'
                      }`}
                      style={{
                        width: !currentPrediction?.is_calibrated
                          ? '0%'
                          : isLetterCompleted
                          ? '100%'
                          : currentPrediction?.target_progress !== undefined
                          ? `${Math.round(currentPrediction.target_progress * 100)}%`
                          : currentPrediction?.sign?.toUpperCase() === currentLetter
                          ? `${Math.round((currentPrediction?.stability_progress || 0.5) * 100)}%`
                          : '0%'
                      }}
                    />
                  </div>

                  {/* Mensaje de Retroalimentación en Vivo */}
                  <div className="text-[11px] text-slate-600">
                    {!currentPrediction?.is_calibrated ? (
                      <span className="text-amber-800 font-medium flex items-center space-x-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Completa la calibración biométrica inicial para desbloquear el reto.</span>
                      </span>
                    ) : isLetterCompleted ? (
                      <span className="text-emerald-700 font-bold flex items-center space-x-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>¡Excelente! Has ejecutado la seña correctamente.</span>
                      </span>
                    ) : currentPrediction?.sign?.toUpperCase() === currentLetter ? (
                      <span className="text-amber-700 font-semibold flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                        <span>¡Postura detectada! Mantén la mano firme para validar.</span>
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        Imita la silueta guía en pantalla para registrar la letra {currentLetter}.
                      </span>
                    )}
                  </div>
                </div>

                {/* Guía Descriptiva y Consejos Oficiales */}
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-slate-700 space-y-1">
                    <span className="font-bold text-[#2563EB] block text-[11px] uppercase tracking-wider">
                      Instrucción de Postura:
                    </span>
                    <p className="leading-relaxed text-slate-600 text-[11px]">
                      {currentLetterInfo.description}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-amber-900 flex items-start space-x-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-[10px] uppercase tracking-wider block">
                        Consejo del Instructor:
                      </span>
                      <p className="text-[11px] text-amber-800 leading-normal">
                        {currentLetterInfo.tip}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Acciones de Reto y Refinamiento Personalizado con Cámara */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                {/* Botón Discreto para Refinar Letra con la Cámara del Usuario */}
                <button
                  type="button"
                  onClick={handleStartRefine}
                  disabled={isRefining || !isActive}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center space-x-2 transition-all ${
                    isRefining
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 animate-pulse'
                      : !isActive
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-400 shadow-sm'
                  }`}
                  title="Captura 18 fotogramas de tu postura para adaptar el clasificador exactamente a tu mano y guardarlo en disco"
                >
                  <Wand2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    {isRefining 
                      ? `Capturando tu postura: ${refineCount} / 18 fotogramas...` 
                      : `Refinar letra ${currentLetter} con mi cámara`}
                  </span>
                </button>

                {/* Botón Exclusivo para Administrador: Configuración Manual de Postura */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsManualPostureOpen(true)}
                    className="w-full py-2 px-3 rounded-xl border border-indigo-300/90 bg-indigo-50/80 hover:bg-indigo-100/90 text-indigo-950 text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-sm"
                    title="Configurar manualmente la postura de referencia de los dedos (Exclusivo Administrador)"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Configurar postura manual (Admin) - Letra {currentLetter}</span>
                  </button>
                )}

                {/* Botón de Enlace al Video Oficial de Referencia INDISC CDMX */}
                <button
                  type="button"
                  onClick={() => {
                    setGlossaryInitialSign(currentLetter);
                    setIsGlossaryOpen(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl border border-rose-200/90 bg-rose-50/70 hover:bg-rose-100/80 text-rose-800 text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-sm"
                  title="Abrir video oficial de referencia del Gobierno de la CDMX / INDISC para esta letra"
                >
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Consultar en Diccionario Completo (Letra {currentLetter})</span>
                </button>

                {refineSuccessMessage && (
                  <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center space-x-2 animate-fadeIn">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{refineSuccessMessage}</span>
                  </div>
                )}

                {/* Botones de Navegación del Reto */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handlePrevLetter}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center space-x-1.5 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRetryLetter}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold text-xs flex items-center space-x-1 transition-colors"
                    title="Reiniciar intento de esta letra"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reintentar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextLetter}
                    className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all ${
                      isLetterCompleted
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-400 ring-offset-1 animate-pulse'
                        : 'bg-[#2563EB] hover:bg-blue-700 text-white'
                    }`}
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <LsmSessionHistory
              history={history}
              onClearHistory={handleClearHistory}
              onOpenGlossary={() => setIsGlossaryOpen(true)}
            />
          )}
        </div>
      </div>

      {/* 4. Modal de Diccionario Académico y Dactilología */}
      <LsmGlossaryModal
        isOpen={isGlossaryOpen}
        onClose={() => {
          setIsGlossaryOpen(false);
          setGlossaryInitialSign(null);
        }}
        onSelectSign={(sign) => {
          const idx = (LSM_ALPHABET as readonly string[]).indexOf(sign.toUpperCase());
          if (idx !== -1) {
            handleSelectLetter(idx);
          }
        }}
        initialSign={glossaryInitialSign}
      />

      {/* 5. Modal de Configuración Manual de Postura (Exclusivo para Administrador) */}
      {isAdmin && (
        <LsmManualPostureModal
          isOpen={isManualPostureOpen}
          onClose={() => setIsManualPostureOpen(false)}
          letter={currentLetter}
          onSaved={(_savedLetter) => {
            fetchRefinementStatus();
          }}
        />
      )}
    </div>
  );
};
