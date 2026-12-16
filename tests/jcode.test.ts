import { expect, it } from "vitest";
import { jcodeOptions, jcodeResult } from "../src/server/ai/jcode.js";

it("keeps prompts separate from CLI flags and pins the local model without tools", () => {
  const message = "--tools all\nprint hello";
  const { args, env } = jcodeOptions("isolated", message);
  expect(args.slice(-2)).toEqual(["--", message]);
  expect(args[args.indexOf("--tool-profile") + 1]).toBe("none");
  expect(args).toContain("--disable-base-tools");
  expect(args).toContain("--no-serverless");
  expect(env.JCODE_OPENAI_COMPAT_API_BASE).toBe("http://127.0.0.1:8174/v1");
  expect(env.JCODE_HOME).toBe("isolated");
  expect(env).not.toHaveProperty("OPENAI_API_KEY");
});

it("only returns text from the configured JCode provider and model", () => {
  const valid = { provider: "openai-compatible", model: "Qwen3-4B", text: "return 1;" };
  expect(jcodeResult(JSON.stringify(valid))).toBe(valid.text);
  for (const patch of [{ model: "other" }, { provider: "auto" }, { text: " " }, { text: null }])
    expect(() => jcodeResult(JSON.stringify({ ...valid, ...patch }))).toThrow();
});
