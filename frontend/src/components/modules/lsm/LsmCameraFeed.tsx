import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Camera, 
  CameraOff, 
  RefreshCw, 
  Activity, 
  Cpu, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Wifi, 
  Layers,
  AlertCircle,
  Sliders,
  Zap,
  CheckCircle2,
  Target,
  EyeOff,
  ChevronRight,
  Trophy
} from 'lucide-react';
import type { LsmGesturePrediction, LsmReadingMode, HandDetected, HandPoint } from '../../../types/lsm.types';
import { lsmService } from '../../../services/lsmService';
import { getCanonicalHandTemplate } from '../../../utils/lsmHandTemplates';

// Conexiones esqueléticas de los 21 puntos clave de la mano de MediaPipe
const HAND_CONNECTIONS: [number, number][] = [
  // Pulgar
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Índice
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Medio
  [9, 10], [10, 11], [11, 12],
  // Anular
  [13, 14], [14, 15], [15, 16],
  // Meñique
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palma / MCPs
  [5, 9], [9, 13], [13, 17]
];

// Conexiones clave del tren superior (postura)
const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], // Hombro a hombro
  [11, 13], // Hombro izq a codo izq
  [13, 15], // Codo izq a muñeca izq
  [12, 14], // Hombro der a codo der
  [14, 16], // Codo der a muñeca der
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
}

interface LsmCameraFeedProps {
  onPrediction: (pred: LsmGesturePrediction) => void;
  currentPrediction: LsmGesturePrediction | null;
  isActive: boolean;
  onToggleActive: () => void;
  readingMode?: LsmReadingMode;
  onModeChange?: (mode: LsmReadingMode) => void;
  targetLetter?: string;
  isLetterCompleted?: boolean;
  onNextLetter?: () => void;
  officialLandmarks?: HandPoint[];
}

export const LsmCameraFeed: React.FC<LsmCameraFeedProps> = ({
  onPrediction,
  currentPrediction,
  isActive,
  onToggleActive,
  readingMode: propReadingMode,
  onModeChange,
  targetLetter,
  isLetterCompleted,
  onNextLetter,
  officialLandmarks,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastSendTimeRef = useRef<number>(0);
  const isRestSendingRef = useRef<boolean>(false);
  const requestResetCalibrationRef = useRef<boolean>(false);
  const particlesRef = useRef<Particle[]>([]);

  // Refs para acceso sincrónico y evitar stale closures en el loop de 60 FPS
  const latestPredictionRef = useRef<LsmGesturePrediction | null>(currentPrediction);
  const modeRef = useRef<LsmReadingMode>(propReadingMode || 'practice');
  const isMirroredRef = useRef<boolean>(true);
  const showSkeletonRef = useRef<boolean>(true);
  const targetLetterRef = useRef<string | undefined>(targetLetter);
  const isLetterCompletedRef = useRef<boolean>(!!isLetterCompleted);
  const showGuideSilhouetteRef = useRef<boolean>(true);
  const officialLandmarksRef = useRef<HandPoint[] | undefined>(officialLandmarks);

  // Estados de interfaz y telemetría
  const [mode, setMode] = useState<LsmReadingMode>(propReadingMode || 'practice');
  const [localPrediction, setLocalPrediction] = useState<LsmGesturePrediction | null>(currentPrediction);
  const [fps, setFps] = useState<number>(60);
  const [latencyMs, setLatencyMs] = useState<number>(14);
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);
  const [showGuideSilhouette, setShowGuideSilhouette] = useState<boolean>(true);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [connectionMode, setConnectionMode] = useState<'WEBSOCKET' | 'REST'>('WEBSOCKET');
  const [lastSpokenSign, setLastSpokenSign] = useState<string>('');

  // Sincronizar referencias mutables con estados
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    isMirroredRef.current = isMirrored;
  }, [isMirrored]);

  useEffect(() => {
    showSkeletonRef.current = showSkeleton;
  }, [showSkeleton]);

  useEffect(() => {
    showGuideSilhouetteRef.current = showGuideSilhouette;
  }, [showGuideSilhouette]);

  useEffect(() => {
    targetLetterRef.current = targetLetter;
  }, [targetLetter]);

  useEffect(() => {
    officialLandmarksRef.current = officialLandmarks;
  }, [officialLandmarks]);

  useEffect(() => {
    isLetterCompletedRef.current = !!isLetterCompleted;
    if (isLetterCompleted && canvasRef.current) {
      triggerCelebrationParticles(canvasRef.current.width || 640, canvasRef.current.height || 480);
    }
  }, [isLetterCompleted]);

  // Sincronizar si cambia desde props
  useEffect(() => {
    if (propReadingMode && propReadingMode !== mode) {
      setMode(propReadingMode);
      modeRef.current = propReadingMode;
    }
  }, [propReadingMode, mode]);

  useEffect(() => {
    if (currentPrediction) {
      latestPredictionRef.current = currentPrediction;
      setLocalPrediction(currentPrediction);
    }
  }, [currentPrediction]);

  // Disparar explosión de partículas de confeti en celebración
  const triggerCelebrationParticles = (width: number, height: number) => {
    const colors = ['#10B981', '#34D399', '#6EE7B7', '#F59E0B', '#FBBF24', '#06B6D4', '#38BDF8', '#8B5CF6', '#FFFFFF'];
    const newParticles: Particle[] = [];
    for (let i = 0; i < 75; i++) {
      newParticles.push({
        x: width * 0.5 + (Math.random() - 0.5) * (width * 0.45),
        y: height * 0.55 + (Math.random() - 0.5) * (height * 0.2),
        vx: (Math.random() - 0.5) * 14,
        vy: -(Math.random() * 11 + 4),
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1.0,
        decay: Math.random() * 0.016 + 0.012,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }
    particlesRef.current = newParticles;
  };

  const handleModeSwitch = (newMode: LsmReadingMode) => {
    setMode(newMode);
    modeRef.current = newMode;
    if (onModeChange) {
      onModeChange(newMode);
    }
  };

  const handleRecalibrate = () => {
    requestResetCalibrationRef.current = true;
  };

  // 1. Inicialización y Gestión de la Cámara Web
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 60, min: 30 }
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error('[LsmCameraFeed] Error al acceder a la cámara:', err);
      setCameraError('No se pudo acceder a la cámara. Por favor autoriza los permisos de video en tu navegador.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  // 2. Conexión WebSocket para Streaming de Baja Latencia (>60 FPS)
  useEffect(() => {
    if (!isActive) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const wsUrl = 'ws://localhost:8000/api/v1/lsm/ws';
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('[LSM WebSocket] Conexión establecida con microservicio de IA');
      setConnectionMode('WEBSOCKET');
    };

    ws.onmessage = (event) => {
      try {
        const data: LsmGesturePrediction = JSON.parse(event.data);
        if (data.fps) {
          setFps(Math.round(data.fps));
        }
        const now = performance.now();
        const lat = Math.round(now - lastSendTimeRef.current);
        if (lat > 0 && lat < 500) {
          setLatencyMs(lat);
        }

        // Actualización sincrónica inmediata para el canvas y reactiva para UI
        latestPredictionRef.current = data;
        setLocalPrediction(data);
        onPrediction(data);

        // Síntesis de voz (TTS) para señas confirmadas con alta certeza (>80%) SÓLO tras calibración
        const isCalibrated = data.is_calibrated === true && !data.sign.includes('CALIBR') && data.mode !== 'calibration';
        if (isCalibrated && ttsEnabled && data.sign && data.confidence >= 80.0 && data.sign !== lastSpokenSign) {
          const isTransitional = 
            data.sign.includes('ESPERANDO') || 
            data.sign.includes('DETECTANDO') || 
            data.sign.includes('ANALIZANDO') ||
            data.sign.includes('AJUSTA') ||
            data.sign.includes('SIN MANO') ||
            data.sign.includes('MANTÉN') ||
            data.sign.includes('TRANSICIÓN') ||
            data.sign.includes('CALIBR');

          if (!isTransitional) {
            speakSign(data.sign);
            setLastSpokenSign(data.sign);
          }
        }
      } catch (e) {
        console.error('[LSM WebSocket] Error al parsear predicción:', e);
      }
    };

    ws.onerror = (e) => {
      console.warn('[LSM WebSocket] Advertencia en canal WS, conmutando a fallback REST:', e);
      setConnectionMode('REST');
    };

    ws.onclose = () => {
      console.log('[LSM WebSocket] Canal cerrado');
    };

    wsRef.current = ws;

    return () => {
      ws.close();
    };
  }, [isActive, onPrediction, ttsEnabled, lastSpokenSign]);

  // 3. Síntesis de Voz Accesible (TTS)
  const speakSign = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.toLowerCase());
      utterance.lang = 'es-MX';
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // 4. Silueta Guía de Referencia de la Mano Canónica para la Letra Objetivo
  const drawGuideSilhouette = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    letter: string,
    mirrored: boolean,
    isMatched: boolean,
    opacity: number = 0.65
  ) => {
    const hasOfficial = officialLandmarksRef.current && officialLandmarksRef.current.length >= 21;
    const template = hasOfficial ? officialLandmarksRef.current! : getCanonicalHandTemplate(letter);
    if (!template || template.length < 21) return;

    // Posicionamiento central y proporcionado en la zona de encuadre
    const centerX = width * 0.50;
    const centerY = height * 0.72;
    const scale = Math.min(width, height) * 0.28;

    // Mapeo de coordenadas canónicas relativas al canvas
    const mappedPoints = template.map((pt) => {
      const px = centerX + (mirrored ? pt.x : -pt.x) * scale;
      const py = centerY + pt.y * scale;
      return { x: px, y: py };
    });

    ctx.save();

    // Paleta de color dinámica: Verde esmeralda si coincide, Cyan eléctrico si está en búsqueda
    const strokeColor = isMatched ? `rgba(16, 185, 129, ${opacity})` : `rgba(6, 182, 212, ${opacity * 0.85})`;
    const jointColor = isMatched ? '#10B981' : '#38BDF8';
    const glowColor = isMatched ? 'rgba(16, 185, 129, 0.6)' : 'rgba(6, 182, 212, 0.4)';

    // Resplandor y sombra proyectada
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = isMatched ? 16 : 8;

    // Líneas punteadas de conexión ósea canónica
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = strokeColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    HAND_CONNECTIONS.forEach(([i, j]) => {
      const p1 = mappedPoints[i];
      const p2 = mappedPoints[j];
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    });

    // Puntos clave de articulaciones de referencia
    ctx.setLineDash([]);
    mappedPoints.forEach((p, idx) => {
      const isTip = [4, 8, 12, 16, 20].includes(idx);
      const isWrist = idx === 0;
      const radius = isTip ? 5.5 : isWrist ? 5.0 : 3.5;

      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = isTip ? (isMatched ? '#34D399' : '#FBBF24') : jointColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0B1F3A';
      ctx.stroke();

      // Núcleo brillante en yemas
      if (isTip) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, 2 * Math.PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    });

    // Etiqueta HUD flotante sobre la silueta
    const middleTip = mappedPoints[12] || { x: centerX, y: centerY - scale * 1.8 };
    const badgeY = Math.max(16, middleTip.y - 28);
    const badgeText = isMatched 
      ? `✓ ¡POSTURA ALINEADA: LETRA ${letter}!` 
      : hasOfficial
      ? `🎯 GUÍA OFICIAL (ADMIN): LETRA ${letter}`
      : `🎯 SILUETA GUÍA: LETRA ${letter}`;

    ctx.font = 'bold 11px monospace, sans-serif';
    const metrics = ctx.measureText(badgeText);
    const badgeW = metrics.width + 20;
    const badgeH = 22;
    const badgeX = centerX - badgeW / 2;

    ctx.shadowBlur = 0;
    ctx.fillStyle = isMatched ? 'rgba(6, 78, 59, 0.92)' : 'rgba(11, 31, 58, 0.88)';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = isMatched ? '#10B981' : '#06B6D4';
    ctx.stroke();

    ctx.fillStyle = isMatched ? '#A7F3D0' : '#E0F2FE';
    ctx.fillText(badgeText, badgeX + 10, badgeY + 15);

    ctx.restore();
  };

  // 5. Función Especializada de Dibujado de Esqueleto y Recuadro de Estabilidad
  const drawLandmarksAndStabilityBox = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    pred: LsmGesturePrediction,
    mirrored: boolean,
    currentMode: LsmReadingMode
  ) => {
    // Si no hay mano detectada o el sistema reporta SIN MANO DETECTADA, suprimir dibujo
    if (!pred.landmarks_detected || pred.sign === 'SIN MANO DETECTADA') {
      return;
    }

    // A. Extraer lista de manos a pintar (soportando tanto pred.hands como fallback pred.landmarks)
    let handsToRender: HandDetected[] = [];
    if (pred.hands && pred.hands.length > 0) {
      handsToRender = pred.hands;
    } else if (pred.landmarks && pred.landmarks.length >= 21) {
      handsToRender = [{
        handedness: 'Right',
        confidence: pred.confidence / 100,
        landmarks: pred.landmarks
      }];
    }

    // B. Dibujar Postura Superior (Upper Body Pose) si está disponible
    if (pred.pose && pred.pose.landmarks && pred.pose.landmarks.length > 0) {
      const poseLms = pred.pose.landmarks;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)'; // Cyan translúcido
      ctx.lineCap = 'round';

      POSE_CONNECTIONS.forEach(([i, j]) => {
        if (i < poseLms.length && j < poseLms.length) {
          const p1 = poseLms[i];
          const p2 = poseLms[j];
          if (p1 && p2 && (p1.visibility ?? 1.0) > 0.4 && (p2.visibility ?? 1.0) > 0.4) {
            const x1 = mirrored ? (1 - p1.x) * width : p1.x * width;
            const y1 = p1.y * height;
            const x2 = mirrored ? (1 - p2.x) * width : p2.x * width;
            const y2 = p2.y * height;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      });

      // Articulaciones de postura
      [11, 12, 13, 14, 15, 16].forEach((idx) => {
        if (idx < poseLms.length) {
          const pt = poseLms[idx];
          if (pt && (pt.visibility ?? 1.0) > 0.4) {
            const px = mirrored ? (1 - pt.x) * width : pt.x * width;
            const py = pt.y * height;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, 2 * Math.PI);
            ctx.fillStyle = '#06B6D4';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#0B1F3A';
            ctx.stroke();
          }
        }
      });
    }

    // C. Dibujar Manos (Vectores, Puntos Clave y Recuadro de Estabilidad)
    handsToRender.forEach((hand) => {
      const lms = hand.landmarks;
      if (!lms || lms.length < 21) return;

      const isRight = hand.handedness === 'Right';
      const handColor = isRight ? '#10B981' : '#3B82F6'; // Verde para derecha, Azul para izquierda

      // 1. Líneas de conexión ósea de la mano
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = handColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      HAND_CONNECTIONS.forEach(([i, j]) => {
        const p1 = lms[i];
        const p2 = lms[j];
        if (!p1 || !p2) return;

        const x1 = mirrored ? (1 - p1.x) * width : p1.x * width;
        const y1 = p1.y * height;
        const x2 = mirrored ? (1 - p2.x) * width : p2.x * width;
        const y2 = p2.y * height;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // 2. Articulaciones individuales (21 puntos clave)
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      lms.forEach((p, idx) => {
        const px = mirrored ? (1 - p.x) * width : p.x * width;
        const py = p.y * height;

        // Calcular límites de la caja delimitadora de la mano
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        const isTip = [4, 8, 12, 16, 20].includes(idx);
        const isWrist = idx === 0;

        ctx.beginPath();
        ctx.arc(px, py, isTip ? 6 : isWrist ? 5.5 : 4, 0, 2 * Math.PI);
        ctx.fillStyle = isTip ? '#F59E0B' : isWrist ? handColor : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0B1F3A';
        ctx.stroke();

        // Núcleo blanco brillante en las puntas de los dedos
        if (isTip) {
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
      });

      // 3. Recuadro de Estabilidad Dinámico (Bounding Box + Medidor HUD)
      if (minX !== Infinity && maxX !== -Infinity) {
        const padX = 22;
        const padY = 22;
        const boxX = Math.max(6, minX - padX);
        const boxY = Math.max(6, minY - padY);
        const boxW = Math.min(width - boxX - 6, (maxX - minX) + (padX * 2));
        const boxH = Math.min(height - boxY - 6, (maxY - minY) + (padY * 2));

        const isCalibration = pred.mode === 'calibration' || pred.sign.includes('CALIBR');
        const isCalibSuccess = pred.sign === '¡CALIBRACIÓN EXITOSA!';
        const isPractice = currentMode === 'practice';
        const calibProg = pred.calibration_progress !== undefined ? pred.calibration_progress : pred.stability_progress || 0;
        const progress = isCalibration ? calibProg : (pred.stability_progress !== undefined ? pred.stability_progress : 1.0);
        const isStabilizing = isCalibration ? progress < 1.0 : (isPractice && progress < 1.0);

        // Determinar estilo y color según el estado
        const boxColor = isCalibSuccess ? '#10B981' : isStabilizing ? '#F59E0B' : '#10B981';
        const isDashed = isStabilizing;

        // Determinar etiqueta HUD
        let labelText = '';
        if (isCalibSuccess) {
          labelText = `✓ ¡CALIBRACIÓN EXITOSA!`;
        } else if (isCalibration) {
          labelText = `⏳ CALIBRANDO BIOMETRÍA: ${Math.round(progress * 100)}%`;
        } else if (targetLetterRef.current && pred.target_sign === targetLetterRef.current) {
          const tProg = pred.target_progress || 0;
          if (pred.target_matched) {
            labelText = `✓ ¡LETRA ${targetLetterRef.current} CONFIRMADA!`;
          } else if (pred.sign === targetLetterRef.current) {
            labelText = `🎯 LETRA ${targetLetterRef.current}: ${Math.round(tProg * 100)}% (${pred.confidence.toFixed(0)}%)`;
          } else if (isStabilizing) {
            labelText = `⏳ MANTÉN POSICIÓN: ${Math.round(progress * 100)}%`;
          } else {
            labelText = `${pred.sign} (${pred.confidence.toFixed(0)}%) · BUSCANDO '${targetLetterRef.current}'`;
          }
        } else if (isStabilizing) {
          labelText = `⏳ MANTÉN POSICIÓN: ${Math.round(progress * 100)}%`;
        } else if (pred.sign && !pred.sign.includes('ESPERANDO') && !pred.sign.includes('ANALIZANDO')) {
          labelText = isPractice 
            ? `✓ ${pred.sign} (${pred.confidence.toFixed(1)}%)`
            : `${pred.sign} · ${pred.confidence.toFixed(1)}% ACC`;
        } else {
          labelText = `RASTREO ${hand.handedness.toUpperCase()}`;
        }

        // Dibujar caja y HUD de estabilidad
        ctx.save();
        ctx.strokeStyle = boxColor;
        ctx.lineWidth = 2.5;

        if (isDashed) {
          ctx.setLineDash([6, 4]);
        } else {
          ctx.setLineDash([]);
        }

        // Borde perimetral
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        // Esquinas reforzadas estilo HUD
        ctx.setLineDash([]);
        const cornerSize = Math.min(18, boxW / 4, boxH / 4);
        ctx.lineWidth = 3.5;

        // Esquina sup-izq
        ctx.beginPath();
        ctx.moveTo(boxX, boxY + cornerSize);
        ctx.lineTo(boxX, boxY);
        ctx.lineTo(boxX + cornerSize, boxY);
        ctx.stroke();

        // Esquina sup-der
        ctx.beginPath();
        ctx.moveTo(boxX + boxW - cornerSize, boxY);
        ctx.lineTo(boxX + boxW, boxY);
        ctx.lineTo(boxX + boxW, boxY + cornerSize);
        ctx.stroke();

        // Esquina inf-izq
        ctx.beginPath();
        ctx.moveTo(boxX, boxY + boxH - cornerSize);
        ctx.lineTo(boxX, boxY + boxH);
        ctx.lineTo(boxX + cornerSize, boxY + boxH);
        ctx.stroke();

        // Esquina inf-der
        ctx.beginPath();
        ctx.moveTo(boxX + boxW - cornerSize, boxY + boxH);
        ctx.lineTo(boxX + boxW, boxY + boxH);
        ctx.lineTo(boxX + boxW, boxY + boxH - cornerSize);
        ctx.stroke();

        // Badge de etiqueta sobre la caja
        const badgeY = boxY > 32 ? boxY - 26 : boxY + 6;
        ctx.font = 'bold 11px monospace, sans-serif';
        const labelMetrics = ctx.measureText(labelText);
        const badgeW = labelMetrics.width + 16;
        const badgeH = 20;

        ctx.fillStyle = 'rgba(11, 31, 58, 0.90)';
        ctx.beginPath();
        ctx.roundRect(boxX, badgeY, badgeW, badgeH, 5);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = boxColor;
        ctx.stroke();

        ctx.fillStyle = isStabilizing ? '#FDE68A' : '#FFFFFF';
        ctx.fillText(labelText, boxX + 8, badgeY + 14);

        // Medidor de progreso en Modo Práctica
        if (isStabilizing && progress > 0) {
          const barY = badgeY + badgeH + 2;
          const barW = Math.max(badgeW, 90);
          const barH = 4;

          // Fondo de la barra
          ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
          ctx.beginPath();
          ctx.roundRect(boxX, barY, barW, barH, 2);
          ctx.fill();

          // Progreso completado
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.roundRect(boxX, barY, barW * Math.min(1.0, progress), barH, 2);
          ctx.fill();
        }

        ctx.restore();
      }
    });
  };

  // 6. Bucle Principal de Renderizado y Transmisión a 60 FPS
  const processLoop = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (video.readyState >= 2 && ctx) {
      // Ajustar dimensiones del lienzo únicamente si varían las dimensiones del video
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }

      // Limpiar lienzo
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Dibujar el fotograma del video directamente en el canvas (respetando efecto espejo)
      ctx.save();
      if (isMirroredRef.current) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      // A. Dibujar silueta guía de referencia si está activa
      if (showGuideSilhouetteRef.current && targetLetterRef.current) {
        const isMatched = !!latestPredictionRef.current?.target_matched || 
          (latestPredictionRef.current?.sign === targetLetterRef.current && (latestPredictionRef.current?.confidence || 0) >= 78.0 && (latestPredictionRef.current?.target_progress || 0) >= 0.8);
        drawGuideSilhouette(
          ctx,
          canvas.width,
          canvas.height,
          targetLetterRef.current,
          isMirroredRef.current,
          isMatched,
          isMatched ? 0.85 : 0.60
        );
      }

      // B. Dibujar esqueleto de landmarks de la mano si está habilitado y detectado
      const predToDraw = latestPredictionRef.current;
      if (showSkeletonRef.current && predToDraw) {
        drawLandmarksAndStabilityBox(
          ctx, 
          canvas.width, 
          canvas.height, 
          predToDraw, 
          isMirroredRef.current,
          modeRef.current
        );
      }

      // C. Actualizar y dibujar partículas de confeti en celebración
      if (particlesRef.current.length > 0) {
        const pList = particlesRef.current;
        for (let i = pList.length - 1; i >= 0; i--) {
          const p = pList[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28; // Gravedad
          p.rotation += p.vRot;
          p.alpha -= p.decay;

          if (p.alpha <= 0 || p.y > canvas.height + 25) {
            pList.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }

      // Enviar fotograma al WebSocket o REST fallback (~30 FPS para balance óptimo)
      const now = performance.now();
      if (now - lastSendTimeRef.current >= 30) {
        lastSendTimeRef.current = now;

        // Inicializar o reutilizar lienzo fuera de pantalla para captura escalada (384x288)
        if (!offscreenCanvasRef.current) {
          offscreenCanvasRef.current = document.createElement('canvas');
          offscreenCanvasRef.current.width = 384;
          offscreenCanvasRef.current.height = 288;
        }

        const offCanvas = offscreenCanvasRef.current;
        const offCtx = offCanvas.getContext('2d');
        if (offCtx) {
          offCtx.drawImage(video, 0, 0, 384, 288);
          const b64 = offCanvas.toDataURL('image/jpeg', 0.65);

          const resetCalib = requestResetCalibrationRef.current;
          if (resetCalib) {
            requestResetCalibrationRef.current = false;
          }

          // Transmisión WebSocket primaria
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
              image: b64,
              timestamp_ms: Math.round(now),
              session_id: 'user_session',
              mode: modeRef.current,
              reset_calibration: resetCalib,
              target_sign: targetLetterRef.current,
            }));
          } 
          // Fallback REST si el canal WebSocket está inactivo
          else if (connectionMode === 'REST' && !isRestSendingRef.current) {
            isRestSendingRef.current = true;
            lsmService.predictFrame(b64, modeRef.current, resetCalib, targetLetterRef.current)
              .then((restPred) => {
                latestPredictionRef.current = restPred;
                setLocalPrediction(restPred);
                onPrediction(restPred);
                if (restPred.fps) setFps(Math.round(restPred.fps));
              })
              .catch((err) => {
                console.error('[LsmCameraFeed] Error en fallback REST:', err);
              })
              .finally(() => {
                isRestSendingRef.current = false;
              });
          }
        }
      }
    }
    animFrameRef.current = requestAnimationFrame(processLoop);
  }, [isActive, connectionMode, onPrediction]);

  // Manejo de encendido / apagado de la cámara
  useEffect(() => {
    if (isActive) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isActive]);

  // Manejo del bucle continuo de animación
  useEffect(() => {
    if (isActive) {
      animFrameRef.current = requestAnimationFrame(processLoop);
    }
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isActive, processLoop]);

  // Predicción activa a mostrar en el banner inferior
  const activePred = localPrediction || currentPrediction;

  return (
    <div className={`bg-[#0B1F3A] rounded-2xl border transition-all duration-300 shadow-xl overflow-hidden flex flex-col relative ${
      isLetterCompleted ? 'border-emerald-400 ring-4 ring-emerald-500/30' : 'border-slate-700/60'
    }`}>
      {/* 1. Barra Superior de Telemetría y Badges */}
      <div className="p-3.5 bg-slate-900/90 border-b border-slate-800 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-2.5">
          {/* Badge del Modelo Oficial */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold shadow-inner">
            <Cpu className="w-3.5 h-3.5" />
            <span>COCID-LSM-V2.1</span>
          </div>

          {/* Indicador de Estado en Vivo */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs">
            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            <span className="text-slate-300 font-medium">
              {isActive ? 'EN VIVO' : 'PAUSADO'}
            </span>
          </div>

          {/* Badge del Modo de Lectura Activo */}
          <div className="hidden sm:flex items-center">
            {mode === 'practice' ? (
              <span className="text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-lg flex items-center space-x-1.5">
                <Sliders className="w-3 h-3 text-amber-400" />
                <span>Modo Práctica (Preciso)</span>
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 rounded-lg flex items-center space-x-1.5">
                <Zap className="w-3 h-3 text-blue-400" />
                <span>Modo Fluido (~80 FPS)</span>
              </span>
            )}
          </div>
        </div>

        {/* Telemetría de Rendimiento: FPS y Latencia */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          <div className="flex items-center space-x-1.5 text-emerald-400">
            <Activity className="w-3.5 h-3.5" />
            <span className="font-bold">{fps} FPS</span>
          </div>

          <div className="flex items-center space-x-1 text-slate-400">
            <Wifi className="w-3.5 h-3.5 text-blue-400" />
            <span>{latencyMs} ms ({connectionMode})</span>
          </div>
        </div>
      </div>

      {/* 2. Visor de Video con Recuadro de Enfoque y Canvas de Landmarks */}
      <div className="relative aspect-[4/3] bg-slate-950 flex items-center justify-center overflow-hidden group">
        {/* Elemento de Video (procesado internamente en segundo plano y renderizado directamente en el canvas) */}
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 w-1 h-1 opacity-0 pointer-events-none"
        />

        {/* Lienzo Canvas que renderiza el video + landmarks + silueta guía sin estiramiento */}
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain pointer-events-none"
        />

        {/* Recuadro de Enfoque Guía (Focus Box) */}
        {isActive && (
          <div className="absolute inset-8 sm:inset-12 pointer-events-none flex flex-col justify-between">
            {/* Esquinas superiores del recuadro */}
            <div className="flex justify-between items-start">
              <div className="w-8 h-8 border-t-2 border-l-2 border-emerald-400/90 rounded-tl-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <div className="w-8 h-8 border-t-2 border-r-2 border-emerald-400/90 rounded-tr-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            </div>

            {/* Esquinas inferiores del recuadro */}
            <div className="flex justify-between items-end">
              <div className="w-8 h-8 border-b-2 border-l-2 border-emerald-400/90 rounded-bl-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <div className="w-8 h-8 border-b-2 border-r-2 border-emerald-400/90 rounded-br-lg shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            </div>
          </div>
        )}

        {/* Banner Superior de Calibración Biométrica Inicial */}
        {isActive && (!activePred?.is_calibrated || activePred?.mode === 'calibration' || activePred?.sign.includes('CALIBR')) && activePred?.sign !== '¡CALIBRACIÓN EXITOSA!' && (
          <div className="absolute top-3 inset-x-3 sm:inset-x-8 z-20 animate-fadeIn pointer-events-none">
            <div className="mx-auto max-w-lg bg-slate-950/90 backdrop-blur-md border border-amber-500/50 rounded-2xl p-3 shadow-2xl flex flex-col space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0" />
                  <span>⏳ Muestra tu mano abierta o en puño frente a la cámara para calibrar el sistema</span>
                </div>
                <span className="font-mono text-amber-400 font-extrabold shrink-0 ml-2">
                  {Math.round(((activePred?.calibration_progress !== undefined ? activePred.calibration_progress : activePred?.stability_progress) || 0) * 100)}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-150"
                  style={{ width: `${Math.round(((activePred?.calibration_progress !== undefined ? activePred.calibration_progress : activePred?.stability_progress) || 0) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Banner de Éxito de Calibración */}
        {isActive && activePred?.sign === '¡CALIBRACIÓN EXITOSA!' && (
          <div className="absolute top-3 inset-x-4 z-20 animate-fadeIn pointer-events-none">
            <div className="mx-auto max-w-sm bg-emerald-950/95 backdrop-blur-md border border-emerald-500/80 rounded-2xl p-3 shadow-2xl flex items-center justify-center space-x-2.5 text-emerald-300 font-bold text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>¡CALIBRACIÓN EXITOSA! Iniciando reto de señas...</span>
            </div>
          </div>
        )}

        {/* Tarjeta de Celebración de Letra Completada */}
        {isActive && isLetterCompleted && (
          <div className="absolute inset-0 bg-emerald-950/40 backdrop-blur-[2px] flex items-center justify-center z-30 animate-fadeIn p-4 pointer-events-none">
            <div className="bg-slate-950/95 border-2 border-emerald-400 rounded-3xl p-6 shadow-[0_0_50px_rgba(16,185,129,0.55)] flex flex-col items-center text-center space-y-3 max-w-sm w-full transform scale-100 animate-scaleUp pointer-events-auto">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400 shadow-inner">
                <Trophy className="w-8 h-8 animate-bounce" />
              </div>
              <div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400">
                  ¡Reto Superado!
                </span>
                <h3 className="text-2xl font-black text-white font-mono mt-0.5">
                  Letra {targetLetter} Superada
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Postura y estabilidad validadas correctamente.
                </p>
              </div>
              {onNextLetter && (
                <button
                  onClick={onNextLetter}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg transition-all flex items-center space-x-2 mt-1"
                >
                  <span>Siguiente Letra</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mensaje de Error de Cámara */}
        {cameraError && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-rose-200 max-w-sm">{cameraError}</p>
            <button
              onClick={startCamera}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              Reintentar Conexión
            </button>
          </div>
        )}

        {/* Mensaje cuando la cámara está apagada */}
        {!isActive && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-950/70">
            <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-700 text-slate-400 flex items-center justify-center">
              <CameraOff className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Cámara Desactivada</h3>
              <p className="text-xs text-slate-400 max-w-xs mt-1">
                Haz clic en "Iniciar Reconocimiento" para comenzar la traducción en tiempo real con MediaPipe.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 4. Barra Inferior de Controles del Dispositivo */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Botón Principal de Encendido */}
        <button
          onClick={onToggleActive}
          className={`px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all shadow-md ${
            isActive
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {isActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          <span>{isActive ? 'Detener Cámara' : 'Iniciar Reconocimiento'}</span>
        </button>

        {/* Acciones Secundarias */}
        <div className="flex items-center space-x-2">
          {/* Selector de Modo de Lectura: Práctica vs Fluido */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-700/80 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => handleModeSwitch('practice')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                mode === 'practice'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Modo Práctica (Lento / Preciso): Mayor retención temporal para evitar falsos positivos y gestos intermedios"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Práctica</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('fluent')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center space-x-1.5 transition-all ${
                mode === 'fluent'
                  ? 'bg-[#2563EB] text-white shadow-sm font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Modo Fluido (Experto): Velocidad máxima en tiempo real (~80 FPS)"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Fluido</span>
            </button>
          </div>

          {/* Botón de Recalibración Biométrica */}
          <button
            type="button"
            onClick={handleRecalibrate}
            disabled={!isActive}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 hover:text-amber-300 border border-slate-700 transition-colors flex items-center space-x-1.5 text-[11px] font-semibold"
            title="Recalibrar escala biométrica de la mano"
          >
            <Target className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Calibrar</span>
          </button>

          <div className="w-[1px] h-5 bg-slate-800 my-auto mx-0.5" />

          {/* Alternar Silueta Guía de Referencia */}
          <button
            type="button"
            onClick={() => setShowGuideSilhouette(!showGuideSilhouette)}
            className={`p-2 rounded-xl border transition-colors ${
              showGuideSilhouette
                ? 'bg-cyan-600/30 border-cyan-500/50 text-cyan-300'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
            title={showGuideSilhouette ? 'Ocultar silueta guía de referencia' : 'Mostrar silueta guía de referencia'}
          >
            {showGuideSilhouette ? <Sparkles className="w-4 h-4 text-cyan-400" /> : <EyeOff className="w-4 h-4" />}
          </button>

          {/* Espejar Cámara */}
          <button
            onClick={() => setIsMirrored(!isMirrored)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="Espejar Video"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Alternar Malla de Esqueleto */}
          <button
            onClick={() => setShowSkeleton(!showSkeleton)}
            className={`p-2 rounded-xl border transition-colors ${
              showSkeleton
                ? 'bg-blue-600/30 border-blue-500/50 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
            title="Mostrar / Ocultar Puntos Clave"
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Activar / Desactivar Síntesis de Voz */}
          <button
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`p-2 rounded-xl border transition-colors ${
              ttsEnabled
                ? 'bg-emerald-600/30 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
            title={ttsEnabled ? 'Voz activada' : 'Voz silenciada'}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
