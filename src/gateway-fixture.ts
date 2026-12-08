import { createServer, type ServerResponse } from "node:http";
import { parseArgs, required } from "./args.js";
import { emptyGatewayState, type GatewayState, type SyntheticSubmit } from "./protocol.js";
import { writeJson } from "./json-file.js";

const args = parseArgs(process.argv.slice(2));
const stateFile = required(args, "state");
const heldResponses = new Set<ServerResponse>();
let state: GatewayState = emptyGatewayState();
let update = Promise.resolve();

function emit(event: string, fields: Record<string, unknown> = {}): void {
  process.stdout.write(`${JSON.stringify({ event, ...fields })}\n`);
}

async function bodyJson(request: NodeJS.ReadableStream): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function mutate(operation: () => void): Promise<void> {
  update = update.then(async () => {
    operation();
    await writeJson(stateFile, state);
  });
  return update;
}

function json(response: ServerResponse, status: number, value: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(value));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  const method = request.method ?? "UNKNOWN";

  try {
    if (method === "POST" && url.pathname === "/v1/payments") {
      const submitted = (await bodyJson(request)) as Partial<SyntheticSubmit>;
      if (!submitted.request_id || !submitted.order_reference) {
        json(response, 400, { code: "INVALID_REQUEST", message: "Synthetic fixture fields are missing" });
        return;
      }

      const paymentId = `pay_fixture_${submitted.request_id.replace(/[^a-zA-Z0-9]/g, "_")}`;
      await mutate(() => {
        state.submitCount += 1;
        state.writeCount += 1;
        state.requests.push({ method, path: url.pathname });
        if (!state.records.some((record) => record.requestId === submitted.request_id)) {
          state.records.push({
            requestId: submitted.request_id!,
            orderReference: submitted.order_reference!,
            paymentId,
            status: "completed",
          });
        }
      });

      // Deliberately never answer: the orchestrator kills only the payer after ACCEPTED.
      heldResponses.add(response);
      response.on("close", () => heldResponses.delete(response));
      emit("ACCEPTED", { requestId: submitted.request_id, paymentId });
      return;
    }

    if (method === "GET" && url.pathname === "/v1/payments/resolve") {
      const requestId = url.searchParams.get("request_id") ?? "";
      const record = state.records.find((candidate) => candidate.requestId === requestId);
      await mutate(() => {
        state.resolveCount += 1;
        state.requests.push({ method, path: url.pathname });
      });
      if (!record) {
        json(response, 404, {
          code: "PAYMENT_NOT_FOUND",
          message: "No payment is known for that request_id",
          request_id: requestId,
        });
        return;
      }
      json(response, 200, { payment_id: record.paymentId });
      return;
    }

    const statusMatch = /^\/v1\/payments\/([^/]+)\/status$/.exec(url.pathname);
    if (method === "GET" && statusMatch) {
      const paymentId = decodeURIComponent(statusMatch[1]!);
      const record = state.records.find((candidate) => candidate.paymentId === paymentId);
      await mutate(() => {
        state.statusCount += 1;
        state.requests.push({ method, path: url.pathname });
      });
      if (!record) {
        json(response, 404, { code: "PAYMENT_NOT_FOUND", message: "No payment is known for that payment_id", payment_id: paymentId });
        return;
      }
      json(response, 200, {
        payment_id: record.paymentId,
        status: record.status,
        updated_at: "2026-01-01T00:00:00.000Z",
      });
      return;
    }

    if (method !== "GET") {
      await mutate(() => {
        state.writeCount += 1;
        state.requests.push({ method, path: url.pathname });
      });
    }
    json(response, 404, { code: "NOT_FOUND", message: "Fixture route not found" });
  } catch (error) {
    json(response, 500, { code: "FIXTURE_ERROR", message: error instanceof Error ? error.message : String(error) });
  }
});

await writeJson(stateFile, state);
server.listen(0, "127.0.0.1", () => {
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Fixture did not receive a TCP address");
  }
  emit("READY", { baseUrl: `http://127.0.0.1:${address.port}` });
});

async function shutdown(): Promise<void> {
  for (const response of heldResponses) response.destroy();
  server.close();
  await update;
}

process.once("SIGTERM", () => void shutdown().finally(() => process.exit(0)));
process.once("SIGINT", () => void shutdown().finally(() => process.exit(0)));
