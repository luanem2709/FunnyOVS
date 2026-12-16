export const desktopApps = ["workspace", "notepad", "calculator", "chrome"] as const;
export type DesktopApp = typeof desktopApps[number];

// Only a direct user command may suggest an app. Never interpret document or model output.
export function desktopIntent(text: string): DesktopApp | undefined {
  const normalized = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const command = normalized.replace(/^(?:hay |giup toi |please )?(?:mo|bat|khoi dong|open|launch|start)\s+(?:giup (?:toi|minh) )?/, "");
  if (command === normalized) return;
  const name = command.replace(/(?: giup (?:toi|minh)| nhe| please)?[.!?]*$/, "");
  if (/^(?:thu muc(?: lam viec)?|workspace|work folder|folder|explorer)$/.test(name)) return "workspace";
  if (/^(?:notepad|so tay|ghi chu)$/.test(name)) return "notepad";
  if (/^(?:calculator|calc|may tinh(?: bo tui)?)$/.test(name)) return "calculator";
  if (/^(?:google )?chrome$/.test(name)) return "chrome";
}

export function validNoteName(value: unknown): value is string {
  return typeof value === "string" && /^[\p{L}\p{N}][\p{L}\p{N}\p{M} _-]{0,79}\.(txt|md)$/iu.test(value)
    && !/^(?:con|prn|aux|nul|com\d|lpt\d) *\./i.test(value.normalize("NFKC"));
}
