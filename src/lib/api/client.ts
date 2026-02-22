import type {
  Comment,
  Completion,
  ContractCheckRun,
  Endpoint,
  EndpointAttachment,
  EndpointVersion,
  Microservice,
  Notification,
  OpenApiImportResult,
  Project,
  ProjectInvite,
  ProjectMember,
  TokenPair,
  TypeScriptExport,
  WorkItem
} from "@/lib/api/types";

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

interface RequestInitExt extends RequestInit {
  auth?: boolean;
}

export class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  private async request<T>(path: string, init: RequestInitExt = {}): Promise<T> {
    const headers = new Headers(init.headers);
    const hasFormDataBody = init.body instanceof FormData;
    if (!hasFormDataBody) {
      headers.set("Content-Type", headers.get("Content-Type") ?? "application/json");
    }

    if (init.auth !== false && this.accessToken) {
      headers.set("Authorization", `Bearer ${this.accessToken}`);
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    const body = text ? JSON.parse(text) : null;

    if (!response.ok) {
      const detail = body?.detail;
      const message =
        typeof detail === "string"
          ? detail
          : typeof detail?.message === "string"
            ? detail.message
            : "Request failed";
      throw new ApiError(message, response.status, body);
    }

    return body as T;
  }

  register(payload: { email: string; password: string; full_name?: string }): Promise<TokenPair> {
    return this.request<TokenPair>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: false
    });
  }

  login(payload: { email: string; password: string }): Promise<TokenPair> {
    return this.request<TokenPair>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: false
    });
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.request<TokenPair>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
      auth: false
    });
  }

  logout(refreshToken: string): Promise<void> {
    return this.request<void>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken })
    });
  }

  listProjects(): Promise<Project[]> {
    return this.request<Project[]>("/projects");
  }

  createProject(payload: { name: string; description?: string }): Promise<Project> {
    return this.request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  getProject(projectId: string): Promise<Project> {
    return this.request<Project>(`/projects/${projectId}`);
  }

  listProjectMembers(projectId: string): Promise<ProjectMember[]> {
    return this.request<ProjectMember[]>(`/projects/${projectId}/members`);
  }

  createInvite(projectId: string, role: "owner" | "admin" | "member"): Promise<ProjectInvite> {
    return this.request<ProjectInvite>(`/projects/${projectId}/invites`, {
      method: "POST",
      body: JSON.stringify({ role })
    });
  }

  consumeInvite(tokenOrCode: string): Promise<ProjectMember> {
    return this.request<ProjectMember>("/invites/consume", {
      method: "POST",
      body: JSON.stringify({ token_or_code: tokenOrCode })
    });
  }

  listMicroservices(projectId: string): Promise<Microservice[]> {
    return this.request<Microservice[]>(`/projects/${projectId}/microservices`);
  }

  createMicroservice(
    projectId: string,
    payload: {
      name: string;
      description?: string;
      staging_base_url?: string;
      staging_headers?: Record<string, string>;
    }
  ): Promise<Microservice> {
    return this.request<Microservice>(`/projects/${projectId}/microservices`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  getMicroservice(microserviceId: string): Promise<Microservice> {
    return this.request<Microservice>(`/microservices/${microserviceId}`);
  }

  updateMicroservice(
    microserviceId: string,
    payload: {
      name?: string;
      description?: string;
      staging_base_url?: string;
      staging_headers?: Record<string, string>;
    }
  ): Promise<Microservice> {
    return this.request<Microservice>(`/microservices/${microserviceId}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  }

  importOpenApi(microserviceId: string, payload: { document: string }): Promise<OpenApiImportResult> {
    return this.request<OpenApiImportResult>(`/microservices/${microserviceId}/import-openapi`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  listEndpoints(microserviceId: string): Promise<Endpoint[]> {
    return this.request<Endpoint[]>(`/microservices/${microserviceId}/endpoints`);
  }

  createEndpoint(
    microserviceId: string,
    payload: { method: string; path: string; assignee_id?: string | null }
  ): Promise<Endpoint> {
    return this.request<Endpoint>(`/microservices/${microserviceId}/endpoints`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  getEndpoint(endpointId: string): Promise<Endpoint> {
    return this.request<Endpoint>(`/endpoints/${endpointId}`);
  }

  getMyCompletion(endpointId: string): Promise<Completion | null> {
    return this.request<Completion | null>(`/endpoints/${endpointId}/my-completion`);
  }

  updateEndpoint(
    endpointId: string,
    payload: {
      method?: string;
      path?: string;
      status?: string;
      assignee_id?: string | null;
      expected_revision?: number;
    }
  ): Promise<Endpoint> {
    return this.request<Endpoint>(`/endpoints/${endpointId}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  }

  updateEndpointDto(
    endpointId: string,
    payload: {
      format: "json" | "yaml";
      content: string;
      create_new_version: boolean;
      expected_revision?: number;
    }
  ): Promise<Endpoint> {
    return this.request<Endpoint>(`/endpoints/${endpointId}/dto`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  listEndpointVersions(endpointId: string): Promise<EndpointVersion[]> {
    return this.request<EndpointVersion[]>(`/endpoints/${endpointId}/versions`);
  }

  listEndpointAttachments(endpointId: string): Promise<EndpointAttachment[]> {
    return this.request<EndpointAttachment[]>(`/endpoints/${endpointId}/attachments`);
  }

  completeEndpoint(endpointId: string, payload: { staging_url_override?: string }): Promise<Completion> {
    return this.request<Completion>(`/endpoints/${endpointId}/complete`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  runContractCheck(endpointId: string, payload: { staging_url_override?: string }): Promise<ContractCheckRun> {
    return this.request<ContractCheckRun>(`/endpoints/${endpointId}/contract-check`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  exportTypeScript(endpointId: string, kind: "interface" | "zod" | "both"): Promise<TypeScriptExport> {
    return this.request<TypeScriptExport>(`/endpoints/${endpointId}/export/typescript?kind=${kind}`);
  }

  uploadEndpointImage(endpointId: string, file: File): Promise<EndpointAttachment> {
    const form = new FormData();
    form.append("image", file);

    return this.request<EndpointAttachment>(`/endpoints/${endpointId}/attachments/image`, {
      method: "POST",
      body: form
    });
  }

  async fetchAttachmentBlob(attachmentId: string): Promise<Blob> {
    const headers = new Headers();
    if (this.accessToken) {
      headers.set("Authorization", `Bearer ${this.accessToken}`);
    }

    const response = await fetch(`${this.baseUrl}/attachments/${attachmentId}`, {
      method: "GET",
      headers
    });

    if (!response.ok) {
      const body = await response.text();
      let parsed: unknown = body;
      try {
        parsed = body ? JSON.parse(body) : null;
      } catch {
        parsed = body;
      }
      throw new ApiError("Failed to fetch attachment", response.status, parsed);
    }

    return response.blob();
  }

  listComments(endpointId: string): Promise<Comment[]> {
    return this.request<Comment[]>(`/endpoints/${endpointId}/comments`);
  }

  createComment(
    endpointId: string,
    payload: {
      body: string;
      requires_review: boolean;
      target?: "general" | "dto";
      line_start?: number;
      line_end?: number;
      dto_format?: "json" | "yaml";
    }
  ): Promise<Comment> {
    return this.request<Comment>(`/endpoints/${endpointId}/comments`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  replyComment(commentId: string, payload: { body: string; requires_review: boolean }): Promise<Comment> {
    return this.request<Comment>(`/comments/${commentId}/reply`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  resolveComment(commentId: string): Promise<Comment> {
    return this.request<Comment>(`/comments/${commentId}/resolve`, {
      method: "POST"
    });
  }

  listNotifications(): Promise<Notification[]> {
    return this.request<Notification[]>("/me/notifications");
  }

  markNotificationRead(notificationId: string): Promise<Notification> {
    return this.request<Notification>(`/me/notifications/${notificationId}/read`, {
      method: "POST"
    });
  }

  listWorkItems(): Promise<WorkItem[]> {
    return this.request<WorkItem[]>("/me/work-items");
  }
}

export const apiClient = new ApiClient(import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1");
