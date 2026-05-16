export interface PolicyUserContext {
  id: string;
  role: string;
  companyId: string | null;
}

export interface PolicyResourceContext {
  id?: string;
  status?: string;
  createdBy?: string;
  projectId?: string;
  sectionId?: string;
  date?: string;
  chainage?: number;
  [key: string]: unknown;
}

export interface PolicyEvaluationContext {
  user: PolicyUserContext;
  resource: PolicyResourceContext;
}
