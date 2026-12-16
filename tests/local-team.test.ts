import { it, expect, vi } from "vitest";
import { runTeamStep, syntaxReport, type TeamStep } from "../src/server/org/localTeam.js";
import type { AiHub } from "../src/server/ai/hub.js";

const step: TeamStep = { kind: "code", role: "review", request: "fix", previous: "sample" };

it("compiles JS without executing the code", () => {
  const fence = "```js\n";
  expect(syntaxReport(fence + "throw Error('do not run')\n```", "en")).toContain("1/1");
  expect(syntaxReport(fence + "const = ;\n```", "en")).toContain("error");
  expect(syntaxReport("no source", "en")).toContain("not executed");
});

it("cancelling a review prevents a late answer from creating a new document", async () => {
  const abort = new AbortController();
  const hub = {
    localOnly: true, status: async () => [{ id: "llamacpp", state: "ready" }],
    chat: async () => { abort.abort(); return { text: "late", usage: {} }; },
  } as unknown as AiHub;
  const files = { createNote: vi.fn() };
  const result = await runTeamStep({ hub, files }, step, "vi", abort.signal);
  expect(result.ok).toBe(false);
  expect(files.createNote).not.toHaveBeenCalled();
});

it("will not launch JCode outside local-only mode", async () => {
  const jcode = vi.fn();
  const hub = { localOnly: false } as AiHub;
  const result = await runTeamStep({ hub, files: { createNote: vi.fn() }, jcode },
    { ...step, role: "produce" }, "vi", new AbortController().signal);
  expect(result.ok).toBe(false);
  expect(jcode).not.toHaveBeenCalled();
});
