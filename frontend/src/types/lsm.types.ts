export interface HandPoint {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface HandDetected {
  handedness: string; // 'Left' | 'Right'
  confidence: number;
  landmarks: HandPoint[];
}

export interface PoseDetected {
  landmarks: HandPoint[];
}

export type LsmReadingMode = 'calibration' | 'practice' | 'fluent';

export interface LsmGesturePrediction {
  sign: string;
  confidence: number;
  category?: 'alphabet' | 'numbers' | 'academic_vocabulary' | 'greetings' | 'common_words' | 'phrases' | 'calibration' | string;
  timestamp: number;
  landmarks_detected?: boolean;
  hands?: HandDetected[];
  landmarks?: HandPoint[]; // Puntos clave explícitos de la mano dominante
  pose?: PoseDetected | null;
  fps?: number;
  model_version?: string;
  description?: string;
  is_dynamic?: boolean;
  mode?: LsmReadingMode;
  stability_progress?: number;
  is_calibrated?: boolean;
  calibration_progress?: number;
  target_sign?: string;
  target_matched?: boolean;
  target_progress?: number;
  diag?: Record<string, any>;
}

export interface LsmGlossaryItem {
  id: string;
  name: string;
  category: string;
  description: string;
  signType?: 'STATIC' | 'DYNAMIC';
  difficulty?: string;
  handConfiguration?: string;
  videoUrl?: string;
  imageUrl?: string;
}

export interface LsmSessionRecord {
  id: string;
  userId: string;
  sessionType: string;
  totalSigns: number;
  accuracy: number;
  logsData: any;
  createdAt: string;
}

export interface LsmSessionState {
  isActive: boolean;
  isCameraReady: boolean;
  currentPrediction: LsmGesturePrediction | null;
  history: LsmGesturePrediction[];
  fps: number;
}

export type ThumbPostureState = 
  | 'UPWARD' 
  | 'EXTENDED' 
  | 'FOLDED' 
  | 'TOUCHING_INDEX' 
  | 'TOUCHING_MIDDLE' 
  | 'CROSS_PALM' 
  | 'UNDER_TWO' 
  | 'UNDER_THREE' 
  | 'BETWEEN_INDEX_MCP' 
  | 'BETWEEN_INDEX_MIDDLE';

export type FingerPostureState = 
  | 'EXTENDED' 
  | 'FOLDED' 
  | 'CURVED' 
  | 'TOUCHING_THUMB' 
  | 'HORIZONTAL' 
  | 'CROSS_INDEX' 
  | 'DOWN';

export type PalmOrientationState = 'FRONT' | 'SIDE' | 'BACK' | 'UP' | 'DOWN';

export interface LsmManualPostureConfig {
  letter: string;
  thumb: ThumbPostureState | string;
  index: FingerPostureState | string;
  middle: FingerPostureState | string;
  ring: FingerPostureState | string;
  pinky: FingerPostureState | string;
  palmOrientation: PalmOrientationState | string;
  tolerance: number; // 0.05 a 0.30 (default: 0.15)
  description?: string;
  updatedBy?: string;
  updatedAt?: string;
  landmarks?: HandPoint[];
  samples?: number[][];
  is_official?: boolean;
}

export interface LsmRefinementStatus {
  success: boolean;
  refined_letters: string[];
  manual_postures: Record<string, LsmManualPostureConfig>;
  total_samples_by_letter: Record<string, number>;
}

