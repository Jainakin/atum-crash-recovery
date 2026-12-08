import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const targets = new Map([
  ["demo", ["AtumRecoveryNarrated", "out/atum-crash-recovery-voiceover.mp4", "17"]],
  ["cookbook", ["AtumCookbookNarrated", "out/atum-payment-cookbook-voiceover.mp4", "16"]],
]);
const [mode, take, ...options] = process.argv.slice(2);
const target = targets.get(mode);
if (!target || !take || basename(take) !== take || !/\.(mp3|wav)$/i.test(take)) {
  throw new Error("Pass the filename of a WAV or MP3 in video/public/voiceover/ (for example: npm run render:cookbook:voiceover -- take.mp3)");
}

const root = fileURLToPath(new URL("../", import.meta.url));
const audioFile = `voiceover/${take}`;
if (!statSync(join(root, "public", audioFile), { throwIfNoEntry: false })?.isFile()) {
  throw new Error(`Missing video/public/${audioFile}. Add the recorded take before rendering.`);
}

const [id, output, crf] = target;
const props = JSON.stringify({ narrated: true, audioFile });
execFileSync("remotion", [
  "render", "src/index.tsx", id, output, "--codec=h264", "--pixel-format=yuv420p",
  `--crf=${crf}`, "--concurrency=4", ...options, `--props=${props}`,
], { cwd: root, stdio: "inherit" });
