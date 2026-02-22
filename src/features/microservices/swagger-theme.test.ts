import { describe, expect, it } from "vitest";

import { getMethodColors } from "@/features/microservices/swagger-theme";

describe("getMethodColors", () => {
  it("returns correct colors for each standard HTTP method", () => {
    expect(getMethodColors("GET").bg).toBe("#61affe");
    expect(getMethodColors("POST").bg).toBe("#49cc90");
    expect(getMethodColors("PUT").bg).toBe("#fca130");
    expect(getMethodColors("DELETE").bg).toBe("#f93e3e");
    expect(getMethodColors("PATCH").bg).toBe("#50e3c2");
    expect(getMethodColors("OPTIONS").bg).toBe("#0d5aa7");
    expect(getMethodColors("HEAD").bg).toBe("#9012fe");
    expect(getMethodColors("TRACE").bg).toBe("#6b6b6b");
  });

  it("is case-insensitive", () => {
    expect(getMethodColors("get")).toEqual(getMethodColors("GET"));
    expect(getMethodColors("Post")).toEqual(getMethodColors("POST"));
    expect(getMethodColors("delete")).toEqual(getMethodColors("DELETE"));
  });

  it("returns default (GET) colors for unknown methods", () => {
    const unknown = getMethodColors("CUSTOM");
    const get = getMethodColors("GET");
    expect(unknown).toEqual(get);
  });

  it("returns all required color properties", () => {
    const colors = getMethodColors("POST");
    expect(colors).toHaveProperty("bg");
    expect(colors).toHaveProperty("bgFaded");
    expect(colors).toHaveProperty("border");
    expect(colors).toHaveProperty("text");
  });

  it("has white text for all methods", () => {
    const methods = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD", "TRACE"];
    for (const method of methods) {
      expect(getMethodColors(method).text).toBe("#fff");
    }
  });
});
