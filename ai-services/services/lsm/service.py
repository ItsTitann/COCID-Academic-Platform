import time
from typing import List, Dict, Any, Optional
from .models import LsmPredictRequest, LsmPredictionResponse, LsmGlossaryItem
from .vision_engine import vision_engine
from .classifier import lsm_classifier
from .dictionary import get_glossary_items

class LsmService:
    """
    Servicio de Inteligencia Artificial para Traducción y Práctica de Lengua de Señas Mexicana (LSM).
    Orquesta la extracción de landmarks con MediaPipe y la clasificación espaciotemporal de gestos.
    """

    def __init__(self):
        self.vision = vision_engine
        self.classifier = lsm_classifier

    async def predict_frame(self, request: LsmPredictRequest) -> LsmPredictionResponse:
        """
        Procesa una imagen individual recibida mediante endpoint HTTP REST.
        """
        now = time.time()
        hands, pose, fps = self.vision.process_frame(
            image_input=request.image_base64,
            timestamp_ms=request.timestamp_ms
        )

        session_id = request.session_id or "default_session"
        mode = request.mode or "practice"
        result = self.classifier.classify(
            hands=hands,
            pose=pose,
            session_id=session_id,
            timestamp_ms=request.timestamp_ms or int(now * 1000),
            mode=mode,
            reset_calibration=request.reset_calibration or False,
            target_sign=request.target_sign
        )

        min_conf = 0.60 if not result.get("is_calibrated", False) else 0.65
        is_hand_present = (
            len(hands) > 0 and 
            hands[0].confidence >= min_conf and 
            result["sign"] != "SIN MANO DETECTADA"
        )
        primary_lms = hands[0].landmarks if is_hand_present else []
        valid_hands = hands if is_hand_present else []

        return LsmPredictionResponse(
            sign=result["sign"],
            confidence=result["confidence"] if is_hand_present else 0.0,
            category=result["category"],
            landmarks_detected=is_hand_present,
            hands=valid_hands,
            landmarks=primary_lms,
            pose=pose,
            timestamp=now,
            fps=fps,
            model_version="COCID-LSM-V2.1",
            description=result.get("description"),
            is_dynamic=result.get("is_dynamic", False),
            mode=result.get("mode", mode),
            stability_progress=result.get("stability_progress", 1.0) if is_hand_present else 0.0,
            is_calibrated=result.get("is_calibrated", False),
            calibration_progress=result.get("calibration_progress", 0.0),
            target_sign=result.get("target_sign"),
            target_matched=result.get("target_matched"),
            target_progress=result.get("target_progress"),
            diag=result.get("diag")
        )

    def process_stream_frame(
        self,
        image_bytes_or_b64: Any,
        session_id: str = "ws_session",
        timestamp_ms: Optional[int] = None,
        mode: str = "practice",
        reset_calibration: bool = False,
        target_sign: Optional[str] = None
    ) -> LsmPredictionResponse:
        """
        Procesa fotogramas continuos para el WebSocket de streaming a baja latencia (>60 FPS).
        """
        now = time.time()
        hands, pose, fps = self.vision.process_frame(
            image_input=image_bytes_or_b64,
            timestamp_ms=timestamp_ms
        )

        result = self.classifier.classify(
            hands=hands,
            pose=pose,
            session_id=session_id,
            timestamp_ms=timestamp_ms or int(now * 1000),
            mode=mode,
            reset_calibration=reset_calibration,
            target_sign=target_sign
        )

        min_conf = 0.60 if not result.get("is_calibrated", False) else 0.65
        is_hand_present = (
            len(hands) > 0 and 
            hands[0].confidence >= min_conf and 
            result["sign"] != "SIN MANO DETECTADA"
        )
        primary_lms = hands[0].landmarks if is_hand_present else []
        valid_hands = hands if is_hand_present else []

        return LsmPredictionResponse(
            sign=result["sign"],
            confidence=result["confidence"] if is_hand_present else 0.0,
            category=result["category"],
            landmarks_detected=is_hand_present,
            hands=valid_hands,
            landmarks=primary_lms,
            pose=pose,
            timestamp=now,
            fps=fps,
            model_version="COCID-LSM-V2.1",
            description=result.get("description"),
            is_dynamic=result.get("is_dynamic", False),
            mode=result.get("mode", mode),
            stability_progress=result.get("stability_progress", 1.0) if is_hand_present else 0.0,
            is_calibrated=result.get("is_calibrated", False),
            calibration_progress=result.get("calibration_progress", 0.0),
            target_sign=result.get("target_sign"),
            target_matched=result.get("target_matched"),
            target_progress=result.get("target_progress"),
            diag=result.get("diag")
        )

    def get_glossary(self) -> List[LsmGlossaryItem]:
        """
        Retorna el catálogo completo del vocabulario académico y dactilología LSM.
        """
        return get_glossary_items()

    def collect_samples(
        self,
        letter: str,
        samples: Optional[List[List[float]]] = None,
        images: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Recopila muestras de la postura de la mano para la letra indicada.
        Si se proporcionan imágenes base64, extrae los landmarks con MediaPipe y los normaliza a 63D.
        """
        extracted_samples = list(samples) if samples else []
        if images and len(images) > 0:
            for img_b64 in images:
                hands, _, _ = self.vision.process_frame(image_input=img_b64)
                if hands and len(hands) > 0 and len(hands[0].landmarks) >= 21:
                    feat = self.classifier.ml_manager.normalize_features(hands[0].landmarks)
                    if feat is not None:
                        extracted_samples.append(feat.flatten().tolist())

        return {
            "success": True,
            "letter": letter.upper(),
            "samples_collected": len(extracted_samples),
            "samples": extracted_samples
        }

    def retrain_model(
        self,
        letter: str,
        samples: List[List[float]],
        num_epochs: int = 15
    ) -> Dict[str, Any]:
        """
        Ejecuta el reentrenamiento incremental de la Red Neuronal para la letra indicada en <1 segundo.
        Persiste los pesos y muestras en disco.
        """
        return self.classifier.ml_manager.retrain_incremental(
            letter=letter,
            samples=samples,
            num_epochs=num_epochs,
            persist_samples=True
        )

    def get_posture_config(self, letter: str) -> Dict[str, Any]:
        """
        Retorna la configuración de postura de una letra (personalizada por admin u oficial).
        """
        return self.classifier.ml_manager.get_manual_posture(letter)

    def save_posture_config(self, config_dict: Dict[str, Any], admin_user: Optional[str] = None) -> Dict[str, Any]:
        """
        Guarda la configuración manual de postura (exclusiva para Administrador),
        genera variaciones sintéticas y adapta los pesos del clasificador en disco.
        """
        return self.classifier.ml_manager.save_manual_posture(config_dict, admin_user=admin_user)

    def get_refinement_status(self) -> Dict[str, Any]:
        """
        Retorna el estado de persistencia de letras refinadas con cámara o configuradas manualmente.
        """
        return self.classifier.ml_manager.get_refinement_status()

lsm_service = LsmService()
