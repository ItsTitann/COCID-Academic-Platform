from pydantic import BaseModel, Field
from typing import List, Optional, Literal


AcademicLevelType = Literal["UNDERGRADUATE", "MASTER", "DOCTORATE", "CONTINUING", "ALL"]
CategoryType = Literal["BECA", "POSGRADO", "CURSO"]
ModalityType = Literal["PRESENCIAL", "ONLINE", "HIBRIDO"]
ValidityStatusType = Literal["ACTIVE", "CLOSING_SOON", "UPCOMING", "EXPIRED"]


class ScholarshipTier(BaseModel):
    label: str
    discount_percent: int
    enrollment_fee: str
    monthly_fee: str
    graduation_fee: str


class CurriculumSemester(BaseModel):
    semester: str
    focus: str
    subjects: List[str] = Field(default_factory=list)


class LanguageCertInput(BaseModel):
    language: str
    certification: Optional[str] = None


class RecommendationRequest(BaseModel):
    gpa: float = Field(default=8.5, ge=0.0, le=10.0)
    academic_level: str = Field(default="UNDERGRADUATE")
    study_field: str = Field(default="")
    interests: List[str] = Field(default_factory=list)
    target_region: str = Field(default="ALL")
    modality: str = Field(default="ALL")
    languages: List[str] = Field(default_factory=list)
    opportunity_type: str = Field(default="ALL")  # ALL | BECA | POSGRADO | CURSO
    include_expired: bool = Field(default=False)


class ScholarshipBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=220)
    institution: str = Field(..., min_length=2, max_length=160)
    is_cocid: bool = Field(default=False)
    category: str = Field(default="BECA")  # BECA | POSGRADO | CURSO
    academic_level: str = Field(default="ALL")  # UNDERGRADUATE | MASTER | DOCTORATE | ALL
    country: str = Field(default="México")
    region: str = Field(default="México")
    modality: str = Field(default="ONLINE")  # PRESENCIAL | ONLINE | HIBRIDO
    min_gpa: float = Field(default=8.0, ge=0.0, le=10.0)
    study_areas: List[str] = Field(default_factory=list)
    languages: List[str] = Field(default_factory=lambda: ["Español"])
    coverage: str = Field(..., min_length=2)
    description: str = Field(..., min_length=10)
    opening_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    deadline: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    requirements: List[str] = Field(default_factory=list)
    application_url: str = Field(..., min_length=5)
    image_url: str = Field(default="/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg")
    is_active: bool = Field(default=True)

    # Metadatos institucionales COCID y Tabulador de Becas (opcionales)
    rvoe: Optional[str] = None
    dgp_code: Optional[str] = None
    duration: Optional[str] = None
    start_date_label: Optional[str] = None
    credits: Optional[int] = None
    schedule: Optional[str] = None
    platform: Optional[str] = None
    bootcamp_note: Optional[str] = None
    tools: List[str] = Field(default_factory=list)
    curriculum: List[CurriculumSemester] = Field(default_factory=list)
    graduate_profile: List[str] = Field(default_factory=list)
    degree_requirements: List[str] = Field(default_factory=list)
    cotutela_note: Optional[str] = None
    whatsapp: Optional[str] = None
    contact_email: Optional[str] = None
    tabulador_image_url: Optional[str] = None
    scholarship_tiers: List[ScholarshipTier] = Field(default_factory=list)
    also_applies_to_becas: bool = Field(default=False)


class ScholarshipCreateRequest(ScholarshipBase):
    pass


class ScholarshipUpdateRequest(BaseModel):
    title: Optional[str] = None
    institution: Optional[str] = None
    is_cocid: Optional[bool] = None
    category: Optional[str] = None
    academic_level: Optional[str] = None
    country: Optional[str] = None
    region: Optional[str] = None
    modality: Optional[str] = None
    min_gpa: Optional[float] = Field(default=None, ge=0.0, le=10.0)
    study_areas: Optional[List[str]] = None
    languages: Optional[List[str]] = None
    coverage: Optional[str] = None
    description: Optional[str] = None
    opening_date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    deadline: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    requirements: Optional[List[str]] = None
    application_url: Optional[str] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    rvoe: Optional[str] = None
    dgp_code: Optional[str] = None
    duration: Optional[str] = None
    start_date_label: Optional[str] = None
    credits: Optional[int] = None
    schedule: Optional[str] = None
    platform: Optional[str] = None
    bootcamp_note: Optional[str] = None
    tools: Optional[List[str]] = None
    curriculum: Optional[List[CurriculumSemester]] = None
    graduate_profile: Optional[List[str]] = None
    degree_requirements: Optional[List[str]] = None
    cotutela_note: Optional[str] = None
    whatsapp: Optional[str] = None
    contact_email: Optional[str] = None
    tabulador_image_url: Optional[str] = None
    scholarship_tiers: Optional[List[ScholarshipTier]] = None
    also_applies_to_becas: Optional[bool] = None


class ScholarshipCatalogItem(ScholarshipBase):
    id: str
    created_at: str
    updated_at: str


class ScholarshipWithValidity(ScholarshipCatalogItem):
    validity_status: ValidityStatusType
    validity_label: str
    days_remaining: int
    source_badge: str


class ScholarshipMatch(ScholarshipWithValidity):
    match_score: float
    ranking_score: float
    cocid_priority_applied: bool
    reason: str
    match_reasons: List[str] = Field(default_factory=list)


class RecommendationResponse(BaseModel):
    recommendations: List[ScholarshipMatch] = Field(default_factory=list)
    server_date: str
    total_catalog: int
    active_count: int
    expired_filtered_count: int
    cocid_count: int


class CatalogListResponse(BaseModel):
    items: List[ScholarshipWithValidity]
    server_date: str
    total_count: int
    active_count: int
    expired_count: int
