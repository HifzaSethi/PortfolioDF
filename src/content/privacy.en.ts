/**
 * OWNER INSTRUCTION: Paste Digital Field.'s approved English Privacy Policy sections below
 * and set `isApproved = true` before publishing. Do not invent legal clauses here.
 */
export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface LegalDocumentContent {
  isApproved: boolean;
  lastUpdated: string;
  title: string;
  intro: string;
  aiChatDisclosureNote: string;
  sections: LegalSection[];
}

export const PRIVACY_EN: LegalDocumentContent = {
  isApproved: false,
  lastUpdated: '',
  title: 'Privacy Policy',
  intro: 'Privacy notice and personal data processing disclosures for Digital Field. (DF.).',
  aiChatDisclosureNote:
    'Note: When the Ask DF. assistant is enabled, this policy must disclose how visitor questions, optional logging, and AI processing are handled.',
  sections: [
    /* ================= OWNER PASTE AREA START =================
    {
      id: 'controller',
      heading: '1. Data Controller & Offices',
      paragraphs: ['Paste approved wording covering Digital Field. (Dubai & Riyadh).'],
    },
    ================= OWNER PASTE AREA END ================= */
  ],
};
