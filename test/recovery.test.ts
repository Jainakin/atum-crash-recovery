import assert from "node:assert/strict";
import test from "node:test";
import { runCrashRecoveryScenario, runUnresolvedScenario } from "../src/scenarios.js";

test("recovers the accepted payment after the payer is killed", async () => {
  const result = await runCrashRecoveryScenario();

  assert.deepEqual(
    {
      submitCount: result.submitCount,
      paymentRecordCount: result.paymentRecordCount,
      recoveryGatewayWrites: result.recoveryGatewayWrites,
      resolveCount: result.resolveCount,
      statusCount: result.statusCount,
      status: result.status,
    },
    {
      submitCount: 1,
      paymentRecordCount: 1,
      recoveryGatewayWrites: 0,
      resolveCount: 1,
      statusCount: 1,
      status: "completed",
    },
  );
});

test("leaves a 404 lookup unresolved without submitting a replacement", async () => {
  const result = await runUnresolvedScenario();

  assert.deepEqual(result, {
    requestId: "req_missing_attempt_1",
    outcome: "unresolved",
    submitCount: 0,
    paymentRecordCount: 0,
    recoveryGatewayWrites: 0,
    resolveCount: 1,
    statusCount: 0,
  });
});
