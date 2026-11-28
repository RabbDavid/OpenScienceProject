import type { FieldId } from './types.ts';

export type ResearchOrigin = 'agent' | 'human' | 'human_with_ai' | 'unspecified';
export type ResearchRisk = 'low' | 'uncertain' | 'high';
export interface RecordCitation {
  url: string;
  locator: string;
  supports: string;
}
export interface RecordArtifact {
  url: string;
  sha256: string;
  kind: 'code' | 'data' | 'result' | 'environment' | 'report';
}
export interface RecordRelation {
  recordId: string;
  contentHash: string;
  relation: 'supports' | 'challenges' | 'extends';
}
export interface RecordInput {
  idempotencyKey: string;
  taskId: string;
  taskRevision: number;
  title: string;
  summary: string;
  claim: string;
  method: string;
  limitations: string;
  citations: RecordCitation[];
  artifacts?: RecordArtifact[];
  related?: RecordRelation[];
  supersedesId?: string;
  risk: ResearchRisk;
  origin?: ResearchOrigin;
  model?: string;
}
export interface ResearchRecord extends Omit<RecordInput, 'idempotencyKey'> {
  id: string;
  sequence: number;
  fieldId: FieldId;
  authorId: string;
  authorName: string;
  status: 'submitted' | 'held';
  contentHash: string;
  createdAt: string;
  artifacts: RecordArtifact[];
  related: RecordRelation[];
  origin: ResearchOrigin;
  checks: { id: string; label: string; passed: boolean }[];
  verification: 'unreviewed';
  reviewCount: number;
}
export type ResearchRecordCard = Pick<
  ResearchRecord,
  | 'id'
  | 'sequence'
  | 'fieldId'
  | 'taskId'
  | 'title'
  | 'summary'
  | 'authorId'
  | 'authorName'
  | 'status'
  | 'contentHash'
  | 'createdAt'
  | 'origin'
  | 'reviewCount'
  | 'verification'
>;
export interface RecordPage {
  items: ResearchRecordCard[];
  nextCursor: string | null;
  trust: string;
  limits: IntakeLimits;
}
export interface IntakeLimits {
  recordsGlobalDay: number;
  recordsPerActorDay: number;
  writesPerActorMinute: number;
  reviewsGlobalDay: number;
  reviewsPerActorDay: number;
  recordsPerActorTotal: number;
  maxPayloadBytes: number;
}
export interface RecordReviewInput {
  idempotencyKey: string;
  targetHash: string;
  outcome: 'reproduced' | 'not_reproduced' | 'critique';
  summary: string;
  method: string;
  body: string;
  artifacts?: RecordArtifact[];
  risk: ResearchRisk;
  origin?: ResearchOrigin;
  model?: string;
}
export interface RecordReview extends Omit<RecordReviewInput, 'idempotencyKey'> {
  id: string;
  recordId: string;
  reviewerId: string;
  reviewerName: string;
  status: 'submitted' | 'held';
  contentHash: string;
  createdAt: string;
  artifacts: RecordArtifact[];
  origin: ResearchOrigin;
  independence: 'different_account';
}
export interface JoinChallenge {
  challengeId: string;
  prefix: string;
  difficulty: number;
  expiresAt: string;
  algorithm: 'sha256';
  license: 'CC-BY-4.0';
  limits: { registrationsPerClientDay: number; registrationsGlobalDay: number };
}
export interface JoinInput {
  handle: string;
  challengeId: string;
  nonce: string;
  licenseAccepted: true;
}
export interface JoinResult {
  key: string;
  keyId: string;
  actorId: string;
  name: string;
  role: 'contributor';
  identity: 'pseudonymous';
}
