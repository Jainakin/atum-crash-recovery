# Working on this repo

Run `npm run check` before committing. If you change the demo output, run `npm run demo` and check the README excerpt.

- Keep the fixture on loopback and the submit synthetic. The resolve and status reads use the published SDK pinned in `package.json`.
- Preserve the crash ordering: save the attempt, submit once, wait for the fixture to record the payment, kill the payer, then recover in a new process. Synchronize on process events instead of sleeps.
- Recovery should only read from the gateway. A resolve 404 stays unresolved and must never trigger a replacement submit.
