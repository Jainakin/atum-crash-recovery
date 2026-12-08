# Atum video source

This Remotion project contains two editable 1080p, 60 fps videos. `AtumCookbook` is the short, code-free recipe. `AtumRecovery` shows the local demo output. Both have a silent version and a version you can time to your own narration.

## Render a silent cut

From `video/`, using Node.js 22 or later:

```sh
npm ci
npm run check
npm run render:cookbook
```

The cookbook renders to `out/atum-payment-cookbook-60fps.mp4`. Use `npm run render` for the terminal demo or `npm run studio` to preview either composition. Remotion may download Chromium on the first run. The silent renders use the bundled demo capture and system fonts.

## Render with your own voiceover

Put a WAV or MP3 in `video/public/voiceover/`. For example, from `video/`:

```sh
mkdir -p public/voiceover
# Copy your recording into that directory as take.mp3.
npm run render:cookbook:voiceover -- take.mp3
```

The output is `out/atum-payment-cookbook-voiceover.mp4`. Use `npm run render:voiceover -- take.mp3` for the terminal demo. Match the narrated cues in `src/Cookbook.tsx` or `src/AtumRecovery.tsx` to your recording first. Change the narrated composition's duration in `src/index.tsx` if the read needs more room. `src/Voiceover.tsx` adds a 0.1-second lead-in.

The local capture, voiceover, and QA workflow is in [`AGENTS.md`](AGENTS.md). Renders and narration files are ignored by Git.

## Refresh the terminal capture

Run `npm ci` at the repo root, then run `npm run capture` from `video/`. It runs the root demo, checks the expected counters and matching request ID, and updates `src/demo-run.json`. This file contains only synthetic test output.
