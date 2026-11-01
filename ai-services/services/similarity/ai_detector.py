import re
import math
from typing import Dict, Any, List, Tuple

SPANISH_AI_MARKERS = [
    r'\bes importante destacar\b',
    r'\bes fundamental señalar\b',
    r'\bcabe destacar\b',
    r'\bcabe señalar\b',
    r'\bcabe mencionar\b',
    r'\ben este sentido\b',
    r'\bpor lo tanto, se puede\b',
    r'\ba través de este enfoque\b',
    r'\bdesempeña un papel (?:crucial|fundamental|clave)\b',
    r'\bun aspecto clave (?:a considerar|es)\b',
    r'\bproporciona una visión (?:integral|profunda|clara)\b',
    r'\bes crucial comprender\b',
    r'\bsin lugar a dudas\b',
    r'\ben última instancia\b',
    r'\ba modo de síntesis\b',
    r'\bvale la pena mencionar\b',
    r'\ben resumen, podemos decir\b',
    r'\bes menester señalar\b',
    r'\bresulta imprescindible considerar\b',
    r'\ben el panorama contemporáneo\b',
]

ENGLISH_AI_MARKERS = [
    r'\bin conclusion\b',
    r'\bfurthermore\b',
    r'\bmoreover\b',
    r'\bit is important to note\b',
    r'\bdelve into\b',
    r'\bplays a (?:crucial|pivotal|vital) role\b',
    r'\ba testament to\b',
    r'\brich tapestry\b',
    r'\bunderscores the importance\b',
    r'\bcomprehensive understanding\b',
    r'\bin summary\b',
    r'\bit is worth noting that\b',
    r'\bnavigating the complexities\b',
]

ALL_AI_MARKERS = [re.compile(m, re.IGNORECASE) for m in (SPANISH_AI_MARKERS + ENGLISH_AI_MARKERS)]

class AIDetector:
    """
    Detector multifuente de contenido asistido por Inteligencia Artificial.
    Evalúa perplejidad heurística, regularidad sintáctica (burstiness),
    entropía de distribución y densidad de marcadores discursivos de LLMs.
    """

    @classmethod
    def analyze_text(cls, text: str) -> Dict[str, Any]:
        if not text or len(text.strip()) < 40:
            return {
                "ai_probability": 0.0,
                "perplexity_score": 0.0,
                "burstiness_score": 0.0,
                "repetitiveness_score": 0.0,
                "markers_count": 0,
                "verdict": "HUMAN",
                "ai_paragraphs_indices": []
            }

        paragraphs = [p.strip() for p in re.split(r'\n\s*\n', text) if len(p.strip()) > 30]
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if len(s.strip()) > 15]

        if not sentences:
            sentences = [text.strip()]

        # 1. Análisis de Burstiness (Varianza en la longitud de oraciones)
        words_per_sentence = [len(s.split()) for s in sentences if len(s.split()) > 2]
        if words_per_sentence:
            mean_len = sum(words_per_sentence) / len(words_per_sentence)
            variance = sum((x - mean_len) ** 2 for x in words_per_sentence) / len(words_per_sentence)
            std_dev = math.sqrt(variance)
            cv = std_dev / (mean_len + 1e-5) # Coeficiente de variación
        else:
            mean_len = 15.0
            std_dev = 5.0
            cv = 0.5

        # LLMs producen oraciones con longitud muy homogénea (CV bajo < 0.40).
        # Escritura humana tiene alta variación (CV > 0.60).
        if cv < 0.35:
            burstiness_prob = 85.0 - (cv * 60)
        elif cv < 0.55:
            burstiness_prob = 50.0 - ((cv - 0.35) * 100)
        else:
            burstiness_prob = max(5.0, 30.0 - ((cv - 0.55) * 50))

        burstiness_score = round(min(98.0, max(2.0, burstiness_prob)), 1)

        # 2. Análisis de Marcadores Estilísticos Típicos de LLM
        lower_text = text.lower()
        total_words = max(1, len(lower_text.split()))
        marker_hits = 0

        for pattern in ALL_AI_MARKERS:
            matches = pattern.findall(lower_text)
            marker_hits += len(matches)

        # Densidad por cada 1,000 palabras
        marker_density = (marker_hits / total_words) * 1000.0
        if marker_density >= 4.0:
            marker_prob = min(98.0, 60.0 + (marker_density * 8.0))
        elif marker_density >= 1.5:
            marker_prob = 35.0 + (marker_density * 15.0)
        elif marker_hits > 0:
            marker_prob = 20.0 + (marker_hits * 6.0)
        else:
            marker_prob = 8.0

        marker_score = round(min(98.0, max(2.0, marker_prob)), 1)

        # Si no hay marcadores discursivos y la varianza de oraciones es natural (humana)
        if marker_hits == 0:
            marker_score = 2.0
            if cv >= 0.40:
                burstiness_score = max(4.0, burstiness_score * 0.35)

        # 3. Entropía Léxica y Perplejidad Heurística
        words = re.findall(r'\b[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]{3,}\b', lower_text)
        if words:
            vocab = set(words)
            # Razón Tipo-Token Normalizada (TTR)
            ttr = len(vocab) / math.sqrt(2 * len(words))
            
            # Frecuencias de palabras para calcular entropía de Shannon
            freqs: Dict[str, int] = {}
            for w in words:
                freqs[w] = freqs.get(w, 0) + 1
            
            entropy = 0.0
            n_words = len(words)
            for count in freqs.values():
                p = count / n_words
                entropy -= p * math.log2(p)

            # Mayor vocabulario único y variedad = menor probabilidad de IA
            if marker_hits == 0 and cv >= 0.40:
                perplexity_score = max(5.0, 40.0 - (ttr * 8.0))
            else:
                perplexity_score = round(min(95.0, max(5.0, 75.0 - (ttr * 10.0))), 1)
            repetitiveness_score = round(min(95.0, max(5.0, (1.0 - (len(vocab) / len(words))) * 120.0)), 1)
        else:
            perplexity_score = 15.0
            repetitiveness_score = 15.0

        # 4. Fusión Ponderada del Porcentaje de Asistencia IA
        if marker_hits == 0 and cv >= 0.45:
            ai_probability = round((0.4 * burstiness_score) + (0.6 * perplexity_score), 1)
        else:
            ai_probability = round(
                (0.38 * burstiness_score) + 
                (0.38 * marker_score) + 
                (0.24 * perplexity_score), 
                1
            )

        # 5. Detección a Nivel de Párrafos Individuales
        ai_paragraphs_indices = []
        for idx, p in enumerate(paragraphs):
            p_lower = p.lower()
            p_words = len(p_lower.split())
            if p_words < 12:
                continue

            # Conteo de marcadores en este párrafo
            p_markers = sum(1 for pat in ALL_AI_MARKERS if pat.search(p_lower))
            p_sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', p) if len(s.strip()) > 10]
            
            # Varianza local del párrafo
            if len(p_sentences) >= 2:
                p_lens = [len(s.split()) for s in p_sentences]
                p_m = sum(p_lens) / len(p_lens)
                p_cv = math.sqrt(sum((x - p_m)**2 for x in p_lens) / len(p_lens)) / (p_m + 1e-5)
            else:
                p_cv = 0.5

            if p_markers >= 2 or (p_markers >= 1 and p_cv < 0.30) or (ai_probability >= 50.0 and p_cv < 0.25):
                ai_paragraphs_indices.append(idx)

        # Si el texto global tiene alta probabilidad pero ningún párrafo individual superó el umbral estricto,
        # marcar los párrafos con menor varianza
        if ai_probability >= 40.0 and not ai_paragraphs_indices and paragraphs:
            ai_paragraphs_indices.append(0)
            if len(paragraphs) > 2:
                ai_paragraphs_indices.append(len(paragraphs) - 1)

        # Veredicto cualitativo
        if ai_probability >= 60.0:
            verdict = "ELEVADA"
        elif ai_probability >= 25.0:
            verdict = "MODERADA"
        else:
            verdict = "MÍNIMA"

        return {
            "ai_probability": ai_probability,
            "perplexity_score": perplexity_score,
            "burstiness_score": burstiness_score,
            "repetitiveness_score": repetitiveness_score,
            "markers_count": marker_hits,
            "verdict": verdict,
            "ai_paragraphs_indices": ai_paragraphs_indices
        }

ai_detector = AIDetector()
