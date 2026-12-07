export type KnowledgeSourceStatus = 'draft' | 'approved' | 'retired';
export type KnowledgeAuthority = 'official_exam_board' | 'official_government' | 'educator_reviewed' | 'supplemental';
export type KnowledgeLicenceStatus = 'owned' | 'licensed' | 'public_link_only' | 'restricted' | 'unknown';

export interface KnowledgeSource {
  id: string;
  title: string;
  publisher: string;
  authority: KnowledgeAuthority;
  examBoard: string;
  qualificationCode: string;
  courseIds: string[];
  tiers: string[];
  topicIds: string[];
  specificationPoints: string[];
  documentVersion: string;
  publicationDate?: string;
  sourceUrl?: string;
  licenceStatus: KnowledgeLicenceStatus;
  usageNotes?: string;
  licensingReview?: {
    reviewedByUserId: string;
    reviewedAt: string;
    rightsConfirmed: true;
  };
  checksumSha256: string;
  status: KnowledgeSourceStatus;
  ownerUserId: string;
  approvedByUserId?: string;
  approvedAt?: string;
  reviewDueAt?: string;
  createdAt: string;
  updatedAt: string;
  ingestion?: {
    fileName: string;
    fileSizeBytes: number;
    pageCount: number;
    passageCount: number;
    ingestedAt: string;
    warnings: string[];
  };
}

export interface KnowledgePassage {
  id: string;
  sourceId: string;
  pageNumber?: number;
  text: string;
  courseIds: string[];
  tiers: string[];
  topicIds: string[];
  specificationPoints: string[];
  contentType: 'specification' | 'practical' | 'mark_scheme' | 'examiner_report' | 'lesson_note' | 'other';
  classification?: 'curriculum_content' | 'contents_page' | 'copyright' | 'administrative' | 'low_information';
  retrievable?: boolean;
  mappingConfidence?: number;
  checksumSha256: string;
  createdAt: string;
}

export interface KnowledgeSearchFilters {
  examBoard?: string;
  qualificationCode?: string;
  courseId?: string;
  tier?: string;
  topicId?: string;
  specificationPoint?: string;
  contentTypes?: KnowledgePassage['contentType'][];
  limit?: number;
}

export interface KnowledgeSearchResult {
  citationId: string;
  passageId: string;
  sourceId: string;
  title: string;
  publisher: string;
  authority: KnowledgeAuthority;
  pageNumber?: number;
  specificationPoints: string[];
  sourceUrl?: string;
  documentVersion: string;
  passage: string;
  score: number;
  rankingSignals?: {
    lexicalScore: number;
    authorityWeight: number;
    contentTypeWeight: number;
    mappingWeight: number;
  };
}

export interface KnowledgeRetrievalAudit {
  id: string;
  requestedAt: string;
  actorUserId: string;
  context: 'pupil_tutor' | 'admin_test' | 'api_search' | 'evaluation';
  query: string;
  filters: KnowledgeSearchFilters;
  resultIds: string[];
  sourceIds: string[];
  grounded: boolean;
  topScore?: number;
}
