import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function resolveQueueWorkerPath() {
  const root = process.cwd();
  const candidates = [
    path.join(root, "ControlEngine", "scrapers", "fp_bundle_officials", "scraper_fp_officials_queue.js"),
    path.join(root, "ControlEngine", "ControlEngine", "scrapers", "fp_bundle_officials", "scraper_fp_officials_queue.js"),
    path.join(root, "control-engine", "scrapers", "fp_bundle_officials", "scraper_fp_officials_queue.js"),
    path.join(root, "control-engine", "control-engine", "scrapers", "fp_bundle_officials", "scraper_fp_officials_queue.js"),
    path.join(root, "scrapers", "fp_bundle_officials", "scraper_fp_officials_queue.js"),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`fp_officials queue-worker niet gevonden:\n- ${candidates.join("\n- ")}`);
  }
  return found;
}

export async function launchOfficialsQueueWorker() {
  const scriptPath = resolveQueueWorkerPath();
  const child = spawn(process.execPath, [scriptPath], {
    cwd: path.dirname(scriptPath),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
    env: {
      ...process.env,
      FP_SESSION_MODE: "master",
      FP_MATCHMAKER_ID: "",
      FP_OFFICIALS_WORKERS: process.env.FP_OFFICIALS_WORKERS ?? process.env.WORKERS ?? "8",
      WORKERS: process.env.FP_OFFICIALS_WORKERS ?? process.env.WORKERS ?? "8",
    },
  });
  await new Promise<void>((resolve, reject) => {
    child.once("spawn", resolve);
    child.once("error", reject);
  });
  child.unref();
}