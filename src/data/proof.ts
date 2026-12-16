export interface ApprovedClientLogo {
  id: string;
  name: string;
  logoSrc: string;
  alt: string;
  sector?: string;
}

export interface ApprovedCaseStudy {
  id: string;
  title: string;
  client: string;
  sector: string;
  challenge: string;
  outcome: string;
  metric?: string;
  imageSrc?: string;
  imageAlt?: string;
}

export interface ApprovedHospitalityProof {
  id: string;
  name: string;
  detail: string;
  logoSrc?: string;
  alt?: string;
}

/**
 * Approved client proof data.
 * Keep empty until real, signed-off logos and case studies are supplied by the client.
 * ProofStrip, CaseStudyCards, and Hospitality proof stay hidden when arrays are empty.
 */
export const APPROVED_CLIENT_LOGOS: ApprovedClientLogo[] = [];

export const APPROVED_CASE_STUDIES: ApprovedCaseStudy[] = [];

export const APPROVED_HOSPITALITY_PROOF: ApprovedHospitalityProof[] = [];
