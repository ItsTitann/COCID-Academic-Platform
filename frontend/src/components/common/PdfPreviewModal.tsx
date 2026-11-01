import React from 'react';
import { 
  X, 
  ExternalLink, 
  Download, 
  FileText, 
  ShieldCheck 
} from 'lucide-react';
import { getFullFileUrl } from '../../utils/fileUrl';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  title?: string;
  fileName?: string;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  isOpen,
  onClose,
  fileUrl,
  title,
  fileName,
}) => {
  if (!isOpen || !fileUrl) return null;

  const fullUrl = getFullFileUrl(fileUrl);
  const displayTitle = title || fileName || 'Documento Institucional';

  const handleOpenInNewTab = () => {
    window.open(fullUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
        {/* Cabecera del Visor */}
        <div className="p-3.5 sm:p-4 bg-[#0B1F3A] text-white flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 rounded-xl bg-blue-600/30 text-blue-300 border border-blue-500/30 shrink-0">
              <FileText className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold truncate max-w-md" title={displayTitle}>
                  {displayTitle}
                </h3>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  <span>PDF Auditado</span>
                </span>
              </div>
              {fileName && (
                <p className="text-[11px] text-slate-400 font-mono truncate">
                  {fileName}
                </p>
              )}
            </div>
          </div>

          {/* Botones de Cabecera */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenInNewTab}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white transition-colors cursor-pointer border border-slate-700/60"
              title="Abrir en pestaña nueva del navegador"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#14B8A6]" />
              <span className="hidden md:inline">Pestaña Nueva</span>
            </button>

            <a
              href={fullUrl}
              download={fileName || 'documento.pdf'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] hover:bg-blue-600 text-white transition-colors cursor-pointer shadow-sm"
              title="Descargar archivo PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Descargar</span>
            </a>

            <div className="h-5 w-px bg-slate-700/80 mx-1 hidden sm:block" />

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Cerrar visor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cuerpo del Visor con iframe nativo */}
        <div className="flex-1 bg-slate-900 relative">
          <iframe
            src={`${fullUrl}#toolbar=1&navpanes=1`}
            className="w-full h-full border-0 bg-white"
            title={displayTitle}
          />
        </div>

        {/* Pie Informativo */}
        <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-600 gap-2">
          <span className="truncate">
            URL del servidor: <strong className="font-mono text-slate-700">{fullUrl}</strong>
          </span>
          <div className="flex items-center space-x-2 shrink-0">
            <span>¿Problemas para previsualizar?</span>
            <button
              type="button"
              onClick={handleOpenInNewTab}
              className="font-bold text-[#2563EB] hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>Abrir directamente aquí</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
