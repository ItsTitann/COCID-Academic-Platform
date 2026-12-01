import os
import time
import math
import base64
import numpy as np
import cv2
import mediapipe as mp
from mediapipe.tasks.python import vision
from mediapipe.tasks import python
from typing import List, Optional, Tuple, Dict, Any
from .models import HandData, HandLandmark, PoseData

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data", "models")
HAND_MODEL_PATH = os.path.join(MODELS_DIR, "hand_landmarker.task")
POSE_MODEL_PATH = os.path.join(MODELS_DIR, "pose_landmarker_lite.task")

class LSMVisionEngine:
    """
    Motor de Visión por Computadora para Inferencia de Puntos Clave en Tiempo Real.
    Utiliza MediaPipe Tasks (HandLandmarker y PoseLandmarker) con delegados XNNPACK
    para extracción ultra-rápida (>60 FPS) de coordenadas espaciales 3D (x, y, z).
    """

    def __init__(self):
        self.hand_detector = None
        self.pose_detector = None
        self.last_timestamp_ms = 0
        self.fps = 60.0
        self.frame_count = 0
        self.last_fps_time = time.time()
        self._initialize_models()

    def _initialize_models(self):
        try:
            if os.path.exists(HAND_MODEL_PATH):
                base_options = python.BaseOptions(model_asset_path=HAND_MODEL_PATH)
                options = vision.HandLandmarkerOptions(
                    base_options=base_options,
                    running_mode=vision.RunningMode.VIDEO,
                    num_hands=2,
                    min_hand_detection_confidence=0.65,
                    min_hand_presence_confidence=0.65,
                    min_tracking_confidence=0.60,
                )
                self.hand_detector = vision.HandLandmarker.create_from_options(options)
                print("[LSMVisionEngine] MediaPipe HandLandmarker inicializado en modo VIDEO (>60 FPS).")
            else:
                print(f"[LSMVisionEngine] Advertencia: No se encontró modelo de manos en {HAND_MODEL_PATH}")

            if os.path.exists(POSE_MODEL_PATH):
                pose_options_base = python.BaseOptions(model_asset_path=POSE_MODEL_PATH)
                pose_opts = vision.PoseLandmarkerOptions(
                    base_options=pose_options_base,
                    running_mode=vision.RunningMode.VIDEO,
                    min_pose_detection_confidence=0.45,
                    min_tracking_confidence=0.45,
                )
                self.pose_detector = vision.PoseLandmarker.create_from_options(pose_opts)
                print("[LSMVisionEngine] MediaPipe PoseLandmarker inicializado exitosamente.")
            else:
                print(f"[LSMVisionEngine] Advertencia: No se encontró modelo de postura en {POSE_MODEL_PATH}")

        except Exception as e:
            print(f"[LSMVisionEngine] Error al inicializar MediaPipe: {e}")

    @staticmethod
    def decode_image(image_input: Any) -> Optional[np.ndarray]:
        """
        Decodifica fotogramas a matriz NumPy RGB de alta eficiencia (en memoria sin I/O en disco).
        Soporta bytes puros (JPEG/WebP) y cadenas base64 con o sin prefijo data URL.
        """
        try:
            if isinstance(image_input, bytes):
                nparr = np.frombuffer(image_input, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                if img is not None:
                    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

            elif isinstance(image_input, str):
                clean_b64 = image_input
                if "," in clean_b64:
                    clean_b64 = clean_b64.split(",", 1)[1]
                img_bytes = base64.b64decode(clean_b64)
                nparr = np.frombuffer(img_bytes, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                if img is not None:
                    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        except Exception as e:
            print(f"[LSMVisionEngine] Error al decodificar fotograma: {e}")

        return None

    def process_frame(
        self,
        image_input: Any,
        timestamp_ms: Optional[int] = None
    ) -> Tuple[List[HandData], Optional[PoseData], float]:
        """
        Procesa un fotograma y extrae las coordenadas (x, y, z) de los 21 puntos clave por mano.
        Garantiza timestamps monótonamente crecientes requeridos por MediaPipe VIDEO mode.
        """
        now = time.time()
        curr_ts_ms = timestamp_ms if timestamp_ms and timestamp_ms > self.last_timestamp_ms else int(now * 1000)
        if curr_ts_ms <= self.last_timestamp_ms:
            curr_ts_ms = self.last_timestamp_ms + 15
        self.last_timestamp_ms = curr_ts_ms

        # Cálculo de FPS en tiempo real
        self.frame_count += 1
        elapsed = now - self.last_fps_time
        if elapsed >= 0.5:
            self.fps = round(self.frame_count / elapsed, 1)
            self.frame_count = 0
            self.last_fps_time = now

        frame_rgb = self.decode_image(image_input)
        if frame_rgb is None or self.hand_detector is None:
            return [], None, self.fps

        hands_data: List[HandData] = []
        pose_data: Optional[PoseData] = None

        try:
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)

            # Inferencia de manos (hasta 2 manos simultáneas con filtro estricto de calidad)
            hand_result = self.hand_detector.detect_for_video(mp_image, curr_ts_ms)
            if hand_result and hand_result.hand_landmarks:
                for idx, hand_lms in enumerate(hand_result.hand_landmarks):
                    if len(hand_lms) < 21:
                        continue

                    handedness_label = "Right"
                    confidence = 0.95
                    if hand_result.handedness and idx < len(hand_result.handedness):
                        handedness_label = hand_result.handedness[idx][0].category_name
                        confidence = hand_result.handedness[idx][0].score

                    # Filtro 1: Confianza mínima estricta de detección de mano (>= 0.65)
                    if confidence < 0.65:
                        continue

                    # Filtro 2: Escala física válida (evitar ruido de fondo minúsculo)
                    wrist = hand_lms[0]
                    middle_mcp = hand_lms[9]
                    scale = math.sqrt((wrist.x - middle_mcp.x)**2 + (wrist.y - middle_mcp.y)**2 + (wrist.z - middle_mcp.z)**2)
                    if scale < 0.045:
                        continue

                    # Filtro 3: Puntos dentro de límites visuales válidos del fotograma
                    in_bounds = sum(1 for pt in hand_lms if -0.15 <= pt.x <= 1.15 and -0.15 <= pt.y <= 1.15)
                    if in_bounds < 18:
                        continue

                    # Filtro 4: Puntos clave visibles
                    visible_count = sum(1 for pt in hand_lms if getattr(pt, 'visibility', 1.0) is None or getattr(pt, 'visibility', 1.0) >= 0.35)
                    if visible_count < 15:
                        continue

                    landmarks_list = [
                        HandLandmark(
                            x=round(float(pt.x), 4),
                            y=round(float(pt.y), 4),
                            z=round(float(pt.z), 4),
                            visibility=round(float(getattr(pt, 'visibility', 1.0) or 1.0), 3)
                        )
                        for pt in hand_lms
                    ]

                    hands_data.append(
                        HandData(
                            handedness=handedness_label,
                            confidence=round(confidence, 3),
                            landmarks=landmarks_list
                        )
                    )

            # Inferencia de postura superior (hombros, codos, muñecas, mentón)
            if self.pose_detector:
                pose_result = self.pose_detector.detect_for_video(mp_image, curr_ts_ms)
                if pose_result and pose_result.pose_landmarks and len(pose_result.pose_landmarks) > 0:
                    pose_pts = pose_result.pose_landmarks[0]
                    # Extraer puntos clave superiores esenciales (0 a 16)
                    upper_landmarks = [
                        HandLandmark(
                            x=round(float(pt.x), 4),
                            y=round(float(pt.y), 4),
                            z=round(float(pt.z), 4),
                            visibility=round(float(getattr(pt, 'visibility', 1.0) or 1.0), 3)
                        )
                        for pt in pose_pts[:17]
                    ]
                    pose_data = PoseData(landmarks=upper_landmarks)

        except Exception as e:
            print(f"[LSMVisionEngine] Excepción durante inferencia MediaPipe: {e}")

        return hands_data, pose_data, self.fps

vision_engine = LSMVisionEngine()
