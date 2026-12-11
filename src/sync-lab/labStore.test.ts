import { describe, expect, it } from "vitest";
import { readLabEndpoint } from "./labStore";

describe("lab endpoint configuration", () => {
  it("opens local-only mode unless an endpoint is supplied", () => {
    expect(readLabEndpoint()).toBeUndefined();
    expect(readLabEndpoint(" ")).toBeUndefined();
  });

  it("accepts only HTTPS Dexie Cloud database origins", () => {
    expect(readLabEndpoint("https://abc-123.dexie.cloud/")).toBe("https://abc-123.dexie.cloud");
    for (const value of ["http://abc.dexie.cloud", "https://abc.dexie.cloud.evil.test", "https://abc.dexie.cloud/path",
      "https://abc.dexie.cloud?secret=x", "https://a@abc.dexie.cloud", "https://dexie.cloud", "https://abc.dexie.cloud:444"]) {
      expect(() => readLabEndpoint(value)).toThrow("HTTPS database URL");
    }
  });
});
