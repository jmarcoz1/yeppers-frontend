import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { EndpointVersion } from "@/lib/api/types";

import type { UnifiedDiffLine } from "@/features/endpoints/dto-diff";

interface EndpointToolingTabProps {
  mockUrl: string;
  exportKind: "interface" | "zod" | "both";
  onExportKindChange: (value: "interface" | "zod" | "both") => void;
  onExport: () => void;
  isExporting: boolean;
  typeOutput: string;
  onTypeOutputChange: (value: string) => void;
  stagingOverride: string;
  onStagingOverrideChange: (value: string) => void;
  onRunContractCheck: () => void;
  onValidateAndComplete: () => void;
  isRunningContractCheck: boolean;
  isValidatingCompletion: boolean;
  contractOutput: string;
  versions: EndpointVersion[];
  versionsError: string | null;
  fromVersionId: string;
  toVersionId: string;
  onFromVersionChange: (value: string) => void;
  onToVersionChange: (value: string) => void;
  diffLines: UnifiedDiffLine[];
}

function diffLineClass(kind: UnifiedDiffLine["kind"]): string {
  if (kind === "add") {
    return "bg-emerald-50 text-emerald-800";
  }
  if (kind === "remove") {
    return "bg-red-50 text-red-800";
  }
  return "text-muted-foreground";
}

export function EndpointToolingTab({
  mockUrl,
  exportKind,
  onExportKindChange,
  onExport,
  isExporting,
  typeOutput,
  onTypeOutputChange,
  stagingOverride,
  onStagingOverrideChange,
  onRunContractCheck,
  onValidateAndComplete,
  isRunningContractCheck,
  isValidatingCompletion,
  contractOutput,
  versions,
  versionsError,
  fromVersionId,
  toVersionId,
  onFromVersionChange,
  onToVersionChange,
  diffLines
}: EndpointToolingTabProps): JSX.Element {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Zod / interface export</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-border p-3">
            <p className="text-sm text-muted-foreground">Mock URL</p>
            <p className="break-all font-mono text-xs">{mockUrl || "No mock available"}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              value={exportKind}
              onChange={(event) => onExportKindChange(event.target.value as "interface" | "zod" | "both")}
            >
              <option value="both">Interface + Zod</option>
              <option value="interface">Interface only</option>
              <option value="zod">Zod only</option>
            </select>
            <Button type="button" onClick={onExport} disabled={isExporting}>
              {isExporting ? "Exporting..." : "Export TypeScript"}
            </Button>
          </div>

          <Textarea
            value={typeOutput}
            onChange={(event) => onTypeOutputChange(event.target.value)}
            className="min-h-[220px] font-mono text-xs"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Truth Serum contract check</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={stagingOverride}
            onChange={(event) => onStagingOverrideChange(event.target.value)}
            placeholder="Optional staging base URL override"
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onRunContractCheck} disabled={isRunningContractCheck}>
              {isRunningContractCheck ? "Running..." : "Run check"}
            </Button>
            <Button type="button" onClick={onValidateAndComplete} disabled={isValidatingCompletion}>
              {isValidatingCompletion ? "Validating..." : "Validate and complete"}
            </Button>
          </div>

          {contractOutput ? (
            <div
              className={`rounded-md border p-3 text-sm ${
                contractOutput.includes("mismatch") ? "border-red-400 bg-red-50 text-red-700" : "border-border bg-muted"
              }`}
            >
              <p className="mb-2 font-medium">
                {contractOutput.includes("mismatch") ? (
                  <>
                    <AlertTriangle className="mr-1 inline h-4 w-4" /> Contract mismatch
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-1 inline h-4 w-4" /> Contract result
                  </>
                )}
              </p>
              <pre className="overflow-auto whitespace-pre-wrap font-mono text-xs">{contractOutput}</pre>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Version control diff</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {versionsError ? <p className="text-sm text-red-600">{versionsError}</p> : null}

          <div className="grid gap-2 md:grid-cols-2">
            <select
              className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              value={fromVersionId}
              onChange={(event) => onFromVersionChange(event.target.value)}
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  From v{version.version_number}
                </option>
              ))}
            </select>

            <select
              className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              value={toVersionId}
              onChange={(event) => onToVersionChange(event.target.value)}
            >
              {versions.map((version) => (
                <option key={version.id} value={version.id}>
                  To v{version.version_number}
                </option>
              ))}
            </select>
          </div>

          {diffLines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No diff available for selected versions.</p>
          ) : (
            <div className="max-h-[360px] overflow-auto rounded-md border border-border font-mono text-xs">
              {diffLines.map((line, index) => (
                <div key={`${line.kind}-${index}`} className={`grid grid-cols-[56px_56px_1fr] gap-2 px-2 py-0.5 ${diffLineClass(line.kind)}`}>
                  <span className="text-right opacity-60">{line.leftNumber ?? ""}</span>
                  <span className="text-right opacity-60">{line.rightNumber ?? ""}</span>
                  <span className="whitespace-pre-wrap break-words">{line.value}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
