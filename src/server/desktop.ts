import { spawn } from "node:child_process";
import path from "node:path";
import { workspaceRoot } from "./sandbox/pathGuard.js";
import type { DesktopApp } from "../shared/desktop.js";

export function desktopTarget(app: DesktopApp) {
  const windows = process.env.SystemRoot || "C:\\Windows";
  switch (app) {
    case "workspace": return { exe: path.join(windows, "explorer.exe"), args: [workspaceRoot()] };
    case "notepad": return { exe: path.join(windows, "System32", "notepad.exe"), args: [] };
    case "calculator": return { exe: path.join(windows, "System32", "calc.exe"), args: [] };
    case "chrome": return { exe: path.join(process.env.ProgramFiles || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"), args: ["about:blank"] };
    default: throw new Error("Unsupported app");
  }
}

export async function openDesktopApp(app: DesktopApp): Promise<void> {
  if (process.platform !== "win32") throw new Error("Windows required");
  const { exe, args } = desktopTarget(app);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(exe, args, { shell: false, detached: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}
