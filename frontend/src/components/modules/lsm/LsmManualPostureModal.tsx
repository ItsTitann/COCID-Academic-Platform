import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ShieldCheck, 
  X, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  Sliders, 
  Eye, 
  Info, 
  Clock, 
  UserCheck,
  Camera,
  CameraOff
} from 'lucide-react';
import { lsmService } from '../../../services/lsmService';
import type { 
  LsmManualPostureConfig, 
  ThumbPostureState, 
  FingerPostureState, 
  PalmOrientationState,
  HandPoint
} from '../../../types/lsm.types';

interface LsmManualPostureModalProps {
  isOpen: boolean;
  onClose: () => void;
  letter: string;
  onSaved?: (letter: string) => void;
}

// Conexiones óseas estándar de MediaPipe Hand (21 puntos clave)
const HAND_CONNECTIONS: [number, number][] = [
  // Palma
  [0, 1], [1, 2], [2, 5], [5, 9], [9, 13], [13, 17], [17, 0], [0, 5],
  // Pulgar
  [2, 3], [3, 4],
  // Índice
  [5, 6], [6, 7], [7, 8],
  // Medio
  [9, 10], [10, 11], [11, 12],
  // Anular
  [13, 14], [14, 15], [15, 16],
  // Meñique
  [17, 18], [18, 19], [19, 20],
];

export const LsmManualPostureModal: React.FC<LsmManualPostureModalProps> = ({
  isOpen,
  onClose,
  letter,
  onSaved
}) => {
  const normLetter = letter.toUpperCase();

  // Referencias para la cámara en vivo
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Estados de control general
  const [activeTab, setActiveTab] = useState<'camera' | 'manual'>('camera');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCustomConfig, setIsCustomConfig] = useState<boolean>(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [updatedBy, setUpdatedBy] = useState<string | null>(null);

  // Estados de detección en vivo
  const [liveLandmarks, setLiveLandmarks] = useState<HandPoint[] | null>(null);
  const [liveConfidence, setLiveConfidence] = useState<number>(0);

  // Estados de captura multi-fotograma
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [captureProgress, setCaptureProgress] = useState<number>(0);
  const [captureCount, setCaptureCount] = useState<number>(0);
  const [hasCapturedReal, setHasCapturedReal] = useState<boolean>(false);
  const isCapturingRef = useRef<boolean>(false);
  const capturedLandmarksFramesRef = useRef<HandPoint[][]>([]);
  const capturedVectors63Ref = useRef<number[][]>([]);

  // Estados del formulario y postura
  const [thumb, setThumb] = useState<ThumbPostureState>('UPWARD');
  const [index, setIndex] = useState<FingerPostureState>('FOLDED');
  const [middle, setMiddle] = useState<FingerPostureState>('FOLDED');
  const [ring, setRing] = useState<FingerPostureState>('FOLDED');
  const [pinky, setPinky] = useState<FingerPostureState>('FOLDED');
  const [palmOrientation, setPalmOrientation] = useState<PalmOrientationState>('FRONT');
  const [tolerance, setTolerance] = useState<number>(0.15);
  const [description, setDescription] = useState<string>('');

  // Puntos clave de la postura oficial (sintetizados o capturados de la cámara)
  const [officialLandmarks, setOfficialLandmarks] = useState<HandPoint[]>([]);

  // Función para sintetizar landmarks canónicos de respaldo (respetando puño compacto para A)
  const computeFallbackLandmarks = useCallback((
    t: ThumbPostureState,
    idx: FingerPostureState,
    mid: FingerPostureState,
    rng: FingerPostureState,
    pnk: FingerPostureState,
    orient: PalmOrientationState
  ): HandPoint[] => {
    const lm: HandPoint[] = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));

    // Muñeca y MCPs base
    lm[0] = { x: 0.0, y: 0.0, z: 0.0 };
    lm[1] = { x: -0.28, y: -0.25, z: -0.05 };
    lm[2] = { x: -0.38, y: -0.45, z: -0.05 };
    lm[5]  = { x: -0.24, y: -0.92, z: -0.02 };
    lm[9]  = { x:  0.00, y: -1.00, z:  0.00 };
    lm[13] = { x:  0.24, y: -0.92, z:  0.00 };
    lm[17] = { x:  0.44, y: -0.80, z:  0.02 };

    // Pulgar
    if (t === 'UPWARD') {
      lm[3] = { x: -0.40, y: -0.75, z: -0.02 };
      lm[4] = { x: -0.38, y: -1.05, z:  0.02 };
    } else if (t === 'EXTENDED') {
      lm[3] = { x: -0.48, y: -0.55, z: 0.0 };
      lm[4] = { x: -0.72, y: -0.68, z: 0.0 };
    } else if (t === 'TOUCHING_INDEX') {
      lm[3] = { x: -0.20, y: -0.65, z: -0.15 };
      lm[4] = { x: -0.08, y: -0.82, z: -0.20 };
    } else if (t === 'TOUCHING_MIDDLE') {
      lm[3] = { x: -0.18, y: -0.65, z: -0.15 };
      lm[4] = { x: -0.02, y: -0.82, z: -0.20 };
    } else if (t === 'CROSS_PALM') {
      lm[3] = { x: -0.15, y: -0.65, z: -0.20 };
      lm[4] = { x:  0.12, y: -0.65, z: -0.25 };
    } else if (t === 'UNDER_TWO' || t === 'UNDER_THREE' || t === 'BETWEEN_INDEX_MCP' || t === 'BETWEEN_INDEX_MIDDLE') {
      lm[3] = { x: -0.18, y: -0.68, z: -0.15 };
      lm[4] = { x:  0.02, y: -0.78, z: -0.20 };
    } else { // FOLDED
      lm[3] = { x: -0.15, y: -0.50, z: -0.15 };
      lm[4] = { x:  0.05, y: -0.55, z: -0.20 };
    }

    // Cuatro dedos con flexión anatómica compacta
    const place = (mcpIdx: number, baseX: number, mode: FingerPostureState) => {
      if (mode === 'EXTENDED') {
        lm[mcpIdx + 1] = { x: baseX, y: -1.30, z: 0.0 };
        lm[mcpIdx + 2] = { x: baseX, y: -1.60, z: 0.0 };
        lm[mcpIdx + 3] = { x: baseX, y: -1.88, z: 0.0 };
      } else if (mode === 'CURVED') {
        lm[mcpIdx + 1] = { x: baseX, y: -1.25, z: -0.25 };
        lm[mcpIdx + 2] = { x: baseX * 0.9, y: -1.10, z: -0.45 };
        lm[mcpIdx + 3] = { x: baseX * 0.8, y: -0.90, z: -0.50 };
      } else if (mode === 'TOUCHING_THUMB') {
        lm[mcpIdx + 1] = { x: baseX, y: -1.20, z: -0.20 };
        lm[mcpIdx + 2] = { x: baseX * 0.6, y: -1.02, z: -0.25 };
        lm[mcpIdx + 3] = { x: 0.00, y: -0.82, z: -0.20 };
      } else if (mode === 'HORIZONTAL') {
        lm[mcpIdx + 1] = { x: baseX - 0.25, y: -0.92, z: 0.0 };
        lm[mcpIdx + 2] = { x: baseX - 0.50, y: -0.92, z: 0.0 };
        lm[mcpIdx + 3] = { x: baseX - 0.75, y: -0.92, z: 0.0 };
      } else if (mode === 'CROSS_INDEX') {
        lm[mcpIdx + 1] = { x: -0.10, y: -1.38, z: 0.05 };
        lm[mcpIdx + 2] = { x: -0.15, y: -1.68, z: 0.08 };
        lm[mcpIdx + 3] = { x: -0.20, y: -1.95, z: 0.10 };
      } else if (mode === 'DOWN') {
        lm[mcpIdx + 1] = { x: baseX, y: -0.75, z: -0.10 };
        lm[mcpIdx + 2] = { x: baseX, y: -0.50, z: -0.15 };
        lm[mcpIdx + 3] = { x: baseX, y: -0.25, z: -0.20 };
      } else { // FOLDED (Puño cerrado: falanges compactas dobladas hacia adentro)
        lm[mcpIdx + 1] = { x: baseX, y: -0.98, z: -0.22 };
        lm[mcpIdx + 2] = { x: baseX, y: -0.82, z: -0.26 };
        lm[mcpIdx + 3] = { x: baseX, y: -0.68, z: -0.18 };
      }
    };

    place(5,  -0.24, idx);
    place(9,   0.00, mid);
    place(13,  0.24, rng);
    place(17,  0.44, pnk);

    // Rotación espacial según orientación
    if (orient === 'SIDE') {
      const angle = (60 * Math.PI) / 180;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let i = 0; i < 21; i++) {
        const x = lm[i].x;
        const z = lm[i].z;
        lm[i].x = x * c + z * s;
        lm[i].z = -x * s + z * c;
      }
    } else if (orient === 'BACK') {
      for (let i = 0; i < 21; i++) {
        lm[i].x = -lm[i].x;
        lm[i].z = -lm[i].z;
      }
    } else if (orient === 'DOWN') {
      const angle = (110 * Math.PI) / 180;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let i = 0; i < 21; i++) {
        const y = lm[i].y;
        const z = lm[i].z;
        lm[i].y = y * c - z * s;
        lm[i].z = y * s + z * c;
      }
    } else if (orient === 'UP') {
      const angle = (-45 * Math.PI) / 180;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let i = 0; i < 21; i++) {
        const y = lm[i].y;
        const z = lm[i].z;
        lm[i].y = y * c - z * s;
        lm[i].z = y * s + z * c;
      }
    }

    return lm;
  }, []);

  // 1. Cargar configuración existente al abrir
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);
    setSaveSuccess(null);
    setHasCapturedReal(false);
    capturedLandmarksFramesRef.current = [];
    capturedVectors63Ref.current = [];

    lsmService.getPostureConfig(normLetter)
      .then((res) => {
        if (!isMounted) return;
        const cfg = res.config;
        if (cfg) {
          const defaultThumb = normLetter === 'A' ? 'UPWARD' : ((cfg.thumb as ThumbPostureState) || 'FOLDED');
          const defaultIndex = normLetter === 'A' ? 'FOLDED' : ((cfg.index as FingerPostureState) || 'FOLDED');
          const defaultMiddle = (cfg.middle as FingerPostureState) || 'FOLDED';
          const defaultRing = (cfg.ring as FingerPostureState) || 'FOLDED';
          const defaultPinky = (cfg.pinky as FingerPostureState) || 'FOLDED';

          setThumb(defaultThumb);
          setIndex(defaultIndex);
          setMiddle(defaultMiddle);
          setRing(defaultRing);
          setPinky(defaultPinky);
          setPalmOrientation((cfg.palmOrientation as PalmOrientationState) || 'FRONT');
          setTolerance(typeof cfg.tolerance === 'number' ? cfg.tolerance : 0.15);
          setDescription(cfg.description || '');
          setUpdatedAt(cfg.updatedAt || null);
          setUpdatedBy(cfg.updatedBy || null);
          setIsCustomConfig(res.is_custom === true);
        }

        if (res.landmarks && res.landmarks.length >= 21) {
          setOfficialLandmarks(res.landmarks);
          setHasCapturedReal(res.is_custom === true);
        } else {
          const lms = computeFallbackLandmarks(
            normLetter === 'A' ? 'UPWARD' : 'FOLDED',
            'FOLDED',
            'FOLDED',
            'FOLDED',
            'FOLDED',
            'FRONT'
          );
          setOfficialLandmarks(lms);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Error al cargar configuración de postura:', err);
        setErrorMessage('No se pudo cargar la configuración de la postura. Se usarán valores predeterminados.');
        const lms = computeFallbackLandmarks(normLetter === 'A' ? 'UPWARD' : 'FOLDED', 'FOLDED', 'FOLDED', 'FOLDED', 'FOLDED', 'FRONT');
        setOfficialLandmarks(lms);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, normLetter, computeFallbackLandmarks]);

  // 2. Inicializar y apagar la cámara web del modal
  useEffect(() => {
    if (!isOpen || !isCameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let isMounted = true;
    setCameraError(null);

    navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user'
      },
      audio: false
    })
      .then((stream) => {
        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((err) => console.warn('Error al reproducir video:', err));
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Error al acceder a la cámara:', err);
        setCameraError('No se pudo acceder a la cámara web. Verifica los permisos de tu navegador.');
      });

    return () => {
      isMounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, isCameraActive]);

  // 3. Bucle de procesamiento de video en vivo e inferencia MediaPipe
  useEffect(() => {
    if (!isOpen || !isCameraActive) return;

    let animId: number;
    let isProcessing = false;
    let lastTime = 0;

    const loop = async () => {
      const video = videoRef.current;
      const liveCanvas = liveCanvasRef.current;

      if (video && liveCanvas && video.readyState >= 2) {
        const ctx = liveCanvas.getContext('2d');
        if (ctx) {
          if (liveCanvas.width !== video.videoWidth || liveCanvas.height !== video.videoHeight) {
            liveCanvas.width = video.videoWidth || 640;
            liveCanvas.height = video.videoHeight || 480;
          }

          const width = liveCanvas.width;
          const height = liveCanvas.height;

          // Dibujar fotograma con efecto espejo
          ctx.save();
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, width, height);
          ctx.restore();

          // Detección periódica cada ~80ms (12 FPS de análisis para no saturar)
          const now = performance.now();
          if (!isProcessing && now - lastTime > 80) {
            isProcessing = true;
            lastTime = now;

            if (!offscreenCanvasRef.current) {
              offscreenCanvasRef.current = document.createElement('canvas');
              offscreenCanvasRef.current.width = 320;
              offscreenCanvasRef.current.height = 240;
            }

            const offCanvas = offscreenCanvasRef.current;
            const offCtx = offCanvas.getContext('2d');
            if (offCtx) {
              offCtx.drawImage(video, 0, 0, offCanvas.width, offCanvas.height);
              const b64 = offCanvas.toDataURL('image/jpeg', 0.65);

              try {
                const pred = await lsmService.predictFrame(b64, 'fluent', false, normLetter);
                if (pred && pred.landmarks && pred.landmarks.length >= 21) {
                  setLiveLandmarks(pred.landmarks);
                  setLiveConfidence(pred.confidence || 0);

                  // Si el administrador está capturando en vivo, acumular fotogramas
                  if (isCapturingRef.current && pred.confidence >= 65.0) {
                    const lms = pred.landmarks;
                    const w = lms[0];
                    const m = lms[9];
                    const scale = Math.max(0.01, Math.sqrt((m.x - w.x)**2 + (m.y - w.y)**2 + (m.z - w.z)**2));

                    // 1. Vector 63D normalizado
                    const feat: number[] = [];
                    // 2. Coordenadas normalizadas de los 21 landmarks
                    const normPoints: HandPoint[] = [];

                    for (const pt of lms) {
                      const nx = (pt.x - w.x) / scale;
                      const ny = (pt.y - w.y) / scale;
                      const nz = (pt.z - w.z) / scale;
                      feat.push(nx, ny, nz);
                      normPoints.push({ x: nx, y: ny, z: nz });
                    }

                    capturedLandmarksFramesRef.current.push(normPoints);
                    capturedVectors63Ref.current.push(feat);

                    const count = capturedLandmarksFramesRef.current.length;
                    setCaptureCount(count);
                    setCaptureProgress(Math.min(1.0, count / 18));

                    if (count >= 18) {
                      // Finalizar captura y promediar landmarks
                      isCapturingRef.current = false;
                      setIsCapturing(false);

                      const frames = capturedLandmarksFramesRef.current;
                      const avgLandmarks: HandPoint[] = [];
                      for (let i = 0; i < 21; i++) {
                        let sx = 0, sy = 0, sz = 0;
                        for (let f = 0; f < frames.length; f++) {
                          sx += frames[f][i].x;
                          sy += frames[f][i].y;
                          sz += frames[f][i].z;
                        }
                        avgLandmarks.push({
                          x: Number((sx / frames.length).toFixed(4)),
                          y: Number((sy / frames.length).toFixed(4)),
                          z: Number((sz / frames.length).toFixed(4))
                        });
                      }

                      setOfficialLandmarks(avgLandmarks);
                      setHasCapturedReal(true);
                      setSaveSuccess(`✓ ¡Postura oficial de la letra ${normLetter} capturada y estabilizada exitosamente desde tu cámara! (${count} fotogramas promediados)`);

                      // Reproducir síntesis auditiva
                      if ('speechSynthesis' in window) {
                        const u = new SpeechSynthesisUtterance(`Postura oficial de letra ${normLetter} capturada`);
                        u.lang = 'es-MX';
                        window.speechSynthesis.speak(u);
                      }
                      setTimeout(() => setSaveSuccess(null), 5000);
                    }
                  }
                } else {
                  setLiveLandmarks(null);
                  setLiveConfidence(0);
                }
              } catch (e) {
                // Silenciar errores transitorios en streaming
              } finally {
                isProcessing = false;
              }
            }
          }

          // Dibujar landmarks detectados en el canvas sobre el video
          if (liveLandmarks && liveLandmarks.length >= 21) {
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#10B981'; // Esmeralda brillante
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Mapear con efecto espejo para alinearse con el video reflejado
            const mapped = liveLandmarks.map((pt) => ({
              x: (1 - pt.x) * width,
              y: pt.y * height
            }));

            // Huesos
            HAND_CONNECTIONS.forEach(([i, j]) => {
              const p1 = mapped[i];
              const p2 = mapped[j];
              if (p1 && p2) {
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
              }
            });

            // Articulaciones
            mapped.forEach((p, idx) => {
              const isTip = [4, 8, 12, 16, 20].includes(idx);
              const isWrist = idx === 0;
              ctx.beginPath();
              ctx.arc(p.x, p.y, isWrist ? 6 : isTip ? 5 : 4, 0, Math.PI * 2);
              ctx.fillStyle = isWrist ? '#F59E0B' : isTip ? '#34D399' : '#60A5FA';
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = '#FFFFFF';
              ctx.stroke();
            });
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isOpen, isCameraActive, normLetter, liveLandmarks]);

  // 4. Iniciar proceso de captura desde la cámara
  const handleStartCapture = () => {
    if (!liveLandmarks || liveLandmarks.length < 21) {
      alert('Coloca tu mano claramente frente a la cámara realizando la seña antes de iniciar la captura.');
      return;
    }
    capturedLandmarksFramesRef.current = [];
    capturedVectors63Ref.current = [];
    setCaptureCount(0);
    setCaptureProgress(0);
    setSaveSuccess(null);
    setErrorMessage(null);
    isCapturingRef.current = true;
    setIsCapturing(true);
  };

  // 5. Dibujar la Postura Oficial Guardada en el Canvas de Previsualización (Preview Canvas)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || officialLandmarks.length < 21) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Fondo degradado tecnológico oscuro
    ctx.clearRect(0, 0, width, height);
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0B1F3A');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Cuadrícula sutil
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 20; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 20; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const cx = width / 2;
    const cy = height * 0.86;
    const scale = height * 0.40;

    const pts = officialLandmarks.map((pt) => ({
      x: cx + pt.x * scale,
      y: cy + pt.y * scale,
      z: pt.z
    }));

    // Conexiones óseas
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [i, j] of HAND_CONNECTIONS) {
      const p1 = pts[i];
      const p2 = pts[j];
      const boneGrad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
      boneGrad.addColorStop(0, '#38BDF8');
      boneGrad.addColorStop(1, '#10B981');
      ctx.strokeStyle = boneGrad;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Articulaciones
    pts.forEach((p, idx) => {
      ctx.beginPath();
      const isTip = [4, 8, 12, 16, 20].includes(idx);
      const isWrist = idx === 0;
      const r = isWrist ? 6 : isTip ? 5.5 : 4.5;
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isWrist ? '#F59E0B' : isTip ? '#10B981' : '#60A5FA';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    });

    // Etiquetas HUD
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(hasCapturedReal ? 'Fuente: Cámara Real Admin' : 'Fuente: Plantilla Oficial', 12, height - 14);
    ctx.fillText(`Tolerancia: ${(tolerance * 100).toFixed(0)}%`, width - 110, height - 14);

  }, [officialLandmarks, tolerance, hasCapturedReal]);

  // 6. Guardar la Postura Oficial Globalmente para Todos los Usuarios
  const handleSaveOfficial = async () => {
    setIsSaving(true);
    setSaveSuccess(null);
    setErrorMessage(null);

    const configToSave: LsmManualPostureConfig = {
      letter: normLetter,
      thumb,
      index,
      middle,
      ring,
      pinky,
      palmOrientation,
      tolerance,
      description: description.trim() || undefined,
      landmarks: officialLandmarks,
      samples: capturedVectors63Ref.current.length > 0 ? capturedVectors63Ref.current : undefined,
      is_official: true
    };

    try {
      const res = await lsmService.savePostureConfig(configToSave);
      if (res.success) {
        setSaveSuccess(`✓ Postura oficial de la letra ${normLetter} guardada globalmente para todos los usuarios y modelo adaptado en disco`);
        setIsCustomConfig(true);
        setHasCapturedReal(true);
        setUpdatedAt(new Date().toISOString());
        if (onSaved) onSaved(normLetter);
        setTimeout(() => setSaveSuccess(null), 5000);
      } else {
        setErrorMessage(res.message || 'No se pudo guardar la postura oficial');
      }
    } catch (err: any) {
      console.error('Error al guardar postura oficial:', err);
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Error de autorización o fallo en servidor';
      setErrorMessage(`Error: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 7. Restablecer valores oficiales
  const handleResetDefaults = () => {
    if (!window.confirm(`¿Deseas restablecer los valores de la letra ${normLetter} a la configuración oficial por defecto?`)) {
      return;
    }
    const defThumb = normLetter === 'A' ? 'UPWARD' : 'FOLDED';
    setThumb(defThumb);
    setIndex('FOLDED');
    setMiddle('FOLDED');
    setRing('FOLDED');
    setPinky('FOLDED');
    setPalmOrientation('FRONT');
    setTolerance(0.15);
    setDescription('');
    setHasCapturedReal(false);
    capturedVectors63Ref.current = [];
    capturedLandmarksFramesRef.current = [];

    const lms = computeFallbackLandmarks(defThumb, 'FOLDED', 'FOLDED', 'FOLDED', 'FOLDED', 'FRONT');
    setOfficialLandmarks(lms);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-admin-posture-title"
      >
        {/* Encabezado Superior */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-[#0B1F3A] to-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                  Panel de Administrador
                </span>
                {isCustomConfig && (
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>Postura Oficial Global Activa</span>
                  </span>
                )}
              </div>
              <h2 id="modal-admin-posture-title" className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                Configuración Oficial de Postura LSM - Letra {normLetter}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notificaciones y Alertas */}
        {saveSuccess && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2 animate-fadeIn shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {errorMessage && (
          <div className="px-5 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2 animate-fadeIn shrink-0">
            <Info className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Barra de Selección de Modo (Cámara vs Parámetros) */}
        <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-300">
            <button
              type="button"
              onClick={() => setActiveTab('camera')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all ${
                activeTab === 'camera'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>1. Captura con Cámara Real (Recomendado)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all ${
                activeTab === 'manual'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>2. Ajuste Fino de Parámetros</span>
            </button>
          </div>

          <span className="text-[11px] font-mono font-medium text-slate-500 hidden sm:inline">
            Aplica globalmente para todos los estudiantes y docentes
          </span>
        </div>

        {/* Contenido Principal */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-slate-500">Cargando postura oficial de la letra {normLetter}...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Panel Izquierdo: Cámara en Vivo o Parámetros */}
              <div className="lg:col-span-7 space-y-4">
                {activeTab === 'camera' ? (
                  <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">
                          Cámara en Vivo del Administrador
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {liveLandmarks ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                            Mano Detectada ({liveConfidence.toFixed(0)}%)
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-950 text-amber-300 border border-amber-700 font-bold">
                            Buscando Mano...
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Contenedor del Video y Canvas Overlay */}
                    <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] border border-slate-800 flex items-center justify-center">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        autoPlay
                        className="hidden"
                      />
                      <canvas
                        ref={liveCanvasRef}
                        className="w-full h-full object-cover"
                      />

                      {cameraError && (
                        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center space-y-2">
                          <CameraOff className="w-8 h-8 text-rose-500" />
                          <p className="text-xs font-semibold text-rose-300">{cameraError}</p>
                          <button
                            type="button"
                            onClick={() => setIsCameraActive((p) => !p)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                          >
                            Reintentar Conexión
                          </button>
                        </div>
                      )}

                      {/* Overlay durante la captura de los 18 fotogramas */}
                      {isCapturing && (
                        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center p-4 space-y-3 animate-fadeIn">
                          <div className="w-14 h-14 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 text-xl font-mono font-black animate-pulse">
                            {captureCount}
                          </div>
                          <div className="text-center space-y-1">
                            <span className="text-sm font-bold text-white block">
                              Capturando Postura Estable de la Letra {normLetter}
                            </span>
                            <span className="text-xs text-amber-300 block">
                              Mantén la mano firme frente a la cámara ({captureCount} de 18 fotogramas)
                            </span>
                          </div>
                          <div className="w-48 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                            <div 
                              className="bg-amber-400 h-full rounded-full transition-all duration-100"
                              style={{ width: `${captureProgress * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Botón de Captura de Fotogramas */}
                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={handleStartCapture}
                        disabled={isCapturing || !liveLandmarks}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-md ${
                          isCapturing
                            ? 'bg-amber-500 text-white animate-pulse cursor-wait'
                            : !liveLandmarks
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/30'
                        }`}
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {isCapturing
                            ? `Capturando postura: ${captureCount} / 18 fotogramas...`
                            : `📸 Capturar Postura Real con mi Cámara (18 Fotogramas)`}
                        </span>
                      </button>

                      <p className="text-[11px] text-slate-400 leading-normal text-center">
                        Haz la seña oficial de la letra <strong>{normLetter}</strong> frente a la cámara y pulsa el botón para registrar y promediar los 21 puntos clave reales.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Modo Manual de Parámetros */
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                        <Sliders className="w-4 h-4 text-indigo-600" />
                        <span>Ajuste Biomecánico Fino</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Pulgar */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Dedo Pulgar:</label>
                        <select
                          value={thumb}
                          onChange={(e) => setThumb(e.target.value as ThumbPostureState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="UPWARD">Erguido vertical hacia arriba (Letra A)</option>
                          <option value="EXTENDED">Extendido lateral (Letra L, Y, G)</option>
                          <option value="FOLDED">Plegado sobre palma (Letra B, D, U, V)</option>
                          <option value="TOUCHING_INDEX">Tocando índice en círculo (Letra F, O)</option>
                          <option value="TOUCHING_MIDDLE">Tocando dedo medio (Letra D)</option>
                          <option value="CROSS_PALM">Cruzado al frente (Letra S)</option>
                          <option value="UNDER_TWO">Debajo de 2 dedos (Letra N, Ñ)</option>
                          <option value="UNDER_THREE">Debajo de 3 dedos (Letra M)</option>
                          <option value="BETWEEN_INDEX_MIDDLE">Entre índice y medio (Letra K, P)</option>
                          <option value="BETWEEN_INDEX_MCP">Insertado sobre índice (Letra T)</option>
                        </select>
                      </div>

                      {/* Índice */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Dedo Índice:</label>
                        <select
                          value={index}
                          onChange={(e) => setIndex(e.target.value as FingerPostureState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="FOLDED">Plegado en puño (Letra A, E, I, M, N, S, Y)</option>
                          <option value="EXTENDED">Extendido vertical (Letra B, D, K, L, U, V, W, Z)</option>
                          <option value="CURVED">Curvado en gancho / C (Letra C, O, X)</option>
                          <option value="TOUCHING_THUMB">Tocando pulgar en anillo (Letra F)</option>
                          <option value="HORIZONTAL">Extendido horizontal al frente (Letra G, H, P)</option>
                        </select>
                      </div>

                      {/* Medio */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Dedo Medio:</label>
                        <select
                          value={middle}
                          onChange={(e) => setMiddle(e.target.value as FingerPostureState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="FOLDED">Plegado en puño (Letra A, D, E, I, L, S, Y, Z)</option>
                          <option value="EXTENDED">Extendido vertical (Letra B, K, U, V, W)</option>
                          <option value="CURVED">Curvado en gancho / C (Letra C, O)</option>
                          <option value="TOUCHING_THUMB">Tocando pulgar (Letra D)</option>
                          <option value="CROSS_INDEX">Cruzado sobre el índice (Letra R)</option>
                          <option value="HORIZONTAL">Extendido horizontal (Letra H, K)</option>
                          <option value="DOWN">Orientado hacia abajo (Letra P)</option>
                        </select>
                      </div>

                      {/* Anular */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Dedo Anular:</label>
                        <select
                          value={ring}
                          onChange={(e) => setRing(e.target.value as FingerPostureState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="FOLDED">Plegado en puño (Letra A, C, D, E, I, K, L, U, V, etc.)</option>
                          <option value="EXTENDED">Extendido vertical (Letra B, W)</option>
                          <option value="CURVED">Curvado en gancho / C (Letra C, O)</option>
                        </select>
                      </div>

                      {/* Meñique */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Dedo Meñique:</label>
                        <select
                          value={pinky}
                          onChange={(e) => setPinky(e.target.value as FingerPostureState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="FOLDED">Plegado en puño (Letra A, C, D, E, K, L, U, V, W, etc.)</option>
                          <option value="EXTENDED">Extendido vertical (Letra B, I, J, Y)</option>
                          <option value="CURVED">Curvado en gancho / C (Letra C, O)</option>
                        </select>
                      </div>

                      {/* Orientación Palma */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Orientación Palma:</label>
                        <select
                          value={palmOrientation}
                          onChange={(e) => setPalmOrientation(e.target.value as PalmOrientationState)}
                          className="w-full text-xs py-2 px-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="FRONT">Al frente (Hacia la cámara)</option>
                          <option value="SIDE">De perfil / Lateral (Letra C, G, H, O, X)</option>
                          <option value="DOWN">Hacia abajo (Letra M, N, Ñ, P, Q)</option>
                          <option value="BACK">Hacia atrás (Dorso al frente)</option>
                          <option value="UP">Hacia arriba</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const lms = computeFallbackLandmarks(thumb, index, middle, ring, pinky, palmOrientation);
                        setOfficialLandmarks(lms);
                        setHasCapturedReal(false);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
                    >
                      Actualizar Vista Previa con estos Parámetros
                    </button>
                  </div>
                )}

                {/* Control de Tolerancia Biométrica Común */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">Tolerancia Biométrica de Aceptación:</span>
                    <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                      {(tolerance * 100).toFixed(0)}% ({tolerance <= 0.10 ? 'Estricta' : tolerance <= 0.20 ? 'Equilibrada' : 'Flexible'})
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.30"
                    step="0.01"
                    value={tolerance}
                    onChange={(e) => setTolerance(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>5% (Estricta)</span>
                    <span>15% (Recomendada)</span>
                    <span>30% (Permisiva)</span>
                  </div>
                </div>

                {/* Notas Descriptivas */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Notas Oficiales del Administrador:
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Ej. Postura oficial capturada por administración. Cuatro dedos plegados y pulgar erguido..."
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                  />
                </div>
              </div>

              {/* Panel Derecho: Previsualización de la Postura Oficial Estabilizada */}
              <div className="lg:col-span-5 space-y-4 flex flex-col">
                <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 flex-1 flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                      <Eye className="w-4 h-4 text-emerald-400" />
                      <span>Postura Oficial Global</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-300 px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700">
                      Letra {normLetter}
                    </span>
                  </div>

                  {/* Canvas de la Postura Oficial */}
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center flex-1 min-h-[260px]">
                    <canvas
                      ref={previewCanvasRef}
                      width={300}
                      height={300}
                      className="w-full h-auto max-h-[300px] object-contain"
                    />

                    {/* Badge de Origen */}
                    <div className="absolute top-2.5 left-2.5">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shadow-sm ${
                        hasCapturedReal 
                          ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700'
                      }`}>
                        {hasCapturedReal ? '✓ Captura Real de Cámara' : 'Plantilla Oficial Sintética'}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 right-2.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-700/50 backdrop-blur-md shadow-sm">
                        21 Puntos MediaPipe
                      </span>
                    </div>
                  </div>

                  {/* Leyenda y Metadatos de Auditoría */}
                  <div className="space-y-2 pt-1 text-[11px] text-slate-400">
                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                      <div className="flex items-center space-x-3">
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                          <span>Muñeca</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                          <span>Falanges</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                          <span>Yemas</span>
                        </span>
                      </div>
                    </div>

                    {updatedAt && (
                      <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-[10px] space-y-1 text-slate-300">
                        <div className="flex items-center space-x-1.5 text-indigo-300 font-semibold">
                          <Clock className="w-3 h-3 text-indigo-400" />
                          <span>Última modificación: {new Date(updatedAt).toLocaleString()}</span>
                        </div>
                        {updatedBy && (
                          <div className="flex items-center space-x-1.5 text-slate-400">
                            <UserCheck className="w-3 h-3 text-slate-400" />
                            <span>Por: <strong className="text-slate-200">{updatedBy}</strong></span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer con Acciones */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={isSaving || isLoading}
            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Restablecer Valores Oficiales</span>
          </button>

          <div className="w-full sm:w-auto flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors"
            >
              Cerrar
            </button>

            <button
              type="button"
              onClick={handleSaveOfficial}
              disabled={isSaving || isLoading}
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Guardando Postura Oficial Global...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-white" />
                  <span>Guardar como Postura Oficial Global (Admin)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
