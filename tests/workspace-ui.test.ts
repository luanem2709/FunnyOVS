import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { translate } from "../src/client/office-3d/i18n/index.js";
import { getHealth, teamTitle } from "../src/client/office-3d/lib/api.js";
import { orderedRoots, readAttachment, teamRequest, teamSteps } from "../src/client/office-3d/ui/assignment.js";
import { ResultText } from "../src/client/office-3d/ui/ResultText.js";
import type { OrgNode } from "../src/shared/officeEntity.js";

afterEach(() => { vi.unstubAllGlobals(); });

it.each(["vi", "en"] as const)("shows translated placeholders and all six templates in %s", lang => {
  for (const mode of ["office", "code"]) {
    const example = `team.example.${mode}`;
    expect(translate(lang, example)).not.toBe(example);
    for (const i of [0, 1, 2]) {
      for (const key of [`team.${mode}.${i}`, `team.prompt.${mode}.${i}`]) {
        expect(translate(lang, key)).not.toBe(key);
      }
    }
  }
});

it("counts the entire request, keeps the file out of the title, and clips at a word", () => {
  const text = "Đoạn mô tả công việc cần thực hiện cho báo cáo tuần và danh sách công việc tiếp theo.";
  const request = teamRequest("  " + text + " ", { name: "note.txt", text: "Hà" });
  expect(request).toBe(text + "\n\n<document>\nHà\n</document>");
  expect(teamTitle(request).length).toBeLessThanOrEqual(70);
  expect(teamTitle(request)).toMatch(/…$/);
  expect(teamTitle(teamRequest("Việc\nmới", { name: "a.md", text: "nội dung" }))).toBe("Việc mới");
});

it("accepts valid UTF-8 text and code, rejects unsupported or oversized attachments", async () => {
  const text = "ư".repeat(3800);
  expect(await readAttachment(new File([text], "a.TS"))).toEqual({ name: "a.TS", text });
  for (const file of [
    new File([text + "!"], "a.md"), new File(["x"], "a.exe"), new File(["x\0"], "a.txt"),
    new File([new Uint8Array([0xff])], "a.csv"), new File([" "], "empty.txt"),
  ]) await expect(readAttachment(file)).rejects.toThrow();
});

it("pins active teams and only targets the running worker of the current step", () => {
  const root: OrgNode = { id: "r", assigneeName: "An", assigneeId: "an", title: "Test",
    createdAt: "2026-12-18", updatedAt: "2026-12-18", department: "dispatch", level: 1,
    kind: "delegation", status: "running", planSource: "team", childIds: ["a", "b", "c"] };
  const org: Record<string, OrgNode> = {
    r: root,
    s: { ...root, id: "s", status: "done", createdAt: "2026-12-20", childIds: [] },
    b: { ...root, id: "b", level: 2, parentId: "r", childIds: ["w"] },
    w: { ...root, id: "w", level: 3, parentId: "b", childIds: [], kind: "work", taskId: "job", assigneeName: "Đức" },
  };
  expect(orderedRoots(org).map(n => n.id)).toEqual(["r", "s"]);
  expect(teamSteps(root, org)[0]).toMatchObject({ index: 1, model: "JCode", worker: "Đức", taskId: "job" });
  org.w.status = "done";
  expect(teamSteps(root, org)[0].taskId).toBeUndefined();
});

it("renders inline emphasis and code without interpreting AI text as HTML", () => {
  const text = "**Bản nháp**\n<img src='example'>\n```js\nconst n = 3;\n```";
  const html = renderToStaticMarkup(createElement(ResultText, { text, copy: () => {} }));
  expect(html).toContain("<strong>Bản nháp</strong>");
  expect(html).toContain("<code>const n = 3;</code>");
  expect(html).not.toContain("<img");
});

it("never treats a partial health response as a valid status", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ ok: true }));
  await expect(getHealth()).rejects.toMatchObject({ code: "network" });
});
