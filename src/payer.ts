import { PaymentGatewayClient, isApiError } from "@atumlabs/payment-gateway-client";
import { access } from "node:fs/promises";
import { parseArgs, required } from "./args.js";
import { readJson, writeJson } from "./json-file.js";
import type { ClientAttempt, SyntheticSubmit } from "./protocol.js";

function emit(event: string, fields: Record<string, unknown> = {}): void {
  process.stdout.write(`${JSON.stringify({ event, ...fields })}\n`);
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function submit(baseUrl: string, stateFile: string, orderReference: string, requestId: string): Promise<void> {
  if (await exists(stateFile)) {
    throw new Error("Refusing to create a second attempt over an existing client-state file");
  }

  const attempt: ClientAttempt = {
    version: 1,
    orderReference,
    requestId,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  await writeJson(stateFile, attempt);
  emit("PERSISTED", { orderReference, requestId });

  const payment: SyntheticSubmit = {
    request_id: requestId,
    order_reference: orderReference,
    amount: "1.00",
    asset: "synthetic:stablecoin",
  };

  // This response is intentionally withheld by the loopback fixture.
  const response = await fetch(`${baseUrl}/v1/payments`, {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payment),
  });
  emit("UNEXPECTED_SUBMIT_RESPONSE", { status: response.status });
}

async function recover(baseUrl: string, stateFile: string): Promise<void> {
  const attempt = await readJson<ClientAttempt>(stateFile);
  const client = new PaymentGatewayClient({ BASE: baseUrl, timeoutMs: 2_000 });

  let paymentId: string;
  try {
    const resolved = await client.payments.resolvePayment({ requestId: attempt.requestId });
    paymentId = resolved.payment_id;
    emit("RESOLVED", { requestId: attempt.requestId, paymentId });
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      attempt.recovery = { outcome: "unresolved", reason: "not_found" };
      await writeJson(stateFile, attempt);
      emit("UNRESOLVED", { requestId: attempt.requestId, reason: "not_found" });
      return;
    }
    throw error;
  }

  const status = await client.payments.getPaymentStatus({ paymentId });
  if (status.payment_id !== paymentId || !status.status) {
    throw new Error("Gateway status response did not preserve the resolved payment ID and status");
  }
  attempt.recovery = { outcome: "resolved", paymentId, status: status.status };
  await writeJson(stateFile, attempt);
  emit("STATUS", { paymentId, status: status.status });
}

const [command, ...argv] = process.argv.slice(2);
const args = parseArgs(argv);
const fixtureUrl = new URL(required(args, "base-url"));
if (fixtureUrl.protocol !== "http:" || fixtureUrl.hostname !== "127.0.0.1"
  || !fixtureUrl.port || fixtureUrl.href !== `${fixtureUrl.origin}/`) {
  throw new Error("This sample expects a loopback fixture URL such as http://127.0.0.1:3000");
}
const baseUrl = fixtureUrl.origin;
const stateFile = required(args, "state");

if (command === "submit") {
  await submit(baseUrl, stateFile, required(args, "order-reference"), required(args, "request-id"));
} else if (command === "recover") {
  await recover(baseUrl, stateFile);
} else {
  throw new Error("Usage: payer.ts submit|recover --base-url URL --state FILE ...");
}
