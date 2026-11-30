/**
 * Encodes the two inline glimpse films for the story page, and a poster frame
 * for each. The camera originals are 4K at ~57 Mbps (300+ MB for under a
 * minute), which is far too heavy for a phone on mobile data. These come out
 * at 720p, a few MB each, and the page only fetches them on tap.
 *
 * Needs ffmpeg on PATH (or set FFMPEG to the executable).
 * Run with: node scripts/encode-story-videos.mjs [photoRoot]
 */
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(
  process.argv[2] ?? path.join(os.homedir(), "Downloads", "Marriage")
);
const OUT = path.join(process.cwd(), "public", "videos");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";

const films = [
  {
    name: "engagement-glimpse",
    source: path.join(ROOT, "Engagement", "ENGAGEMENT - GLIMPSE.mp4"),
    posterAt: "00:00:06"
  },
  {
    name: "wedding-glimpse",
    source: path.join(ROOT, "wedding", "KALYANI & RITHWIK WEDDING REEL 3.mp4"),
    posterAt: "00:00:08"
  }
];

function run(args) {
  const result = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    stdio: "inherit"
  });
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed: ${args.join(" ")}`);
  }
}

await mkdir(OUT, { recursive: true });

for (const film of films) {
  console.log(`Encoding ${film.name}`);
  run([
    "-i", film.source,
    "-vf", "scale=-2:720",
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", "29",
    "-maxrate", "1800k",
    "-bufsize", "3600k",
    "-pix_fmt", "yuv420p",
    "-profile:v", "main",
    "-c:a", "aac",
    "-b:a", "96k",
    // moov atom up front so playback starts before the file has downloaded.
    "-movflags", "+faststart",
    path.join(OUT, `${film.name}.mp4`)
  ]);

  run([
    "-ss", film.posterAt,
    "-i", film.source,
    "-frames:v", "1",
    "-vf", "scale=-2:720",
    "-q:v", "4",
    path.join(OUT, `${film.name}-poster.jpg`)
  ]);
}

console.log(`Done: ${OUT}`);
