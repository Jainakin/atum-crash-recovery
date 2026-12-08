# Recover an Atum payment after a crash

The gateway records a payment, and your app crashes before it gets the response. On restart, use the request ID you saved before submitting to find the original payment.

## Run it

Use Node.js 22 or later on macOS or Linux.

```sh
npm ci
npm run demo
npm run check
```

The demo makes one synthetic submit to a gateway fixture on `127.0.0.1`. The fixture saves the payment, signals the test harness, and holds the response open. The harness kills the payer and starts a fresh one with the saved attempt.

```text
submits=1 records=1
recovery_gateway_writes=0
resolve_reads=1 status_reads=1
```

## Recovery

The payer saves the order reference and request ID before sending the payment. After restart, it uses the saved request ID for two reads through `@atumlabs/payment-gateway-client@6.0.0`.

```ts
const { payment_id: paymentId } = await client.payments.resolvePayment({ requestId });
const payment = await client.payments.getPaymentStatus({ paymentId });
```

The 404 test covers the case where the lookup finds no match. The attempt stays unresolved for reconciliation. That result alone does not establish whether the gateway accepted the original request.

Start with [the payer](src/payer.ts) for the recovery logic and [the tests](test/recovery.test.ts) for the two outcomes. The fixture uses synthetic funds and a canned payment status, so the checks cover the recovery flow rather than live settlement.

Atum references: [direct payment example](https://github.com/Atum-Labs/examples/tree/main/pgc-make-payments) · [gateway protocol](https://pkg.go.dev/github.com/atum-labs/protocol/schemas/apis/payment-gateway/v1/bindings/go@v0.2.1).

## Video source

The editable Remotion project lives in [`video/`](video/README.md). Its silent cuts render from this checkout. Narrated cuts use a WAV or MP3 you supply locally.
