from fastapi import APIRouter, HTTPException
from .models import (
    SimilarityRequest, 
    SimilarityResponse,
    IndexDocumentRequest,
    IndexDocumentResponse,
    TestProviderRequest,
    TestProviderResponse
)
from .service import similarity_service

router = APIRouter(prefix="/similarity", tags=["Similitud Académica"])

@router.post("/analyze", response_model=SimilarityResponse)
async def analyze_text(request: SimilarityRequest):
    try:
        return await similarity_service.analyze_document(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/test-provider", response_model=TestProviderResponse)
async def test_provider(request: TestProviderRequest):
    try:
        return await similarity_service.test_provider_connection(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/index-document", response_model=IndexDocumentResponse)
async def index_document(request: IndexDocumentRequest):
    try:
        return await similarity_service.index_institutional_document(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/document/{document_id}")
async def delete_document(document_id: str):
    try:
        return await similarity_service.delete_institutional_document(document_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
