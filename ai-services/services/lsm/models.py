from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class HandLandmark(BaseModel):
    x: float
    y: float
    z: float
    visibility: Optional[float] = 1.0

class HandData(BaseModel):
    handedness: str = "Right"  # "Left" | "Right"
    confidence: float = 1.0
    landmarks: List[HandLandmark] = Field(default_factory=list)

class PoseData(BaseModel):
    landmarks: List[HandLandmark] = Field(default_factory=list)

class LsmPredictRequest(BaseModel):
    image_base64: Optional[str] = None
    session_id: Optional[str] = None
    timestamp_ms: Optional[int] = None
    mode: Optional[str] = "calibration"  # "calibration" | "practice" | "fluent"
    reset_calibration: Optional[bool] = False
    target_sign: Optional[str] = None

class LsmPredictionResponse(BaseModel):
    sign: str
    confidence: float
    category: Optional[str] = "alphabet"  # "alphabet" | "academic_vocabulary" | "greetings" | "numbers" | "calibration"
    landmarks_detected: bool = False
    hands: List[HandData] = Field(default_factory=list)
    landmarks: List[HandLandmark] = Field(default_factory=list)  # Puntos clave explícitos de la mano dominante
    pose: Optional[PoseData] = None
    timestamp: float = 0.0
    fps: float = 0.0
    model_version: str = "COCID-LSM-V2.1"
    description: Optional[str] = None
    is_dynamic: bool = False
    mode: Optional[str] = "calibration"  # "calibration" | "practice" | "fluent"
    stability_progress: Optional[float] = 1.0  # 0.0 a 1.0 para modo práctica o calibración
    is_calibrated: bool = False
    calibration_progress: Optional[float] = 0.0
    target_sign: Optional[str] = None
    target_matched: Optional[bool] = None
    target_progress: Optional[float] = None
    diag: Optional[Dict[str, Any]] = None

class LsmGlossaryItem(BaseModel):
    id: str
    name: str
    category: str
    description: str
    signType: str  # "STATIC" | "DYNAMIC"
    difficulty: str  # "Básico" | "Intermedio" | "Avanzado"
    handConfiguration: Optional[str] = None

class LsmCollectSampleRequest(BaseModel):
    letter: str
    samples: Optional[List[List[float]]] = None  # Lista de vectores de 63 dimensiones
    images: Optional[List[str]] = None  # Lista de imágenes base64 opcional

class LsmRetrainRequest(BaseModel):
    letter: Optional[str] = None
    samples: Optional[List[List[float]]] = None  # 15-20 vectores de 63 dimensiones
    num_epochs: Optional[int] = 15

class LsmRetrainResponse(BaseModel):
    success: bool
    message: str
    letter: Optional[str] = None
    samples_count: int = 0
    training_time_ms: float = 0.0
    model_version: str = "COCID-LSM-V2.1-REAL"

class LsmManualPostureConfig(BaseModel):
    letter: str
    thumb: str = "UPWARD"
    index: str = "FOLDED"
    middle: str = "FOLDED"
    ring: str = "FOLDED"
    pinky: str = "FOLDED"
    palmOrientation: str = "FRONT"
    tolerance: float = 0.15
    description: Optional[str] = None
    updatedBy: Optional[str] = None
    updatedAt: Optional[str] = None
    landmarks: Optional[List[Dict[str, float]]] = None
    samples: Optional[List[List[float]]] = None
    is_official: bool = True

class LsmManualPostureResponse(BaseModel):
    success: bool
    message: str
    letter: str
    config: Optional[LsmManualPostureConfig] = None
    landmarks: Optional[List[Dict[str, float]]] = None

class LsmRefinementStatusResponse(BaseModel):
    success: bool
    refined_letters: List[str] = Field(default_factory=list)
    manual_postures: Dict[str, LsmManualPostureConfig] = Field(default_factory=dict)
    total_samples_by_letter: Dict[str, int] = Field(default_factory=dict)


