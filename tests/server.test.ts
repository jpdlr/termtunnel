import { describe, expect, it } from "vitest";
import { TunnelService } from "../src/service";
import { handleRoute } from "../src/server";

describe("termtunnel routes", () => {
  it("issues token and executes safe command", async () => {
    const service = new TunnelService();

    const tokenResponse = handleRoute(service, "POST", "/token", {
      adminKey: "dev-admin-key",
      ttlSeconds: 300
    });
    expect(tokenResponse.status).toBe(200);
    const token = (tokenResponse.body as { token: string }).token;

    const runResponse = handleRoute(service, "POST", "/command/request", {
      token,
      command: "echo hello"
    });
    expect(runResponse.status).toBe(200);
    const run = (runResponse.body as { run: { id: string } }).run;

    await new Promise((resolve) => setTimeout(resolve, 25));

    const getResponse = handleRoute(service, "GET", `/command/${run.id}`, {});
    expect(getResponse.status).toBe(200);
    expect(((getResponse.body as { run: { status: string } }).run.status)).toBe("completed");
  });
});
