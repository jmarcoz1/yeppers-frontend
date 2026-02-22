import { FormEvent, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api/client";
import { queryKeys, useProject, useProjectMembers, useProjectMicroservices } from "@/lib/api/queries";

export function ProjectPage(): JSX.Element {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const queryClient = useQueryClient();

  const project = useProject(projectId ?? "");
  const members = useProjectMembers(projectId ?? "");
  const microservices = useProjectMicroservices(projectId ?? "");

  const [microserviceName, setMicroserviceName] = useState("");
  const [microserviceDescription, setMicroserviceDescription] = useState("");
  const [microserviceStaging, setMicroserviceStaging] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [inviteOutput, setInviteOutput] = useState<{ code: string; link: string } | null>(null);

  const canRender = useMemo(() => Boolean(projectId), [projectId]);

  const createMicroservice = useMutation({
    mutationFn: async () => {
      if (!projectId) {
        throw new Error("Project id is required");
      }
      return apiClient.createMicroservice(projectId, {
        name: microserviceName,
        description: microserviceDescription || undefined,
        staging_base_url: microserviceStaging || undefined
      });
    },
    onSuccess: async () => {
      setMicroserviceName("");
      setMicroserviceDescription("");
      setMicroserviceStaging("");
      if (projectId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.microservices(projectId) });
      }
    }
  });

  const createInvite = useMutation({
    mutationFn: async () => {
      if (!projectId) {
        throw new Error("Project id is required");
      }
      return apiClient.createInvite(projectId, inviteRole);
    },
    onSuccess: (invite) => {
      setInviteOutput({ code: invite.code, link: invite.join_link });
    }
  });

  if (!canRender) {
    return <p className="text-sm text-red-600">Missing project id.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{project.data?.name ?? "Project"}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{project.data?.description ?? "No description"}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Microservices</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(microservices.data ?? []).map((service) => (
              <Link
                key={service.id}
                to={`/microservices/${service.id}`}
                className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/40"
              >
                <div>
                  <p className="font-semibold">{service.name}</p>
                  <p className="text-sm text-muted-foreground">{service.description ?? "No description"}</p>
                </div>
                <Badge variant="neutral">Open</Badge>
              </Link>
            ))}
            <form
              className="space-y-2 rounded-md border border-border p-3"
              onSubmit={async (event: FormEvent) => {
                event.preventDefault();
                await createMicroservice.mutateAsync();
              }}
            >
              <Input
                placeholder="Microservice name"
                value={microserviceName}
                onChange={(event) => setMicroserviceName(event.target.value)}
                required
              />
              <Input
                placeholder="Staging base URL (optional)"
                value={microserviceStaging}
                onChange={(event) => setMicroserviceStaging(event.target.value)}
              />
              <Textarea
                placeholder="Description"
                value={microserviceDescription}
                onChange={(event) => setMicroserviceDescription(event.target.value)}
              />
              <Button disabled={createMicroservice.isPending} type="submit">
                {createMicroservice.isPending ? "Creating..." : "Create microservice"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Members and invites</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(members.data ?? []).map((member) => (
              <div key={member.id} className="flex items-center justify-between rounded-md border border-border p-2">
                <span className="text-sm">{member.user_id}</span>
                <Badge variant="neutral">{member.role}</Badge>
              </div>
            ))}

            <div className="rounded-md border border-border p-3">
              <label className="mb-2 block text-sm text-muted-foreground">Invite role</label>
              <div className="mb-2 flex gap-2">
                <Button type="button" variant={inviteRole === "member" ? "default" : "outline"} size="sm" onClick={() => setInviteRole("member")}>
                  Member
                </Button>
                <Button type="button" variant={inviteRole === "admin" ? "default" : "outline"} size="sm" onClick={() => setInviteRole("admin")}>
                  Admin
                </Button>
              </div>
              <Button onClick={() => createInvite.mutate()} disabled={createInvite.isPending}>
                {createInvite.isPending ? "Generating..." : "Create 10-minute invite"}
              </Button>
              {inviteOutput ? (
                <div className="mt-3 space-y-2 rounded-md bg-muted p-2 text-sm">
                  <p>
                    <strong>Code:</strong> {inviteOutput.code}
                  </p>
                  <p className="break-all">
                    <strong>Link:</strong> {inviteOutput.link}
                  </p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
