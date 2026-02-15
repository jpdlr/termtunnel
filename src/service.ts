import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { evaluateCommand } from "./policy";

export type TunnelRun = {
  id: string;
  command: string;
  status: "pending_approval" | "running" | "completed" | "blocked";
  output: string;
  createdAt: string;
};

export class TunnelService {
  private readonly tokens = new Map<string, number>();
  private readonly runs = new Map<string, TunnelRun>();

  issueToken(ttlSeconds: number): { token: string; expiresAt: string } {
    const token = randomUUID();
    const expiresAtMs = Date.now() + Math.max(30, ttlSeconds) * 1000;
    this.tokens.set(token, expiresAtMs);
    return { token, expiresAt: new Date(expiresAtMs).toISOString() };
  }

  validateToken(token: string): boolean {
    const expiresAt = this.tokens.get(token);
    if (!expiresAt) return false;
    if (Date.now() > expiresAt) {
      this.tokens.delete(token);
      return false;
    }
    return true;
  }

  submitCommand(command: string): TunnelRun {
    const policy = evaluateCommand(command);
    const run: TunnelRun = {
      id: randomUUID(),
      command,
      status: policy.blocked ? "blocked" : policy.autoApprove ? "running" : "pending_approval",
      output: policy.blocked ? "Blocked by policy." : "",
      createdAt: new Date().toISOString()
    };

    this.runs.set(run.id, run);

    if (run.status === "running") {
      void this.execute(run.id);
    }

    return run;
  }

  approve(id: string): TunnelRun {
    const run = this.runs.get(id);
    if (!run) throw new Error("Run not found.");
    if (run.status !== "pending_approval") throw new Error("Run is not pending approval.");
    run.status = "running";
    void this.execute(id);
    return run;
  }

  getRun(id: string): TunnelRun | undefined {
    return this.runs.get(id);
  }

  private async execute(id: string): Promise<void> {
    const run = this.runs.get(id);
    if (!run) return;

    await new Promise<void>((resolve) => {
      const child = spawn(run.command, { shell: true });
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += String(chunk);
      });
      child.stderr.on("data", (chunk) => {
        output += String(chunk);
      });
      child.on("close", (code) => {
        run.output = output;
        run.status = "completed";
        if (code && code !== 0) {
          run.output += `\n(exit ${code})`;
        }
        resolve();
      });
    });
  }
}
