import unicodedata
from datetime import date, datetime
from typing import Dict, List, Optional, Tuple

from .catalog_store import catalog_store
from .models import (
    CatalogListResponse,
    RecommendationRequest,
    RecommendationResponse,
    ScholarshipCatalogItem,
    ScholarshipCreateRequest,
    ScholarshipMatch,
    ScholarshipUpdateRequest,
    ScholarshipWithValidity,
)


def _norm_text(text: str) -> str:
    if not text:
        return ""
    decomposed = unicodedata.normalize("NFKD", text.lower())
    without_accents = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return " ".join(without_accents.split())


SEMANTIC_CLUSTERS: Dict[str, List[str]] = {
    "ia_datos": [
        "ia", "inteligencia artificial", "ciencia de datos", "data science", "machine learning",
        "deep learning", "nlp", "vision", "computacion", "algoritmo", "estadistica", "python",
        "tecnologia", "datos", "big data", "analitica",
    ],
    "software": [
        "software", "sistemas", "programacion", "desarrollo", "web", "cloud", "nube",
        "devops", "ciberseguridad", "arquitectura", "full stack", "tic", "informatica",
    ],
    "inclusion_educacion": [
        "lsm", "senas", "lengua de senas", "inclusion", "inclusiva", "accesibilidad",
        "educacion", "pedagogia", "docencia", "didactica", "tecnologia educativa",
    ],
    "ingenieria_sustentabilidad": [
        "ingenieria", "robotica", "electronica", "mecatronica", "sustentabilidad",
        "energia", "ambiental", "medio ambiente", "industrial", "innovacion",
    ],
    "sociales_gestion": [
        "administracion", "finanzas", "economia", "liderazgo", "gestion", "politicas",
        "derecho", "ciencias sociales", "humanidades", "comunicacion", "negocios",
    ],
    "salud_bio": [
        "salud", "medicina", "biotecnologia", "biologia", "psicologia", "neurociencia",
    ],
}


REGION_ALIASES: Dict[str, List[str]] = {
    "mexico": ["mexico", "nacional", "cdmx", "local"],
    "norteamerica": ["norteamerica", "estados unidos", "ee. uu.", "eeuu", "usa", "canada"],
    "europa": ["europa", "espana", "reino unido", "uk", "alemania", "francia", "union europea"],
    "latinoamerica": ["latinoamerica", "iberoamerica", "america latina", "colombia", "chile", "argentina"],
    "global": ["global", "online", "internacional", "remoto"],
}


def evaluate_validity(item: ScholarshipCatalogItem, today: Optional[date] = None) -> ScholarshipWithValidity:
    ref_today = today or date.today()
    try:
        opening_dt = datetime.strptime(item.opening_date, "%Y-%m-%d").date()
    except ValueError:
        opening_dt = ref_today
    try:
        deadline_dt = datetime.strptime(item.deadline, "%Y-%m-%d").date()
    except ValueError:
        deadline_dt = ref_today

    days_remaining = (deadline_dt - ref_today).days

    if not item.is_active or ref_today > deadline_dt:
        validity_status = "EXPIRED"
        validity_label = "Vencida" if ref_today > deadline_dt else "Inactiva"
    elif ref_today < opening_dt:
        validity_status = "UPCOMING"
        validity_label = f"Próxima apertura ({item.opening_date})"
    elif days_remaining == 0:
        validity_status = "CLOSING_SOON"
        validity_label = "Cierra hoy"
    elif days_remaining <= 20:
        validity_status = "CLOSING_SOON"
        validity_label = f"Próxima a cerrar ({days_remaining} días)"
    else:
        validity_status = "ACTIVE"
        validity_label = "Activa"

    source_badge = "OFERTA OFICIAL COCID" if item.is_cocid else "Institución Externa"

    return ScholarshipWithValidity(
        **item.model_dump(),
        validity_status=validity_status,
        validity_label=validity_label,
        days_remaining=days_remaining,
        source_badge=source_badge,
    )


def _normalize_opportunity_type(raw_type: str) -> str:
    norm = _norm_text(raw_type).upper()
    if norm in ("BECA", "BECAS", "SCHOLARSHIP", "SCHOLARSHIPS"):
        return "BECA"
    if norm in ("POSGRADO", "POSGRADOS", "MAESTRIA", "DOCTORADO", "POSTGRADUATE"):
        return "POSGRADO"
    if norm in ("CURSO", "CURSOS", "DIPLOMADO", "CERTIFICACION", "COURSE"):
        return "CURSO"
    return "ALL"


def _normalize_modality(raw_mod: str) -> str:
    norm = _norm_text(raw_mod).upper()
    if not norm or norm in ("ALL", "TODAS", "TODOS", "CUALQUIERA"):
        return "ALL"
    if any(k in norm for k in ("HIBRID", "SEMIPRESENCIAL", "MIXTO", "BLENDED")):
        return "HIBRIDO"
    has_online = any(k in norm for k in ("ONLINE", "VIRTUAL", "LINEA", "REMOTO", "DISTANCIA"))
    has_presencial = "PRESENCIAL" in norm
    if has_online and has_presencial:
        return "HIBRIDO"
    if has_online:
        return "ONLINE"
    if has_presencial:
        return "PRESENCIAL"
    return "ALL"


def _normalize_level(raw_level: str) -> str:
    norm = _norm_text(raw_level).upper()
    if any(k in norm for k in ("UNDERGRAD", "LICENCIATURA", "INGENIERIA", "PREGRADO")):
        return "UNDERGRADUATE"
    if any(k in norm for k in ("MASTER", "MAESTRIA", "ESPECIALIDAD")):
        return "MASTER"
    if any(k in norm for k in ("DOCTOR", "PHD", "POSDOCTOR")):
        return "DOCTORATE"
    if any(k in norm for k in ("CONTINU", "CURSO", "DIPLOMADO", "BACHILLERATO")):
        return "CONTINUING"
    return "ALL"


def _extract_clusters(text: str) -> set:
    norm = _norm_text(text)
    matched = set()
    for cluster_name, keywords in SEMANTIC_CLUSTERS.items():
        if any(kw in norm for kw in keywords):
            matched.add(cluster_name)
    return matched


class RecommendationService:
    def _score_opportunity(
        self,
        item: ScholarshipWithValidity,
        request: RecommendationRequest,
    ) -> Tuple[float, List[str]]:
        reasons: List[str] = []

        # 1. Área de especialidad e intereses (hasta 35 pts)
        user_terms = [t.strip() for t in [request.study_field, *request.interests] if t and t.strip()]
        item_corpus = _norm_text(
            " ".join([item.title, item.description, *item.study_areas, *item.requirements])
        )
        if not user_terms:
            area_score = 26.0
        else:
            user_corpus = _norm_text(" ".join(user_terms))
            direct_hits = 0
            for term in user_terms:
                nt = _norm_text(term)
                if nt and (nt in item_corpus or any(nt in _norm_text(area) for area in item.study_areas)):
                    direct_hits += 1
                else:
                    tokens = [tok for tok in nt.split() if len(tok) >= 4]
                    if tokens and any(tok in item_corpus for tok in tokens):
                        direct_hits += 1

            user_clusters = _extract_clusters(user_corpus)
            item_clusters = _extract_clusters(item_corpus)
            cluster_overlap = user_clusters.intersection(item_clusters)

            if direct_hits >= 2:
                area_score = 35.0
                reasons.append("Alta coincidencia con tus áreas e intereses")
            elif direct_hits == 1:
                area_score = 31.0
                reasons.append("Coincide con tu especialidad de interés")
            elif cluster_overlap:
                area_score = 28.0
                reasons.append("Afinidad temática con tu perfil académico")
            elif item.is_cocid and item.academic_level == "ALL":
                area_score = 23.0
                reasons.append("Convocatoria institucional abierta a múltiples disciplinas")
            else:
                area_score = 12.0

        # 2. Nivel académico (hasta 20 pts)
        req_level = _normalize_level(request.academic_level)
        item_level = _normalize_level(item.academic_level)
        if item_level == "ALL" or req_level == "ALL" or req_level == item_level:
            level_score = 20.0
            if req_level != "ALL":
                reasons.append("Compatible con tu nivel académico")
        elif req_level == "UNDERGRADUATE" and item_level == "MASTER":
            level_score = 18.0
            reasons.append("Proyección natural a posgrado desde licenciatura")
        elif req_level == "MASTER" and item_level == "DOCTORATE":
            level_score = 18.0
            reasons.append("Proyección doctoral acorde a tu maestría")
        elif req_level == "CONTINUING" and item.category == "CURSO":
            level_score = 20.0
            reasons.append("Ideal para educación continua y actualización")
        else:
            level_score = 9.0

        # 3. Promedio / GPA (hasta 15 pts)
        raw_gpa = float(request.gpa or 0.0)
        gpa_10 = raw_gpa * 2.5 if 0 < raw_gpa <= 4.0 else raw_gpa
        if gpa_10 >= item.min_gpa + 0.5:
            gpa_score = 15.0
            reasons.append(f"Superas el promedio mínimo requerido ({item.min_gpa:.1f})")
        elif gpa_10 >= item.min_gpa:
            gpa_score = 13.5
            reasons.append(f"Cumples el promedio mínimo ({item.min_gpa:.1f})")
        elif gpa_10 >= item.min_gpa - 0.5:
            gpa_score = 8.0
        else:
            gpa_score = 3.0

        # 4. Región / País objetivo (hasta 8 pts) y Modalidad (hasta 7 pts)
        target_reg = _norm_text(request.target_region)
        item_reg_corpus = _norm_text(f"{item.country} {item.region}")
        if not target_reg or target_reg in ("all", "cualquiera", "todas", "todos"):
            region_score = 8.0
        elif target_reg in item_reg_corpus or item_reg_corpus in target_reg:
            region_score = 8.0
            reasons.append(f"Disponible en tu destino objetivo ({item.country})")
        elif "global" in item_reg_corpus or "online" in item_reg_corpus:
            region_score = 7.0
        else:
            matched_alias = False
            for aliases in REGION_ALIASES.values():
                if any(a in target_reg for a in aliases) and any(a in item_reg_corpus for a in aliases):
                    matched_alias = True
                    break
            if matched_alias:
                region_score = 8.0
                reasons.append(f"Región compatible ({item.region})")
            else:
                region_score = 2.0

        req_mod = _normalize_modality(request.modality)
        item_mod = _normalize_modality(item.modality)
        if req_mod == "ALL" or req_mod == item_mod:
            mod_score = 7.0
            if req_mod != "ALL":
                reasons.append(f"Modalidad {item.modality.capitalize()}")
        elif item_mod == "HIBRIDO":
            mod_score = 6.0
            reasons.append("Modalidad Híbrida flexible")
        elif req_mod == "HIBRIDO" and item_mod in ("ONLINE", "PRESENCIAL"):
            mod_score = 5.0
        else:
            mod_score = 2.0

        # 5. Idiomas y certificaciones (hasta 15 pts)
        item_langs = _norm_text(" ".join(item.languages))
        user_langs = _norm_text(" ".join(request.languages))
        needs_english = "ingles" in item_langs or "toefl" in item_langs or "ielts" in item_langs
        has_english = any(k in user_langs for k in ("ingles", "english", "toefl", "ielts", "cambridge", "b2", "c1", "c2"))
        has_lsm = "lsm" in user_langs or "senas" in user_langs

        if not needs_english and ("espanol" in item_langs or not item_langs):
            lang_score = 15.0
        elif needs_english and has_english:
            lang_score = 15.0
            reasons.append("Cumples con el perfil de idioma inglés")
        elif needs_english and not user_langs:
            lang_score = 9.0
        elif "lsm" in item_langs and has_lsm:
            lang_score = 15.0
            reasons.append("Certificación/conocimiento LSM compatible")
        elif needs_english:
            lang_score = 6.0
        else:
            lang_score = 12.0

        total_score = round(min(99.0, max(20.0, area_score + level_score + gpa_score + region_score + mod_score + lang_score)), 1)

        if item.is_cocid:
            reasons.insert(0, "Prioridad Institucional Colegio COCID")

        if not reasons:
            reasons.append("Oportunidad académica vigente acorde a catálogo")

        return total_score, reasons

    async def match_opportunities(self, request: RecommendationRequest) -> RecommendationResponse:
        today = date.today()
        all_items = catalog_store.list_all()
        evaluated = [evaluate_validity(item, today) for item in all_items]

        expired_filtered_count = sum(1 for it in evaluated if it.validity_status == "EXPIRED")
        active_items = [
            it for it in evaluated
            if request.include_expired or it.validity_status != "EXPIRED"
        ]

        # Filtro opcional por categoría solicitada (Beca / Posgrado / Curso)
        req_cat = _normalize_opportunity_type(request.opportunity_type)
        if req_cat != "ALL":
            filtered_items = [
                it
                for it in active_items
                if it.category.upper() == req_cat
                or (req_cat == "BECA" and getattr(it, "also_applies_to_becas", False))
            ]
        else:
            filtered_items = active_items

        # Filtro exacto por modalidad solicitada (ONLINE / PRESENCIAL / HIBRIDO / ALL)
        req_mod = _normalize_modality(request.modality)
        if req_mod != "ALL":
            filtered_items = [
                it for it in filtered_items
                if _normalize_modality(it.modality) == req_mod
            ]

        matches: List[ScholarshipMatch] = []
        for item in filtered_items:
            match_score, reasons = self._score_opportunity(item, request)
            cocid_priority_applied = bool(item.is_cocid and match_score >= 45.0)
            ranking_score = round(match_score + (20.0 if cocid_priority_applied else 0.0), 1)
            matches.append(
                ScholarshipMatch(
                    **item.model_dump(),
                    match_score=match_score,
                    ranking_score=ranking_score,
                    cocid_priority_applied=cocid_priority_applied,
                    reason=" · ".join(reasons[:3]),
                    match_reasons=reasons,
                )
            )

        # Regla de Priorización COCID:
        # 1) Opciones compatibles del Colegio COCID primero
        # 2) Luego instituciones externas ordenadas por compatibilidad descendente
        matches.sort(
            key=lambda m: (
                0 if m.cocid_priority_applied else 1,
                -m.ranking_score,
                -m.match_score,
                m.days_remaining,
            )
        )

        cocid_count = sum(1 for m in matches if m.is_cocid)

        return RecommendationResponse(
            recommendations=matches,
            server_date=today.isoformat(),
            total_catalog=len(all_items),
            active_count=len(active_items),
            expired_filtered_count=expired_filtered_count,
            cocid_count=cocid_count,
        )

    async def list_catalog(self, include_expired: bool = False) -> CatalogListResponse:
        today = date.today()
        all_items = catalog_store.list_all()
        evaluated = [evaluate_validity(item, today) for item in all_items]
        expired_count = sum(1 for it in evaluated if it.validity_status == "EXPIRED")
        active_count = len(evaluated) - expired_count

        visible = evaluated if include_expired else [it for it in evaluated if it.validity_status != "EXPIRED"]
        visible.sort(key=lambda it: (0 if it.is_cocid else 1, it.validity_status == "EXPIRED", it.days_remaining))

        return CatalogListResponse(
            items=visible,
            server_date=today.isoformat(),
            total_count=len(evaluated),
            active_count=active_count,
            expired_count=expired_count,
        )

    async def create_opportunity(self, payload: ScholarshipCreateRequest) -> ScholarshipWithValidity:
        created = catalog_store.create(payload)
        return evaluate_validity(created, date.today())

    async def update_opportunity(self, item_id: str, payload: ScholarshipUpdateRequest) -> Optional[ScholarshipWithValidity]:
        updated = catalog_store.update(item_id, payload)
        if not updated:
            return None
        return evaluate_validity(updated, date.today())

    async def delete_opportunity(self, item_id: str) -> bool:
        return catalog_store.delete(item_id)


recommendation_service = RecommendationService()
