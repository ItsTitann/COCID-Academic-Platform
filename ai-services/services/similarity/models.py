from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class SimilarityRequest(BaseModel):
    title: str
    text_content: str
    file_path: Optional[str] = None
    api_key: Optional[str] = None
    provider: Optional[str] = "Gemini"
    model: Optional[str] = "gemini-1.5-flash"
    endpoint_url: Optional[str] = None
    token_budget: Optional[int] = 12000

class MatchedFragment(BaseModel):
    original_text: str
    matched_text: str
    similarity_score: float
    fragment_type: Optional[str] = "DIRECT_MATCH"
    start_index: int = 0
    end_index: int = 0

class SimilarityMatch(BaseModel):
    source_id: str
    source_title: str
    similarity_percentage: float
    matched_fragments: List[MatchedFragment] = []

class SimilarityResponse(BaseModel):
    overall_score: float
    ai_probability: float = 0.0
    total_words: int
    status: str
    tokens_consumed: int = 0
    batch_mode: Optional[str] = "STANDARD"
    ai_details: Optional[Dict[str, Any]] = None
    pages: Optional[List[Dict[str, Any]]] = None
    matches: List[SimilarityMatch] = []

class IndexDocumentRequest(BaseModel):
    document_id: str
    title: str
    file_path: Optional[str] = None
    text_content: Optional[str] = None
    api_key: Optional[str] = None
    provider: Optional[str] = "Gemini"
    model: Optional[str] = "gemini-1.5-flash"
    endpoint_url: Optional[str] = None

class IndexDocumentResponse(BaseModel):
    document_id: str
    title: str
    status: str
    total_chunks: int
    message: str

class TestProviderRequest(BaseModel):
    provider: str
    api_key: str
    model: Optional[str] = None
    endpoint_url: Optional[str] = None

class TestProviderResponse(BaseModel):
    success: bool
    provider: str
    model: str
    latency_ms: float
    message: str
    details: Optional[Dict[str, Any]] = None
