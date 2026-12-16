export interface LeadershipMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageSrc?: string;
  imageAlt?: string;
}

/**
 * Approved leadership directory for AboutPage.
 * Keep empty until real portraits and biographies are approved by the MD.
 */
export const LEADERSHIP_MEMBERS: LeadershipMember[] = [];
