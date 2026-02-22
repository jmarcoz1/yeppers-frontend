import { diffLines } from "diff";

export interface UnifiedDiffLine {
  kind: "context" | "add" | "remove";
  value: string;
  leftNumber: number | null;
  rightNumber: number | null;
}

function splitChunkLines(chunk: string): string[] {
  const lines = chunk.split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
}

export function buildUnifiedDiff(before: string, after: string): UnifiedDiffLine[] {
  const changes = diffLines(before, after);
  const result: UnifiedDiffLine[] = [];

  let leftNumber = 1;
  let rightNumber = 1;

  for (const change of changes) {
    const lines = splitChunkLines(change.value);
    for (const line of lines) {
      if (change.added) {
        result.push({
          kind: "add",
          value: line,
          leftNumber: null,
          rightNumber
        });
        rightNumber += 1;
        continue;
      }

      if (change.removed) {
        result.push({
          kind: "remove",
          value: line,
          leftNumber,
          rightNumber: null
        });
        leftNumber += 1;
        continue;
      }

      result.push({
        kind: "context",
        value: line,
        leftNumber,
        rightNumber
      });
      leftNumber += 1;
      rightNumber += 1;
    }
  }

  return result;
}
