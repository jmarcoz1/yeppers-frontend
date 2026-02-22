import { FormEvent, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SwaggerEndpointDetail } from "@/features/microservices/components/swagger-endpoint-detail";
import { SwaggerEndpointRow } from "@/features/microservices/components/swagger-endpoint-row";
import { SwaggerTagGroup } from "@/features/microservices/components/swagger-tag-group";
import { groupEndpointsByTag } from "@/features/microservices/group-endpoints";
import { apiClient } from "@/lib/api/client";
import { queryKeys, useMicroservice, useMicroserviceEndpoints, useProjectMembers } from "@/lib/api/queries";
import type { OpenApiImportResult } from "@/lib/api/types";

export function MicroservicePage(): JSX.Element {
  const params = useParams<{ microserviceId: string }>();
  const microserviceId = params.microserviceId;
  const queryClient = useQueryClient();

  const microservice = useMicroservice(microserviceId ?? "");
  const endpoints = useMicroserviceEndpoints(microserviceId ?? "");
  const members = useProjectMembers(microservice.data?.project_id ?? "");

  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [openApiDocument, setOpenApiDocument] = useState("");
  const [importResult, setImportResult] = useState<OpenApiImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedEndpointId, setExpandedEndpointId] = useState<string | null>(null);

  const canRender = useMemo(() => Boolean(microserviceId), [microserviceId]);

  const groupedEndpoints = useMemo(
    () => groupEndpointsByTag(endpoints.data ?? [], microservice.data?.tag_descriptions ?? null),
    [endpoints.data, microservice.data?.tag_descriptions]
  );

  const toggleGroup = (group: string): void => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const toggleEndpoint = (endpointId: string): void => {
    setExpandedEndpointId((prev) => (prev === endpointId ? null : endpointId));
  };

  const createEndpoint = useMutation({
    mutationFn: async () => {
      if (!microserviceId) {
        throw new Error("Missing microservice id");
      }
      return apiClient.createEndpoint(microserviceId, {
        method,
        path,
        assignee_id: assigneeId || null
      });
    },
    onSuccess: async () => {
      setPath("");
      setAssigneeId("");
      if (microserviceId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.endpoints(microserviceId) });
      }
    }
  });

  const importOpenApi = useMutation({
    mutationFn: async () => {
      if (!microserviceId) {
        throw new Error("Missing microservice id");
      }
      return apiClient.importOpenApi(microserviceId, {
        document: openApiDocument
      });
    },
    onSuccess: async (result) => {
      setImportError(null);
      setImportResult(result);
      if (microserviceId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.endpoints(microserviceId) });
        await queryClient.invalidateQueries({ queryKey: queryKeys.microservice(microserviceId) });
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.workItems });
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
    onError: (error) => {
      setImportError(error instanceof Error ? error.message : "Failed to import OpenAPI document");
    }
  });

  if (!canRender) {
    return <p className="text-sm text-red-600">Missing microservice id.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{microservice.data?.name ?? "Microservice"}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{microservice.data?.description ?? "No description"}</p>
          <p className="mt-2 text-xs text-muted-foreground">Staging URL: {microservice.data?.staging_base_url ?? "Not set"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import OpenAPI / Swagger</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form
            className="space-y-3"
            onSubmit={async (event: FormEvent) => {
              event.preventDefault();
              setImportError(null);
              setImportResult(null);
              await importOpenApi.mutateAsync();
            }}
          >
            <Textarea
              className="min-h-[220px] font-mono text-xs"
              value={openApiDocument}
              onChange={(event) => setOpenApiDocument(event.target.value)}
              placeholder="Paste OpenAPI 3.x or Swagger 2.0 YAML/JSON"
              required
            />
            <Button type="submit" disabled={importOpenApi.isPending || !openApiDocument.trim()}>
              {importOpenApi.isPending ? "Importing..." : "Import and mark completed"}
            </Button>
          </form>

          {importError ? <p className="text-sm text-red-600">{importError}</p> : null}

          {importResult ? (
            <div className="rounded-md border border-border bg-muted/25 p-3 text-sm">
              <p className="font-semibold">Import summary</p>
              <p>
                Created: <strong>{importResult.created_count}</strong> | Updated: <strong>{importResult.updated_count}</strong> | Unchanged:{" "}
                <strong>{importResult.unchanged_count}</strong>
              </p>
              {importResult.warnings.length > 0 ? (
                <div className="mt-2 space-y-1">
                  <p className="text-xs font-semibold text-amber-700">Warnings</p>
                  {importResult.warnings.map((warning, index) => (
                    <p key={`${warning}-${index}`} className="text-xs text-amber-700">
                      {warning}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create endpoint</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-3 md:grid-cols-[120px_1fr_1fr_auto]"
            onSubmit={async (event: FormEvent) => {
              event.preventDefault();
              await createEndpoint.mutateAsync();
            }}
          >
            <Input value={method} onChange={(event) => setMethod(event.target.value.toUpperCase())} placeholder="GET" required />
            <Input value={path} onChange={(event) => setPath(event.target.value)} placeholder="/api/v1/users" required />
            <select
              className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">Unassigned</option>
              {(members.data ?? []).map((member) => (
                <option key={member.id} value={member.user_id}>
                  {member.user_id} ({member.role})
                </option>
              ))}
            </select>
            <Button disabled={createEndpoint.isPending} type="submit">
              {createEndpoint.isPending ? "Creating..." : "Add"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        {groupedEndpoints.map((group) => (
          <SwaggerTagGroup
            key={group.group}
            tag={group.group}
            tagDescription={group.groupDescription}
            endpointCount={group.endpoints.length}
            isCollapsed={collapsedGroups[group.group] ?? false}
            onToggle={() => toggleGroup(group.group)}
          >
            {group.endpoints.map((endpoint) => (
              <div key={endpoint.id}>
                <SwaggerEndpointRow
                  endpoint={endpoint}
                  isExpanded={expandedEndpointId === endpoint.id}
                  onToggle={() => toggleEndpoint(endpoint.id)}
                />
                {expandedEndpointId === endpoint.id ? (
                  <SwaggerEndpointDetail endpointId={endpoint.id} method={endpoint.method} />
                ) : null}
              </div>
            ))}
          </SwaggerTagGroup>
        ))}

        {!endpoints.isLoading && (endpoints.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No endpoints yet.</p>
        ) : null}
      </div>
    </div>
  );
}
