import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { MOTION_DURATION, MOTION_MODEL, MOTION_PROVIDER } from "@/lib/ai/motion-model";
import { GenStatus, type AIProvider, type VideoGenerationParams } from "@/lib/ai/provider";
import { storage } from "@/lib/storage";

const run = promisify(execFile);
let ffmpegAvailable: boolean | undefined;

function rendererAvailable() {
  if (ffmpegAvailable === undefined) {
    try {
      const filters = execFileSync("ffmpeg", ["-hide_banner", "-filters"], { timeout: 3000, stdio: ["ignore", "pipe", "ignore"] });
      const encoders = execFileSync("ffmpeg", ["-hide_banner", "-encoders"], { timeout: 3000, stdio: ["ignore", "pipe", "ignore"] });
      ffmpegAvailable = /\bdrawtext\b/.test(filters.toString()) && /\blibx264\b/.test(encoders.toString());
    } catch {
      ffmpegAvailable = false;
    }
  }
  return ffmpegAvailable;
}

export class MotionProvider implements AIProvider {
  id = MOTION_PROVIDER;
  name = "Pixora Motion";
  type = "video" as const;
  models = [MOTION_MODEL];
  apiKeyConfigured = false;

  get enabled() { return rendererAvailable(); }
  supportsImage() { return false; }
  supportsVideo() { return true; }
  async generateImage(): Promise<never> { throw new Error("Pixora Motion creates animated video cards."); }

  async generateVideo(params: VideoGenerationParams) {
    const portrait = params.aspectRatio === "9:16";
    const [width, height] = portrait ? [360, 640] : [640, 360];
    const phase = createHash("sha256").update(params.prompt).digest().readUInt16BE() / 65536 * Math.PI * 2;
    const angle = phase.toFixed(3);
    const beat = `2*PI*T/${MOTION_DURATION}`;
    const waves = `sin(21*hypot(X/W-.5+.16*sin(${beat}),Y/H-.5)+${beat}+${angle})`;
    const light = `exp(-2.9*hypot(X/W-.5,Y/H-.5+.1*cos(${beat})))`;
    const glow = `(.28+pow(.5+.5*${waves},2))*${light}`;
    const caption = Array.from(params.prompt.trim().replace(/\s+/g, " ")).slice(0, portrait ? 23 : 38).join("");
    const text = `drawtext=textfile=caption.txt:expansion=none:font=Sans:fontsize=${portrait ? 22 : 27}:fontcolor=white:x=(w-tw)/2:y=h*.76:shadowcolor=black:shadowx=1:shadowy=2:alpha='min(1,t*3)'`;
    const directory = await mkdtemp(path.join(tmpdir(), "pixora-motion-"));
    try {
      await writeFile(path.join(directory, "caption.txt"), caption);
      const photo = params.referenceImage;
      if (photo) await writeFile(path.join(directory, "reference.img"), photo.buffer);
      const input = photo ? ["-i", "reference.img"] : ["-f", "lavfi", "-i", `color=s=${width / 2}x${height / 2}:r=24`];
      const filter = photo
        ? `scale=${width * 2}:${height * 2}:force_original_aspect_ratio=increase,crop=${width * 2}:${height * 2},setsar=1,zoompan=z='1+0.13*on/95':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=96:s=${width}x${height}:fps=24,${text}`
        : `format=yuv444p,geq=lum='24+175*${glow}':cb='128+66*sin(${angle}+${beat})*${glow}':cr='128+75*cos(${angle}+${beat})*${glow}',scale=${width}:${height},${text}`;
      await run("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-filter_threads", "2",
        ...input, "-vf", filter,
        "-t", String(MOTION_DURATION), "-c:v", "libx264", "-threads", "2",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "motion.mp4",
      ], { cwd: directory, timeout: 35_000 });
      const { path: savedPath } = await storage.upload(await readFile(path.join(directory, "motion.mp4")), {
        filename: "video.mp4", contentType: "video/mp4", folder: "generations",
      });
      const url = `/api/media/${savedPath.split("/").at(-1)}`;
      return { generationId: url, status: GenStatus.SUCCEEDED, resultUrl: url };
    } catch {
      throw new Error(params.referenceImage
        ? "Pixora could not animate that photo. Try a different JPEG, PNG, or WebP image."
        : "Pixora could not render the motion card. Try again or check the server’s FFmpeg installation.");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  async getStatus(generationId: string) { return { generationId, status: GenStatus.FAILED }; }
}
