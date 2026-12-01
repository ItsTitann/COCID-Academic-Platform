import React, { useState } from 'react';
import { 
  History, 
  Save, 
  Trash2, 
  Copy, 
  Check, 
  Volume2, 
  Award, 
  Clock, 
  Sparkles,
  BookOpen
} from 'lucide-react';
import type { LsmGesturePrediction, LsmSessionRecord } from '../../../types/lsm.types';
import { lsmService } from '../../../services/lsmService';

interface LsmSessionHistoryProps {
  history: LsmGesturePrediction[];
  onClearHistory: () => void;
  onOpenGlossary: () => void;
}

export const LsmSessionHistory: React.FC<LsmSessionHistoryProps> = ({
  history,
  onClearHistory,
  onOpenGlossary,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<LsmSessionRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'CURRENT' | 'SAVED'>('CURRENT');
  const [isLoadingSaved, setIsLoadingSaved] = useState<boolean>(false);

  // Estadísticas agregadas de la sesión actual
  const validHistory = history.filter(
    (h) => h.confidence >= 50 && !h.sign.includes('ESPERANDO') && !h.sign.includes('DETECTANDO')
  );
  const totalSigns = validHistory.length;
  const avgAccuracy = totalSigns > 0
    ? validHistory.reduce((acc, h) => acc + h.confidence, 0) / totalSigns
    : 0;

  // Copiar transcripción continua
  const handleCopy = () => {
    const text = validHistory.map((h) => h.sign).join(' ');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Reproducir sonido de seña
  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.toLowerCase());
      utterance.lang = 'es-MX';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Guardar sesión en base de datos
  const handleSaveSession = async () => {
    if (totalSigns === 0) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await lsmService.saveSession(totalSigns, parseFloat(avgAccuracy.toFixed(1)), validHistory);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('[LsmSessionHistory] Error al persistir sesión:', err);
      setSaveError('No se pudo guardar la sesión. Verifica tu conexión.');
    } finally {
      setIsSaving(false);
    }
  };

  // Cargar historial de sesiones guardadas
  const loadSavedSessions = async () => {
    setActiveTab('SAVED');
    setIsLoadingSaved(true);
    try {
      const records = await lsmService.getSessions();
      setSavedSessions(records);
    } catch (err) {
      console.error('[LsmSessionHistory] Error al cargar sesiones guardadas:', err);
    } finally {
      setIsLoadingSaved(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
      {/* 1. Encabezado del Panel Lateral */}
      <div className="p-4 bg-[#0B1F3A] text-white space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Historial de Sesión</h3>
              <p className="text-[11px] text-slate-400">Transcripción y métricas en tiempo real</p>
            </div>
          </div>

          <button
            onClick={onOpenGlossary}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 border border-slate-700 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-400" />
            <span>Glosario LSM</span>
          </button>
        </div>

        {/* Pestañas de Navegación: Sesión Actual vs Guardadas */}
        <div className="flex rounded-xl bg-slate-900/80 p-1 border border-slate-800 text-xs font-medium">
          <button
            onClick={() => setActiveTab('CURRENT')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'CURRENT'
                ? 'bg-[#2563EB] text-white shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sesión Actual ({totalSigns})
          </button>
          <button
            onClick={loadSavedSessions}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'SAVED'
                ? 'bg-[#2563EB] text-white shadow-sm font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sesiones Previas
          </button>
        </div>

        {/* Resumen KPI de la Sesión Actual */}
        {activeTab === 'CURRENT' && (
          <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
            <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/80">
              <span className="text-[10px] text-slate-400 block font-sans">Señas Traducidas</span>
              <span className="text-xl font-extrabold text-white">{totalSigns}</span>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700/80">
              <span className="text-[10px] text-slate-400 block font-sans">Precisión Media</span>
              <span className="text-xl font-extrabold text-emerald-400">
                {avgAccuracy > 0 ? `${avgAccuracy.toFixed(1)}%` : '--'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Barra de Acciones del Historial */}
      {activeTab === 'CURRENT' && totalSigns > 0 && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSaveSession}
              disabled={isSaving}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1.5 transition-all shadow-sm ${
                saveSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#2563EB] hover:bg-blue-700 text-white'
              }`}
            >
              {saveSuccess ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaving ? 'Guardando...' : saveSuccess ? 'Guardada' : 'Guardar Sesión'}</span>
            </button>

            <button
              onClick={handleCopy}
              className="p-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors"
              title="Copiar Transcripción"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            onClick={onClearHistory}
            className="p-2 rounded-xl bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-600 text-slate-500 transition-colors"
            title="Limpiar Historial"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Alerta de Error de Guardado */}
      {saveError && (
        <div className="p-2 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs text-center font-medium">
          {saveError}
        </div>
      )}

      {/* 3. Contenedor de Lista con Scroll */}
      <div className="flex-1 p-3.5 space-y-2.5 overflow-y-auto custom-scrollbar">
        {activeTab === 'CURRENT' ? (
          validHistory.length > 0 ? (
            validHistory.slice().reverse().map((item, idx) => {
              const formattedTime = new Date(item.timestamp * 1000).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              });

              const isAcademic = item.category === 'academic_vocabulary';
              const isGreeting = item.category === 'greetings';

              return (
                <div
                  key={`${item.timestamp}-${idx}`}
                  className="p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold font-mono text-sm shrink-0 ${
                      isAcademic
                        ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                        : isGreeting
                        ? 'bg-amber-50 text-[#D4AF37] border border-amber-200'
                        : 'bg-emerald-50 text-[#10B981] border border-emerald-200'
                    }`}>
                      {item.sign.length <= 2 ? item.sign : <Sparkles className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-sm font-bold text-slate-900 truncate font-mono">
                          {item.sign}
                        </h4>
                        <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full border ${
                          isAcademic
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : isGreeting
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {isAcademic ? 'Académico' : isGreeting ? 'Cortesía' : 'Abecedario'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{formattedTime}</span>
                      </div>
                    </div>
                  </div>

                  {/* Precisión y Botón de Audio */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-lg border ${
                      item.confidence >= 85
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : item.confidence >= 70
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {item.confidence.toFixed(1)}%
                    </span>

                    <button
                      onClick={() => handleSpeak(item.sign)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 transition-colors"
                      title="Pronunciar en voz alta"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-300 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">Sin señas detectadas aún</p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1">
                  Enciende la cámara y realiza señas dentro del recuadro para registrarlas automáticamente.
                </p>
              </div>
            </div>
          )
        ) : (
          /* Pestaña de Sesiones Guardadas */
          isLoadingSaved ? (
            <div className="text-center py-12 text-slate-400 text-xs font-medium">
              Cargando historial de sesiones previas...
            </div>
          ) : savedSessions.length > 0 ? (
            savedSessions.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Sesión de Práctica
                  </span>
                  <span className="text-xs font-bold font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {rec.accuracy.toFixed(1)}% ACC
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{rec.totalSigns} señas registradas</span>
                  <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Award className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">No tienes sesiones guardadas todavía.</p>
            </div>
          )
        )}
      </div>

      {/* 4. Pie Informativo del Módulo */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
        <span>COCID Visión Artificial LSM</span>
        <span className="font-mono text-[10px] text-slate-400">MOTOR v2.1</span>
      </div>
    </div>
  );
};
