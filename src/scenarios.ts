import assert from "node:assert/strict";
import { spawn, type ChildProcessByStdio } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { readJson, writeJson } from "./json-file.js";
import type { ClientAttempt, GatewayState } from "./protocol.js";

interface JsonEvent {
  event: string;
  [key: string]: unknown;
}

class JsonChild {
  readonly child: ChildProcessByStdio<null, Readable, Readable>;
  readonly output: string[] = [];
  readonly errors: string[] = [];
  private readonly events: JsonEvent[] = [];
  private readonly waiters = new Set<{
    name: string;
    resolve: (event: JsonEvent) => void;
    reject: (error: Error) => void;
    timer: NodeJS.Timeout;
  }>();

  constructor(script: string, args: string[]) {
    this.child = spawn(process.execPath, ["--import", "tsx", resolve(script), ...args], {
      cwd: process.cwd(),
      stdio: ["ignore", "pipe", "pipe"],
    });

    const lines = createInterface({ input: this.child.stdout });
    lines.on("line", (line) => {
      this.output.push(line);
      try {
        const event = JSON.parse(line) as JsonEvent;
        this.events.push(event);
        for (const waiter of this.waiters) {
          if (waiter.name === event.event) {
            clearTimeout(waiter.timer);
            this.waiters.delete(waiter);
            waiter.resolve(event);
          }
        }
      } catch {
        // Keep non-JSON output for diagnostics without treating it as synchronization.
      }
    });
    this.child.stderr.on("data", (chunk: Buffer) => this.errors.push(chunk.toString("utf8")));
  }

  waitFor(name: string, timeoutMs = 5_000): Promise<JsonEvent> {
    const existing = this.events.find((event) => event.event === name);
    if (existing) return Promise.resolve(existing);

    return new Promise((resolveEvent, rejectEvent) => {
      const waiter = {
        name,
        resolve: resolveEvent,
        reject: rejectEvent,
        timer: setTimeout(() => {
          this.waiters.delete(waiter);
          rejectEvent(new Error(`Timed out waiting for ${name}. stderr: ${this.errors.join("")}`));
        }, timeoutMs),
      };
      this.waiters.add(waiter);
    });
  }

  waitForExit(timeoutMs = 5_000): Promise<number | null> {
    if (this.child.exitCode !== null || this.child.signalCode !== null) {
      return Promise.resolve(this.child.exitCode);
    }
    return new Promise((resolveExit, rejectExit) => {
      const timer = setTimeout(() => rejectExit(new Error(`Child did not exit. stderr: ${this.errors.join("")}`)), timeoutMs);
      this.child.once("close", (code) => {
        clearTimeout(timer);
        resolveExit(code);
      });
    });
  }

  async stop(signal: NodeJS.Signals): Promise<void> {
    if (this.child.exitCode !== null || this.child.signalCode !== null) return;
    this.child.kill(signal);
    await this.waitForExit();
  }
}

export interface CrashRecoveryResult {
  orderReference: string;
  requestId: string;
  paymentId: string;
  status: string;
  submitCount: number;
  paymentRecordCount: number;
  recoveryGatewayWrites: number;
  resolveCount: number;
  statusCount: number;
}

export interface UnresolvedResult {
  requestId: string;
  outcome: "unresolved";
  submitCount: number;
  paymentRecordCount: number;
  recoveryGatewayWrites: number;
  resolveCount: number;
  statusCount: number;
}

async function startFixture(gatewayStateFile: string): Promise<{ fixture: JsonChild; baseUrl: string }> {
  const fixture = new JsonChild("src/gateway-fixture.ts", ["--state", gatewayStateFile]);
  try {
    const ready = await fixture.waitFor("READY");
    if (typeof ready.baseUrl !== "string") throw new Error("Fixture READY event omitted baseUrl");
    return { fixture, baseUrl: ready.baseUrl };
  } catch (error) {
    await fixture.stop("SIGTERM").catch(() => undefined);
    throw error;
  }
}

export async function runCrashRecoveryScenario(): Promise<CrashRecoveryResult> {
  const directory = await mkdtemp(join(tmpdir(), "atum-crash-recovery-"));
  const gatewayStateFile = join(directory, "gateway.json");
  const clientStateFile = join(directory, "client.json");
  const orderReference = "order_42";
  const requestId = "req_01";
  let fixture: JsonChild | undefined;
  let payer: JsonChild | undefined;
  let restarted: JsonChild | undefined;

  try {
    const started = await startFixture(gatewayStateFile);
    fixture = started.fixture;
    payer = new JsonChild("src/payer.ts", [
      "submit",
      "--base-url", started.baseUrl,
      "--state", clientStateFile,
      "--order-reference", orderReference,
      "--request-id", requestId,
    ]);

    await payer.waitFor("PERSISTED");
    const accepted = await fixture.waitFor("ACCEPTED");
    assert.equal(accepted.requestId, requestId);
    assert.equal(typeof accepted.paymentId, "string");

    const beforeRecovery = await readJson<GatewayState>(gatewayStateFile);
    await payer.stop("SIGKILL");

    restarted = new JsonChild("src/payer.ts", [
      "recover",
      "--base-url", started.baseUrl,
      "--state", clientStateFile,
    ]);
    const exitCode = await restarted.waitForExit();
    assert.equal(exitCode, 0, restarted.errors.join(""));

    const gateway = await readJson<GatewayState>(gatewayStateFile);
    const client = await readJson<ClientAttempt>(clientStateFile);
    assert.equal(gateway.submitCount, 1, "recovery must not submit again");
    assert.equal(gateway.records.length, 1, "fixture must contain one synthetic payment");
    assert.equal(gateway.writeCount - beforeRecovery.writeCount, 0, "recovery must make no gateway writes");
    assert.equal(gateway.resolveCount, 1);
    assert.equal(gateway.statusCount, 1);
    assert.equal(gateway.records[0]?.requestId, requestId);
    assert.equal(client.orderReference, orderReference);
    assert.equal(client.requestId, requestId);
    assert.equal(client.recovery?.outcome, "resolved");
    assert.equal(client.recovery?.paymentId, accepted.paymentId);
    assert.equal(client.recovery?.status, "completed");

    return {
      orderReference,
      requestId,
      paymentId: client.recovery.paymentId,
      status: client.recovery.status,
      submitCount: gateway.submitCount,
      paymentRecordCount: gateway.records.length,
      recoveryGatewayWrites: gateway.writeCount - beforeRecovery.writeCount,
      resolveCount: gateway.resolveCount,
      statusCount: gateway.statusCount,
    };
  } finally {
    if (restarted) await restarted.stop("SIGKILL").catch(() => undefined);
    if (payer) await payer.stop("SIGKILL").catch(() => undefined);
    if (fixture) await fixture.stop("SIGTERM").catch(() => undefined);
    await rm(directory, { recursive: true, force: true });
  }
}

export async function runUnresolvedScenario(): Promise<UnresolvedResult> {
  const directory = await mkdtemp(join(tmpdir(), "atum-unresolved-"));
  const gatewayStateFile = join(directory, "gateway.json");
  const clientStateFile = join(directory, "client.json");
  const requestId = "req_missing_attempt_1";
  let fixture: JsonChild | undefined;
  let restarted: JsonChild | undefined;

  try {
    const started = await startFixture(gatewayStateFile);
    fixture = started.fixture;
    const attempt: ClientAttempt = {
      version: 1,
      orderReference: "order_missing_001",
      requestId,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    await writeJson(clientStateFile, attempt);
    const beforeRecovery = await readJson<GatewayState>(gatewayStateFile);

    restarted = new JsonChild("src/payer.ts", [
      "recover",
      "--base-url", started.baseUrl,
      "--state", clientStateFile,
    ]);
    const exitCode = await restarted.waitForExit();
    assert.equal(exitCode, 0, restarted.errors.join(""));

    const gateway = await readJson<GatewayState>(gatewayStateFile);
    const client = await readJson<ClientAttempt>(clientStateFile);
    assert.equal(client.recovery?.outcome, "unresolved", "404 must stay unresolved");
    assert.equal(gateway.submitCount, 0, "404 must not trigger a fallback submit");
    assert.equal(gateway.records.length, 0);
    assert.equal(gateway.writeCount - beforeRecovery.writeCount, 0);
    assert.equal(gateway.resolveCount, 1);
    assert.equal(gateway.statusCount, 0);

    return {
      requestId,
      outcome: "unresolved",
      submitCount: gateway.submitCount,
      paymentRecordCount: gateway.records.length,
      recoveryGatewayWrites: gateway.writeCount - beforeRecovery.writeCount,
      resolveCount: gateway.resolveCount,
      statusCount: gateway.statusCount,
    };
  } finally {
    if (restarted) await restarted.stop("SIGKILL").catch(() => undefined);
    if (fixture) await fixture.stop("SIGTERM").catch(() => undefined);
    await rm(directory, { recursive: true, force: true });
  }
}
