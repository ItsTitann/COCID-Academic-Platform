import React, { useState, useEffect, useCallback } from 'react';
import { 
  Cpu, 
  KeyRound, 
  PlusCircle, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Copy, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Trash2, 
  Sliders, 
  RotateCcw, 
  Sparkles, 
  Activity, 
  Check, 
  Layers,
  Globe,
  Zap,
  Radio,
  X
} from 'lucide-react';
import { 
  configService, 
  type AiConfiguration, 
  type CreateAiConfigInput,
  type TestConnectionResult 
} from '../../services/configService';

interface ProviderPreset {
  id: string;
  name: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultEndpoint?: string;
  keyPlaceholder: string;
  description: string;
  badgeColor: string;
}

const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'Gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-1.5-flash',
    suggestedModels: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-exp'],
    keyPlaceholder: 'AIzaSy...',
    description: 'Modelos de Google AI Studio con ventana masiva de contexto de 1M tokens.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'Groq',
    name: 'Groq Cloud',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
    defaultEndpoint: 'https://api.groq.com/openai/v1',
    keyPlaceholder: 'gsk_...',
    description: 'Inferencia ultra veloz en silicio LPU para LLaMA 3.3 y Mixtral.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    id: 'OpenRouter',
    name: 'OpenRouter',
    defaultModel: 'deepseek/deepseek-chat',
    suggestedModels: ['deepseek/deepseek-chat', 'meta-llama/llama-3.3-70b-instruct', 'google/gemini-flash-1.5'],
    defaultEndpoint: 'https://openrouter.ai/api/v1',
    keyPlaceholder: 'sk-or-v1-...',
    description: 'Enrutador unificado con acceso a DeepSeek, LLaMA, Claude y Mistral.',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    id: 'OpenAI',
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'o1-mini'],
    defaultEndpoint: 'https://api.openai.com/v1',
    keyPlaceholder: 'sk-proj-...',
    description: 'Modelos emblemáticos GPT-4o para razonamiento e integridad académica.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'Anthropic',
    name: 'Anthropic (Claude)',
    defaultModel: 'claude-3-5-sonnet-20241022',
    suggestedModels: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'],
    defaultEndpoint: 'https://api.anthropic.com/v1',
    keyPlaceholder: 'sk-ant-api03-...',
    description: 'Claude 3.5 Sonnet para análisis profundo de literatura científica y síntesis.',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    id: 'Cohere',
    name: 'Cohere',
    defaultModel: 'command-r-plus',
    suggestedModels: ['command-r-plus', 'command-r'],
    defaultEndpoint: 'https://api.cohere.com/v2',
    keyPlaceholder: 'co-...',
    description: 'Modelos Command R+ optimizados para flujos empresariales de recuperación.',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'Ollama',
    name: 'Ollama (Local / On-Premise)',
    defaultModel: 'llama3',
    suggestedModels: ['llama3', 'mistral', 'qwen2.5'],
    defaultEndpoint: 'http://localhost:11434/v1',
    keyPlaceholder: 'ollama (o dejar vacío si no requiere auth)',
    description: 'Inferencia 100% privada dentro de tu red local sin depender de internet.',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  {
    id: 'Custom',
    name: 'Endpoint Genérico (OpenAI Compatible)',
    defaultModel: 'custom-model',
    suggestedModels: ['custom-model'],
    defaultEndpoint: 'https://api.tu-servidor.com/v1',
    keyPlaceholder: 'sk-...',
    description: 'Conecta cualquier servidor vLLM, LM Studio, Azure o TGI compatible con completions.',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

export const ConfiguracionPage: React.FC = () => {
  const [configs, setConfigs] = useState<AiConfiguration[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [actionId, setActionId] = useState<string | null>(null);
  
  // Mensajes de retroalimentación
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Estados de revelación de API Key y copiado
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal para agregar nueva API Key
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [formData, setFormData] = useState<CreateAiConfigInput>({
    providerName: 'Gemini',
    modelName: 'gemini-1.5-flash',
    apiKey: '',
    endpointUrl: '',
    tokenLimit: 1000000,
    isActive: true,
  });

  // Estado de prueba de conexión en vivo dentro del modal
  const [isTestingLive, setIsTestingLive] = useState<boolean>(false);
  const [liveTestResult, setLiveTestResult] = useState<TestConnectionResult | null>(null);

  // Modal para editar límite
  const [editingConfig, setEditingConfig] = useState<AiConfiguration | null>(null);
  const [editLimit, setEditLimit] = useState<number>(1000000);

  // Cargar configuraciones desde el backend
  const fetchConfigs = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await configService.getAiConfigs();
      if (res.data) {
        setConfigs(res.data);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || err.message || 'Error al cargar configuraciones de IA.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  // Limpiar mensajes temporales
  const showFeedback = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMessage(msg);
      setTimeout(() => setSuccessMessage(null), 5000);
    } else {
      setErrorMessage(msg);
      setTimeout(() => setErrorMessage(null), 7000);
    }
  };

  // Cambio de proveedor en el formulario para auto-completar defaults
  const handleProviderChange = (providerId: string) => {
    const preset = PROVIDER_PRESETS.find(p => p.id === providerId);
    setFormData(prev => ({
      ...prev,
      providerName: providerId,
      modelName: preset ? preset.defaultModel : prev.modelName,
      endpointUrl: preset ? (preset.defaultEndpoint || '') : prev.endpointUrl,
    }));
    setLiveTestResult(null);
  };

  // Toggle Activo/Inactivo
  const handleToggleActive = async (config: AiConfiguration) => {
    const nextState = !config.isActive;
    try {
      setIsActionLoading(true);
      setActionId(config.id);
      await configService.setActiveAiConfig(config.id, nextState);
      showFeedback('success', nextState 
        ? `Proveedor ${config.providerName} (${config.modelName}) establecido como ACTIVO.` 
        : `Proveedor ${config.providerName} desactivado.`);
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || 'Error al cambiar estado de la API Key.');
    } finally {
      setIsActionLoading(false);
      setActionId(null);
    }
  };

  // Copiar al portapapeles
  const handleCopyKey = (id: string, key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Alternar vista de clave oculta
  const toggleReveal = (id: string) => {
    setRevealedKeys(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Probar conectividad desde la lista de tarjetas
  const handleTestKey = async (config: AiConfiguration) => {
    try {
      setIsActionLoading(true);
      setActionId(config.id);
      const res = await configService.testConnection(config.id);
      if (res.data?.success) {
        showFeedback(
          'success', 
          `${res.data.message} ${res.data.latencyMs ? `(Latencia: ${res.data.latencyMs} ms)` : ''}`
        );
      } else {
        showFeedback('error', res.data?.message || 'Fallo al verificar el proveedor de IA.');
      }
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || err.message || 'Error al conectar con el microservicio.');
    } finally {
      setIsActionLoading(false);
      setActionId(null);
    }
  };

  // Probar conexión en vivo dentro del Modal (antes de guardar)
  const handleLiveTestModal = async () => {
    if (!formData.apiKey.trim() && formData.providerName !== 'Ollama') {
      setLiveTestResult({
        success: false,
        message: 'Debe ingresar una API Key para probar la conexión.',
        provider: formData.providerName,
        model: formData.modelName || '',
      });
      return;
    }

    try {
      setIsTestingLive(true);
      setLiveTestResult(null);
      const res = await configService.testConnection({
        providerName: formData.providerName,
        apiKey: formData.apiKey.trim() || 'ollama-no-key',
        modelName: formData.modelName,
        endpointUrl: formData.endpointUrl || undefined,
      });

      if (res.data) {
        setLiveTestResult(res.data);
      } else {
        setLiveTestResult({
          success: true,
          message: 'Conexión verificada con el proveedor.',
          provider: formData.providerName,
          model: formData.modelName || '',
        });
      }
    } catch (err: any) {
      setLiveTestResult({
        success: false,
        message: err.response?.data?.message || err.message || 'Error de conexión con el proveedor.',
        provider: formData.providerName,
        model: formData.modelName || '',
      });
    } finally {
      setIsTestingLive(false);
    }
  };

  // Reiniciar consumo de tokens
  const handleResetUsage = async (id: string) => {
    if (!window.confirm('¿Deseas reiniciar el contador de tokens a 0 para esta clave?')) return;
    try {
      setIsActionLoading(true);
      setActionId(id);
      await configService.resetUsage(id);
      showFeedback('success', 'Consumo de tokens reiniciado a 0.');
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || 'Error al reiniciar consumo.');
    } finally {
      setIsActionLoading(false);
      setActionId(null);
    }
  };

  // Eliminar configuración
  const handleDeleteConfig = async (id: string, name: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar la configuración de "${name}"?`)) return;
    try {
      setIsActionLoading(true);
      setActionId(id);
      await configService.deleteAiConfig(id);
      showFeedback('success', 'Configuración eliminada exitosamente.');
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || 'Error al eliminar configuración.');
    } finally {
      setIsActionLoading(false);
      setActionId(null);
    }
  };

  // Guardar nueva configuración
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.apiKey.trim() && formData.providerName !== 'Ollama') {
      showFeedback('error', 'Por favor ingresa una API Key válida.');
      return;
    }

    try {
      setIsActionLoading(true);
      await configService.createAiConfig({
        ...formData,
        apiKey: formData.apiKey.trim() || 'ollama-no-key',
        endpointUrl: formData.endpointUrl?.trim() || undefined,
      });
      showFeedback('success', `Proveedor ${formData.providerName} (${formData.modelName}) agregado exitosamente.`);
      setIsModalOpen(false);
      setLiveTestResult(null);
      setFormData({
        providerName: 'Gemini',
        modelName: 'gemini-1.5-flash',
        apiKey: '',
        endpointUrl: '',
        tokenLimit: 1000000,
        isActive: true,
      });
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || 'Error al registrar nueva API Key.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Guardar actualización de límite
  const handleUpdateLimitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConfig) return;

    try {
      setIsActionLoading(true);
      await configService.updateAiConfig(editingConfig.id, {
        tokenLimit: Number(editLimit),
      });
      showFeedback('success', 'Límite de tokens actualizado exitosamente.');
      setEditingConfig(null);
      await fetchConfigs();
    } catch (err: any) {
      showFeedback('error', err.response?.data?.message || 'Error al actualizar límite.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Métricas globales calculadas
  const activeConfig = configs.find(c => c.isActive);
  const totalTokensConsumed = configs.reduce((acc, c) => acc + (c.tokenUsage || 0), 0);
  const totalTokensLimit = configs.reduce((acc, c) => acc + (c.tokenLimit || 0), 0);
  const globalPercentage = totalTokensLimit > 0 ? ((totalTokensConsumed / totalTokensLimit) * 100).toFixed(1) : '0';

  const currentPreset = PROVIDER_PRESETS.find(p => p.id === formData.providerName) || PROVIDER_PRESETS[0];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Alertas Globales de Notificación */}
      {successMessage && (
        <div className="flex items-center space-x-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Encabezado del Módulo */}
      <div className="bg-[#0B1F3A] rounded-2xl p-6 text-white shadow-sm border border-[#1F2937]/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-blue-600/30 rounded-2xl text-blue-300 border border-blue-500/30 shadow-inner">
            <Cpu className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                Adaptador Universal de Inteligencia Artificial
              </h1>
              <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#14B8A6]/20 text-[#14B8A6] border border-[#14B8A6]/40">
                <Sparkles className="w-3 h-3" />
                <span>Enrutamiento Dinámico</span>
              </span>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
              Configura y orquesta credenciales en caliente para Gemini, Groq, OpenRouter, OpenAI, Anthropic, Cohere o endpoints locales sin reiniciar el sistema ni depender de variables estáticas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-center shrink-0">
          <button
            onClick={() => fetchConfigs()}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10"
            title="Refrescar lista"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => {
              setFormData({
                providerName: 'Gemini',
                modelName: 'gemini-1.5-flash',
                apiKey: '',
                endpointUrl: '',
                tokenLimit: 1000000,
                isActive: true,
              });
              setLiveTestResult(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white font-bold text-xs flex items-center space-x-2 transition-all shadow-md active:scale-98"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Añadir Proveedor de IA</span>
          </button>
        </div>
      </div>

      {/* Tarjetas KPI de Estado y Consumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Proveedor Activo */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Motor Activo en Producción</span>
            <div className="text-lg font-bold text-[#0B1F3A] mt-1 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#D4AF37]" />
              <span>{activeConfig ? activeConfig.providerName : 'Ninguno seleccionado'}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {activeConfig ? `Modelo: ${activeConfig.modelName}` : 'Configure una clave para habilitar inferencia'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        {/* Consumo del Motor Activo */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cuota de Tokens Activa</span>
            <div className="text-lg font-bold text-[#0B1F3A] mt-1 font-mono">
              {activeConfig ? `${activeConfig.tokenUsage.toLocaleString()} / ${activeConfig.tokenLimit.toLocaleString()}` : '0 / 0'}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {activeConfig ? `Uso relativo: ${activeConfig.usagePercentage}% de la cuota` : 'Sin datos'}
            </p>
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            activeConfig && activeConfig.usagePercentage >= 90 
              ? 'bg-rose-50 text-rose-600' 
              : 'bg-indigo-50 text-indigo-600'
          }`}>
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Estado Operativo */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estado del Sistema</span>
            <div className="text-lg font-bold text-emerald-600 mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{activeConfig ? 'Operativo y Enlazado' : 'Sin Inferencia'}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Consumo global: {globalPercentage}% ({totalTokensConsumed.toLocaleString()} / {totalTokensLimit.toLocaleString()})
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-[#D4AF37] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Lista Principal de Configuraciones */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#2563EB]" />
              Proveedores y Claves de Inteligencia Artificial Registrados
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              El motor marcado como ACTIVO será inyectado de forma universal en los módulos de Similitud Académica, RAG y Becas.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 bg-white px-3 py-1 rounded-lg border border-slate-200 self-start">
            {configs.length} {configs.length === 1 ? 'proveedor' : 'proveedores'} en base de datos
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#2563EB]" />
            <p className="text-sm font-medium">Consultando configuraciones en base de datos...</p>
          </div>
        ) : configs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <KeyRound className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-base font-semibold text-slate-600">No hay proveedores registrados en el sistema</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Añade una API Key de Gemini, Groq, OpenRouter o OpenAI para habilitar la inferencia en los módulos de la plataforma.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-blue-700"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Registrar Primer Proveedor</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {configs.map((config) => {
              const isOverLimit = config.tokenUsage >= config.tokenLimit;
              const isWarning = config.usagePercentage >= 90;
              const isActionTarget = isActionLoading && actionId === config.id;
              const isRevealed = revealedKeys[config.id];
              const matchedPreset = PROVIDER_PRESETS.find(
                p => p.id.toLowerCase() === config.providerName.toLowerCase()
              );

              return (
                <div 
                  key={config.id}
                  className={`p-5 transition-all hover:bg-slate-50/50 ${
                    config.isActive ? 'bg-blue-50/20 border-l-4 border-l-[#2563EB]' : ''
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Información del Proveedor y Estado */}
                    <div className="space-y-1.5 min-w-[260px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${matchedPreset?.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          {config.providerName}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded font-mono bg-slate-100 text-slate-700 border border-slate-200">
                          {config.modelName}
                        </span>
                        {config.isActive ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            ACTIVO EN PRODUCCIÓN
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            INACTIVO
                          </span>
                        )}
                      </div>

                      {/* Endpoint Personalizado si existe */}
                      {config.endpointUrl && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
                          <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[280px]" title={config.endpointUrl}>
                            {config.endpointUrl}
                          </span>
                        </div>
                      )}

                      {/* Visualizador de API Key con Copiado y Revelado */}
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
                        <span className="bg-slate-100 px-2.5 py-1 rounded border border-slate-200 select-all">
                          {isRevealed ? config.apiKey : config.maskedKey}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleReveal(config.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 transition-colors"
                          title={isRevealed ? 'Ocultar clave' : 'Mostrar clave completa'}
                        >
                          {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyKey(config.id, config.apiKey)}
                          className="p-1 text-slate-400 hover:text-slate-700 transition-colors"
                          title="Copiar API Key"
                        >
                          {copiedId === config.id ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <div className="text-[11px] text-slate-400">
                        Última comprobación:{' '}
                        {config.lastChecked 
                          ? new Date(config.lastChecked).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
                          : 'Sin peticiones registradas'}
                      </div>
                    </div>

                    {/* Barra de Progreso de Consumo de Tokens */}
                    <div className="flex-1 max-w-md space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-600 flex items-center gap-1">
                          Consumo de Tokens:
                          {isOverLimit ? (
                            <span className="text-rose-600 font-bold flex items-center gap-0.5">
                              <AlertCircle className="w-3.5 h-3.5" /> Cuota Excedida
                            </span>
                          ) : isWarning ? (
                            <span className="text-amber-600 font-bold flex items-center gap-0.5">
                              <AlertTriangle className="w-3.5 h-3.5" /> Cuota Próxima al Límite
                            </span>
                          ) : null}
                        </span>
                        <span className={`font-mono ${isWarning ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                          {config.usagePercentage}%
                        </span>
                      </div>

                      {/* Barra de Progreso */}
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            config.usagePercentage >= 90
                              ? 'bg-rose-600'
                              : config.usagePercentage >= 75
                              ? 'bg-amber-500'
                              : 'bg-gradient-to-r from-blue-500 to-[#14B8A6]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, config.usagePercentage))}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span>{config.tokenUsage.toLocaleString()} tokens usados</span>
                        <span>Límite: {config.tokenLimit.toLocaleString()} tokens</span>
                      </div>
                    </div>

                    {/* Controles de Acción y Switch de Activación */}
                    <div className="flex items-center gap-3 shrink-0 pt-2 lg:pt-0">
                      {/* Switch / Toggle */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                          {config.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleToggleActive(config)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2 ${
                            config.isActive ? 'bg-[#2563EB]' : 'bg-slate-300'
                          } ${isActionTarget ? 'opacity-50' : ''}`}
                          title={config.isActive ? 'Desactivar esta llave' : 'Establecer como motor activo'}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              config.isActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Menú de Botones Rápidos */}
                      <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
                        <button
                          type="button"
                          onClick={() => handleTestKey(config)}
                          disabled={isActionLoading}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-1"
                          title={`Probar conectividad en tiempo real con ${config.providerName}`}
                        >
                          <Activity className={`w-3.5 h-3.5 ${isActionTarget ? 'animate-spin' : ''}`} />
                          <span>Probar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingConfig(config);
                            setEditLimit(config.tokenLimit);
                          }}
                          disabled={isActionLoading}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          title="Modificar límite de tokens"
                        >
                          <Sliders className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleResetUsage(config.id)}
                          disabled={isActionLoading}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Reiniciar contador de tokens a 0"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteConfig(config.id, `${config.providerName} (${config.modelName})`)}
                          disabled={isActionLoading || config.isActive}
                          className={`p-1.5 rounded-lg transition-colors ${
                            config.isActive 
                              ? 'text-slate-300 cursor-not-allowed' 
                              : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                          title={config.isActive ? 'No se puede eliminar una clave activa' : 'Eliminar configuración'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Añadir Nuevo Proveedor / API Key */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-scale-in my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#2563EB]" />
                <h3 className="text-base font-bold text-[#0B1F3A]">Registrar Proveedor de IA</h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Selección del Proveedor */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Proveedor de IA
                </label>
                <select
                  value={formData.providerName}
                  onChange={(e) => handleProviderChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none bg-white font-medium"
                >
                  {PROVIDER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {currentPreset.description}
                </p>
              </div>

              {/* Nombre del Modelo */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nombre del Modelo
                </label>
                <input
                  type="text"
                  value={formData.modelName}
                  onChange={(e) => {
                    setFormData({ ...formData, modelName: e.target.value });
                    setLiveTestResult(null);
                  }}
                  placeholder="ej. gemini-1.5-flash o llama-3.3-70b-versatile"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  required
                />
                {/* Sugerencias de modelos rápidos */}
                {currentPreset.suggestedModels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {currentPreset.suggestedModels.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, modelName: sug });
                          setLiveTestResult(null);
                        }}
                        className={`text-[10px] px-2 py-0.5 rounded font-mono border transition-colors ${
                          formData.modelName === sug
                            ? 'bg-blue-100 text-blue-800 border-blue-300 font-bold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Endpoint URL (Base URL personalizada o default) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>URL del Endpoint / Base URL</span>
                  <span className="text-[10px] font-normal text-slate-400 lowercase">
                    {formData.providerName === 'Gemini' ? 'Opcional (Usa Google API por defecto)' : 'Requerido para custom/vLLM'}
                  </span>
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="url"
                    value={formData.endpointUrl || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, endpointUrl: e.target.value });
                      setLiveTestResult(null);
                    }}
                    placeholder={currentPreset.defaultEndpoint || 'https://api.tu-servidor.com/v1'}
                    className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  />
                </div>
              </div>

              {/* API Key */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  API Key del Proveedor
                </label>
                <input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => {
                    setFormData({ ...formData, apiKey: e.target.value });
                    setLiveTestResult(null);
                  }}
                  placeholder={currentPreset.keyPlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  required={formData.providerName !== 'Ollama'}
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Se almacena de forma segura y solo se inyecta en peticiones de inferencia.
                </p>
              </div>

              {/* Límite de Tokens */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Límite Máximo de Tokens (Presupuesto)
                </label>
                <input
                  type="number"
                  min="1000"
                  step="50000"
                  value={formData.tokenLimit}
                  onChange={(e) => setFormData({ ...formData, tokenLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none font-mono"
                  required
                />
                <div className="flex gap-2 mt-1.5">
                  {[500000, 1000000, 5000000, 10000000].map(limit => (
                    <button
                      key={limit}
                      type="button"
                      onClick={() => setFormData({ ...formData, tokenLimit: limit })}
                      className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-mono"
                    >
                      {(limit / 1000000).toFixed(limit >= 1000000 ? 0 : 1)}M
                    </button>
                  ))}
                </div>
              </div>

              {/* Checkbox Activo */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-[#2563EB] focus:ring-[#2563EB]"
                />
                <label htmlFor="isActiveToggle" className="text-xs text-slate-700 font-medium cursor-pointer">
                  Establecer como motor ACTIVO en producción de inmediato
                </label>
              </div>

              {/* Banner de Resultado de la Prueba en Vivo */}
              {liveTestResult && (
                <div className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 animate-fadeIn ${
                  liveTestResult.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}>
                  {liveTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="font-bold">
                      {liveTestResult.success ? 'Conexión Exitosa' : 'Fallo de Validación'}
                    </p>
                    <p className="mt-0.5 leading-relaxed">{liveTestResult.message}</p>
                    {liveTestResult.latencyMs && (
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        Latencia de respuesta: {liveTestResult.latencyMs} ms
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Botones de Acción del Modal */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleLiveTestModal}
                  disabled={isTestingLive}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-[#2563EB] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-1.5 border border-blue-200"
                >
                  <Activity className={`w-3.5 h-3.5 ${isTestingLive ? 'animate-spin' : ''}`} />
                  <span>{isTestingLive ? 'Validando conexión...' : 'Probar Conexión'}</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isActionLoading || isTestingLive}
                    className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg shadow-md transition-all disabled:opacity-50"
                  >
                    {isActionLoading ? 'Guardando...' : 'Guardar y Registrar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Límite de Tokens */}
      {editingConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-[#0B1F3A]">Modificar Límite de Cuota</h3>
              </div>
              <button 
                onClick={() => setEditingConfig(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateLimitSubmit} className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-2">
                  Ajustando límite para <strong>{editingConfig.providerName} ({editingConfig.modelName})</strong>.
                </p>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nuevo Tope de Tokens
                </label>
                <input
                  type="number"
                  min={editingConfig.tokenUsage}
                  step="50000"
                  value={editLimit}
                  onChange={(e) => setEditLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-[#2563EB] outline-none font-mono"
                  required
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Consumo actual: {editingConfig.tokenUsage.toLocaleString()} tokens.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingConfig(null)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="px-4 py-1.5 text-xs font-semibold bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg shadow"
                >
                  {isActionLoading ? 'Actualizando...' : 'Actualizar Límite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
