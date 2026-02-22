import { ChevronDown, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SwaggerMethodBadge } from "@/features/microservices/components/swagger-method-badge";
import { getMethodColors } from "@/features/microservices/swagger-theme";
import type { Endpoint, EndpointStatus } from "@/lib/api/types";

interface SwaggerEndpointRowProps {
  endpoint: Endpoint;
  isExpanded: boolean;
  onToggle: () => void;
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

export function SwaggerEndpointRow({ endpoint, isExpanded, onToggle }: SwaggerEndpointRowProps): JSX.Element {
  const colors = getMethodColors(endpoint.method);

  return (
    <button
      type="button"
      className="flex w-full items-center gap-3 rounded px-4 py-2 text-left transition-colors"
      style={{
        backgroundColor: isExpanded ? colors.bgFaded : "transparent",
        borderLeft: `4px solid ${colors.bg}`,
        borderTop: `1px solid ${colors.border}`,
        borderRight: `1px solid ${colors.border}`,
        borderBottom: `1px solid ${colors.border}`,
      }}
      onClick={onToggle}
    >
      <SwaggerMethodBadge method={endpoint.method} />

      <span className="min-w-0 shrink font-mono text-sm font-semibold text-gray-800">{endpoint.path}</span>

      {endpoint.summary ? (
        <span className="hidden truncate text-sm text-gray-500 md:inline">{endpoint.summary}</span>
      ) : null}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Badge variant={statusVariant(endpoint.status)}>{endpoint.status}</Badge>
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-gray-400" />
        )}
      </div>
    </button>
  );
}
