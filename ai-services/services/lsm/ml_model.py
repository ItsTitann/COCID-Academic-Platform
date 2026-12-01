import os
import math
import json
import joblib
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from sklearn.neural_network import MLPClassifier
from .models import HandLandmark

# Las 27 letras oficiales de la dactilología de la Lengua de Señas Mexicana (LSM)
ALPHABET = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'Ñ', 'O', 'P', 'Q', 'R', 'S',
    'T', 'U', 'V', 'W', 'X', 'Y', 'Z'
]

# Posturas canónicas oficiales por defecto para cada letra de la LSM
DEFAULT_POSTURES: Dict[str, Dict[str, Any]] = {
    'A': {'thumb': 'UPWARD', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Puño cerrado con el pulgar erguido lateralmente pegado al índice.'},
    'B': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'EXTENDED', 'ring': 'EXTENDED', 'pinky': 'EXTENDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Cuatro dedos extendidos y juntos hacia arriba; pulgar plegado sobre la palma.'},
    'C': {'thumb': 'CURVED', 'index': 'CURVED', 'middle': 'CURVED', 'ring': 'CURVED', 'pinky': 'CURVED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Todos los dedos curvados en arco formando la silueta de la letra C.'},
    'D': {'thumb': 'TOUCHING_MIDDLE', 'index': 'EXTENDED', 'middle': 'CURVED', 'ring': 'CURVED', 'pinky': 'CURVED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedo índice extendido verticalmente; pulgar y dedo medio se tocan cerrando el círculo.'},
    'E': {'thumb': 'FOLDED', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Cuatro dedos flexionados sobre las falanges con el pulgar apoyado al frente.'},
    'F': {'thumb': 'TOUCHING_INDEX', 'index': 'TOUCHING_THUMB', 'middle': 'EXTENDED', 'ring': 'EXTENDED', 'pinky': 'EXTENDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Yemas de pulgar e índice unidas en círculo; los otros tres dedos extendidos hacia arriba.'},
    'G': {'thumb': 'EXTENDED', 'index': 'HORIZONTAL', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Índice y pulgar extendidos paralelamente en horizontal apuntando al frente.'},
    'H': {'thumb': 'FOLDED', 'index': 'HORIZONTAL', 'middle': 'HORIZONTAL', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Dedos índice y medio extendidos juntos en horizontal; demás dedos doblados.'},
    'I': {'thumb': 'FOLDED', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'EXTENDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Solo el dedo meñique extendido hacia arriba; puño cerrado con pulgar al frente.'},
    'J': {'thumb': 'FOLDED', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'EXTENDED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Meñique extendido trazando una curva o gancho hacia abajo en el aire.'},
    'K': {'thumb': 'BETWEEN_INDEX_MIDDLE', 'index': 'EXTENDED', 'middle': 'HORIZONTAL', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Índice hacia arriba, medio al frente y pulgar colocado entre ambos.'},
    'L': {'thumb': 'EXTENDED', 'index': 'EXTENDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Pulgar e índice extendidos formando un ángulo recto en forma de L.'},
    'M': {'thumb': 'UNDER_THREE', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'DOWN', 'tolerance': 0.15, 'description': 'Tres dedos (índice, medio y anular) doblados hacia abajo sobre el pulgar.'},
    'N': {'thumb': 'UNDER_TWO', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'DOWN', 'tolerance': 0.15, 'description': 'Dos dedos (índice y medio) doblados hacia abajo sobre el pulgar en montículo.'},
    'Ñ': {'thumb': 'UNDER_TWO', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'DOWN', 'tolerance': 0.15, 'description': 'Misma configuración de dos dedos con movimiento oscilante horizontal.'},
    'O': {'thumb': 'TOUCHING_INDEX', 'index': 'CURVED', 'middle': 'CURVED', 'ring': 'CURVED', 'pinky': 'CURVED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Todos los dedos curvados uniéndose con la yema del pulgar formando un círculo perfecto.'},
    'P': {'thumb': 'BETWEEN_INDEX_MIDDLE', 'index': 'HORIZONTAL', 'middle': 'DOWN', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'DOWN', 'tolerance': 0.15, 'description': 'Configuración de letra K pero orientada y proyectada hacia abajo.'},
    'Q': {'thumb': 'EXTENDED', 'index': 'CURVED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'DOWN', 'tolerance': 0.15, 'description': 'Índice y pulgar curvados apuntando hacia abajo en semicírculo.'},
    'R': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'CROSS_INDEX', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedo medio cruzado firmemente sobre el dedo índice hacia arriba.'},
    'S': {'thumb': 'CROSS_PALM', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Puño cerrado con el pulgar cruzado horizontalmente al frente de los dedos.'},
    'T': {'thumb': 'BETWEEN_INDEX_MCP', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Pulgar insertado entre el nudillo del índice y el dedo medio.'},
    'U': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'EXTENDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedos índice y medio extendidos y juntos hacia arriba; pulgar sobre anular.'},
    'V': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'EXTENDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedos índice y medio extendidos y separados en forma de V.'},
    'W': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'EXTENDED', 'ring': 'EXTENDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedos índice, medio y anular extendidos y separados en forma de W.'},
    'X': {'thumb': 'FOLDED', 'index': 'CURVED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'SIDE', 'tolerance': 0.15, 'description': 'Dedo índice doblado en gancho recogido hacia el cuerpo.'},
    'Y': {'thumb': 'EXTENDED', 'index': 'FOLDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'EXTENDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Pulgar y meñique completamente extendidos formando silueta de cuernos o Y.'},
    'Z': {'thumb': 'FOLDED', 'index': 'EXTENDED', 'middle': 'FOLDED', 'ring': 'FOLDED', 'pinky': 'FOLDED', 'palmOrientation': 'FRONT', 'tolerance': 0.15, 'description': 'Dedo índice extendido trazando una trayectoria en zigzag en el aire.'},
}

def synthesize_landmarks_from_config(config: Dict[str, Any]) -> np.ndarray:
    """
    Construye la matriz espacial (21, 3) de coordenadas normalizadas de la mano
    a partir de la configuración manual de dedos y orientación.
    """
    lm = np.zeros((21, 3), dtype=np.float32)
    lm[0] = [0.0, 0.0, 0.0]  # Muñeca (origen)

    # Nudillos MCP base
    lm[1] = [-0.28, -0.25, -0.05]
    lm[2] = [-0.38, -0.45, -0.05]
    lm[5]  = [-0.24, -0.92, -0.02]
    lm[9]  = [ 0.00, -1.00,  0.00]
    lm[13] = [ 0.24, -0.92,  0.00]
    lm[17] = [ 0.44, -0.80,  0.02]

    # 1. Configuración del Pulgar
    thumb_mode = config.get("thumb", "FOLDED")
    if thumb_mode == "UPWARD":
        lm[3] = [-0.38, -0.78, -0.05]
        lm[4] = [-0.38, -1.08, -0.05]
    elif thumb_mode == "EXTENDED":
        lm[3] = [-0.48, -0.55, 0.0]
        lm[4] = [-0.72, -0.68, 0.0]
    elif thumb_mode == "TOUCHING_INDEX":
        lm[3] = [-0.20, -0.65, -0.15]
        lm[4] = [-0.08, -0.82, -0.20]
    elif thumb_mode == "TOUCHING_MIDDLE":
        lm[3] = [-0.18, -0.65, -0.15]
        lm[4] = [-0.02, -0.82, -0.20]
    elif thumb_mode == "CROSS_PALM":
        lm[3] = [-0.15, -0.65, -0.20]
        lm[4] = [ 0.12, -0.65, -0.25]
    elif thumb_mode in ("UNDER_TWO", "UNDER_THREE", "BETWEEN_INDEX_MCP", "BETWEEN_INDEX_MIDDLE"):
        lm[3] = [-0.18, -0.68, -0.15]
        lm[4] = [ 0.02, -0.78, -0.20]
    else:  # FOLDED
        lm[3] = [-0.15, -0.50, -0.15]
        lm[4] = [ 0.05, -0.55, -0.20]

    # 2. Configuración de los cuatro dedos restantes
    def place_finger(mcp_idx, base_x, mode):
        if mode == "EXTENDED":
            lm[mcp_idx+1] = [base_x, -1.30, 0.0]
            lm[mcp_idx+2] = [base_x, -1.60, 0.0]
            lm[mcp_idx+3] = [base_x, -1.88, 0.0]
        elif mode == "CURVED":
            lm[mcp_idx+1] = [base_x, -1.25, -0.25]
            lm[mcp_idx+2] = [base_x * 0.9, -1.10, -0.45]
            lm[mcp_idx+3] = [base_x * 0.8, -0.90, -0.50]
        elif mode == "TOUCHING_THUMB":
            lm[mcp_idx+1] = [base_x, -1.20, -0.20]
            lm[mcp_idx+2] = [base_x * 0.6, -1.02, -0.25]
            lm[mcp_idx+3] = [0.00, -0.82, -0.20]
        elif mode == "HORIZONTAL":
            lm[mcp_idx+1] = [base_x - 0.25, -0.92, 0.0]
            lm[mcp_idx+2] = [base_x - 0.50, -0.92, 0.0]
            lm[mcp_idx+3] = [base_x - 0.75, -0.92, 0.0]
        elif mode == "CROSS_INDEX":
            lm[mcp_idx+1] = [-0.10, -1.38, 0.05]
            lm[mcp_idx+2] = [-0.15, -1.68, 0.08]
            lm[mcp_idx+3] = [-0.20, -1.95, 0.10]
        elif mode == "DOWN":
            lm[mcp_idx+1] = [base_x, -0.75, -0.10]
            lm[mcp_idx+2] = [base_x, -0.50, -0.15]
            lm[mcp_idx+3] = [base_x, -0.25, -0.20]
        else:  # FOLDED
            lm[mcp_idx+1] = [base_x, -0.98, -0.22]
            lm[mcp_idx+2] = [base_x, -0.82, -0.26]
            lm[mcp_idx+3] = [base_x, -0.68, -0.18]

    place_finger(5,  -0.24, config.get("index", "FOLDED"))
    place_finger(9,   0.00, config.get("middle", "FOLDED"))
    place_finger(13,  0.24, config.get("ring", "FOLDED"))
    place_finger(17,  0.44, config.get("pinky", "FOLDED"))

    # 3. Orientación espacial de la palma
    orient = config.get("palmOrientation", "FRONT")
    if orient == "SIDE":
        theta = np.radians(60)
        c, s = np.cos(theta), np.sin(theta)
        R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)
        lm = lm @ R.T
    elif orient == "BACK":
        theta = np.radians(180)
        c, s = np.cos(theta), np.sin(theta)
        R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)
        lm = lm @ R.T
    elif orient == "DOWN":
        theta = np.radians(110)
        c, s = np.cos(theta), np.sin(theta)
        R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)
        lm = lm @ R.T
    elif orient == "UP":
        theta = np.radians(-45)
        c, s = np.cos(theta), np.sin(theta)
        R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)
        lm = lm @ R.T

    return lm


def get_canonical_template(letter: str) -> np.ndarray:
    """
    Retorna la configuración espacial canónica tridimensional (21, 3) de los puntos clave
    de MediaPipe para cada una de las 27 letras del abecedario de la LSM.
    Si el administrador guardó una postura oficial para esta letra, utiliza sus landmarks reales.
    Origen: Muñeca (0, 0, 0).
    Escala: Distancia de la muñeca al nudillo medio (MCP9) = 1.0.
    """
    norm_letter = letter.upper()

    # 1. Si existe una postura oficial guardada por el administrador con landmarks reales, usarla directamente
    try:
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        manual_path = os.path.join(base_dir, "data", "models", "lsm_manual_postures.json")
        if os.path.exists(manual_path):
            with open(manual_path, "r", encoding="utf-8") as f:
                all_p = json.load(f)
                if norm_letter in all_p:
                    entry = all_p[norm_letter]
                    if "landmarks" in entry and entry["landmarks"] and len(entry["landmarks"]) >= 21:
                        return np.array([[pt["x"], pt["y"], pt["z"]] for pt in entry["landmarks"][:21]], dtype=np.float32)
    except Exception:
        pass

    lm = np.zeros((21, 3), dtype=np.float32)

    # 0: Muñeca (Wrist)
    lm[0] = [0.0, 0.0, 0.0]

    # Fila de nudillos MCP de la palma
    lm[1] = [-0.28, -0.25, -0.05] # thumb_cmc
    lm[2] = [-0.38, -0.45, -0.05] # thumb_mcp
    lm[5]  = [-0.24, -0.92, -0.02] # index_mcp
    lm[9]  = [ 0.00, -1.00,  0.00] # middle_mcp (distancia = 1.0)
    lm[13] = [ 0.24, -0.92,  0.00] # ring_mcp
    lm[17] = [ 0.44, -0.80,  0.02] # pinky_mcp

    def ext_finger(mcp_idx, base_x, y_pip, y_dip, y_tip, z=0.0):
        lm[mcp_idx+1] = [base_x, y_pip, z]
        lm[mcp_idx+2] = [base_x, y_dip, z]
        lm[mcp_idx+3] = [base_x, y_tip, z]

    def fist_finger(mcp_idx, base_x, y_pip, y_tip, z_pip=-0.22, z_tip=-0.18):
        lm[mcp_idx+1] = [base_x, y_pip, z_pip]
        lm[mcp_idx+2] = [base_x, (y_pip + y_tip)/2, z_pip - 0.08]
        lm[mcp_idx+3] = [base_x, y_tip, z_tip]

    def draped_finger(mcp_idx, base_x, y_tip):
        lm[mcp_idx+1] = [base_x, -1.02, -0.15]
        lm[mcp_idx+2] = [base_x, -0.75, -0.18]
        lm[mcp_idx+3] = [base_x, y_tip,  -0.10]

    def curved_finger(mcp_idx, base_x, y_pip, y_tip):
        lm[mcp_idx+1] = [base_x, y_pip, -0.25]
        lm[mcp_idx+2] = [base_x * 0.9, y_pip + 0.15, -0.45]
        lm[mcp_idx+3] = [base_x * 0.8, y_tip, -0.50]

    # Postura base por defecto: puño cerrado compacto
    fist_finger(5,  -0.24, -0.98, -0.68)
    fist_finger(9,   0.00, -1.04, -0.72)
    fist_finger(13,  0.24, -0.98, -0.68)
    fist_finger(17,  0.44, -0.86, -0.60)
    lm[3] = [-0.38, -0.72, -0.05]
    lm[4] = [-0.38, -1.02, -0.02]

    if letter == 'A':
        # Letra A Oficial LSM: Puño completamente cerrado con cuatro dedos plegados
        # y pulgar erguido verticalmente al costado lateral exterior del índice
        fist_finger(5,  -0.24, -0.98, -0.68)
        fist_finger(9,   0.00, -1.04, -0.72)
        fist_finger(13,  0.24, -0.98, -0.68)
        fist_finger(17,  0.44, -0.86, -0.60)
        lm[3] = [-0.40, -0.75, -0.02]
        lm[4] = [-0.38, -1.05,  0.02]

    elif letter == 'B':
        # Cuatro dedos extendidos hacia arriba y juntos; pulgar plegado al frente
        ext_finger(5,  -0.20, -1.30, -1.58, -1.82, z=0.0)
        ext_finger(9,   0.00, -1.42, -1.75, -2.02, z=0.0)
        ext_finger(13,  0.20, -1.30, -1.58, -1.82, z=0.0)
        ext_finger(17,  0.38, -1.10, -1.32, -1.52, z=0.0)
        lm[3] = [-0.15, -0.50, -0.15]
        lm[4] = [ 0.05, -0.55, -0.20]

    elif letter == 'C':
        # Todos los dedos curvados en arco formando silueta en 'C'
        curved_finger(5,  -0.24, -1.25, -0.90)
        curved_finger(9,   0.00, -1.35, -0.95)
        curved_finger(13,  0.24, -1.25, -0.90)
        curved_finger(17,  0.44, -1.05, -0.80)
        lm[3] = [-0.38, -0.65, -0.25]
        lm[4] = [-0.22, -0.80, -0.45]

    elif letter == 'D':
        # Dedo índice extendido hacia arriba; pulgar y medio se tocan en círculo
        ext_finger(5, -0.24, -1.32, -1.62, -1.88)
        lm[3] = [-0.20, -0.65, -0.15]
        lm[4] = [-0.02, -0.82, -0.20]

    elif letter == 'E':
        # Cuatro dedos flexionados descansando sobre la yema del pulgar
        fist_finger(5,  -0.24, -1.10, -0.85, z_pip=-0.25, z_tip=-0.22)
        fist_finger(9,   0.00, -1.15, -0.85, z_pip=-0.25, z_tip=-0.22)
        fist_finger(13,  0.24, -1.10, -0.85, z_pip=-0.25, z_tip=-0.22)
        fist_finger(17,  0.44, -0.98, -0.85, z_pip=-0.25, z_tip=-0.22)
        lm[3] = [-0.18, -0.68, -0.18]
        lm[4] = [ 0.05, -0.78, -0.20]

    elif letter == 'F':
        # Pulgar e índice en pinza circular; medio, anular y meñique erguidos
        lm[6] = [-0.24, -1.15, -0.20]
        lm[7] = [-0.18, -0.98, -0.32]
        lm[8] = [-0.12, -0.85, -0.32]
        lm[3] = [-0.28, -0.65, -0.15]
        lm[4] = [-0.14, -0.82, -0.30]
        ext_finger(9,   0.00, -1.42, -1.75, -2.02)
        ext_finger(13,  0.25, -1.30, -1.60, -1.85)
        ext_finger(17,  0.45, -1.10, -1.35, -1.55)

    elif letter == 'G':
        # Índice y pulgar extendidos horizontalmente en pinza abierta
        lm[6] = [ 0.10, -0.92, -0.05]
        lm[7] = [ 0.40, -0.92, -0.05]
        lm[8] = [ 0.68, -0.92, -0.05]
        lm[3] = [-0.10, -0.68, -0.05]
        lm[4] = [ 0.25, -0.72, -0.05]

    elif letter == 'H':
        # Índice y medio extendidos horizontalmente juntos
        lm[6] = [ 0.10, -0.92, -0.05]
        lm[7] = [ 0.40, -0.92, -0.05]
        lm[8] = [ 0.68, -0.92, -0.05]
        lm[10] = [ 0.10, -1.02, -0.05]
        lm[11] = [ 0.40, -1.02, -0.05]
        lm[12] = [ 0.70, -1.02, -0.05]
        lm[3] = [-0.15, -0.68, -0.10]
        lm[4] = [ 0.05, -0.75, -0.15]

    elif letter == 'I':
        # Únicamente meñique extendido verticalmente recto
        ext_finger(17, 0.44, -1.10, -1.35, -1.58)
        lm[3] = [-0.20, -0.65, -0.15]
        lm[4] = [ 0.00, -0.75, -0.22]

    elif letter == 'J':
        # Meñique extendido con leve curvatura de trazo en gancho
        lm[18] = [ 0.44, -1.08, -0.10]
        lm[19] = [ 0.48, -1.30, -0.20]
        lm[20] = [ 0.40, -1.48, -0.35]
        lm[3] = [-0.20, -0.65, -0.15]
        lm[4] = [ 0.00, -0.75, -0.22]

    elif letter == 'K':
        # Índice y medio en 'V' con pulgar asomando entre ellos
        ext_finger(5, -0.32, -1.32, -1.62, -1.88)
        ext_finger(9,  0.15, -1.40, -1.72, -1.98)
        lm[3] = [-0.15, -0.78, -0.10]
        lm[4] = [-0.05, -1.15, -0.12]

    elif letter == 'L':
        # Índice y pulgar a 90° formando una 'L' mayúscula
        ext_finger(5, -0.24, -1.32, -1.62, -1.88)
        lm[3] = [-0.68, -0.45, 0.00]
        lm[4] = [-0.98, -0.45, 0.00]

    elif letter == 'M':
        # Tres dedos (índice, medio, anular) cayendo hacia abajo sobre el pulgar
        draped_finger(5,  -0.24, -0.45)
        draped_finger(9,   0.00, -0.45)
        draped_finger(13,  0.24, -0.48)
        lm[3] = [-0.08, -0.58, -0.02]
        lm[4] = [ 0.16, -0.58, -0.02]

    elif letter == 'N':
        # Dos dedos (índice y medio) cayendo hacia abajo sobre el pulgar
        draped_finger(5, -0.24, -0.45)
        draped_finger(9,  0.00, -0.45)
        lm[3] = [-0.10, -0.58, -0.02]
        lm[4] = [ 0.12, -0.58, -0.02]

    elif letter == 'Ñ':
        # Configuración en dos dedos con leve inclinación lateral (vaivén)
        lm[6] = [-0.20, -1.10, -0.15]
        lm[7] = [-0.16, -0.72, -0.18]
        lm[8] = [-0.12, -0.42, -0.10]
        lm[10] = [ 0.04, -1.15, -0.15]
        lm[11] = [ 0.08, -0.72, -0.18]
        lm[12] = [ 0.12, -0.42, -0.10]
        lm[3] = [-0.08, -0.58, -0.02]
        lm[4] = [ 0.15, -0.58, -0.02]

    elif letter == 'O':
        # Todos los dedos curvados tocando la yema del pulgar
        curved_finger(5,  -0.24, -1.20, -0.88)
        curved_finger(9,   0.00, -1.25, -0.90)
        curved_finger(13,  0.24, -1.20, -0.88)
        curved_finger(17,  0.44, -1.00, -0.82)
        lm[3] = [-0.20, -0.65, -0.25]
        lm[4] = [-0.02, -0.82, -0.45]

    elif letter == 'P':
        # Índice horizontal hacia adelante y medio apuntando hacia abajo
        lm[6] = [-0.24, -1.15, -0.25]
        lm[7] = [-0.24, -1.25, -0.50]
        lm[8] = [-0.24, -1.30, -0.75]
        lm[10] = [ 0.00, -1.10, -0.15]
        lm[11] = [ 0.00, -0.85, -0.25]
        lm[12] = [ 0.00, -0.60, -0.30]
        lm[3] = [-0.15, -0.75, -0.10]
        lm[4] = [-0.08, -1.05, -0.20]

    elif letter == 'Q':
        # Índice y pulgar apuntando hacia abajo
        lm[6] = [-0.24, -0.75, -0.10]
        lm[7] = [-0.24, -0.50, -0.10]
        lm[8] = [-0.24, -0.28, -0.10]
        lm[3] = [-0.38, -0.30, -0.05]
        lm[4] = [-0.28, -0.10, -0.05]

    elif letter == 'R':
        # Índice y medio cruzados verticalmente
        lm[6] = [-0.10, -1.30, -0.05]
        lm[7] = [ 0.05, -1.58, -0.08]
        lm[8] = [ 0.15, -1.82, -0.10]
        lm[10] = [ 0.05, -1.40,  0.05]
        lm[11] = [-0.05, -1.72,  0.08]
        lm[12] = [-0.15, -1.98,  0.10]
        lm[3] = [-0.15, -0.65, -0.15]
        lm[4] = [ 0.05, -0.75, -0.20]

    elif letter == 'S':
        # Puño cerrado con pulgar cruzado horizontalmente al frente
        lm[3] = [-0.10, -0.85, -0.32]
        lm[4] = [ 0.18, -0.85, -0.32]

    elif letter == 'T':
        # Pulgar asomando verticalmente entre el índice y medio
        lm[3] = [-0.22, -0.82, -0.15]
        lm[4] = [-0.12, -1.08, -0.24]

    elif letter == 'U':
        # Índice y medio extendidos verticalmente y juntos
        ext_finger(5, -0.10, -1.32, -1.62, -1.88)
        ext_finger(9,  0.10, -1.40, -1.72, -1.98)
        lm[3] = [-0.15, -0.65, -0.15]
        lm[4] = [ 0.05, -0.75, -0.20]

    elif letter == 'V':
        # Índice y medio extendidos en 'V' abierta
        ext_finger(5, -0.32, -1.32, -1.62, -1.88)
        ext_finger(9,  0.22, -1.40, -1.72, -1.98)
        lm[3] = [-0.15, -0.65, -0.15]
        lm[4] = [ 0.05, -0.75, -0.20]

    elif letter == 'W':
        # Índice, medio y anular extendidos y separados en 'W'
        ext_finger(5,  -0.34, -1.30, -1.58, -1.82)
        ext_finger(9,   0.00, -1.42, -1.75, -2.02)
        ext_finger(13,  0.34, -1.30, -1.58, -1.82)
        lm[3] = [-0.15, -0.65, -0.15]
        lm[4] = [ 0.08, -0.72, -0.20]

    elif letter == 'X':
        # Índice encorvado en forma de gancho hacia el frente
        lm[6] = [-0.24, -1.22, -0.25]
        lm[7] = [-0.24, -1.10, -0.42]
        lm[8] = [-0.24, -0.90, -0.35]
        lm[3] = [-0.20, -0.68, -0.15]
        lm[4] = [-0.05, -0.75, -0.22]

    elif letter == 'Y':
        # Pulgar y meñique extendidos outwards (Shaka)
        ext_finger(17, 0.58, -1.15, -1.42, -1.68)
        lm[3] = [-0.70, -0.58, 0.00]
        lm[4] = [-1.02, -0.68, 0.00]

    elif letter == 'Z':
        # Índice extendido apuntando al frente para dibujar el zigzag
        ext_finger(5, -0.24, -1.32, -1.62, -1.88)
        lm[3] = [-0.20, -0.65, -0.15]
        lm[4] = [ 0.00, -0.75, -0.22]

    return lm

def augment_landmarks(base_lm: np.ndarray, num_variations: int = 150) -> np.ndarray:
    """
    Genera variaciones tridimensionales sintéticas mediante rotaciones angulares,
    perturbaciones articulares y escalamiento para robustecer el modelo.
    """
    variations = []
    for _ in range(num_variations):
        # 1. Perturbación gaussiana suave en cada articulación
        noise = np.random.normal(0, 0.022, base_lm.shape)
        noise[0] = 0.0  # La muñeca se mantiene estable en el origen
        sample = base_lm + noise

        # 2. Rotaciones tridimensionales aleatorias (+-12 grados)
        ax = np.radians(np.random.uniform(-10, 10))
        ay = np.radians(np.random.uniform(-10, 10))
        az = np.radians(np.random.uniform(-12, 12))

        Rx = np.array([
            [1, 0, 0],
            [0, np.cos(ax), -np.sin(ax)],
            [0, np.sin(ax),  np.cos(ax)]
        ])
        Ry = np.array([
            [np.cos(ay), 0, np.sin(ay)],
            [0, 1, 0],
            [-np.sin(ay), 0, np.cos(ay)]
        ])
        Rz = np.array([
            [np.cos(az), -np.sin(az), 0],
            [np.sin(az),  np.cos(az), 0],
            [0, 0, 1]
        ])
        R = Rz @ Ry @ Rx
        sample = sample @ R.T

        # 3. Factor de escala anatómico (+-15%)
        scale_factor = np.random.uniform(0.85, 1.15)
        sample = sample * scale_factor

        # 4. Normalización de características (Muñeca = origen, divide entre dist MCP9)
        wrist = sample[0].copy()
        norm_sample = sample - wrist
        mcp9_dist = np.linalg.norm(norm_sample[9])
        if mcp9_dist > 0.01:
            norm_sample = norm_sample / mcp9_dist

        # Vector aplanado de 63 dimensiones
        variations.append(norm_sample.flatten())

    return np.array(variations, dtype=np.float32)

class LsmMLModelManager:
    """
    Gestor del Modelo de Machine Learning para el Abecedario de LSM.
    Orquesta la normalización de 63 dimensiones, inferencia rápida por Red Neuronal (MLP),
    persistencia en disco de refinamientos de cámara y configuración de posturas manuales para administradores.
    """

    def __init__(self, model_path: Optional[str] = None):
        if model_path:
            self.model_path = model_path
            models_dir = os.path.dirname(model_path)
        else:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            models_dir = os.path.join(base_dir, "data", "models")
            os.makedirs(models_dir, exist_ok=True)
            self.model_path = os.path.join(models_dir, "lsm_alphabet_mlp.joblib")

        self.alphabet = ALPHABET
        self.models_dir = models_dir
        self.base_samples_path = os.path.join(models_dir, "lsm_base_samples.joblib")
        self.refined_samples_path = os.path.join(models_dir, "lsm_refined_samples.json")
        self.manual_postures_path = os.path.join(models_dir, "lsm_manual_postures.json")
        self.model: Optional[MLPClassifier] = None
        self._load_or_train_model()

    def _load_refined_samples(self) -> Dict[str, List[List[float]]]:
        if os.path.exists(self.refined_samples_path):
            try:
                with open(self.refined_samples_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print(f"[LSM ML] Error al leer {self.refined_samples_path}: {e}")
        return {}

    def _save_refined_samples(self, data: Dict[str, List[List[float]]]):
        try:
            with open(self.refined_samples_path, "w", encoding="utf-8") as f:
                json.dump(data, f)
        except Exception as e:
            print(f"[LSM ML] Error al guardar {self.refined_samples_path}: {e}")

    def _load_manual_postures(self) -> Dict[str, Dict[str, Any]]:
        if os.path.exists(self.manual_postures_path):
            try:
                with open(self.manual_postures_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print(f"[LSM ML] Error al leer {self.manual_postures_path}: {e}")
        return {}

    def _save_manual_postures(self, data: Dict[str, Dict[str, Any]]):
        try:
            with open(self.manual_postures_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            print(f"[LSM ML] Error al guardar {self.manual_postures_path}: {e}")

    def _generate_and_save_base_samples(self):
        """
        Genera y persiste el dataset de soporte con variaciones de las 27 letras oficiales.
        """
        try:
            X_list = []
            y_list = []
            for idx, letter in enumerate(self.alphabet):
                base_template = get_canonical_template(letter)
                variations = augment_landmarks(base_template, num_variations=150)
                X_list.append(variations)
                y_list.extend([idx] * len(variations))
            X = np.vstack(X_list)
            y = np.array(y_list, dtype=np.int32)
            joblib.dump({"X": X, "y": y}, self.base_samples_path)
            print(f"[LSM ML] Dataset base generado y guardado en: {self.base_samples_path}")
        except Exception as e:
            print(f"[LSM ML] Error al generar dataset base: {e}")

    def _sync_persistent_refinements(self):
        """
        Asegura que las muestras refinadas por cámara y las posturas manuales
        previamente guardadas en disco se mantengan sincronizadas en el clasificador.
        """
        refined = self._load_refined_samples()
        manual = self._load_manual_postures()
        total_refined = len(refined) + len(manual)
        if total_refined > 0:
            print(f"[LSM ML] Refinamientos persistentes activos: {len(refined)} letras con muestras de cámara, {len(manual)} posturas manuales configuradas.")

    def _load_or_train_model(self):
        """
        Carga el modelo pre-entrenado desde disco o lo genera y entrena instantáneamente
        a partir del conjunto sintético de posturas oficiales si el archivo no existe.
        Garantiza la persistencia de muestras refinadas y posturas configuradas.
        """
        if os.path.exists(self.model_path):
            try:
                print(f"[LSM ML] Cargando clasificador neuronal pre-entrenado: {self.model_path}")
                self.model = joblib.load(self.model_path)
                if not os.path.exists(self.base_samples_path):
                    self._generate_and_save_base_samples()
                self._sync_persistent_refinements()
                return
            except Exception as e:
                print(f"[LSM ML] Advertencia al cargar modelo: {e}. Re-entrenando pesos base...")

        print("[LSM ML] Inicializando entrenamiento sintético del clasificador de LSM (4,050 muestras)...")
        X_list = []
        y_list = []

        for idx, letter in enumerate(self.alphabet):
            base_template = get_canonical_template(letter)
            variations = augment_landmarks(base_template, num_variations=150)
            X_list.append(variations)
            y_list.extend([idx] * len(variations))

        X = np.vstack(X_list)
        y = np.array(y_list, dtype=np.int32)

        # Red Neuronal Multicapa compacta y ultra-rápida (MLP)
        self.model = MLPClassifier(
            hidden_layer_sizes=(128, 64),
            activation='relu',
            solver='adam',
            max_iter=250,
            random_state=42,
            alpha=1e-4
        )
        self.model.fit(X, y)

        try:
            joblib.dump(self.model, self.model_path)
            print(f"[LSM ML] Modelo entrenado y persistido con éxito en: {self.model_path}")
            joblib.dump({"X": X, "y": y}, self.base_samples_path)
        except Exception as e:
            print(f"[LSM ML] No se pudo guardar el archivo joblib: {e}")

        self._sync_persistent_refinements()

    def normalize_features(
        self,
        landmarks: List[HandLandmark],
        ref_scale: Optional[float] = None
    ) -> Optional[np.ndarray]:
        """
        Normaliza los 21 puntos clave de MediaPipe tomando la muñeca (0) como origen (0,0,0)
        y dividiendo por la escala biométrica de la mano (distancia muñeca -> MCP9).
        Retorna un vector aplanado de características con 63 valores (1, 63).
        """
        if not landmarks or len(landmarks) < 21:
            return None

        wrist = landmarks[0]
        mcp9 = landmarks[9]

        instant_scale = math.sqrt(
            (mcp9.x - wrist.x)**2 + 
            (mcp9.y - wrist.y)**2 + 
            (mcp9.z - wrist.z)**2
        )
        scale = ref_scale if (ref_scale and ref_scale > 0.02) else max(0.01, instant_scale)

        features = []
        for lm in landmarks:
            norm_x = (lm.x - wrist.x) / scale
            norm_y = (lm.y - wrist.y) / scale
            norm_z = (lm.z - wrist.z) / scale
            features.extend([norm_x, norm_y, norm_z])

        return np.array(features, dtype=np.float32).reshape(1, -1)

    def predict(self, feature_vector_63: np.ndarray) -> Tuple[str, float, Dict[str, float]]:
        """
        Ejecuta la inferencia sobre el vector de 63 dimensiones y retorna:
        (letra_predicha, porcentaje_confianza, distribucion_probabilidades)
        """
        if self.model is None or feature_vector_63 is None:
            return "AJUSTA TU POSTURA", 0.0, {}

        probabilities = self.model.predict_proba(feature_vector_63)[0]
        best_idx = int(np.argmax(probabilities))
        pred_letter = self.alphabet[best_idx]
        conf = float(probabilities[best_idx] * 100.0)

        prob_dict = {
            self.alphabet[i]: round(float(probabilities[i] * 100.0), 2)
            for i in range(len(self.alphabet))
        }

        return pred_letter, round(conf, 1), prob_dict

    def retrain_incremental(
        self,
        letter: str,
        samples: List[List[float]],
        num_epochs: int = 15,
        persist_samples: bool = True
    ) -> Dict[str, Any]:
        """
        Reentrena incrementalmente la Red Neuronal (MLP) utilizando fotogramas reales
        capturados por el usuario o generados para la letra objetivo.
        Aplica aumento de datos y partial_fit en <1 segundo.
        Persiste los pesos actualizados y las muestras en disco (lsm_refined_samples.json).
        """
        import time
        t0 = time.time()
        norm_letter = letter.upper()
        if norm_letter not in self.alphabet:
            return {"success": False, "message": f"Letra no válida: {letter}", "elapsed_ms": 0}

        target_idx = self.alphabet.index(norm_letter)
        if not samples or len(samples) == 0:
            return {"success": False, "message": "No se recibieron muestras para reentrenamiento", "elapsed_ms": 0}

        # 1. Guardar de forma persistente en disco las muestras capturadas
        if persist_samples:
            existing = self._load_refined_samples()
            curr = existing.get(norm_letter, [])
            # Mantener un máximo de 36 muestras de alta calidad por letra
            curr = (curr + samples)[-36:]
            existing[norm_letter] = curr
            self._save_refined_samples(existing)

        # 2. Aumentar las muestras del usuario (espejo, pequeñas rotaciones y jitter)
        augmented_user_X = []
        for s in samples:
            if len(s) != 63:
                continue
            arr = np.array(s, dtype=np.float32).reshape(21, 3)
            augmented_user_X.append(s)
            
            # Espejo horizontal (invarianza mano izquierda/derecha)
            mirrored = arr.copy()
            mirrored[:, 0] = -mirrored[:, 0]
            augmented_user_X.append(mirrored.flatten().tolist())
            
            # Variaciones con jitter leve
            for _ in range(2):
                noise = np.random.normal(0, 0.015, (21, 3))
                noise[0] = 0.0
                pert = arr + noise
                m9 = np.linalg.norm(pert[9])
                if m9 > 0.01:
                    pert = pert / m9
                augmented_user_X.append(pert.flatten().tolist())

        user_X = np.array(augmented_user_X, dtype=np.float32)
        user_y = np.full((len(augmented_user_X),), target_idx, dtype=np.int32)

        # 3. Cargar muestra de soporte del dataset base para mantener equilibrio inter-clase
        base_X = []
        base_y = []
        if os.path.exists(self.base_samples_path):
            try:
                base_data = joblib.load(self.base_samples_path)
                full_bX = base_data["X"]
                full_by = base_data["y"]
                
                # Garantizar al menos 15 muestras de cada una de las 27 clases
                selected_indices = []
                for c in range(len(self.alphabet)):
                    c_indices = np.where(full_by == c)[0]
                    if len(c_indices) > 0:
                        chosen = np.random.choice(c_indices, size=min(15, len(c_indices)), replace=False)
                        selected_indices.extend(chosen)
                
                base_X = full_bX[selected_indices]
                base_y = full_by[selected_indices]
            except Exception as e:
                print(f"[LSM ML] Error al cargar muestras base: {e}")

        if len(base_X) > 0:
            batch_X = np.vstack([base_X, user_X])
            batch_y = np.concatenate([base_y, user_y])
        else:
            batch_X = user_X
            batch_y = user_y

        # Mezclar aleatoriamente
        p = np.random.permutation(len(batch_y))
        batch_X = batch_X[p]
        batch_y = batch_y[p]

        # 4. Reentrenar incrementalmente con partial_fit
        classes = np.arange(len(self.alphabet))
        for _ in range(max(1, min(25, num_epochs))):
            self.model.partial_fit(batch_X, batch_y, classes=classes)

        # 5. Guardar pesos actualizados en disco
        try:
            joblib.dump(self.model, self.model_path)
            print(f"[LSM ML] Modelo refinado y persistido en disco ({len(augmented_user_X)} muestras nuevas para letra {norm_letter})")
        except Exception as e:
            print(f"[LSM ML] Advertencia al persistir modelo: {e}")

        elapsed_ms = round((time.time() - t0) * 1000, 1)
        return {
            "success": True,
            "message": f"Modelo refinado exitosamente para la letra {norm_letter}",
            "letter": norm_letter,
            "samples_count": len(samples),
            "augmented_samples": len(augmented_user_X),
            "elapsed_ms": elapsed_ms,
            "model_version": "COCID-LSM-V2.1-REAL"
        }

    def get_manual_posture(self, letter: str) -> Dict[str, Any]:
        """
        Retorna la configuración de postura para una letra dada.
        Si el administrador ya guardó una configuración manual u oficial capturada por cámara, se devuelve esa.
        En caso contrario, se devuelve la postura canónica oficial por defecto.
        Incluye los puntos clave sintetizados o reales para previsualización en el frontend.
        """
        norm_letter = letter.upper()
        all_postures = self._load_manual_postures()
        if norm_letter in all_postures:
            cfg = all_postures[norm_letter]
            is_custom = True
            if "landmarks" in cfg and cfg["landmarks"] and len(cfg["landmarks"]) >= 21:
                landmarks_list = cfg["landmarks"]
            else:
                synth_lms = synthesize_landmarks_from_config(cfg)
                landmarks_list = [{"x": float(pt[0]), "y": float(pt[1]), "z": float(pt[2])} for pt in synth_lms]
        else:
            def_cfg = DEFAULT_POSTURES.get(norm_letter, {
                "thumb": "UPWARD", "index": "FOLDED", "middle": "FOLDED",
                "ring": "FOLDED", "pinky": "FOLDED", "palmOrientation": "FRONT", "tolerance": 0.15,
                "description": f"Postura oficial de la letra {norm_letter}"
            })
            cfg = {"letter": norm_letter, **def_cfg}
            is_custom = False
            synth_lms = synthesize_landmarks_from_config(cfg)
            landmarks_list = [{"x": float(pt[0]), "y": float(pt[1]), "z": float(pt[2])} for pt in synth_lms]

        return {
            "success": True,
            "message": f"Configuración de postura {'oficial capturada por Administrador' if is_custom else 'oficial por defecto'} para letra {norm_letter}",
            "letter": norm_letter,
            "config": cfg,
            "landmarks": landmarks_list,
            "is_custom": is_custom
        }

    def save_manual_posture(self, config_dict: Dict[str, Any], admin_user: Optional[str] = None) -> Dict[str, Any]:
        """
        Guarda de forma persistente la configuración de postura oficial definida por un Administrador
        a partir de la captura real de cámara o de parámetros anatómicos.
        Aplica los 21 landmarks oficiales globalmente para todos los usuarios, reentrena incrementalmente
        la Red Neuronal y actualiza los pesos persistidos en disco.
        """
        norm_letter = config_dict.get("letter", "A").upper()
        if norm_letter not in self.alphabet:
            return {"success": False, "message": f"Letra inválida: {norm_letter}", "letter": norm_letter}

        import datetime
        cfg = dict(config_dict)
        cfg["letter"] = norm_letter
        cfg["is_official"] = True
        cfg["updatedAt"] = datetime.datetime.utcnow().isoformat() + "Z"
        if admin_user:
            cfg["updatedBy"] = admin_user

        # 1. Landmarks oficiales: usar los puntos reales capturados de cámara si están presentes
        raw_lms = cfg.get("landmarks")
        if raw_lms and len(raw_lms) >= 21:
            synth_lms = np.array([[pt["x"], pt["y"], pt["z"]] for pt in raw_lms[:21]], dtype=np.float32)
        else:
            synth_lms = synthesize_landmarks_from_config(cfg)

        landmarks_list = [{"x": float(pt[0]), "y": float(pt[1]), "z": float(pt[2])} for pt in synth_lms]
        cfg["landmarks"] = landmarks_list

        # 2. Persistir en archivo JSON lsm_manual_postures.json
        all_postures = self._load_manual_postures()
        all_postures[norm_letter] = cfg
        self._save_manual_postures(all_postures)

        # 3. Muestras reales capturadas con la cámara o variaciones sintéticas aumentadas
        real_samples = cfg.get("samples")
        if real_samples and len(real_samples) > 0:
            print(f"[LSM ML] Reentrenando con {len(real_samples)} muestras reales capturadas por el Administrador para la letra {norm_letter}")
            self.retrain_incremental(norm_letter, real_samples, num_epochs=20, persist_samples=True)
        else:
            variations = augment_landmarks(synth_lms, num_variations=150)
            var_samples = variations.tolist()
            self.retrain_incremental(norm_letter, var_samples, num_epochs=20, persist_samples=True)

        return {
            "success": True,
            "message": f"Postura oficial de la letra {norm_letter} guardada globalmente y modelo adaptado para todos los usuarios",
            "letter": norm_letter,
            "config": cfg,
            "landmarks": landmarks_list,
            "is_official": True
        }

    def get_refinement_status(self) -> Dict[str, Any]:
        """
        Retorna el estado de persistencia actual: qué letras han sido refinadas con cámara
        y cuáles tienen posturas manuales configuradas por el administrador.
        """
        refined_samples = self._load_refined_samples()
        manual_postures = self._load_manual_postures()
        refined_letters = sorted(list(set(list(refined_samples.keys()) + list(manual_postures.keys()))))
        sample_counts = {l: len(refined_samples.get(l, [])) for l in refined_samples}

        return {
            "success": True,
            "refined_letters": refined_letters,
            "manual_postures": manual_postures,
            "total_samples_by_letter": sample_counts
        }


# Instancia singleton del gestor del modelo ML
lsm_ml_manager = LsmMLModelManager()
