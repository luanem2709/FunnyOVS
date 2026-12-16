import { expect, it } from "vitest";
import { AiHub } from "../src/server/ai/hub.js";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

function fixture(model: string) {
  const calls: string[] = [];
  const hub = new AiHub({
    dataDir: join(tmpdir(), randomUUID()),
    env: { OFFICE_LOCAL_ONLY: "1", OFFICE_LLM_BASE_URL: "https://example.invalid", OPENAI_API_KEY: "dummy" },
    fetchImpl: async (url, init) => {
      calls.push(String(url));
      expect(init?.redirect).toBe("error");
      expect(new Headers(init?.headers).has("authorization")).toBe(false);
      if (String(url).endsWith("/models")) return Response.json({ data: [{ id: model }] });
      expect(JSON.parse(String(init?.body)).model).toBe("Qwen3-4B");
      return Response.json({ choices: [{ message: { content: "OK" } }] });
    },
  });
  return { hub, calls };
}

it("uses only loopback Qwen even with a custom cloud provider configured", async () => {
  const { hub, calls } = fixture("Qwen3-4B");
  expect((await hub.status()).map(p => p.id)).toEqual(["llamacpp"]);
  expect((await hub.chat([{ role: "user", content: "Hi" }])).text).toBe("OK");
  expect(calls).toEqual(["http://127.0.0.1:8174/v1/models", "http://127.0.0.1:8174/v1/chat/completions"]);
});

it("fails closed when Qwen is missing and does not start OmniRoute", async () => {
  const { hub, calls } = fixture("other");
  await expect(hub.chat([{ role: "user", content: "Hi" }])).rejects.toMatchObject({ code: "NO_PROVIDER" });
  expect((await hub.startOmniRoute()).ok).toBe(false);
  expect(calls).toEqual(["http://127.0.0.1:8174/v1/models"]);
});
