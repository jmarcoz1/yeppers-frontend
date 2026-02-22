import { useParams } from "react-router-dom";

import { EndpointDetailContent } from "@/features/endpoints/components/endpoint-detail-content";

export function EndpointPage(): JSX.Element {
  const params = useParams<{ endpointId: string }>();
  const endpointId = params.endpointId;

  if (!endpointId) {
    return <p className="text-sm text-red-600">Missing endpoint id.</p>;
  }

  return <EndpointDetailContent endpointId={endpointId} />;
}
