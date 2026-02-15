import { describe, expect, it } from "vitest";
import { evaluateCommand } from "../src/policy";

describe("evaluateCommand", () => {
  it("auto-approves safe reads", () => {
    expect(evaluateCommand("ls -la")).toEqual({ blocked: false, autoApprove: true });
  });

  it("blocks dangerous commands", () => {
    expect(evaluateCommand("rm -rf /").blocked).toBe(true);
  });
});
