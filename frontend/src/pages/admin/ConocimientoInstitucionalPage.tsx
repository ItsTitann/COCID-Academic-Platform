import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  BookOpen, 
  FileText, 
  Trash2, 
  RefreshCw, 
  AlertCircle, 
  ShieldCheck, 
  Layers, 
  Search, 
  Calendar, 
  HardDrive, 
  Check, 
  X, 
  Download,
  FileCheck,
  CheckCircle2,
  Loader2,
  Eye
} from 'lucide-react';
import { similarityService } from '../../services/similarityService';
import type { InstitutionalDocument } from '../../types/similarity.types';
import { getFullFileUrl } from '../../utils/fileUrl';
import { PdfPreviewModal } from '../../components/common/PdfPreviewModal';

export const ConocimientoInstitucionalPage: React.FC = () => {
  const [documents, setDocuments] = useState<InstitutionalDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deletingDoc, setDeletingDoc] = useState<InstitutionalDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<InstitutionalDocument | null>(null);

  // Filtro de búsqueda
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Mensajes de retroalimentación
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cargar exclusivamente documentos aprobados (base activa RAG)
  const fetchDocuments = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      // Obtenemos solo los documentos con estado APPROVED
      const res = await similarityService.getInstitutionalDocuments('APPROVED');
      if (res.data) {
        setDocuments(res.data);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || err.message || 'Error al cargar el acervo institucional.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const showFeedback = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMessage(msg);
      setTimeout(() => setSuccessMessage(null), 6000);
    } else {
      setErrorMessage(msg);
      setTimeout(() => setErrorMessage(null), 7000);
    }
  };

  // Formato de tamaño de archivo (KB / MB)
  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 KB';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Formato de fecha
  const formatDate = (dateString: string): string => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  // Confirmar y procesar la eliminación / baja del documento del acervo
  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;

    try {
      setIsDeleting(true);
      setErrorMessage(null);

      await similarityService.deleteInstitutionalDocument(deletingDoc.id);

      showFeedback(
        'success',
        `El documento "${deletingDoc.title}" ha sido eliminado y purgado exitosamente de la base de vectores RAG.`
      );

      setDeletingDoc(null);
      await fetchDocuments();
    } catch (err: any) {
      showFeedback(
        'error',
        err.response?.data?.message || err.message || 'Error al eliminar el documento del acervo.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtrado de documentos activos según el término de búsqueda
  const filteredDocs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return documents;

    return documents.filter((doc) => {
      const titleMatch = doc.title.toLowerCase().includes(term);
      const fileMatch = doc.fileName.toLowerCase().includes(term);
      const uploaderMatch = doc.uploadedBy
        ? `${doc.uploadedBy.nombre} ${doc.uploadedBy.apellido} ${doc.uploadedBy.email}`.toLowerCase().includes(term)
        : false;
      return titleMatch || fileMatch || uploaderMatch;
    });
  }, [documents, searchTerm]);

  // Métricas del acervo activo
  const totalBytes = useMemo(() => {
    return documents.reduce((acc, d) => acc + (d.fileSize || 0), 0);
  }, [documents]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado Principal */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0B1F3A] to-[#2563EB] flex items-center justify-center text-white shadow-md">
            <BookOpen className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#0B1F3A]">
                Base de Conocimiento Institucional
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
                Acervo Activo
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Repositorio de documentos académicos indexados y vectorizados para el contraste de similitud local y RAG.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchDocuments}
            disabled={isLoading || isDeleting}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            title="Recargar acervo activo"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Alertas de Notificación */}
      {successMessage && (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs sm:text-sm shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button 
            type="button"
            onClick={() => setSuccessMessage(null)} 
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs sm:text-sm shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button 
            type="button"
            onClick={() => setErrorMessage(null)} 
            className="text-rose-600 hover:text-rose-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tarjetas de Métricas Exclusivas del Acervo Activo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Documentos Activos en RAG */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Documentos Indexados
            </span>
            <div className="text-2xl font-black text-emerald-600 mt-1 flex items-baseline gap-1.5">
              <span>{documents.length}</span>
              <span className="text-xs font-normal text-slate-500">en acervo</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Disponibles para contrastación RAG
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FileCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Volumen del Acervo */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Almacenamiento Activo
            </span>
            <div className="text-2xl font-black text-[#0B1F3A] mt-1">
              {formatFileSize(totalBytes)}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Archivos PDF validados y seguros
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
        </div>

        {/* Motor Vectorial RAG */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Motor Vectorial NLP
            </span>
            <div className="text-base font-bold text-[#0B1F3A] mt-1 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#14B8A6]" />
              <span>Cosenos / 768-D</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Indexación semántica en Python
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#14B8A6] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Verificación de Integridad */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Filtro Anti-Inyección
            </span>
            <div className="text-base font-bold text-[#0B1F3A] mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>%PDF- Verificado</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Cabecera y contenido sanitizado
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Contenedor Principal: Vista Única de Documentos Activos */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Barra Superior con Buscador */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por título, nombre de archivo o remitente..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#2563EB] bg-white outline-none"
            />
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Mostrando <strong>{filteredDocs.length}</strong> de <strong>{documents.length}</strong> documentos
          </div>
        </div>

        {/* Tabla / Listado de Documentos Activos */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#2563EB]" />
              <p className="text-xs font-semibold">Cargando base de conocimiento activa...</p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-3">
              <FileText className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">
                {searchTerm ? 'No se encontraron documentos que coincidan con la búsqueda.' : 'No hay documentos aprobados en la base de conocimiento.'}
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Los profesores y administradores pueden proponer documentos PDF desde el Módulo de Similitud Académica para su validación e indexación.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3.5 px-4">Documento</th>
                  <th className="py-3.5 px-4">Archivo / Peso</th>
                  <th className="py-3.5 px-4">Propuesto Por</th>
                  <th className="py-3.5 px-4">Fecha de Indexación</th>
                  <th className="py-3.5 px-4 text-center">Estado RAG</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Título y Detalles */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-bold text-[#0B1F3A] truncate" title={doc.title}>
                        {doc.title}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                        ID: {doc.id}
                      </div>
                    </td>

                    {/* Archivo y Tamaño */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium truncate max-w-[200px]" title={doc.fileName}>
                        <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                        <span className="truncate">{doc.fileName}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formatFileSize(doc.fileSize)}
                      </div>
                    </td>

                    {/* Remitente */}
                    <td className="py-3.5 px-4">
                      {doc.uploadedBy ? (
                        <div>
                          <div className="font-semibold text-slate-800">
                            {doc.uploadedBy.nombre} {doc.uploadedBy.apellido}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {doc.uploadedBy.email}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Administración</span>
                      )}
                    </td>

                    {/* Fecha */}
                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDate(doc.updatedAt || doc.createdAt)}</span>
                      </div>
                    </td>

                    {/* Estado */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Vectorizado</span>
                      </span>
                    </td>

                    {/* Acciones */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Botón Previsualizar PDF en Modal */}
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] hover:bg-blue-100 border border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                          title="Previsualizar documento PDF"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Previsualizar</span>
                        </button>

                        {/* Descarga Directa con URL al Backend */}
                        <a
                          href={getFullFileUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={doc.fileName}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-slate-100 transition-colors"
                          title="Descargar archivo PDF"
                        >
                          <Download className="w-4 h-4" />
                        </a>

                        {/* Botón Eliminar / Dar de Baja */}
                        <button
                          type="button"
                          onClick={() => setDeletingDoc(doc)}
                          disabled={isDeleting}
                          className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Eliminar y purgar del acervo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de Confirmación para Eliminar / Dar de Baja */}
      {deletingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2 text-rose-600">
                <Trash2 className="w-5 h-5" />
                <h3 className="text-base font-bold text-[#0B1F3A]">Dar de Baja del Acervo</h3>
              </div>
              <button 
                type="button"
                onClick={() => setDeletingDoc(null)}
                disabled={isDeleting}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                ¿Estás seguro de que deseas eliminar permanentemente el documento{' '}
                <strong className="text-slate-800">"{deletingDoc.title}"</strong> de la base de conocimiento institucional?
              </p>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-700 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Efecto de la operación
                </div>
                <p>
                  Esta acción eliminará el archivo PDF de los servidores y purgará todos los vectores semánticos generados en el microservicio FastAPI. Los futuros análisis de similitud no contrastarán contra este documento.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingDoc(null)}
                  disabled={isDeleting}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Purgando Vectores...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Confirmar Eliminación</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal de Previsualización de Documento PDF */}
      <PdfPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        fileUrl={previewDoc?.fileUrl || ''}
        title={previewDoc?.title}
        fileName={previewDoc?.fileName}
      />
    </div>
  );
};
