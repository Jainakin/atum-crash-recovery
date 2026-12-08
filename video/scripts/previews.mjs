import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out/", import.meta.url));
const narrated = process.argv.includes("--voiceover");
const previewDir = `${out}${narrated ? "previews-voiceover" : "previews"}`;
const video = `${out}atum-crash-recovery${narrated ? "-voiceover" : ""}.mp4`;
mkdirSync(previewDir, { recursive: true });

const previewTimes = narrated ? {
  "01-hook": 3.5,
  "02-terminal": 8.45,
  "02b-handoff": 9.72,
  "03-gateway": 11.9,
  "04-cut": 12.77,
  "05-crash": 13.5,
  "05b-restart-transition": 15.13,
  "06-recovery": 19.16,
  "07-payoff": 22.8,
} : {
  "01-hook": 3.5,
  "02-terminal": 7.75,
  "02b-handoff": 9.25,
  "03-gateway": 11.4,
  "04-cut": 12.23,
  "05-crash": 13.15,
  "05b-restart-transition": 14.62,
  "06-recovery": 20.03,
  "07-payoff": 24,
};

const fps = 60;
const previewFrames = Object.entries(previewTimes).map(([name, seconds]) => [
  name, Math.round(seconds * fps),
]);

function extract(filter, filename) {
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y",
    "-i", video,
    "-vf", filter,
    "-frames:v", "1", "-update", "1",
    `${previewDir}/${filename}.png`,
  ], { stdio: "inherit" });
}

const matchesFrame = (frame) => `eq(n\\,${frame})`;
for (const [name, frame] of previewFrames) {
  extract(`select=${matchesFrame(frame)}`, name);
}

const contactFrames = previewFrames.map(([, frame]) => matchesFrame(frame)).join("+");
extract(`select=${contactFrames},scale=432:-1,tile=3x3:padding=8:margin=8:color=0x252d28`, "contact-sheet");
