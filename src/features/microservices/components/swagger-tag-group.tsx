import { ChevronDown, ChevronRight } from "lucide-react";

interface SwaggerTagGroupProps {
  tag: string;
  tagDescription: string | null;
  endpointCount: number;
  isCollapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function SwaggerTagGroup({
  tag,
  tagDescription,
  endpointCount,
  isCollapsed,
  onToggle,
  children,
}: SwaggerTagGroupProps): JSX.Element {
  return (
    <div className="mb-4">
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-t border border-gray-200 bg-gray-50 px-5 py-3 text-left hover:bg-gray-100"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-bold text-gray-800">{tag}</h3>
          {tagDescription ? <span className="text-sm text-gray-500">{tagDescription}</span> : null}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{endpointCount}</span>
          {isCollapsed ? (
            <ChevronRight className="h-5 w-5 text-gray-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-400" />
          )}
        </div>
      </button>
      {!isCollapsed ? <div className="space-y-1 border-x border-b border-gray-200 bg-white p-2">{children}</div> : null}
    </div>
  );
}
