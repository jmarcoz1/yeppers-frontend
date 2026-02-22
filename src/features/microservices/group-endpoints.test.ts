import { describe, expect, it } from "vitest";

import type { Endpoint } from "@/lib/api/types";
import {
  firstPathGroup,
  groupEndpointsByFirstPath,
  groupEndpointsByTag,
  normalizePath
} from "@/features/microservices/group-endpoints";

function makeEndpoint(
  path: string,
  method: string = "GET",
  overrides: Partial<Endpoint> = {}
): Endpoint {
  return {
    id: `${method}-${path}`,
    microservice_id: "microservice-1",
    created_by_id: "user-1",
    assignee_id: null,
    method,
    path,
    status: "pending",
    current_version_id: null,
    revision: 1,
    mock_token: "mock-token",
    current_dto: null,
    current_schema: null,
    tags: null,
    summary: null,
    description: null,
    operation_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides
  };
}

describe("normalizePath", () => {
  it("normalizes blank and trailing slash values", () => {
    expect(normalizePath("  ")).toBe("/");
    expect(normalizePath("users/")).toBe("/users");
    expect(normalizePath("/users/")).toBe("/users");
  });
});

describe("firstPathGroup", () => {
  it("returns root for root paths and first segment for nested paths", () => {
    expect(firstPathGroup("/")).toBe("/");
    expect(firstPathGroup("/users/{id}")).toBe("/users");
    expect(firstPathGroup("orders/{id}/items")).toBe("/orders");
  });
});

describe("groupEndpointsByFirstPath", () => {
  it("groups and sorts endpoints deterministically", () => {
    const grouped = groupEndpointsByFirstPath([
      makeEndpoint("/orders/{id}", "GET"),
      makeEndpoint("/users", "POST"),
      makeEndpoint("/", "GET"),
      makeEndpoint("/users/{id}", "GET")
    ]);

    expect(grouped.map((item) => item.group)).toEqual(["/", "/orders", "/users"]);
    expect(grouped[2]?.endpoints.map((item) => `${item.method} ${normalizePath(item.path)}`)).toEqual([
      "POST /users",
      "GET /users/{id}"
    ]);
  });

  it("sets groupDescription to null for path-based groups", () => {
    const grouped = groupEndpointsByFirstPath([makeEndpoint("/users", "GET")]);
    expect(grouped[0]?.groupDescription).toBeNull();
  });
});

describe("groupEndpointsByTag", () => {
  it("falls back to path grouping when no endpoints have tags", () => {
    const endpoints = [
      makeEndpoint("/users", "GET"),
      makeEndpoint("/orders", "POST")
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    expect(grouped.map((g) => g.group)).toEqual(["/orders", "/users"]);
  });

  it("groups endpoints by their tags", () => {
    const endpoints = [
      makeEndpoint("/users", "GET", { tags: ["Users"] }),
      makeEndpoint("/users/{id}", "GET", { tags: ["Users"] }),
      makeEndpoint("/orders", "POST", { tags: ["Orders"] })
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    expect(grouped.map((g) => g.group)).toEqual(["Orders", "Users"]);
    expect(grouped[0]?.endpoints).toHaveLength(1);
    expect(grouped[1]?.endpoints).toHaveLength(2);
  });

  it("places untagged endpoints in the default group at the end", () => {
    const endpoints = [
      makeEndpoint("/users", "GET", { tags: ["Users"] }),
      makeEndpoint("/health", "GET", { tags: null })
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    expect(grouped.map((g) => g.group)).toEqual(["Users", "default"]);
    expect(grouped[1]?.endpoints).toHaveLength(1);
    expect(grouped[1]?.endpoints[0]?.path).toBe("/health");
  });

  it("places endpoints with empty tags array in the default group", () => {
    const endpoints = [
      makeEndpoint("/users", "GET", { tags: ["Users"] }),
      makeEndpoint("/health", "GET", { tags: [] })
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    expect(grouped.map((g) => g.group)).toEqual(["Users", "default"]);
  });

  it("duplicates multi-tag endpoints into each tag group", () => {
    const endpoints = [
      makeEndpoint("/users/{id}/orders", "GET", { tags: ["Users", "Orders"] })
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    expect(grouped.map((g) => g.group)).toEqual(["Orders", "Users"]);
    expect(grouped[0]?.endpoints).toHaveLength(1);
    expect(grouped[1]?.endpoints).toHaveLength(1);
    expect(grouped[0]?.endpoints[0]?.id).toBe(grouped[1]?.endpoints[0]?.id);
  });

  it("includes tag descriptions from the tagDescriptions map", () => {
    const endpoints = [
      makeEndpoint("/users", "GET", { tags: ["Users"] }),
      makeEndpoint("/orders", "POST", { tags: ["Orders"] })
    ];

    const grouped = groupEndpointsByTag(endpoints, {
      Users: "User management endpoints",
      Orders: "Order processing endpoints"
    });

    const usersGroup = grouped.find((g) => g.group === "Users");
    const ordersGroup = grouped.find((g) => g.group === "Orders");

    expect(usersGroup?.groupDescription).toBe("User management endpoints");
    expect(ordersGroup?.groupDescription).toBe("Order processing endpoints");
  });

  it("returns null groupDescription for tags not in the descriptions map", () => {
    const endpoints = [
      makeEndpoint("/users", "GET", { tags: ["Users"] })
    ];

    const grouped = groupEndpointsByTag(endpoints, { Other: "Not relevant" });

    expect(grouped[0]?.groupDescription).toBeNull();
  });

  it("sorts endpoints within each group by path then method order", () => {
    const endpoints = [
      makeEndpoint("/users/{id}", "DELETE", { tags: ["Users"] }),
      makeEndpoint("/users", "POST", { tags: ["Users"] }),
      makeEndpoint("/users", "GET", { tags: ["Users"] }),
      makeEndpoint("/users/{id}", "GET", { tags: ["Users"] })
    ];

    const grouped = groupEndpointsByTag(endpoints, null);

    const paths = grouped[0]?.endpoints.map((ep) => `${ep.method} ${ep.path}`);
    expect(paths).toEqual([
      "GET /users",
      "POST /users",
      "GET /users/{id}",
      "DELETE /users/{id}"
    ]);
  });
});
