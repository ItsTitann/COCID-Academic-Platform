export type AcademicLevel = 'UNDERGRADUATE' | 'MASTER' | 'DOCTORATE' | 'CONTINUING' | 'ALL';
export type OpportunityCategory = 'BECA' | 'POSGRADO' | 'CURSO';
export type OpportunityFilterType = 'ALL' | OpportunityCategory;
export type StudyModality = 'PRESENCIAL' | 'ONLINE' | 'HIBRIDO' | 'ALL';
export type ValidityStatus = 'ACTIVE' | 'CLOSING_SOON' | 'UPCOMING' | 'EXPIRED';

export interface ScholarshipTier {
  label: string;
  discountPercent: number;
  enrollmentFee: string;
  monthlyFee: string;
  graduationFee: string;
}

export interface CurriculumSemester {
  semester: string;
  focus: string;
  subjects: string[];
}

export interface LanguageCertification {
  id: string;
  language: string;
  certification: string;
}

export interface ScholarshipProfileForm {
  academicLevel: AcademicLevel;
  gpa: string;
  studyField: string;
  interests: string[];
  targetRegion: string;
  modality: StudyModality;
  languageCertifications: LanguageCertification[];
  opportunityType: OpportunityFilterType;
}

export interface ScholarshipMatchRequest {
  gpa: number;
  academicLevel: AcademicLevel;
  studyField: string;
  interests: string[];
  targetRegion: string;
  modality: StudyModality;
  languages: string[];
  opportunityType: OpportunityFilterType;
  includeExpired?: boolean;
}

export interface ScholarshipOpportunity {
  id: string;
  title: string;
  institution: string;
  isCocid: boolean;
  category: OpportunityCategory;
  academicLevel: AcademicLevel;
  country: string;
  region: string;
  modality: Exclude<StudyModality, 'ALL'>;
  minGpa: number;
  studyAreas: string[];
  languages: string[];
  coverage: string;
  description: string;
  openingDate: string;
  deadline: string;
  requirements: string[];
  applicationUrl: string;
  imageUrl: string;
  isActive: boolean;
  validityStatus: ValidityStatus;
  validityLabel: string;
  daysRemaining: number;
  sourceBadge: string;
  matchScore: number;
  rankingScore: number;
  cocidPriorityApplied: boolean;
  reason: string;
  matchReasons: string[];
  rvoe?: string | null;
  dgpCode?: string | null;
  duration?: string | null;
  startDateLabel?: string | null;
  credits?: number | null;
  schedule?: string | null;
  platform?: string | null;
  bootcampNote?: string | null;
  tools?: string[];
  curriculum?: CurriculumSemester[];
  graduateProfile?: string[];
  degreeRequirements?: string[];
  cotutelaNote?: string | null;
  whatsapp?: string | null;
  contactEmail?: string | null;
  tabuladorImageUrl?: string | null;
  scholarshipTiers?: ScholarshipTier[];
  alsoAppliesToBecas?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RecommendationResultPayload {
  recommendations: ScholarshipOpportunity[];
  serverDate: string;
  totalCatalog: number;
  activeCount: number;
  expiredFilteredCount: number;
  cocidCount: number;
}

export interface CatalogResponsePayload {
  items: ScholarshipOpportunity[];
  serverDate: string;
  totalCount: number;
  activeCount: number;
  expiredCount: number;
}

export interface ScholarshipCreateInput {
  title: string;
  institution: string;
  isCocid: boolean;
  category: OpportunityCategory;
  academicLevel: AcademicLevel;
  country: string;
  region: string;
  modality: Exclude<StudyModality, 'ALL'>;
  minGpa: number;
  studyAreas: string[];
  languages: string[];
  coverage: string;
  description: string;
  openingDate: string;
  deadline: string;
  requirements: string[];
  applicationUrl: string;
  imageUrl: string;
  isActive?: boolean;
  rvoe?: string | null;
  dgpCode?: string | null;
  duration?: string | null;
  startDateLabel?: string | null;
  credits?: number | null;
  schedule?: string | null;
  platform?: string | null;
  bootcampNote?: string | null;
  tools?: string[];
  curriculum?: CurriculumSemester[];
  graduateProfile?: string[];
  degreeRequirements?: string[];
  cotutelaNote?: string | null;
  whatsapp?: string | null;
  contactEmail?: string | null;
  tabuladorImageUrl?: string | null;
  scholarshipTiers?: ScholarshipTier[];
  alsoAppliesToBecas?: boolean;
}

export interface StudentProfilePrefill {
  gpa: number;
  academicLevel: AcademicLevel;
  studyField: string;
  researchInterests: string[];
  languages: string[];
}
