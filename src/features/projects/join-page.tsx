import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-context";
import { apiClient } from "@/lib/api/client";

export function JoinPage(): JSX.Element {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const consumeInvite = useMutation({
    mutationFn: async () => {
      if (!token) {
        throw new Error("Missing invite token");
      }
      return apiClient.consumeInvite(token);
    },
    onSuccess: (membership) => {
      navigate(`/projects/${membership.project_id}`);
    }
  });

  return (
    <div className="mx-auto max-w-xl py-12">
      <Card>
        <CardHeader>
          <CardTitle>Join project</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Invite token: {token ?? "-"}</p>
          {!isAuthenticated ? (
            <div className="rounded-md border border-border bg-muted p-3 text-sm">
              You need to sign in before consuming this invite.
              <div className="mt-2">
                <Link className="underline" to="/login">
                  Go to login
                </Link>
              </div>
            </div>
          ) : (
            <Button onClick={() => consumeInvite.mutate()} disabled={consumeInvite.isPending}>
              {consumeInvite.isPending ? "Joining..." : "Join project"}
            </Button>
          )}
          {consumeInvite.error ? (
            <p className="text-sm text-red-600">{consumeInvite.error instanceof Error ? consumeInvite.error.message : "Failed to join"}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
