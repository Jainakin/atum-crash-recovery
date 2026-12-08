# Working on the videos

Use Node.js 22+, npm, FFmpeg, and FFprobe. Run `npm ci` in this directory on a fresh checkout, then `npm run check`. Use `npm run studio` to inspect the compositions. See [the README](README.md) for the render commands and local audio path.

- Use `src/Cookbook.tsx` for the dark, code-free cookbook. It shares the typography and animation styling in `src/style.css` with the original demo and adds its own layout in `src/cookbook.css`.
- Use `src/AtumRecovery.tsx` for the terminal demo. The tracked `src/demo-run.json` has synthetic output from this repo. Regenerate it with `npm run capture` when the demo output changes.
- Register new compositions in `src/index.tsx`. Use 1920×1080 at 60 fps for masters. Keep the text readable without audio and use short transitions that keep the scene visible.

## Voiceover handoff

Start with a silent cut. If narration is needed and no take is attached, give the user one paste-ready ElevenLabs script plus visual cue times. Ask them to upload the generated WAV or MP3. While they do that, share the silent cut so they can review the flow.

When the take arrives:

1. Copy it into the ignored `public/voiceover/` folder. Measure runtime with FFprobe. Use a timestamped transcript or a local alignment tool, and check the important phrase onsets against the waveform.
2. Retune the narrated cues to the actual read. For the recovery story, start the camera move on restart and align the reply break, status reveal, 404, and unresolved message to their respective phrases. Account for the lead-in in `src/Voiceover.tsx`. Keep the voice at its recorded speed and adjust the narrated duration in `src/index.tsx` to fit it.
3. Render with the appropriate `*:voiceover` script and pass the local filename after `--`. Keep the silent master. Use distinct output names for new cuts.
4. Decode the full export with `ffmpeg -v error -xerror -i FILE.mp4 -f null -`. Check duration, 60 fps, audio presence, and black frames. Inspect key scenes and compare the beginning, middle, and end of the final soundtrack against the source take.

Keep narration files and scripts in ignored local paths such as `public/voiceover/` and `.local/`. Write renders and previews to `out/`.
