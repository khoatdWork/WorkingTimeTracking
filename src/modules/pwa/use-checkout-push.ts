"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

const URL = process.env.NEXT_PUBLIC_PUSH_WORKER_URL;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_PUSH_VAPID_KEY;
const OWNER = "du-gio.push-owner.v1";

async function send(user: User, method: "PUT" | "DELETE", body: object) {
  const response = await fetch(`${URL}/reminder`, {
    method,
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Không kết nối được dịch vụ nhắc giờ về.");
}

export function useCheckoutPush(user: User | null, version: number | null, start: number | null, ready: boolean) {
  const configured = !!(URL && PUBLIC_KEY);
  const [owner, setOwner] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [syncError, setSyncError] = useState(false);
  const enabled = !!user && owner === user.uid;

  useEffect(() => {
    if (!configured || !ready || !("PushManager" in window) || !("Notification" in window)) return;
    let current = true;
    void navigator.serviceWorker.ready.then(async (registration) => {
      const subscription = await registration.pushManager.getSubscription();
      if (!current) return;
      setSupported(true);
      setOwner(subscription && Notification.permission === "granted" ? localStorage.getItem(OWNER) : null);
    }).catch(() => {});
    return () => { current = false; };
  }, [configured, ready]);

  useEffect(() => {
    if (!configured || !user || version === null) return;
    let current = true;
    let running = false;
    let done = false;
    let retry: ReturnType<typeof setTimeout>;
    const sync = async () => {
      if (!current || running || done || !navigator.onLine) return;
      running = true;
      try {
        await send(user, "PUT", { version, start });
        done = true;
        if (current) setSyncError(false);
      } catch {
        if (current) {
          setSyncError(true);
          clearTimeout(retry);
          retry = setTimeout(sync, 30_000);
        }
      } finally {
        running = false;
      }
    };
    void sync();
    window.addEventListener("online", sync);
    return () => {
      current = false;
      clearTimeout(retry);
      window.removeEventListener("online", sync);
    };
  }, [configured, user, version, start, enabled]);

  async function toggle() {
    if (!user || version === null || !PUBLIC_KEY || busy) return;
    setBusy(true);
    setError("");
    try {
      if (!enabled && await Notification.requestPermission() !== "granted") {
        setError("Hãy cho phép thông báo cho Đủ giờ trong cài đặt của thiết bị.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      if (enabled) {
        if (existing) {
          await send(user, "DELETE", { endpoint: existing.endpoint });
          await existing.unsubscribe();
        }
        localStorage.removeItem(OWNER);
        setOwner(null);
      } else {
        // A browser subscription belongs to the account that granted permission here.
        if (existing && owner && owner !== user.uid) await existing.unsubscribe();
        const subscription = await registration.pushManager.getSubscription() ??
          await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PUBLIC_KEY });
        await send(user, "PUT", { endpoint: subscription.endpoint, version, start });
        localStorage.setItem(OWNER, user.uid);
        setOwner(user.uid);
      }
    } catch {
      setError("Chưa thay đổi được quyền nhắc giờ về. Kiểm tra kết nối rồi thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return { configured, supported, enabled, busy, error, syncError: enabled && syncError, toggle };
}
