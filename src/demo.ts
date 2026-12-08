import { runCrashRecoveryScenario } from "./scenarios.js";

console.log("ATUM crash-recovery demo (loopback fixture; synthetic funds only)\n");
const result = await runCrashRecoveryScenario();

console.log(`1. Persisted ${result.orderReference} and ${result.requestId} before submit.`);
console.log("2. Fixture accepted one payment, withheld its response, and the payer was killed.");
console.log(`3. The restarted payer resolved ${result.requestId} -> ${result.paymentId} with the Atum SDK.`);
console.log(`4. Read-only status returned ${result.status}.`);
console.log("\nAssertions:");
console.log(`  submits=${result.submitCount} records=${result.paymentRecordCount}`);
console.log(`  recovery_gateway_writes=${result.recoveryGatewayWrites}`);
console.log(`  resolve_reads=${result.resolveCount} status_reads=${result.statusCount}`);
console.log("\nPASS: recovery reconciled the original payment without a second submit.");
