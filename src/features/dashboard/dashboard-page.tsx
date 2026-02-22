import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api/client";
import { queryKeys, useMarkNotificationRead, useNotifications, useProjects, useWorkItems } from "@/lib/api/queries";

export function DashboardPage(): JSX.Element {
  const queryClient = useQueryClient();
  const projects = useProjects();
  const notifications = useNotifications();
  const workItems = useWorkItems();
  const markRead = useMarkNotificationRead();

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const createProject = useMutation({
    mutationFn: () => apiClient.createProject({ name: projectName, description: projectDescription }),
    onSuccess: async () => {
      setProjectName("");
      setProjectDescription("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    }
  });

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);

    if (!projectName.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      await createProject.mutateAsync();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Failed to create project");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Create project</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={handleCreateProject}>
              <Input
                placeholder="Project name"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
              />
              <Textarea
                placeholder="Optional description"
                value={projectDescription}
                onChange={(event) => setProjectDescription(event.target.value)}
              />
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              <Button disabled={createProject.isPending} type="submit">
                {createProject.isPending ? "Creating..." : "Create project"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(projects.data ?? []).map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="flex items-center justify-between rounded-lg border border-border p-3 transition hover:bg-muted/40"
              >
                <div>
                  <p className="font-semibold">{project.name}</p>
                  {project.description ? <p className="text-sm text-muted-foreground">{project.description}</p> : null}
                </div>
                <Badge variant="neutral">Open</Badge>
              </Link>
            ))}
            {!projects.isLoading && (projects.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No projects yet.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Work items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(workItems.data ?? []).map((item) => (
              <Link
                key={item.endpoint_id}
                to={`/endpoints/${item.endpoint_id}`}
                className="block rounded-md border border-border p-3 hover:bg-muted/40"
              >
                <p className="font-medium">
                  {item.method} {item.path}
                </p>
                <p className="text-sm text-muted-foreground">Reason: {item.reason}</p>
              </Link>
            ))}
            {!workItems.isLoading && (workItems.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No assigned work.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(notifications.data ?? []).map((notification) => (
              <div key={notification.id} className="rounded-md border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{notification.title}</p>
                    <p className="text-sm text-muted-foreground">{notification.body}</p>
                  </div>
                  {!notification.read_at ? (
                    <Button size="sm" variant="outline" onClick={() => markRead.mutate(notification.id)}>
                      Mark read
                    </Button>
                  ) : (
                    <Badge variant="neutral">Read</Badge>
                  )}
                </div>
              </div>
            ))}
            <Separator />
            <p className="text-xs text-muted-foreground">In-app notifications are the only channel in v1.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
