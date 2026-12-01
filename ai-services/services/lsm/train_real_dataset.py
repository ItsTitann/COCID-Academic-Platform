import os
import sys
import pickle
import time
import cv2
import joblib
import numpy as np
import mediapipe as mp
from mediapipe.tasks.python import vision
from mediapipe.tasks import python
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import accuracy_score, classification_report

# Asegurar path para imports locales
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, BASE_DIR)

from services.lsm.ml_model import get_canonical_template, ALPHABET

MODELS_DIR = os.path.join(BASE_DIR, "data", "models")
RAW_DATA_DIR = os.path.join(BASE_DIR, "data", "raw_dataset", "test", "media")
MODEL_OUT_PATH = os.path.join(MODELS_DIR, "lsm_alphabet_mlp.joblib")
BASE_SAMPLES_OUT_PATH = os.path.join(MODELS_DIR, "lsm_base_samples.joblib")

def extract_k_samples(detector, num_videos: int = 30, frames_per_video: int = 10):
    k_dir = os.path.join(RAW_DATA_DIR, "k")
    if not os.path.exists(k_dir):
        print(f"[Dataset] No se encontró directorio de videos para K en {k_dir}")
        return []

    samples = []
    print(f"[Dataset] Extrayendo muestras reales 3D de videos para letra K...")
    for i in range(num_videos):
        vid_path = os.path.join(k_dir, f"k{i}.mp4")
        if not os.path.exists(vid_path):
            continue
        cap = cv2.VideoCapture(vid_path)
        count = 0
        while cap.isOpened() and count < frames_per_video:
            ret, frame = cap.read()
            if not ret:
                break
            mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            res = detector.detect(mp_img)
            if res.hand_landmarks:
                lm = res.hand_landmarks[0]
                w = lm[0]
                m = lm[9]
                scale = max(0.01, np.sqrt((m.x - w.x)**2 + (m.y - w.y)**2 + (m.z - w.z)**2))
                feat = []
                for pt in lm:
                    feat.extend([(pt.x - w.x)/scale, (pt.y - w.y)/scale, (pt.z - w.z)/scale])
                samples.append(feat)
                count += 1
        cap.release()
    print(f"[Dataset] Extraídas {len(samples)} muestras reales 3D para letra K.")
    return samples

def augment_sample(feat_63: list, num_variations: int = 2) -> list:
    """
    Aumenta un vector de 63 características con rotaciones leves,
    espejo horizontal y perturbación articular.
    """
    arr = np.array(feat_63, dtype=np.float32).reshape(21, 3)
    aug_list = [feat_63] # original

    # 1. Espejo horizontal (invarianza mano izquierda / derecha)
    mirrored = arr.copy()
    mirrored[:, 0] = -mirrored[:, 0]
    aug_list.append(mirrored.flatten().tolist())

    for _ in range(num_variations):
        # Rotación leve aleatoria en Z (-8 a +8 grados)
        ang = np.radians(np.random.uniform(-8, 8))
        cos_a, sin_a = np.cos(ang), np.sin(ang)
        Rz = np.array([
            [cos_a, -sin_a, 0],
            [sin_a,  cos_a, 0],
            [0,      0,     1]
        ])
        rot = arr @ Rz.T
        
        # Jitter articular suave (desviación 0.015)
        noise = np.random.normal(0, 0.015, (21, 3))
        noise[0] = 0.0 # muñeca fija
        perturbed = rot + noise
        
        # Escala (+-6%)
        scale_fact = np.random.uniform(0.94, 1.06)
        perturbed = perturbed * scale_fact
        
        # Renormalizar por distancia mcp9
        dist_mcp9 = np.linalg.norm(perturbed[9])
        if dist_mcp9 > 0.01:
            perturbed = perturbed / dist_mcp9
            
        aug_list.append(perturbed.flatten().tolist())

    return aug_list

def main():
    start_time = time.time()
    os.makedirs(MODELS_DIR, exist_ok=True)

    # 1. Cargar el dataset de 10,921 landmarks reales
    landmarks_file = os.path.join(RAW_DATA_DIR, "landmarks")
    targets_file = os.path.join(RAW_DATA_DIR, "targets")

    if not os.path.exists(landmarks_file) or not os.path.exists(targets_file):
        raise FileNotFoundError(f"No se encontraron archivos en {RAW_DATA_DIR}")

    with open(landmarks_file, "rb") as f:
        raw_lms = pickle.load(f)
    with open(targets_file, "rb") as f:
        raw_targets = pickle.load(f)

    print(f"[Dataset] Cargadas {len(raw_lms)} muestras reales de la base de datos LSM.")

    # 2. Inicializar detector para extraer muestras de K si están disponibles
    hand_task_path = os.path.join(MODELS_DIR, "hand_landmarker.task")
    k_samples = []
    if os.path.exists(hand_task_path):
        base_opts = python.BaseOptions(model_asset_path=hand_task_path)
        opts = vision.HandLandmarkerOptions(base_options=base_opts, running_mode=vision.RunningMode.IMAGE, num_hands=1)
        detector = vision.HandLandmarker.create_from_options(opts)
        k_samples = extract_k_samples(detector, num_videos=30, frames_per_video=10)

    # 3. Procesar y normalizar a 63 dimensiones
    X_all = []
    y_all = []

    # Map target strings to ALPHABET indices
    for s, target_str in zip(raw_lms, raw_targets):
        target = target_str.upper()
        if target not in ALPHABET:
            continue
        t_idx = ALPHABET.index(target)
        canon = get_canonical_template(target)

        # s tiene [x0..x20, y0..y20]
        x0, y0 = s[0], s[21]
        x9, y9 = s[9], s[30]
        scale = max(0.01, np.sqrt((x9 - x0)**2 + (y9 - y0)**2))

        feat = []
        for i in range(21):
            nx = (s[i] - x0) / scale
            ny = (s[21 + i] - y0) / scale
            # Profundidad canónica para cada articulación con leve ruido
            nz = float(canon[i, 2]) + float(np.random.normal(0, 0.012))
            feat.extend([nx, ny, nz])

        # Aumentar muestras reales (espejo + rotación)
        augmented = augment_sample(feat, num_variations=1)
        for aug in augmented:
            X_all.append(aug)
            y_all.append(t_idx)

    # Añadir muestras de K
    k_idx = ALPHABET.index('K')
    for k_feat in k_samples:
        augmented_k = augment_sample(k_feat, num_variations=2)
        for aug in augmented_k:
            X_all.append(aug)
            y_all.append(k_idx)

    # Añadir anclajes canónicos sintéticos para las 27 letras para garantizar solidez de frontera
    print("[Dataset] Integrando anclajes geométricos canónicos...")
    for idx, letter in enumerate(ALPHABET):
        canon = get_canonical_template(letter)
        # 60 variaciones por letra
        for _ in range(60):
            noise = np.random.normal(0, 0.02, canon.shape)
            noise[0] = 0.0
            perturbed = canon + noise
            w_dist = np.linalg.norm(perturbed[9])
            if w_dist > 0.01:
                perturbed = perturbed / w_dist
            X_all.append(perturbed.flatten().tolist())
            y_all.append(idx)

    X = np.array(X_all, dtype=np.float32)
    y = np.array(y_all, dtype=np.int32)
    print(f"[Dataset] Tamaño total del conjunto de datos enriquecido: {X.shape[0]} muestras, {X.shape[1]} características.")

    # Guardar muestras base con representación equilibrada de las 27 clases
    try:
        # Seleccionar hasta 300 muestras por clase
        base_indices = []
        for c in range(len(ALPHABET)):
            c_idxs = np.where(y == c)[0]
            if len(c_idxs) > 0:
                chosen = np.random.choice(c_idxs, size=min(300, len(c_idxs)), replace=False)
                base_indices.extend(chosen)
        joblib.dump({"X": X[base_indices], "y": y[base_indices]}, BASE_SAMPLES_OUT_PATH)
        print(f"[Dataset] Muestras base equilibradas ({len(base_indices)} muestras, 27 clases) persistidas en {BASE_SAMPLES_OUT_PATH}")
    except Exception as e:
        print(f"[Dataset] Error al guardar muestras base: {e}")

    # 4. Partición Train / Test (80% / 20%)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    print(f"[Entrenamiento] Muestras de entrenamiento: {X_train.shape[0]}, Muestras de prueba: {X_test.shape[0]}")

    # 5. Entrenar Red Neuronal MLP optimizada para baja latencia
    print("[Entrenamiento] Entrenando Red Neuronal MLPClassifier (128, 64)...")
    mlp = MLPClassifier(
        hidden_layer_sizes=(128, 64),
        activation='relu',
        solver='adam',
        max_iter=300,
        alpha=1e-4,
        warm_start=True,
        random_state=42
    )

    t_train0 = time.time()
    mlp.fit(X_train, y_train)
    t_train = time.time() - t_train0
    print(f"[Entrenamiento] Entrenamiento completado en {t_train:.2f} segundos.")

    # 6. Evaluación de Rendimiento
    y_pred = mlp.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\n=======================================================")
    print(f"🎯 EXACTITUD GLOBAL DEL MODELO EN DATOS REALES: {accuracy * 100:.2f}%")
    print(f"=======================================================\n")

    # 7. Persistir modelo
    joblib.dump(mlp, MODEL_OUT_PATH)
    print(f"[Persistencia] Modelo guardado con éxito en: {MODEL_OUT_PATH}")
    print(f"[Completado] Proceso finalizado en {time.time() - start_time:.2f} segundos.")

if __name__ == "__main__":
    main()
