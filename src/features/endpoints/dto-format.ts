import YAML from "yaml";

import type { DtoFormat } from "@/lib/api/types";

export function toPrettyJson(value: unknown): string {
  const serialized = JSON.stringify(value, null, 2);
  if (typeof serialized === "string") {
    return serialized;
  }
  return String(value);
}

export function parseDtoContent(content: string, format: DtoFormat): unknown {
  if (format === "json") {
    return JSON.parse(content);
  }

  const parsed = YAML.parse(content);
  return parsed;
}

export function serializeDto(value: unknown, format: DtoFormat): string {
  if (format === "json") {
    return JSON.stringify(value, null, 2);
  }

  return YAML.stringify(value, {
    indent: 2,
    keepUndefined: false
  }).trimEnd();
}

export function formatJsonContent(content: string): string {
  const parsed = JSON.parse(content);
  return JSON.stringify(parsed, null, 2);
}

export function convertDtoContent(content: string, from: DtoFormat, to: DtoFormat): string {
  if (from === to) {
    return content;
  }
  const parsed = parseDtoContent(content, from);
  return serializeDto(parsed, to);
}
