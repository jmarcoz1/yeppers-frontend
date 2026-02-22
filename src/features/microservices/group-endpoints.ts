import type { Endpoint } from "@/lib/api/types";

export interface EndpointGroup {
  group: string;
  groupDescription: string | null;
  endpoints: Endpoint[];
}

export function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) {
    return "/";
  }

  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (withLeadingSlash.length === 1) {
    return withLeadingSlash;
  }

  return withLeadingSlash.replace(/\/+$/, "") || "/";
}

export function firstPathGroup(path: string): string {
  const normalized = normalizePath(path);
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0) {
    return "/";
  }
  return `/${segments[0]}`;
}

const METHOD_ORDER: Record<string, number> = {
  GET: 0,
  POST: 1,
  PUT: 2,
  PATCH: 3,
  DELETE: 4,
  OPTIONS: 5,
  HEAD: 6,
  TRACE: 7,
};

function methodOrder(method: string): number {
  return METHOD_ORDER[method.toUpperCase()] ?? 99;
}

function sortEndpoints(items: Endpoint[]): Endpoint[] {
  return [...items].sort((left, right) => {
    const leftPath = normalizePath(left.path);
    const rightPath = normalizePath(right.path);
    if (leftPath !== rightPath) {
      return leftPath.localeCompare(rightPath);
    }
    return methodOrder(left.method) - methodOrder(right.method);
  });
}

export function groupEndpointsByFirstPath(endpoints: Endpoint[]): EndpointGroup[] {
  const buckets = new Map<string, Endpoint[]>();

  for (const endpoint of endpoints) {
    const group = firstPathGroup(endpoint.path);
    const current = buckets.get(group) ?? [];
    current.push(endpoint);
    buckets.set(group, current);
  }

  const groups = Array.from(buckets.entries()).map(([group, items]) => ({
    group,
    groupDescription: null,
    endpoints: sortEndpoints(items),
  }));

  return groups.sort((left, right) => {
    if (left.group === "/") {
      return -1;
    }
    if (right.group === "/") {
      return 1;
    }
    return left.group.localeCompare(right.group);
  });
}

export function groupEndpointsByTag(
  endpoints: Endpoint[],
  tagDescriptions: Record<string, string> | null
): EndpointGroup[] {
  const hasAnyTags = endpoints.some((ep) => ep.tags !== null && ep.tags.length > 0);

  if (!hasAnyTags) {
    return groupEndpointsByFirstPath(endpoints);
  }

  const buckets = new Map<string, Endpoint[]>();

  for (const endpoint of endpoints) {
    const tags = endpoint.tags && endpoint.tags.length > 0 ? endpoint.tags : ["default"];

    for (const tag of tags) {
      const current = buckets.get(tag) ?? [];
      current.push(endpoint);
      buckets.set(tag, current);
    }
  }

  const groups = Array.from(buckets.entries()).map(([tag, items]) => ({
    group: tag,
    groupDescription: tagDescriptions?.[tag] ?? null,
    endpoints: sortEndpoints(items),
  }));

  return groups.sort((left, right) => {
    if (left.group === "default") {
      return 1;
    }
    if (right.group === "default") {
      return -1;
    }
    return left.group.localeCompare(right.group);
  });
}
