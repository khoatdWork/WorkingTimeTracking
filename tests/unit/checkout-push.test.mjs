import { generateKeyPairSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { SignJWT } from "jose";
import { afterEach, expect, it, vi } from "vitest";
import worker, { deliver, initializeReminders, isPushEndpoint, updateReminder } from "../../push/worker.mjs";

const start = Date.UTC(2026, 11, 5, 1);
const due = start + 8 * 3_600_000;
const endpoint = "https://fcm.googleapis.com/fcm/send/test";

function storage(db) {
  const sql = {
    exec(query, ...params) {
      const statement = db.prepare(query);
      return /^SELECT/i.test(query)
        ? statement.iterate(...params)
        : { rowsWritten: statement.run(...params).changes };
    },
  };
  initializeReminders(sql);
  return sql;
}

afterEach(() => vi.unstubAllGlobals());

it("sends only when due, retries temporary errors, and never rearms the same ca", async () => {
  using db = new DatabaseSync(":memory:");
  const sql = storage(db);
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const env = {
    VAPID_PRIVATE_JWK: JSON.stringify(privateKey.export({ format: "jwk" })),
    VAPID_PUBLIC_KEY: "fixture-key",
    VAPID_SUBJECT: "mailto:test@example.com",
  };
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  updateReminder(sql, "user", { endpoint, version: 1, start }, start);
  await deliver(sql, env, due - 1);
  expect(fetch).not.toHaveBeenCalled();
  await deliver(sql, env, due);
  await deliver(sql, env, due + 60_000);
  expect(fetch).toHaveBeenCalledTimes(1);
  await deliver(sql, env, due + 120_000);
  updateReminder(sql, "user", { version: 2, start }, due);
  await deliver(sql, env, due + 240_000);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[0][0]).toBe(endpoint);
  expect(fetch.mock.calls[0][1].headers.Authorization).toMatch(/^vapid t=.+, k=fixture-key$/);
});

it("ignores stale versions after checkout and only permits known HTTPS endpoints", async () => {
  using db = new DatabaseSync(":memory:");
  const sql = storage(db);
  updateReminder(sql, "user", { endpoint, version: 1, start }, start);
  updateReminder(sql, "user", { version: 3, start: null }, due);
  updateReminder(sql, "user", { version: 2, start }, due);
  expect(db.prepare("SELECT start, attempt FROM reminders").get()).toEqual({ start: null, attempt: null });
  expect(isPushEndpoint(endpoint)).toBe(true);
  expect(isPushEndpoint("https://web.push.apple.com/token")).toBe(true);
  expect(isPushEndpoint("https://fcm.googleapis.com.attacker.example/token")).toBe(false);
  expect(isPushEndpoint("https://user@fcm.googleapis.com/token")).toBe(false);
  const env = { APP_ORIGIN: "https://khoatdwork.github.io" };
  const response = await worker.fetch(new Request("https://app.example/reminder", {
    method: "PUT", headers: { Origin: env.APP_ORIGIN },
  }), env);
  expect(response.status).toBe(401);
});

it("uses the UID from a project-signed token and rejects mismatched audiences", async () => {
  const firebaseProject = "fixture";
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "fixture" };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ keys: [jwk] })));
  const update = vi.fn();
  const env = {
    APP_ORIGIN: "https://app.example", FIREBASE_PROJECT_ID: firebaseProject,
    REMINDERS: { getByName: () => ({ update }) },
  };
  const request = async (audience) => {
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: jwk.kid })
      .setIssuer(`https://securetoken.google.com/${firebaseProject}`)
      .setAudience(audience).setSubject("authenticated-owner").setIssuedAt().setExpirationTime("5m")
      .sign(privateKey);
    return worker.fetch(new Request("https://push.example/reminder", {
      method: "PUT", headers: { Origin: env.APP_ORIGIN, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ endpoint, version: 3, start: null, uid: "untrusted-owner" }),
    }), env);
  };
  expect((await request("wrong-project")).status).toBe(401);
  expect((await request(firebaseProject)).status).toBe(204);
  expect(update).toHaveBeenCalledExactlyOnceWith("authenticated-owner", expect.objectContaining({ version: 3 }), expect.any(Number));
});
