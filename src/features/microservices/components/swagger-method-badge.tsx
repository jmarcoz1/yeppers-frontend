import { getMethodColors } from "@/features/microservices/swagger-theme";

interface SwaggerMethodBadgeProps {
  method: string;
}

export function SwaggerMethodBadge({ method }: SwaggerMethodBadgeProps): JSX.Element {
  const colors = getMethodColors(method);

  return (
    <span
      className="inline-flex min-w-[80px] items-center justify-center rounded px-3 py-1 text-sm font-bold uppercase"
      style={{ backgroundColor: colors.bg, color: colors.text }}
    >
      {method.toUpperCase()}
    </span>
  );
}
