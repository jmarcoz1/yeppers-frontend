import { describe, expect, it } from "vitest";

import { buildUnifiedDiff } from "@/features/endpoints/dto-diff";
import { convertDtoContent, formatJsonContent, parseDtoContent, serializeDto } from "@/features/endpoints/dto-format";

describe("dto format helpers", () => {
  it("converts JSON content to YAML and back", () => {
    const json = '{"userId": 10, "name": "Alice"}';
    const yaml = convertDtoContent(json, "json", "yaml");

    expect(yaml).toContain("userId: 10");

    const backToJson = convertDtoContent(yaml, "yaml", "json");
    expect(parseDtoContent(backToJson, "json")).toEqual({ userId: 10, name: "Alice" });
  });

  it("formats JSON content with indentation", () => {
    expect(formatJsonContent('{"a":1}')).toBe('{\n  "a": 1\n}');
  });

  it("serializes object values to yaml", () => {
    const yaml = serializeDto({ enabled: true, tags: ["a"] }, "yaml");
    expect(yaml).toContain("enabled: true");
    expect(yaml).toContain("- a");
  });
});

describe("buildUnifiedDiff", () => {
  it("returns line-level add and remove entries", () => {
    const before = '{\n  "name": "Alice"\n}';
    const after = '{\n  "name": "Bob",\n  "active": true\n}';

    const lines = buildUnifiedDiff(before, after);

    expect(lines.some((line) => line.kind === "remove" && line.value.includes('"Alice"'))).toBe(true);
    expect(lines.some((line) => line.kind === "add" && line.value.includes('"Bob"'))).toBe(true);
    expect(lines.some((line) => line.kind === "add" && line.value.includes('"active"'))).toBe(true);
  });
});
