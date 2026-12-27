import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useSession } from "@/hooks/useSession";

/** Event the layout listens to for the sidebar count. */
export const APP_ORDERS_COUNT_EVENT = "rush-app-orders-count";
const SEEN_KEY = "rush-app-orders-seen";
const INIT_KEY = "rush-app-orders-seen-init";
const POLL_MS = 8000;

type Row = { id: string; order_no: string; fulfillment: string };

function readSeen(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]") as string[]); } catch { return new Set(); }
}
function writeSeen(ids: string[]) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids)); localStorage.setItem(INIT_KEY, "1"); } catch { /* private mode */ }
}

/**
 * Watches the branch's app orders from any POS screen: three-tone chime, a browser
 * notification and the sidebar count. No refresh needed.
 * Browsers block sound until the page has had one tap or keypress, so the audio
 * context is unlocked on the first interaction; notifications need one permission grant.
 */
export function AppOrderAlerts() {
  const { user } = useSession();
  const { data } = useProfile(user?.id);
  const allowed = !!(data?.isApproved && data?.profile?.branch_id);
  const audio = useRef<AudioContext | null>(null);
  const worker = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => { worker.current = registration; })
      .catch(() => { /* no service worker: fall back to page notifications */ });
  }, []);

  useEffect(() => {
    const unlock = () => {
      try {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        audio.current = audio.current ?? new Ctor();
        void audio.current.resume();
      } catch { /* no audio device */ }
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);

  useEffect(() => {
    if (!allowed) return;
    let stopped = false;

    const chime = () => {
      const ctx = audio.current;
      if (!ctx) return;
      try {
        const start = ctx.currentTime;
        [880, 1046, 1318].forEach((frequency, index) => {
          const at = start + index * 0.22;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(at);
          osc.stop(at + 0.22);
        });
      } catch { /* ignore */ }
    };

    const announce = (rows: Row[]) => {
      chime();
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const first = rows[0];
      const body = rows.length === 1
        ? `${first.order_no} · ${first.fulfillment === "delivery" ? "توصيل" : "استلام من المحل"}`
        : `${rows.length} طلبات جديدة بانتظار المراجعة`;
      const options = { body, tag: "rush-app-order", data: { url: "/app-orders" } };
      void (async () => {
        try {
          // Android Chrome refuses the page constructor, so prefer the service worker.
          const registration = worker.current
            ?? (navigator.serviceWorker ? await navigator.serviceWorker.ready.catch(() => null) : null);
          if (registration && typeof registration.showNotification === "function") {
            await registration.showNotification("طلب جديد من التطبيق", options);
            return;
          }
          new Notification("طلب جديد من التطبيق", options);
        } catch { /* the chime still played */ }
      })();
    };

    const poll = async () => {
      const { data: rows, error } = await supabase
        .from("app_orders")
        .select("id, order_no, fulfillment")
        .eq("status", "new")
        .order("created_at", { ascending: false })
        .limit(20);
      if (stopped || error) return;
      const fresh = (rows ?? []) as Row[];
      window.dispatchEvent(new CustomEvent(APP_ORDERS_COUNT_EVENT, { detail: { count: fresh.length } }));
      const initialised = (() => { try { return localStorage.getItem(INIT_KEY) === "1"; } catch { return false; } })();
      if (initialised) {
        const seen = readSeen();
        const unseen = fresh.filter((row) => !seen.has(row.id));
        if (unseen.length) announce(unseen);
      }
      writeSeen(fresh.map((row) => row.id));
    };

    void poll();
    const timer = setInterval(() => void poll(), POLL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void poll(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [allowed]);

  return null;
}
