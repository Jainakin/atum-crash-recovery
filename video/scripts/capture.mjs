import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const stdout = execFileSync("npm", ["run", "--silent", "demo"], {
  cwd: root,
  encoding: "utf8",
  timeout: 30_000,
});

function match(pattern) {
  const result = stdout.match(pattern);
  assert(result, `Expected demo output matching ${pattern}`);
  return result;
}

match(/^ATUM crash-recovery demo \(loopback fixture; synthetic funds only\)$/m);
const [persisted, orderRef, requestId] = match(
  /^1\. Persisted (\S+) and (\S+) before submit\.$/m,
);
const [accepted] = match(
  /^2\. Fixture accepted one payment, withheld its response, and the payer was killed\.$/m,
);
const [, recoveredId, paymentId] = match(
  /^3\. The restarted payer resolved (\S+) -> (\S+) with the Atum SDK\.$/m,
);
assert.equal(recoveredId, requestId);
const { dependencies } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const sdkVersion = dependencies["@atumlabs/payment-gateway-client"];
match(/^4\. Read-only status returned completed\.$/m);
match(/^  submits=1 records=1$/m);
match(/^  recovery_gateway_writes=0$/m);
match(/^  resolve_reads=1 status_reads=1$/m);
match(/^PASS: recovery reconciled the original payment without a second submit\.$/m);

writeFileSync(
  new URL("../src/demo-run.json", import.meta.url),
  JSON.stringify({ stdout, persisted, accepted, orderRef, requestId, paymentId, sdkVersion }, null, 2) + "\n",
);
process.stdout.write(stdout);
