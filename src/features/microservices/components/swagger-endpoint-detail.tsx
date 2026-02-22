import { EndpointDetailContent } from "@/features/endpoints/components/endpoint-detail-content";
import { getMethodColors } from "@/features/microservices/swagger-theme";

interface SwaggerEndpointDetailProps {
  endpointId: string;
  method: string;
}

export function SwaggerEndpointDetail({ endpointId, method }: SwaggerEndpointDetailProps): JSX.Element {
  const colors = getMethodColors(method);

  return (
    <div
      className="rounded-b px-4 py-4"
      style={{
        backgroundColor: colors.bgFaded,
        borderLeft: `4px solid ${colors.bg}`,
        borderRight: `1px solid ${colors.border}`,
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      <EndpointDetailContent endpointId={endpointId} />
    </div>
  );
}
