import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { TunnelService } from "./service";

const ADMIN_KEY = process.env.TERMTUNNEL_ADMIN_KEY ?? "dev-admin-key";

type Json = Record<string, unknown>;
type RouteResult = { status: number; body: Json };

function sendJson(reply: ServerResponse, status: number, body: Json): void {
  reply.statusCode = status;
  reply.setHeader("content-type", "application/json");
  reply.end(JSON.stringify(body));
}

async function parseBody(request: IncomingMessage): Promise<Json> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }

  if (chunks.length === 0) return {};

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Json;
  } catch {
    return {};
  }
}

export function handleRoute(service: TunnelService, method: string, url: string, body: Json): RouteResult {
  if (method === "GET" && url === "/health") {
    return { status: 200, body: { status: "ok" } };
  }

  if (method === "POST" && url === "/token") {
    const tokenBody = body as { adminKey?: string; ttlSeconds?: number };
    if (tokenBody.adminKey !== ADMIN_KEY) {
      return { status: 401, body: { error: "Unauthorized" } };
    }
    return { status: 200, body: service.issueToken(tokenBody.ttlSeconds ?? 300) as unknown as Json };
  }

  if (method === "POST" && url === "/command/request") {
    const commandBody = body as { token?: string; command?: string };
    const token = commandBody.token ?? "";
    const command = commandBody.command?.trim() ?? "";
    if (!service.validateToken(token)) {
      return { status: 401, body: { error: "Invalid or expired token" } };
    }
    if (!command) {
      return { status: 400, body: { error: "command is required" } };
    }
    return { status: 200, body: { run: service.submitCommand(command) } as unknown as Json };
  }

  if (method === "POST" && url.startsWith("/command/") && url.endsWith("/approve")) {
    const approveBody = body as { adminKey?: string };
    if (approveBody.adminKey !== ADMIN_KEY) {
      return { status: 401, body: { error: "Unauthorized" } };
    }

    const id = url.replace("/command/", "").replace("/approve", "");
    try {
      return { status: 200, body: { run: service.approve(id) } as unknown as Json };
    } catch (error) {
      return { status: 400, body: { error: error instanceof Error ? error.message : String(error) } };
    }
  }

  if (method === "GET" && url.startsWith("/command/")) {
    const id = url.replace("/command/", "");
    const run = service.getRun(id);
    if (!run) {
      return { status: 404, body: { error: "Run not found" } };
    }
    return { status: 200, body: { run } as unknown as Json };
  }

  return { status: 404, body: { error: "Not found" } };
}

export function buildServer(service = new TunnelService()) {
  return createServer(async (request, reply) => {
    const method = request.method ?? "";
    const url = request.url ?? "";
    const body = await parseBody(request);
    const result = handleRoute(service, method, url, body);
    sendJson(reply, result.status, result.body);
  });

}

if (process.env.NODE_ENV !== "test") {
  const server = buildServer();
  const port = Number(process.env.PORT ?? 8901);
  server.on("error", (error) => {
    console.error(error);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0");
}
