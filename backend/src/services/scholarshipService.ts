import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { prisma } from '../prisma/client.js';

const AI_URL = process.env.AI_SERVICES_URL || 'http://localhost:8000/api/v1';

export interface ScholarshipMatchQuery {
  gpa?: number;
  academicLevel?: string;
  studyField?: string;
  interests?: string[];
  targetRegion?: string;
  modality?: string;
  languages?: string[];
  opportunityType?: string;
  includeExpired?: boolean;
}

export interface ScholarshipTierPayload {
  label: string;
  discountPercent: number;
  enrollmentFee: string;
  monthlyFee: string;
  graduationFee: string;
}

export interface CurriculumSemesterPayload {
  semester: string;
  focus: string;
  subjects: string[];
}

export interface ScholarshipPayload {
  title: string;
  institution: string;
  isCocid: boolean;
  category: 'BECA' | 'POSGRADO' | 'CURSO' | string;
  academicLevel: string;
  country: string;
  region: string;
  modality: string;
  minGpa: number;
  studyAreas: string[];
  languages: string[];
  coverage: string;
  description: string;
  openingDate: string;
  deadline: string;
  requirements: string[];
  applicationUrl: string;
  imageUrl?: string;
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
  curriculum?: CurriculumSemesterPayload[];
  graduateProfile?: string[];
  degreeRequirements?: string[];
  cotutelaNote?: string | null;
  whatsapp?: string | null;
  contactEmail?: string | null;
  tabuladorImageUrl?: string | null;
  scholarshipTiers?: ScholarshipTierPayload[];
  alsoAppliesToBecas?: boolean;
}

function mapAiTierToFrontend(raw: any): ScholarshipTierPayload {
  return {
    label: raw.label || '',
    discountPercent: typeof raw.discount_percent === 'number' ? raw.discount_percent : 0,
    enrollmentFee: raw.enrollment_fee || '',
    monthlyFee: raw.monthly_fee || '',
    graduationFee: raw.graduation_fee || '',
  };
}

const COCID_OFFICIAL_PROGRAM_URLS: Record<string, string> = {
  'cocid-especialidad-meddata-2027': 'https://posgrados.cocid.edu.mx/meddata-health-data-science/',
  'cocid-especialidad-data-science-experimental-2027': 'https://posgrados.cocid.edu.mx/data-science-for-experimental-research/',
  'cocid-maestria-diseno-investigacion-datos-2027': 'https://posgrados.cocid.edu.mx/maestrias/',
  'cocid-maestria-machine-learning-ia-2027': 'https://posgrados.cocid.edu.mx/machine-learning-e-inteligencia-artificial/',
  'cocid-doctorado-investigacion-ia-2027': 'https://posgrados.cocid.edu.mx/doctorado-en-investigacion-e-inteligencia-artificial/',
};

function resolveApplicationUrl(raw: any): string {
  const current = typeof raw.application_url === 'string' ? raw.application_url.trim() : '';
  const specific = raw.id ? COCID_OFFICIAL_PROGRAM_URLS[raw.id] : undefined;
  if (specific && (!current || current.replace(/\/+$/, '') === 'https://www.posgrados.cocid.edu.mx')) {
    return specific;
  }
  if (current) return current;
  return raw.is_cocid ? 'https://www.posgrados.cocid.edu.mx' : '';
}

function normalizeModality(rawMod?: string): 'ONLINE' | 'PRESENCIAL' | 'HIBRIDO' | 'ALL' {
  const norm = (rawMod || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
  if (!norm || norm === 'ALL' || norm === 'TODAS' || norm === 'TODOS') return 'ALL';
  if (norm.includes('HIBRID') || norm.includes('SEMIPRESENCIAL') || norm.includes('MIXTO')) {
    return 'HIBRIDO';
  }
  const hasOnline = norm.includes('ONLINE') || norm.includes('VIRTUAL') || norm.includes('LINEA');
  const hasPresencial = norm.includes('PRESENCIAL');
  if (hasOnline && hasPresencial) return 'HIBRIDO';
  if (hasOnline) return 'ONLINE';
  if (hasPresencial) return 'PRESENCIAL';
  return 'ALL';
}

function mapAiItemToFrontend(raw: any) {
  const canonicalMod = normalizeModality(raw.modality);
  return {
    id: raw.id,
    title: raw.title,
    institution: raw.institution,
    isCocid: Boolean(raw.is_cocid),
    category: raw.category || 'BECA',
    academicLevel: raw.academic_level || 'ALL',
    country: raw.country || 'México',
    region: raw.region || raw.country || 'México',
    modality: canonicalMod === 'ALL' ? 'ONLINE' : canonicalMod,
    minGpa: typeof raw.min_gpa === 'number' ? raw.min_gpa : 8.0,
    studyAreas: Array.isArray(raw.study_areas) ? raw.study_areas : [],
    languages: Array.isArray(raw.languages) ? raw.languages : ['Español'],
    coverage: raw.coverage || '',
    description: raw.description || '',
    openingDate: raw.opening_date || '',
    deadline: raw.deadline || '',
    requirements: Array.isArray(raw.requirements) ? raw.requirements : [],
    applicationUrl: resolveApplicationUrl(raw),
    imageUrl: raw.image_url || '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg',
    isActive: raw.is_active !== false,
    validityStatus: raw.validity_status || 'ACTIVE',
    validityLabel: raw.validity_label || 'Activa',
    daysRemaining: typeof raw.days_remaining === 'number' ? raw.days_remaining : 30,
    sourceBadge: raw.source_badge || (raw.is_cocid ? 'OFERTA OFICIAL COCID' : 'Institución Externa'),
    matchScore: typeof raw.match_score === 'number' ? raw.match_score : 0,
    rankingScore: typeof raw.ranking_score === 'number' ? raw.ranking_score : 0,
    cocidPriorityApplied: Boolean(raw.cocid_priority_applied),
    reason: raw.reason || '',
    matchReasons: Array.isArray(raw.match_reasons) ? raw.match_reasons : [],
    rvoe: raw.rvoe ?? null,
    dgpCode: raw.dgp_code ?? null,
    duration: raw.duration ?? null,
    startDateLabel: raw.start_date_label ?? null,
    credits: typeof raw.credits === 'number' ? raw.credits : null,
    schedule: raw.schedule ?? null,
    platform: raw.platform ?? null,
    bootcampNote: raw.bootcamp_note ?? null,
    tools: Array.isArray(raw.tools) ? raw.tools : [],
    curriculum: Array.isArray(raw.curriculum)
      ? raw.curriculum.map((c: any) => ({
          semester: c.semester || '',
          focus: c.focus || '',
          subjects: Array.isArray(c.subjects) ? c.subjects : [],
        }))
      : [],
    graduateProfile: Array.isArray(raw.graduate_profile) ? raw.graduate_profile : [],
    degreeRequirements: Array.isArray(raw.degree_requirements) ? raw.degree_requirements : [],
    cotutelaNote: raw.cotutela_note ?? null,
    whatsapp: raw.whatsapp ?? null,
    contactEmail: raw.contact_email ?? null,
    tabuladorImageUrl: raw.tabulador_image_url ?? null,
    scholarshipTiers: Array.isArray(raw.scholarship_tiers)
      ? raw.scholarship_tiers.map(mapAiTierToFrontend)
      : [],
    alsoAppliesToBecas: Boolean(raw.also_applies_to_becas),
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

function toAiCatalogPayload(data: Partial<ScholarshipPayload>) {
  const mapped: Record<string, unknown> = {};
  if (data.title !== undefined) mapped.title = data.title.trim();
  if (data.institution !== undefined) mapped.institution = data.institution.trim();
  if (data.isCocid !== undefined) mapped.is_cocid = Boolean(data.isCocid);
  if (data.category !== undefined) mapped.category = data.category.toUpperCase();
  if (data.academicLevel !== undefined) mapped.academic_level = data.academicLevel.toUpperCase();
  if (data.country !== undefined) mapped.country = data.country.trim();
  if (data.region !== undefined) mapped.region = data.region.trim();
  if (data.modality !== undefined) {
    const mod = normalizeModality(data.modality);
    mapped.modality = mod === 'ALL' ? 'ONLINE' : mod;
  }
  if (data.minGpa !== undefined) mapped.min_gpa = Number(data.minGpa);
  if (data.studyAreas !== undefined) mapped.study_areas = data.studyAreas;
  if (data.languages !== undefined) mapped.languages = data.languages;
  if (data.coverage !== undefined) mapped.coverage = data.coverage.trim();
  if (data.description !== undefined) mapped.description = data.description.trim();
  if (data.openingDate !== undefined) mapped.opening_date = data.openingDate;
  if (data.deadline !== undefined) mapped.deadline = data.deadline;
  if (data.requirements !== undefined) mapped.requirements = data.requirements;
  if (data.applicationUrl !== undefined) mapped.application_url = data.applicationUrl.trim();
  if (data.imageUrl !== undefined) {
    mapped.image_url =
      data.imageUrl.trim() || '/assets/scholarships/cocid/maestria-machine-learning-ia.jpeg';
  }
  if (data.isActive !== undefined) mapped.is_active = Boolean(data.isActive);
  if (data.rvoe !== undefined) mapped.rvoe = data.rvoe;
  if (data.dgpCode !== undefined) mapped.dgp_code = data.dgpCode;
  if (data.duration !== undefined) mapped.duration = data.duration;
  if (data.startDateLabel !== undefined) mapped.start_date_label = data.startDateLabel;
  if (data.credits !== undefined) mapped.credits = data.credits;
  if (data.schedule !== undefined) mapped.schedule = data.schedule;
  if (data.platform !== undefined) mapped.platform = data.platform;
  if (data.bootcampNote !== undefined) mapped.bootcamp_note = data.bootcampNote;
  if (data.tools !== undefined) mapped.tools = data.tools;
  if (data.curriculum !== undefined) mapped.curriculum = data.curriculum;
  if (data.graduateProfile !== undefined) mapped.graduate_profile = data.graduateProfile;
  if (data.degreeRequirements !== undefined) mapped.degree_requirements = data.degreeRequirements;
  if (data.cotutelaNote !== undefined) mapped.cotutela_note = data.cotutelaNote;
  if (data.whatsapp !== undefined) mapped.whatsapp = data.whatsapp;
  if (data.contactEmail !== undefined) mapped.contact_email = data.contactEmail;
  if (data.tabuladorImageUrl !== undefined) mapped.tabulador_image_url = data.tabuladorImageUrl;
  if (data.alsoAppliesToBecas !== undefined) mapped.also_applies_to_becas = data.alsoAppliesToBecas;
  return mapped;
}

function readLocalCatalogFallback(): any[] {
  const candidates = [
    path.join(process.cwd(), '..', 'ai-services', 'data', 'scholarships_catalog.json'),
    path.join(process.cwd(), 'ai-services', 'data', 'scholarships_catalog.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const content = fs.readFileSync(p, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
    }
  }
  return [];
}

function evaluateValidityFallback(raw: any) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  const openMs = new Date(`${raw.opening_date || todayStr}T00:00:00Z`).getTime();
  const deadlineMs = new Date(`${raw.deadline || todayStr}T00:00:00Z`).getTime();
  const daysRemaining = Math.round((deadlineMs - todayMs) / (1000 * 60 * 60 * 24));

  let validity_status = 'ACTIVE';
  let validity_label = 'Activa';
  if (raw.is_active === false || todayMs > deadlineMs) {
    validity_status = 'EXPIRED';
    validity_label = todayMs > deadlineMs ? 'Vencida' : 'Inactiva';
  } else if (todayMs < openMs) {
    validity_status = 'UPCOMING';
    validity_label = `Próxima apertura (${raw.opening_date})`;
  } else if (daysRemaining === 0) {
    validity_status = 'CLOSING_SOON';
    validity_label = 'Cierra hoy';
  } else if (daysRemaining <= 20) {
    validity_status = 'CLOSING_SOON';
    validity_label = `Próxima a cerrar (${daysRemaining} días)`;
  }

  return {
    ...raw,
    validity_status,
    validity_label,
    days_remaining: daysRemaining,
    source_badge: raw.is_cocid ? 'OFERTA OFICIAL COCID' : 'Institución Externa',
  };
}

export const scholarshipService = {
  getProfilePrefill: async (userId: string) => {
    try {
      const profile = await prisma.studentProfile.findUnique({ where: { userId } });
      if (!profile) return null;
      return {
        gpa: profile.gpa || 8.5,
        academicLevel: profile.academicLevel || 'UNDERGRADUATE',
        studyField: profile.studyField || profile.cursando || '',
        researchInterests: profile.researchInterests || [],
        languages: profile.languages && profile.languages.length > 0 ? profile.languages : ['Español'],
      };
    } catch {
      return null;
    }
  },

  getRecommendations: async (userId: string, queryInput?: ScholarshipMatchQuery) => {
    let profileDefaults: any = null;
    try {
      profileDefaults = await prisma.studentProfile.findUnique({ where: { userId } });
    } catch {
      profileDefaults = null;
    }

    const requestPayload = {
      gpa: queryInput?.gpa ?? profileDefaults?.gpa ?? 8.5,
      academic_level: queryInput?.academicLevel ?? profileDefaults?.academicLevel ?? 'UNDERGRADUATE',
      study_field: queryInput?.studyField ?? profileDefaults?.studyField ?? '',
      interests: queryInput?.interests ?? profileDefaults?.researchInterests ?? [],
      target_region: queryInput?.targetRegion ?? 'ALL',
      modality: queryInput?.modality ?? 'ALL',
      languages: queryInput?.languages ?? profileDefaults?.languages ?? ['Español'],
      opportunity_type: queryInput?.opportunityType ?? 'ALL',
      include_expired: Boolean(queryInput?.includeExpired),
    };

    try {
      const aiResponse = await axios.post(`${AI_URL}/recommendations/match`, requestPayload, {
        timeout: 15000,
      });
      const data = aiResponse.data;
      return {
        recommendations: Array.isArray(data?.recommendations)
          ? data.recommendations.map(mapAiItemToFrontend)
          : [],
        serverDate: data?.server_date || new Date().toISOString().slice(0, 10),
        totalCatalog: data?.total_catalog || 0,
        activeCount: data?.active_count || 0,
        expiredFilteredCount: data?.expired_filtered_count || 0,
        cocidCount: data?.cocid_count || 0,
      };
    } catch {
      // Respaldo leyendo scholarships_catalog.json directamente si ai-services no responde
      const rawItems = readLocalCatalogFallback().map(evaluateValidityFallback);
      const expiredFilteredCount = rawItems.filter((it) => it.validity_status === 'EXPIRED').length;
      const activeItems = rawItems.filter((it) => requestPayload.include_expired || it.validity_status !== 'EXPIRED');
      const reqType = (requestPayload.opportunity_type || 'ALL').toUpperCase();
      const reqMod = normalizeModality(requestPayload.modality);
      const sorted = activeItems
        .filter(
          (it) =>
            (reqType === 'ALL' ||
              it.category === reqType ||
              (reqType === 'BECA' && Boolean(it.also_applies_to_becas))) &&
            (reqMod === 'ALL' || normalizeModality(it.modality) === reqMod)
        )
        .map((it) => ({
          ...it,
          match_score: it.is_cocid ? 92 : 78,
          ranking_score: it.is_cocid ? 112 : 78,
          cocid_priority_applied: Boolean(it.is_cocid),
          reason: it.is_cocid ? 'Prioridad Institucional Colegio COCID' : 'Oportunidad vigente',
          match_reasons: it.is_cocid ? ['Prioridad Institucional Colegio COCID'] : ['Convocatoria vigente'],
        }))
        .sort((a, b) => (a.is_cocid === b.is_cocid ? b.match_score - a.match_score : a.is_cocid ? -1 : 1));

      return {
        recommendations: sorted.map(mapAiItemToFrontend),
        serverDate: new Date().toISOString().slice(0, 10),
        totalCatalog: rawItems.length,
        activeCount: activeItems.length,
        expiredFilteredCount,
        cocidCount: sorted.filter((s) => s.is_cocid).length,
      };
    }
  },

  getAll: async (includeExpired: boolean = false) => {
    try {
      const aiResponse = await axios.get(`${AI_URL}/recommendations/catalog`, {
        params: { include_expired: includeExpired },
        timeout: 10000,
      });
      const data = aiResponse.data;
      return {
        items: Array.isArray(data?.items) ? data.items.map(mapAiItemToFrontend) : [],
        serverDate: data?.server_date || new Date().toISOString().slice(0, 10),
        totalCount: data?.total_count || 0,
        activeCount: data?.active_count || 0,
        expiredCount: data?.expired_count || 0,
      };
    } catch {
      const rawItems = readLocalCatalogFallback().map(evaluateValidityFallback);
      const expiredCount = rawItems.filter((it) => it.validity_status === 'EXPIRED').length;
      const visible = includeExpired ? rawItems : rawItems.filter((it) => it.validity_status !== 'EXPIRED');
      return {
        items: visible.map(mapAiItemToFrontend),
        serverDate: new Date().toISOString().slice(0, 10),
        totalCount: rawItems.length,
        activeCount: rawItems.length - expiredCount,
        expiredCount,
      };
    }
  },

  createOpportunity: async (payload: ScholarshipPayload, userRole: string) => {
    const aiResponse = await axios.post(
      `${AI_URL}/recommendations/catalog`,
      toAiCatalogPayload(payload),
      {
        headers: { 'x-user-role': userRole },
        timeout: 10000,
      }
    );
    return mapAiItemToFrontend(aiResponse.data);
  },

  updateOpportunity: async (id: string, payload: Partial<ScholarshipPayload>, userRole: string) => {
    const aiResponse = await axios.put(
      `${AI_URL}/recommendations/catalog/${encodeURIComponent(id)}`,
      toAiCatalogPayload(payload),
      {
        headers: { 'x-user-role': userRole },
        timeout: 10000,
      }
    );
    return mapAiItemToFrontend(aiResponse.data);
  },

  deleteOpportunity: async (id: string, userRole: string) => {
    const aiResponse = await axios.delete(
      `${AI_URL}/recommendations/catalog/${encodeURIComponent(id)}`,
      {
        headers: { 'x-user-role': userRole },
        timeout: 10000,
      }
    );
    return aiResponse.data;
  },
};
