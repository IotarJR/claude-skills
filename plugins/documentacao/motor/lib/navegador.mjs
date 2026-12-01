// Localiza um Chrome/Edge já instalado (macOS, Windows, Linux). Nenhum navegador é baixado.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

export function encontrarNavegador() {
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (env && fs.existsSync(env)) return env;

  const candidatos = [];
  if (process.platform === "win32") {
    const bases = [process.env["PROGRAMFILES"], process.env["PROGRAMFILES(X86)"], process.env["LOCALAPPDATA"]].filter(Boolean);
    for (const b of bases) {
      candidatos.push(path.join(b, "Google", "Chrome", "Application", "chrome.exe"));
      candidatos.push(path.join(b, "Microsoft", "Edge", "Application", "msedge.exe"));
    }
  } else if (process.platform === "darwin") {
    candidatos.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
    );
  } else {
    for (const bin of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"]) {
      try {
        const p = execSync(`command -v ${bin}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
        if (p) candidatos.push(p);
      } catch {}
    }
  }
  const achado = candidatos.find((c) => fs.existsSync(c));
  if (!achado) {
    throw new Error("Nenhum Chrome/Edge encontrado. Instale o Google Chrome ou defina CHROME_PATH com o caminho do executável.");
  }
  return achado;
}

export const ARGS_NAVEGADOR = ["--allow-file-access-from-files", "--no-sandbox", "--disable-gpu"];
