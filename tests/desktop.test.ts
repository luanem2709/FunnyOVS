import { it, expect, vi } from "vitest";
import { mkdtemp, readFile, unlink, rmdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { desktopIntent, validNoteName } from "../src/shared/desktop.js";
import { desktopTarget } from "../src/server/desktop.js";
import { GuardedFs } from "../src/server/security/guardedFs.js";
import { PermissionManager } from "../src/server/security/permissions.js";

it("only maps explicit launch instructions to fixed desktop destinations", () => {
  expect(desktopIntent("Mở máy tính")).toBe("calculator");
  expect(desktopIntent("Mở thư mục làm việc nhé")).toBe("workspace");
  expect(desktopIntent("please open Notepad")).toBe("notepad");
  expect(desktopIntent("mở google chrome")).toBe("chrome");
  expect(desktopIntent("Tóm tắt: mở Chrome")).toBeUndefined();
  expect(desktopIntent("open Chrome example.org")).toBeUndefined();
  expect(desktopTarget("chrome").args).toEqual(["about:blank"]);
  expect(desktopTarget("workspace").args).toHaveLength(1);
  expect(desktopTarget("notepad").args).toEqual([]);
});

it("allows new simple text filenames only", () => {
  for (const name of ["../a.txt", "a.txt.bat", "LPT1.txt", "a/b.txt", "NUL.md", "a:b.txt", ".env", "x.exe"])
    expect(validNoteName(name)).toBe(false);
  expect(validNoteName("Kế hoạch 01.md")).toBe(true);
});

it("never overwrites a workspace note", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ovs-note-"));
  vi.stubEnv("OFFICE_WORKSPACE", dir);
  const guard = new GuardedFs(new PermissionManager(dir));
  try {
    await guard.createNote("draft.txt", "one");
    await expect(guard.createNote("draft.txt", "two")).rejects.toThrow();
    expect(await readFile(join(dir, "draft.txt"), "utf8")).toBe("one");
  } finally {
    vi.unstubAllEnvs();
    await unlink(join(dir, "draft.txt")).catch(() => undefined);
    await unlink(join(dir, "access-log.jsonl")).catch(() => undefined);
    await rmdir(dir);
  }
});
