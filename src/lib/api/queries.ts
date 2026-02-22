import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult
} from "@tanstack/react-query";

import { apiClient } from "@/lib/api/client";
import type {
  Comment,
  Completion,
  Endpoint,
  EndpointAttachment,
  EndpointVersion,
  Microservice,
  Notification,
  Project,
  ProjectMember,
  WorkItem
} from "@/lib/api/types";

export const queryKeys = {
  projects: ["projects"] as const,
  project: (id: string) => ["project", id] as const,
  members: (projectId: string) => ["project-members", projectId] as const,
  microservices: (projectId: string) => ["microservices", projectId] as const,
  microservice: (microserviceId: string) => ["microservice", microserviceId] as const,
  endpoints: (microserviceId: string) => ["endpoints", microserviceId] as const,
  endpoint: (endpointId: string) => ["endpoint", endpointId] as const,
  myCompletion: (endpointId: string) => ["endpoint-my-completion", endpointId] as const,
  attachments: (endpointId: string) => ["endpoint-attachments", endpointId] as const,
  versions: (endpointId: string) => ["endpoint-versions", endpointId] as const,
  comments: (endpointId: string) => ["endpoint-comments", endpointId] as const,
  notifications: ["notifications"] as const,
  workItems: ["work-items"] as const
};

export function useProjects(): UseQueryResult<Project[]> {
  return useQuery({ queryKey: queryKeys.projects, queryFn: () => apiClient.listProjects() });
}

export function useProject(projectId: string): UseQueryResult<Project> {
  return useQuery({
    queryKey: queryKeys.project(projectId),
    queryFn: () => apiClient.getProject(projectId),
    enabled: Boolean(projectId)
  });
}

export function useProjectMembers(projectId: string): UseQueryResult<ProjectMember[]> {
  return useQuery({
    queryKey: queryKeys.members(projectId),
    queryFn: () => apiClient.listProjectMembers(projectId),
    enabled: Boolean(projectId)
  });
}

export function useProjectMicroservices(projectId: string): UseQueryResult<Microservice[]> {
  return useQuery({
    queryKey: queryKeys.microservices(projectId),
    queryFn: () => apiClient.listMicroservices(projectId),
    enabled: Boolean(projectId)
  });
}

export function useMicroservice(microserviceId: string): UseQueryResult<Microservice> {
  return useQuery({
    queryKey: queryKeys.microservice(microserviceId),
    queryFn: () => apiClient.getMicroservice(microserviceId),
    enabled: Boolean(microserviceId)
  });
}

export function useMicroserviceEndpoints(microserviceId: string): UseQueryResult<Endpoint[]> {
  return useQuery({
    queryKey: queryKeys.endpoints(microserviceId),
    queryFn: () => apiClient.listEndpoints(microserviceId),
    enabled: Boolean(microserviceId)
  });
}

export function useEndpoint(endpointId: string): UseQueryResult<Endpoint> {
  return useQuery({
    queryKey: queryKeys.endpoint(endpointId),
    queryFn: () => apiClient.getEndpoint(endpointId),
    enabled: Boolean(endpointId)
  });
}

export function useMyCompletion(endpointId: string): UseQueryResult<Completion | null> {
  return useQuery({
    queryKey: queryKeys.myCompletion(endpointId),
    queryFn: () => apiClient.getMyCompletion(endpointId),
    enabled: Boolean(endpointId)
  });
}

export function useEndpointVersions(endpointId: string): UseQueryResult<EndpointVersion[]> {
  return useQuery({
    queryKey: queryKeys.versions(endpointId),
    queryFn: () => apiClient.listEndpointVersions(endpointId),
    enabled: Boolean(endpointId)
  });
}

export function useEndpointAttachments(endpointId: string): UseQueryResult<EndpointAttachment[]> {
  return useQuery({
    queryKey: queryKeys.attachments(endpointId),
    queryFn: () => apiClient.listEndpointAttachments(endpointId),
    enabled: Boolean(endpointId)
  });
}

export function useEndpointComments(endpointId: string): UseQueryResult<Comment[]> {
  return useQuery({
    queryKey: queryKeys.comments(endpointId),
    queryFn: () => apiClient.listComments(endpointId),
    enabled: Boolean(endpointId)
  });
}

export function useNotifications(): UseQueryResult<Notification[]> {
  return useQuery({ queryKey: queryKeys.notifications, queryFn: () => apiClient.listNotifications() });
}

export function useWorkItems(): UseQueryResult<WorkItem[]> {
  return useQuery({ queryKey: queryKeys.workItems, queryFn: () => apiClient.listWorkItems() });
}

export function useMarkNotificationRead(): UseMutationResult<Notification, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => apiClient.markNotificationRead(notificationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    }
  });
}
