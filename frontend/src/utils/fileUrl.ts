/**
 * Normaliza la URL de un archivo para que apunte directamente al servidor Backend
 * y no al host del Frontend (evitando errores 404 en localhost:3000).
 */
export const getFullFileUrl = (relativeOrAbsoluteUrl?: string | null): string => {
  if (!relativeOrAbsoluteUrl) return '';

  // Si ya es una URL absoluta (http/https), retornarla directamente
  if (relativeOrAbsoluteUrl.startsWith('http://') || relativeOrAbsoluteUrl.startsWith('https://')) {
    return relativeOrAbsoluteUrl;
  }

  // Obtener la URL base del backend desde variables de entorno
  const apiBase = 
    (import.meta.env.VITE_API_URL as string | undefined) || 
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || 
    'http://localhost:5000/api';

  // Remover '/api' o '/api/' al final para obtener la raíz del servidor Express
  const serverRoot = apiBase.replace(/\/api\/?$/, '');

  // Asegurar que la ruta comience con '/'
  const cleanPath = relativeOrAbsoluteUrl.startsWith('/') 
    ? relativeOrAbsoluteUrl 
    : `/${relativeOrAbsoluteUrl}`;

  return `${serverRoot}${cleanPath}`;
};
