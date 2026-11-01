import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  FileCode, 
  CheckCircle2, 
  Trash2, 
  Sparkles, 
  AlertCircle,
  FileCheck2,
  Cpu,
  Gauge,
  Clock
} from 'lucide-react';
import type { DailyQuotaInfo } from '../../../types/similarity.types';

interface SimilarityUploadProps {
  onFileSelected: (file: File) => void;
  onStartAnalysis: () => void;
  selectedFile: File | null;
  onClearFile: () => void;
  isUploading?: boolean;
  isProcessing?: boolean;
  error?: string | null;
  dailyQuota?: DailyQuotaInfo | null;
}

export const SimilarityUpload: React.FC<SimilarityUploadProps> = ({
  onFileSelected,
  onStartAnalysis,
  selectedFile,
  onClearFile,
  isUploading = false,
  isProcessing = false,
  error = null,
  dailyQuota = null,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Límite estricto de 2 MB para análisis de similitud (~5,000 palabras / 15 páginas)
  const MAX_FILE_SIZE = 2 * 1024 * 1024;
  const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'doc', 'txt'];

  const validateAndSelectFile = (file: File) => {
    setValidationError(null);

    // Validación de cuota diaria previa
    if (dailyQuota && !dailyQuota.hasQuota) {
      setValidationError('Has alcanzado el límite de 10 análisis diarios. Tu cuota se renovará automáticamente al inicio de mañana.');
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || '';

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setValidationError('Formato no compatible. Únicamente se admiten archivos PDF (.pdf), Word (.docx, .doc) y Texto Plano (.txt).');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setValidationError('El archivo excede el tamaño máximo permitido de 2 MB (máx. ~5,000 palabras / 15 páginas). Por favor suba un documento más ligero.');
      return;
    }

    onFileSelected(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (dailyQuota && !dailyQuota.hasQuota) return;
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (dailyQuota && !dailyQuota.hasQuota) {
      setValidationError('Has alcanzado el límite de 10 análisis diarios. Tu cuota se renovará automáticamente mañana.');
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndSelectFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      validateAndSelectFile(file);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return <FileText className="w-8 h-8 text-rose-500" />;
    }
    if (ext === 'docx' || ext === 'doc') {
      return <FileText className="w-8 h-8 text-[#2563EB]" />;
    }
    return <FileCode className="w-8 h-8 text-[#14B8A6]" />;
  };

  const isQuotaExceeded = dailyQuota !== null && !dailyQuota.hasQuota;

  return (
    <div className="space-y-6">
      {/* Banner de Monitoreo de Cuota Diaria (10 escaneos/día) */}
      {dailyQuota && (
        <div className={`p-4 rounded-2xl border transition-all shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
          isQuotaExceeded
            ? 'bg-amber-50/90 border-amber-300 text-amber-950'
            : 'bg-white border-slate-200 text-[#0B1F3A]'
        }`}>
          <div className="flex items-center space-x-3.5">
            <div className={`p-2.5 rounded-xl shrink-0 ${
              isQuotaExceeded
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-blue-50 text-[#2563EB]'
            }`}>
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Cuota Diaria de Análisis:
                </span>
                <span className={`text-xs font-black font-mono px-2 py-0.5 rounded-md ${
                  isQuotaExceeded
                    ? 'bg-amber-200 text-amber-900'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {dailyQuota.dailyScansCount} / {dailyQuota.maxDailyScans} escaneos hoy
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {isQuotaExceeded ? (
                  <span className="font-semibold text-amber-800 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 inline mr-1" />
                    Has consumido tus 10 escaneos del día. Tu cuota se renovará automáticamente al inicio del día de mañana.
                  </span>
                ) : (
                  <span>
                    Tienes <strong className="text-[#2563EB]">{dailyQuota.remainingScans}</strong> {dailyQuota.remainingScans === 1 ? 'análisis disponible' : 'análisis disponibles'} el día de hoy (renovación diaria a las 00:00 hrs).
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Barra de progreso de consumo de cuota */}
          <div className="w-full sm:w-44 flex flex-col space-y-1.5 shrink-0">
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div
                className={`h-full transition-all duration-700 rounded-full ${
                  isQuotaExceeded ? 'bg-amber-500' : 'bg-[#2563EB]'
                }`}
                style={{ width: `${Math.min(100, (dailyQuota.dailyScansCount / dailyQuota.maxDailyScans) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
              <span>{Math.round((dailyQuota.dailyScansCount / dailyQuota.maxDailyScans) * 100)}% consumido</span>
              <span className="font-bold text-slate-600">{dailyQuota.remainingScans} restantes</span>
            </div>
          </div>
        </div>
      )}

      {/* Alertas de error / rechazo */}
      {(validationError || error) && (
        <div className="flex items-start space-x-3 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Restricción de Carga o Análisis</p>
            <p className="text-rose-700 text-xs mt-0.5 leading-relaxed">{validationError || error}</p>
          </div>
        </div>
      )}

      {/* Zona Drag & Drop o Archivo Seleccionado */}
      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => {
            if (isQuotaExceeded) {
              setValidationError('Has alcanzado el límite de 10 análisis diarios. Tu cuota se renovará mañana.');
              return;
            }
            fileInputRef.current?.click();
          }}
          className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-200 group ${
            isQuotaExceeded
              ? 'border-slate-200 bg-slate-50/70 cursor-not-allowed opacity-75'
              : isDragOver
              ? 'border-[#2563EB] bg-blue-50/70 scale-[1.01] cursor-pointer'
              : 'border-slate-300 hover:border-[#2563EB] bg-white hover:bg-slate-50/80 shadow-sm cursor-pointer'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt"
            disabled={isQuotaExceeded}
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all shadow-inner ${
            isQuotaExceeded
              ? 'bg-slate-200 text-slate-400'
              : 'bg-blue-50 text-[#2563EB] group-hover:scale-110 group-hover:bg-[#2563EB] group-hover:text-white'
          }`}>
            <UploadCloud className="w-10 h-10 transition-colors" />
          </div>

          <h3 className="text-lg font-bold text-[#0B1F3A] mb-1">
            {isQuotaExceeded
              ? 'Cuota diaria de análisis alcanzada para hoy'
              : 'Arrastra tu manuscrito o haz clic para examinar'}
          </h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-4">
            {isQuotaExceeded
              ? 'Has alcanzado el límite de 10 escaneos diarios. La plataforma habilitará automáticamente nuevos análisis mañana a las 00:00 hrs.'
              : 'Carga artículos científicos, tesis o avances de investigación para contrastar originalidad y asistencia IA.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs font-semibold text-slate-600">
            <span className="px-2.5 py-1 bg-slate-100 rounded-lg border border-slate-200 text-slate-700">
              PDF (.pdf)
            </span>
            <span className="px-2.5 py-1 bg-slate-100 rounded-lg border border-slate-200 text-slate-700">
              Word (.docx, .doc)
            </span>
            <span className="px-2.5 py-1 bg-slate-100 rounded-lg border border-slate-200 text-slate-700">
              Texto Plano (.txt)
            </span>
            <span className="px-2.5 py-1 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-200 font-bold">
              Límite estricto: 2 MB (~5,000 palabras / 15 pág.)
            </span>
          </div>
        </div>
      ) : (
        /* Tarjeta de Archivo Seleccionado */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start space-x-4 min-w-0">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl shrink-0 shadow-sm">
                {getFileIcon(selectedFile.name)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Documento verificado dentro del límite (2 MB)</span>
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A] truncate mt-1">
                  {selectedFile.name}
                </h3>
                <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1">
                  <span className="font-mono font-semibold text-slate-700">{formatFileSize(selectedFile.size)}</span>
                  <span>•</span>
                  <span>{selectedFile.type || 'Documento de texto'}</span>
                  <span>•</span>
                  <span>Listo para análisis NLP</span>
                </div>
              </div>
            </div>

            {!isUploading && !isProcessing && (
              <button
                type="button"
                onClick={onClearFile}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0"
                title="Quitar archivo"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Botón de Acción Principal */}
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>Inferencia de similitud semántica y detección probabilística de IA</span>
            </div>

            <button
              type="button"
              onClick={onStartAnalysis}
              disabled={isUploading || isProcessing || isQuotaExceeded}
              className={`w-full sm:w-auto px-7 py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center space-x-2.5 transition-all shadow-md ${
                isQuotaExceeded
                  ? 'bg-slate-400 cursor-not-allowed'
                  : isUploading || isProcessing
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-[#2563EB] hover:bg-blue-700 hover:shadow-lg hover:shadow-[#2563EB]/25 active:scale-[0.98]'
              }`}
            >
              <Cpu className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
              <span>
                {isQuotaExceeded
                  ? 'CUOTA DIARIA AGOTADA (10/10)'
                  : isProcessing
                  ? 'ANALIZANDO DOCUMENTO...'
                  : isUploading
                  ? 'CARGANDO ARCHIVO...'
                  : 'INICIAR ANÁLISIS DE SIMILITUD'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Fila de Especificaciones y Buenas Prácticas Institucionales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-start space-x-3">
          <div className="p-2 rounded-lg bg-blue-50 text-[#2563EB] shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-[#0B1F3A]">Límite Óptimo de 2 MB</h4>
            <p className="text-slate-500 mt-0.5">
              Optimizado para hasta 5,000 palabras / 15 páginas para máxima precisión y rapidez de respuesta.
            </p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-start space-x-3">
          <div className="p-2 rounded-lg bg-amber-50 text-[#D4AF37] shrink-0">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-[#0B1F3A]">Cuota Diaria de 10 Análisis</h4>
            <p className="text-slate-500 mt-0.5">
              Protege el presupuesto de tokens institucional y evita saturación de peticiones concurrentes.
            </p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-start space-x-3">
          <div className="p-2 rounded-lg bg-teal-50 text-[#14B8A6] shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-[#0B1F3A]">Custodia Segura COCID</h4>
            <p className="text-slate-500 mt-0.5">
              Manuscritos resguardados bajo política de expiración programada (TTL de 5 días con aviso preventivo).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
