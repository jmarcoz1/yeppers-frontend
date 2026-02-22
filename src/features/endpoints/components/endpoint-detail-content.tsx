import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EndpointAttachmentsPanel } from "@/features/endpoints/components/endpoint-attachments-panel";
import { EndpointDtoEditor } from "@/features/endpoints/components/endpoint-dto-editor";
import { EndpointHeader } from "@/features/endpoints/components/endpoint-header";
import { EndpointToolingTab } from "@/features/endpoints/components/endpoint-tooling-tab";
import { useAuth } from "@/features/auth/auth-context";
import { buildUnifiedDiff } from "@/features/endpoints/dto-diff";
import { convertDtoContent, formatJsonContent, serializeDto, toPrettyJson } from "@/features/endpoints/dto-format";
import { ApiError, apiClient } from "@/lib/api/client";
import {
  queryKeys,
  useEndpoint,
  useEndpointAttachments,
  useEndpointComments,
  useEndpointVersions,
  useMyCompletion
} from "@/lib/api/queries";
import type { DtoFormat } from "@/lib/api/types";
import { useEndpointPresence } from "@/lib/ws/use-endpoint-presence";

interface ContractErrorPayload {
  message: string;
  mismatches?: Array<Record<string, unknown>>;
}

interface RevisionConflictPayload {
  current_revision?: number;
}

function deriveMockBaseUrl(): string {
  const configured = import.meta.env.VITE_MOCK_BASE as string | undefined;
  if (configured) {
    return configured.replace(/\/$/, "");
  }

  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000/api/v1";
  return apiUrl.replace(/\/api\/v1\/?$/, "");
}

function normalizeStagingUrl(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    throw new Error("Staging URL is required to complete this endpoint.");
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error("Staging URL must start with http:// or https://");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Staging URL is invalid.");
  }

  return parsed.toString().replace(/\/$/, "");
}

interface EndpointDetailContentProps {
  endpointId: string;
}

export function EndpointDetailContent({ endpointId }: EndpointDetailContentProps): JSX.Element {
  const { auth } = useAuth();
  const queryClient = useQueryClient();

  const endpoint = useEndpoint(endpointId);
  const attachments = useEndpointAttachments(endpointId);
  const myCompletion = useMyCompletion(endpointId);
  const versions = useEndpointVersions(endpointId);
  const comments = useEndpointComments(endpointId);

  const presence = useEndpointPresence(endpointId, auth?.accessToken);

  const [path, setPath] = useState("");
  const [dtoFormat, setDtoFormat] = useState<DtoFormat>("json");
  const [dtoContent, setDtoContent] = useState("{}\n");
  const [createNewVersion, setCreateNewVersion] = useState(true);
  const [stagingOverride, setStagingOverride] = useState("");
  const [contractOutput, setContractOutput] = useState<string>("");
  const [exportKind, setExportKind] = useState<"interface" | "zod" | "both">("both");
  const [typeOutput, setTypeOutput] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const [dtoEditorError, setDtoEditorError] = useState<string | null>(null);
  const [attachmentPreviews, setAttachmentPreviews] = useState<Record<string, string>>({});
  const [formSeeded, setFormSeeded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<"spec" | "tooling">("spec");
  const [fromVersionId, setFromVersionId] = useState("");
  const [toVersionId, setToVersionId] = useState("");

  const mockUrl = useMemo(() => {
    if (!endpoint.data) {
      return "";
    }
    return `${deriveMockBaseUrl()}/mock/${endpoint.data.mock_token}`;
  }, [endpoint.data]);

  const imageAttachments = useMemo(
    () => (attachments.data ?? []).filter((item) => item.mime_type.startsWith("image/")),
    [attachments.data]
  );

  useEffect(() => {
    setFormSeeded(false);
  }, [endpointId]);

  useEffect(() => {
    if (!endpoint.data || formSeeded) {
      return;
    }

    setPath(endpoint.data.path);
    if (endpoint.data.current_dto !== null && endpoint.data.current_dto !== undefined) {
      setDtoFormat("json");
      setDtoContent(toPrettyJson(endpoint.data.current_dto));
    }
    setFormSeeded(true);
  }, [endpoint.data, formSeeded]);

  useEffect(() => {
    if (!versions.data || versions.data.length === 0) {
      return;
    }

    const versionIds = new Set(versions.data.map((version) => version.id));

    if (!fromVersionId || !versionIds.has(fromVersionId)) {
      setFromVersionId(versions.data[0].id);
    }

    if (!toVersionId || !versionIds.has(toVersionId)) {
      setToVersionId(versions.data[1]?.id ?? versions.data[0].id);
    }
  }, [fromVersionId, toVersionId, versions.data]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const loadPreviews = async (): Promise<void> => {
      if (imageAttachments.length === 0) {
        setAttachmentPreviews({});
        return;
      }

      const nextMap: Record<string, string> = {};
      for (const attachment of imageAttachments) {
        try {
          const blob = await apiClient.fetchAttachmentBlob(attachment.id);
          if (cancelled) {
            return;
          }
          const objectUrl = URL.createObjectURL(blob);
          createdUrls.push(objectUrl);
          nextMap[attachment.id] = objectUrl;
        } catch {
          // Keep rendering other previews even if one image fails.
        }
      }

      if (!cancelled) {
        setAttachmentPreviews(nextMap);
      }
    };

    void loadPreviews();
    return () => {
      cancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [endpointId, imageAttachments]);

  const resolveConflictRevision = (error: ApiError): number | null => {
    const detail = (error.details as { detail?: RevisionConflictPayload })?.detail;
    if (typeof detail?.current_revision === "number") {
      return detail.current_revision;
    }
    return null;
  };

  const loadLatestEndpoint = async (): Promise<Awaited<ReturnType<typeof apiClient.getEndpoint>>> => {
    const cached = queryClient.getQueryData<Awaited<ReturnType<typeof apiClient.getEndpoint>>>(
      queryKeys.endpoint(endpointId)
    );
    if (cached) {
      return cached;
    }

    const latest = await apiClient.getEndpoint(endpointId);
    queryClient.setQueryData(queryKeys.endpoint(endpointId), latest);
    return latest;
  };

  const invalidateEndpoint = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.endpoint(endpointId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.attachments(endpointId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.myCompletion(endpointId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.versions(endpointId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.comments(endpointId) });

    const latest = queryClient.getQueryData<Awaited<ReturnType<typeof apiClient.getEndpoint>>>(queryKeys.endpoint(endpointId));
    if (latest?.microservice_id) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.endpoints(latest.microservice_id) });
    }

    await queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    await queryClient.invalidateQueries({ queryKey: queryKeys.workItems });
  };

  const updateEndpointPathMutation = useMutation({
    mutationFn: async () => {
      const baseEndpoint = endpoint.data ?? (await loadLatestEndpoint());

      const save = async (revision: number): Promise<Awaited<ReturnType<typeof apiClient.updateEndpoint>>> => {
        return apiClient.updateEndpoint(endpointId, {
          path,
          expected_revision: revision
        });
      };

      try {
        return await save(baseEndpoint.revision);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409) {
          throw error;
        }

        const latest = await loadLatestEndpoint();
        queryClient.setQueryData(queryKeys.endpoint(endpointId), latest);
        const retryRevision = resolveConflictRevision(error) ?? latest.revision;
        return save(retryRevision);
      }
    },
    onSuccess: async () => {
      await invalidateEndpoint();
    }
  });

  const updateDtoMutation = useMutation({
    mutationFn: async () => {
      const baseEndpoint = endpoint.data ?? (await loadLatestEndpoint());

      const save = async (revision: number): Promise<Awaited<ReturnType<typeof apiClient.updateEndpointDto>>> => {
        return apiClient.updateEndpointDto(endpointId, {
          format: dtoFormat,
          content: dtoContent,
          create_new_version: createNewVersion,
          expected_revision: revision
        });
      };

      try {
        return await save(baseEndpoint.revision);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409) {
          throw error;
        }

        const latest = await loadLatestEndpoint();
        queryClient.setQueryData(queryKeys.endpoint(endpointId), latest);
        const retryRevision = resolveConflictRevision(error) ?? latest.revision;
        return save(retryRevision);
      }
    },
    onSuccess: async () => {
      setDtoEditorError(null);
      await invalidateEndpoint();
    },
    onError: (error) => {
      setDtoEditorError(error instanceof Error ? error.message : "Failed to save DTO");
    }
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      let stagingOverrideToUse: string | undefined;
      if (stagingOverride.trim()) {
        stagingOverrideToUse = normalizeStagingUrl(stagingOverride);
      }

      return apiClient.completeEndpoint(endpointId, {
        staging_url_override: stagingOverrideToUse
      });
    },
    onSuccess: async () => {
      setPageError(null);
      setContractOutput("Endpoint marked completed.");
      await invalidateEndpoint();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        const detail = (error.details as { detail?: ContractErrorPayload }).detail;
        const mismatches = detail?.mismatches ?? [];
        setContractOutput(`Contract mismatch:\n${toPrettyJson(mismatches)}`);
        return;
      }

      const genericMessage = error instanceof Error ? error.message : "Completion failed";
      setPageError(genericMessage);
      setContractOutput(genericMessage);
    }
  });

  const contractCheckMutation = useMutation({
    mutationFn: async () => {
      return apiClient.runContractCheck(endpointId, {
        staging_url_override: stagingOverride || undefined
      });
    },
    onSuccess: (result) => {
      setContractOutput(toPrettyJson(result));
    },
    onError: (error) => {
      setPageError(error instanceof Error ? error.message : "Failed to run contract check");
    }
  });

  const createCommentMutation = useMutation({
    mutationFn: async (payload: {
      body: string;
      requiresReview: boolean;
      lineStart: number;
      lineEnd: number;
      dtoFormat: DtoFormat;
    }) => {
      return apiClient.createComment(endpointId, {
        body: payload.body,
        requires_review: payload.requiresReview,
        target: "dto",
        line_start: payload.lineStart,
        line_end: payload.lineEnd,
        dto_format: payload.dtoFormat
      });
    },
    onSuccess: async () => {
      await invalidateEndpoint();
    },
    onError: (error) => {
      setPageError(error instanceof Error ? error.message : "Failed to create comment");
    }
  });

  const replyMutation = useMutation({
    mutationFn: async (payload: { commentId: string; body: string }) => {
      return apiClient.replyComment(payload.commentId, {
        body: payload.body,
        requires_review: false
      });
    },
    onSuccess: async () => {
      await invalidateEndpoint();
    },
    onError: (error) => {
      setPageError(error instanceof Error ? error.message : "Failed to send reply");
    }
  });

  const resolveMutation = useMutation({
    mutationFn: (commentId: string) => apiClient.resolveComment(commentId),
    onSuccess: async () => {
      await invalidateEndpoint();
    }
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      return apiClient.exportTypeScript(endpointId, exportKind);
    },
    onSuccess: (result) => {
      setTypeOutput(result.output);
    }
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      return apiClient.uploadEndpointImage(endpointId, file);
    },
    onSuccess: async () => {
      await invalidateEndpoint();
    }
  });

  const diffLines = useMemo(() => {
    if (!versions.data || versions.data.length === 0 || !fromVersionId || !toVersionId) {
      return [];
    }

    const fromVersion = versions.data.find((item) => item.id === fromVersionId);
    const toVersion = versions.data.find((item) => item.id === toVersionId);
    if (!fromVersion || !toVersion) {
      return [];
    }

    const toContent = (value: unknown): string => {
      try {
        return serializeDto(value, dtoFormat);
      } catch {
        return toPrettyJson(value);
      }
    };

    return buildUnifiedDiff(toContent(fromVersion.dto_content), toContent(toVersion.dto_content));
  }, [dtoFormat, fromVersionId, toVersionId, versions.data]);

  if (endpoint.isLoading && !endpoint.data) {
    return <p className="text-sm text-muted-foreground">Loading endpoint...</p>;
  }

  if (!endpoint.data) {
    const message = endpoint.error instanceof Error ? endpoint.error.message : "Failed to load endpoint.";
    return <p className="text-sm text-red-600">{message}</p>;
  }

  return (
    <div className="space-y-4">
      <EndpointHeader
        method={endpoint.data.method}
        path={path}
        revision={endpoint.data.revision}
        status={endpoint.data.status}
        hasStaleCompletion={myCompletion.data?.state === "stale"}
        commentsOpen={commentsOpen}
        isSavingPath={updateEndpointPathMutation.isPending}
        isCompleting={completeMutation.isPending}
        onPathChange={setPath}
        onSavePath={async () => {
          setPageError(null);
          try {
            await updateEndpointPathMutation.mutateAsync();
          } catch (error) {
            setPageError(error instanceof Error ? error.message : "Failed to update endpoint path");
          }
        }}
        onMarkCompleted={() => completeMutation.mutate()}
        onToggleComments={() => setCommentsOpen((prev) => !prev)}
      />

      <p className="break-all text-xs text-muted-foreground">Mock URL: {mockUrl || "No mock available"}</p>
      <p className="text-xs text-muted-foreground">Realtime: {presence.connected ? "connected" : "disconnected"}</p>

      {pageError ? <p className="text-sm text-red-600">{pageError}</p> : null}

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "spec" | "tooling")}>
        <TabsList>
          <TabsTrigger value="spec">Spec</TabsTrigger>
          <TabsTrigger value="tooling">Tooling</TabsTrigger>
        </TabsList>

        <TabsContent value="spec">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <EndpointDtoEditor
              dtoFormat={dtoFormat}
              dtoContent={dtoContent}
              createNewVersion={createNewVersion}
              commentsOpen={commentsOpen}
              comments={comments.data ?? []}
              isSavingDto={updateDtoMutation.isPending}
              isCreatingComment={createCommentMutation.isPending}
              isReplying={replyMutation.isPending}
              onDtoFormatChange={(nextFormat) => {
                setDtoEditorError(null);
                try {
                  const nextContent = convertDtoContent(dtoContent, dtoFormat, nextFormat);
                  setDtoFormat(nextFormat);
                  setDtoContent(nextContent);
                } catch {
                  setDtoEditorError(`Cannot convert DTO from ${dtoFormat.toUpperCase()} to ${nextFormat.toUpperCase()}.`);
                }
              }}
              onCreateNewVersionChange={setCreateNewVersion}
              onDtoContentChange={setDtoContent}
              onSaveDto={async () => {
                setDtoEditorError(null);
                await updateDtoMutation.mutateAsync();
              }}
              onFormatJson={() => {
                if (dtoFormat !== "json") {
                  setDtoEditorError("JSON formatter is available only when JSON format is selected.");
                  return;
                }
                try {
                  setDtoContent(formatJsonContent(dtoContent));
                  setDtoEditorError(null);
                } catch {
                  setDtoEditorError("Cannot format DTO: invalid JSON.");
                }
              }}
              onCreateLineComment={async (input) => {
                setPageError(null);
                await createCommentMutation.mutateAsync(input);
              }}
              onReplyComment={async (commentId, body) => {
                setPageError(null);
                await replyMutation.mutateAsync({ commentId, body });
              }}
              onResolveComment={(commentId) => resolveMutation.mutate(commentId)}
              onFocusDto={() => presence.sendPresence("dto")}
              onLocalEdit={(nextLength) => presence.sendEdit("dto", { length: nextLength })}
              editorError={dtoEditorError}
            />

            <EndpointAttachmentsPanel
              attachments={imageAttachments}
              previews={attachmentPreviews}
              isUploading={uploadImageMutation.isPending}
              onUpload={(file) => uploadImageMutation.mutate(file)}
            />
          </div>
        </TabsContent>

        <TabsContent value="tooling">
          <EndpointToolingTab
            mockUrl={mockUrl}
            exportKind={exportKind}
            onExportKindChange={setExportKind}
            onExport={() => exportMutation.mutate()}
            isExporting={exportMutation.isPending}
            typeOutput={typeOutput}
            onTypeOutputChange={setTypeOutput}
            stagingOverride={stagingOverride}
            onStagingOverrideChange={setStagingOverride}
            onRunContractCheck={() => contractCheckMutation.mutate()}
            onValidateAndComplete={() => completeMutation.mutate()}
            isRunningContractCheck={contractCheckMutation.isPending}
            isValidatingCompletion={completeMutation.isPending}
            contractOutput={contractOutput}
            versions={versions.data ?? []}
            versionsError={versions.error instanceof Error ? versions.error.message : null}
            fromVersionId={fromVersionId}
            toVersionId={toVersionId}
            onFromVersionChange={setFromVersionId}
            onToVersionChange={setToVersionId}
            diffLines={diffLines}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
