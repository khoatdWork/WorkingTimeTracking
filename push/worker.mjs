import { createRemoteJWKSet, importJWK, jwtVerify, SignJWT } from "jose";

const firebaseKeys = createRemoteJWKSet(new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
));
const HOUR = 3_600_000;

export function isPushEndpoint(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname;
    return url.protocol === "https:" && !url.port && !url.username && !url.password &&
      !url.search && !url.hash && url.pathname.length > 1 && (
        host === "fcm.googleapis.com" ||
        host === "updates.push.services.mozilla.com" ||
        host === "web.push.apple.com" || host.endsWith(".push.apple.com") ||
        host.endsWith(".notify.windows.com")
      );
  } catch {
    return false;
  }
}

export function reminderDue(start, now) {
  return start === null || start <= now - 24 * HOUR ? null : start + 8 * HOUR;
}

export function initializeReminders(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS reminders (
    uid TEXT PRIMARY KEY, endpoint TEXT NOT NULL UNIQUE,
    version INTEGER NOT NULL, start INTEGER, attempt INTEGER
  )`);
  sql.exec("CREATE INDEX IF NOT EXISTS reminders_due ON reminders (attempt) WHERE attempt IS NOT NULL");
}

export function updateReminder(sql, uid, { endpoint, version, start }, now) {
  const due = reminderDue(start, now);
  if (endpoint) {
    sql.exec(`
      INSERT INTO reminders (uid, endpoint, version, start, attempt) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        endpoint = excluded.endpoint,
        version = MAX(reminders.version, excluded.version),
        start = CASE WHEN excluded.version >= reminders.version THEN excluded.start ELSE reminders.start END,
        attempt = CASE WHEN excluded.version >= reminders.version AND reminders.start IS NOT excluded.start
          THEN excluded.attempt ELSE reminders.attempt END
    `, uid, endpoint, version, start, due);
  } else {
    sql.exec(`
      UPDATE reminders SET version = ?, attempt = CASE WHEN start IS NOT ? THEN ? ELSE attempt END, start = ?
      WHERE uid = ? AND version <= ?
    `, version, start, due, start, uid, version);
  }
}

export async function deliver(sql, env, now) {
  const results = [...sql.exec(
    "SELECT uid, endpoint, start, attempt FROM reminders WHERE attempt <= ? ORDER BY attempt LIMIT 25", now,
  )];
  if (!results.length) return;
  const key = await importJWK(JSON.parse(env.VAPID_PRIVATE_JWK), "ES256");
  await Promise.all(results.map(async ({ uid, endpoint, start, attempt }) => {
    const lease = now + 2 * 60_000;
    const claim = sql.exec(
      "UPDATE reminders SET attempt = ? WHERE uid = ? AND endpoint = ? AND start = ? AND attempt = ?",
      lease, uid, endpoint, start, attempt,
    );
    if (!claim.rowsWritten) return;
    if (start <= now - 24 * HOUR) {
      finish();
      return;
    }
    try {
      const token = await new SignJWT({ sub: env.VAPID_SUBJECT })
        .setProtectedHeader({ alg: "ES256" }).setAudience(new URL(endpoint).origin)
        .setExpirationTime("12h").sign(key);
      const result = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `vapid t=${token}, k=${env.VAPID_PUBLIC_KEY}`, TTL: "300" },
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      if (result.status === 404 || result.status === 410) {
        sql.exec("DELETE FROM reminders WHERE uid = ? AND endpoint = ? AND attempt = ?", uid, endpoint, lease);
      } else if (result.ok || (result.status >= 400 && result.status < 500 && result.status !== 429)) {
        finish();
      }
    } catch {
      // The lease also delays retry if the push provider is temporarily unreachable.
    }
    function finish() {
      sql.exec("UPDATE reminders SET attempt = NULL WHERE uid = ? AND attempt = ? AND start = ?", uid, lease, start);
    }
  }));
}

const worker = {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (origin !== env.APP_ORIGIN || new URL(request.url).pathname !== "/reminder")
      return new Response(null, { status: 404 });
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Vary": "Origin",
      "Cache-Control": "no-store",
    };
    const reply = (status) => new Response(null, { status, headers });
    if (request.method === "OPTIONS") return reply(204);
    if (request.method !== "PUT" && request.method !== "DELETE") return reply(405);
    let uid;
    try {
      const auth = request.headers.get("Authorization");
      if (!auth?.startsWith("Bearer ")) return reply(401);
      const { payload } = await jwtVerify(auth.slice(7), firebaseKeys, {
        algorithms: ["RS256"], audience: env.FIREBASE_PROJECT_ID,
        issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
        requiredClaims: ["sub", "exp", "iat"],
      });
      uid = payload.sub;
      if (!uid || uid.length > 128) return reply(401);
    } catch {
      return reply(401);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return reply(400);
    }
    if (!body || typeof body !== "object") return reply(400);
    const { endpoint, version, start } = body;
    if (endpoint !== undefined && !isPushEndpoint(endpoint)) return reply(400);
    const reminders = env.REMINDERS.getByName("office");
    if (request.method === "DELETE") {
      if (!endpoint) return reply(400);
      try {
        await reminders.remove(uid, endpoint);
        return reply(204);
      } catch {
        return reply(503);
      }
    }
    const now = Date.now();
    if (!Number.isSafeInteger(version) || version < 0 ||
      (start !== null && (!Number.isSafeInteger(start) || start < 0 || start > now + 60_000))) return reply(400);
    try {
      await reminders.update(uid, body, now);
      return reply(204);
    } catch {
      return reply(503);
    }
  },
  scheduled(_event, env, context) {
    context.waitUntil(env.REMINDERS.getByName("office").sendDue());
  },
};

export default worker;
