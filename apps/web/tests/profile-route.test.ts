import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/profile/route";

const lookup = () => GET(new Request("http://x/api/profile?name=Notch"));
const player = () =>
  Response.json({ id: "069a79f444e94726a5befca90e38aaf5", name: "Notch" });

beforeEach(() => vi.stubEnv("HYPIXEL_API_KEY", "test-key"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("says lookup is unavailable when Hypixel rejects the key", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(player())
      .mockResolvedValueOnce(new Response("{}", { status: 403 })),
  );
  const response = await lookup();
  expect(response.status).toBe(503);
  expect((await response.json()).message).toMatch(/temporarily unavailable/);
});

// Cloudflare replaces the body of 502 and 504 responses with its own page.
it("reports upstream failures with a status Cloudflare leaves alone", async () => {
  const failures = [
    vi.fn().mockResolvedValue(new Response("", { status: 500 })),
    vi.fn().mockResolvedValue(Response.json({ id: "bad" })),
    vi
      .fn()
      .mockResolvedValueOnce(player())
      .mockResolvedValueOnce(new Response("", { status: 500 })),
    vi.fn().mockRejectedValue(new Error("offline")),
  ];
  for (const fetch of failures) {
    vi.stubGlobal("fetch", fetch);
    expect((await lookup()).status).toBe(503);
  }
});
