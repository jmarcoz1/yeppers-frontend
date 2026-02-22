import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { EndpointStatus } from "@/lib/api/types";

interface EndpointHeaderProps {
  method: string;
  path: string;
  revision: number;
  status: EndpointStatus;
  hasStaleCompletion: boolean;
  isSavingPath: boolean;
  isCompleting: boolean;
  commentsOpen: boolean;
  onPathChange: (nextValue: string) => void;
  onSavePath: () => Promise<void>;
  onMarkCompleted: () => void;
  onToggleComments: () => void;
}

function statusVariant(status: EndpointStatus): "success" | "warning" | "neutral" {
  if (status === "completed") {
    return "success";
  }
  if (status === "in_progress") {
    return "warning";
  }
  return "neutral";
}

export function EndpointHeader({
  method,
  path,
  revision,
  status,
  hasStaleCompletion,
  isSavingPath,
  isCompleting,
  commentsOpen,
  onPathChange,
  onSavePath,
  onMarkCompleted,
  onToggleComments
}: EndpointHeaderProps): JSX.Element {
  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-border bg-muted px-2 py-1 font-mono text-sm font-semibold">{method}</span>
            <span className="text-xs text-muted-foreground">Revision {revision}</span>
            {hasStaleCompletion ? <Badge variant="neutral">Needs revisit</Badge> : null}
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={statusVariant(status)}>{status}</Badge>
            <Button type="button" size="sm" onClick={onMarkCompleted} disabled={isCompleting}>
              {isCompleting ? "Validating..." : "Mark completed"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onToggleComments}>
              {commentsOpen ? "Fold comments" : "Unfold comments"}
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Input value={path} onChange={(event) => onPathChange(event.target.value)} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSavingPath}
            onClick={() => {
              void onSavePath();
            }}
          >
            {isSavingPath ? "Saving..." : "Save path"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
