import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const nsisDir = path.join(
  projectRoot,
  "src-tauri",
  "target",
  "release",
  "bundle",
  "nsis"
);
const installerDir = path.join(projectRoot, "installer");

if (!fs.existsSync(nsisDir)) {
  console.error(`[export-setup] NSIS bundle directory not found: ${nsisDir}`);
  process.exit(1);
}

const setupFiles = fs
  .readdirSync(nsisDir)
  .filter((name) => name.toLowerCase().endsWith("-setup.exe"))
  .map((name) => {
    const fullPath = path.join(nsisDir, name);
    return { name, fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs };
  })
  .sort((a, b) => b.mtimeMs - a.mtimeMs);

if (setupFiles.length === 0) {
  console.error(`[export-setup] No *-setup.exe file found in: ${nsisDir}`);
  process.exit(1);
}

const latest = setupFiles[0];
fs.mkdirSync(installerDir, { recursive: true });

const targetPath = path.join(installerDir, "NoteMind-Setup.exe");
fs.copyFileSync(latest.fullPath, targetPath);

const sizeMb = (fs.statSync(targetPath).size / (1024 * 1024)).toFixed(2);
console.log(
  `[export-setup] Exported Windows installer (${sizeMb} MB): ${path.relative(projectRoot, targetPath)}`
);
