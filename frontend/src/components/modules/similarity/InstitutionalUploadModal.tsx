import React, { useState } from 'react';
import { 
  X, 
  UploadCloud, 
  FileText, 
  ShieldCheck, 
  RefreshCw, 
  AlertCircle 
} from 'lucide-react';
import { similarityService } from '../../../services/similarityService';

interface InstitutionalUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export const InstitutionalUploadModal: React.FC<InstitutionalUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [docTitle, setDocTitle] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 KB';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);

    // Validación estricta de PDF
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMessage('Formato inválido. Solo se admiten archivos PDF (.pdf) estrictamente.');
      e.target.value = '';
      return;
    }

    // Límite estricto de 10 MB
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('El documento excede el límite estricto de 10 MB.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    if (!docTitle) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Por favor selecciona un archivo PDF válido.');
      return;
    }
    if (!docTitle.trim()) {
      setErrorMessage('Por favor ingresa un título descriptivo para el documento.');
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage(null);

      await similarityService.uploadInstitutionalDocument(selectedFile, docTitle.trim());

      const successMsg = `Documento institucional "${docTitle.trim()}" enviado exitosamente a revisión administrativa.`;
      if (onSuccess) {
        onSuccess(successMsg);
      }

      // Reset y cerrar modal
      setSelectedFile(null);
      setDocTitle('');
      onClose();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || err.message || 'Error al subir documento institucional.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-[#2563EB]" />
            <h3 className="text-base font-bold text-[#0B1F3A]">Proponer Documento PDF</h3>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mensaje de Error */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Título Institucional del Documento
            </label>
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="ej. Tesis Doctoral: Algoritmos de Detección de Patrones en Lengua de Señas"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Archivo Manuscrito (PDF Estricto, máx. 10 MB)
            </label>
            <div className="border-2 border-dashed border-slate-300 hover:border-[#2563EB] rounded-xl p-6 text-center transition-colors bg-slate-50/50">
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                id="modalInstitutionalFileInput"
                className="hidden"
              />
              <label htmlFor="modalInstitutionalFileInput" className="cursor-pointer block space-y-2">
                <FileText className="w-8 h-8 mx-auto text-[#2563EB]" />
                <div className="text-xs font-semibold text-slate-700">
                  {selectedFile ? selectedFile.name : 'Haz clic para seleccionar el archivo PDF'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {selectedFile 
                    ? `Tamaño: ${formatFileSize(selectedFile.size)}`
                    : 'Solo archivos .pdf con cabecera legítima. Máximo 10 MB.'}
                </div>
              </label>
            </div>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              Seguridad y Filtro Anti-Inyección
            </div>
            <p className="text-[11px] text-amber-700 leading-relaxed">
              El archivo pasará por verificación binaria de cabecera mágica (%PDF-) y su contenido será depurado ignorando flujos ejecutables y scripts incrustados.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg shadow-md transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Subiendo y Validando...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Enviar a Revisión</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
