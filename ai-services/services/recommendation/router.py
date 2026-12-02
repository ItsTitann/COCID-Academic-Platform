from fastapi import APIRouter, Header, HTTPException, Query
from typing import Optional

from .models import (
    CatalogListResponse,
    RecommendationRequest,
    RecommendationResponse,
    ScholarshipCreateRequest,
    ScholarshipUpdateRequest,
    ScholarshipWithValidity,
)
from .service import recommendation_service


router = APIRouter(prefix="/recommendations", tags=["Recomendación de Becas y Posgrados"])


def _require_admin(x_user_role: Optional[str]):
    if (x_user_role or "").upper() != "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Acceso denegado: Solo administradores pueden gestionar el catálogo de becas y posgrados.",
        )


@router.post("/match", response_model=RecommendationResponse)
async def get_matches(request: RecommendationRequest):
    try:
        return await recommendation_service.match_opportunities(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/catalog", response_model=CatalogListResponse)
async def get_catalog(include_expired: bool = Query(default=False)):
    try:
        return await recommendation_service.list_catalog(include_expired=include_expired)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/catalog", response_model=ScholarshipWithValidity, status_code=201)
async def create_catalog_item(
    payload: ScholarshipCreateRequest,
    x_user_role: Optional[str] = Header(default=None),
):
    _require_admin(x_user_role)
    try:
        return await recommendation_service.create_opportunity(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/catalog/{item_id}", response_model=ScholarshipWithValidity)
async def update_catalog_item(
    item_id: str,
    payload: ScholarshipUpdateRequest,
    x_user_role: Optional[str] = Header(default=None),
):
    _require_admin(x_user_role)
    updated = await recommendation_service.update_opportunity(item_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    return updated


@router.delete("/catalog/{item_id}")
async def delete_catalog_item(
    item_id: str,
    x_user_role: Optional[str] = Header(default=None),
):
    _require_admin(x_user_role)
    deleted = await recommendation_service.delete_opportunity(item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Convocatoria no encontrada")
    return {"success": True, "deleted_id": item_id}
