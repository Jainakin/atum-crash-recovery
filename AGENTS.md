# Working on this repo

Run `npm run check` before committing. If you change the demo output, run `npm run demo` and check the README excerpt.

- Keep the fixture on loopback and the submit synthetic. The resolve and status reads use the published SDK pinned in `package.json`.
- Preserve the crash ordering: save the attempt, submit once, wait for the fixture to record the payment, kill the payer, then recover in a new process. Synchronize on process events instead of sleeps.
- Recovery should only read from the gateway. A resolve 404 stays unresolved and must never trigger a replacement submit.

## Making another Atum video

Use the separate Remotion workspace for video work. In the full local Atum project it lives in `video/`, next to this checkout. If you only have the public clone, ask for the editable Remotion workspace. Its `AGENTS.md` has the composition names, render commands, and audio setup.

1. Start with one developer question, the steps that answer it, and the failure case. Check the claims against the demo or the gateway docs. Reuse the dark 16:9 cookbook style and make the steps readable on mute. For a standalone clip, keep commands and code off screen.
2. Make a silent 1080p, 60 fps first cut. Draft one continuous ElevenLabs read, with the timeline cues listed separately. If the user hasn't supplied a take, ask them to generate it in ElevenLabs and upload a WAV or MP3. Share the silent cut and script while they record or generate it.
3. When the take arrives, measure the actual read. Move the visual cues to the spoken phrases, including the reply break, restart, status check, and the 404 payoff when those beats apply. Keep the narration at its original speed and adjust the runtime if needed. Export the narrated cut separately.
4. Check the final frames and audio before sharing. Decode the full file, confirm the intended frame rate, check for blackout frames, and spot-check sync at the start, middle, and end. Keep raw narration, renders, and the Remotion project out of this public code repo.
