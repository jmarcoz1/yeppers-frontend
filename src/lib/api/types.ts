export type ProjectRole = "owner" | "admin" | "member";
export type EndpointStatus = "pending" | "in_progress" | "completed";
export type CompletionState = "done" | "stale";
export type DtoFormat = "json" | "yaml";
export type CommentTarget = "general" | "dto";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: ProjectRole;
  joined_at: string;
}

export interface ProjectInvite {
  id: string;
  project_id: string;
  role: ProjectRole;
  code: string;
  join_link: string;
  expires_at: string;
}

export interface Microservice {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  staging_base_url: string | null;
  staging_headers: Record<string, string> | null;
  tag_descriptions: Record<string, string> | null;
  created_at: string;
  updated_at: string;
}

export interface Endpoint {
  id: string;
  microservice_id: string;
  created_by_id: string;
  assignee_id: string | null;
  method: string;
  path: string;
  status: EndpointStatus;
  current_version_id: string | null;
  revision: number;
  mock_token: string;
  current_dto: unknown;
  current_schema: unknown;
  tags: string[] | null;
  summary: string | null;
  description: string | null;
  operation_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface EndpointVersion {
  id: string;
  endpoint_id: string;
  version_number: number;
  path: string;
  dto_content: unknown;
  dto_schema: unknown;
  created_by_id: string;
  created_at: string;
}

export interface Completion {
  id: string;
  endpoint_id: string;
  user_id: string;
  state: CompletionState;
  version_id: string | null;
  updated_at: string;
}

export interface ContractCheckRun {
  id: string;
  endpoint_id: string;
  passed: boolean;
  status_code: number | null;
  requested_url: string;
  mismatches: Array<Record<string, unknown>> | null;
  created_at: string;
}

export interface Comment {
  id: string;
  endpoint_id: string;
  user_id: string;
  parent_comment_id: string | null;
  body: string;
  requires_review: boolean;
  target: CommentTarget;
  line_start: number | null;
  line_end: number | null;
  dto_format: DtoFormat | null;
  resolved_at: string | null;
  resolved_by_id: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}

export interface WorkItem {
  endpoint_id: string;
  microservice_id: string;
  project_id: string;
  path: string;
  method: string;
  status: EndpointStatus;
  reason: string;
}

export interface TypeScriptExport {
  kind: string;
  output: string;
}

export interface EndpointAttachment {
  id: string;
  endpoint_id: string;
  uploaded_by_id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface OpenApiImportItem {
  method: string;
  path: string;
  action: string;
  status: string;
  warning: string | null;
  tags: string[] | null;
  summary: string | null;
}

export interface OpenApiImportResult {
  created_count: number;
  updated_count: number;
  unchanged_count: number;
  warnings: string[];
  items: OpenApiImportItem[];
}
