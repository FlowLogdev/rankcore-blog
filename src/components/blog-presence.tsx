"use client";

import { useEffect } from "react";

export function BlogPresence({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn || location.hostname !== "blog.rankcore.ai") return;
    let lastSent = 0;

    function report() {
      if (document.visibilityState !== "visible" || Date.now() - lastSent < 60000) return;
      lastSent = Date.now();
      void fetch("/api/status-presence", { method: "POST", keepalive: true }).catch(() => {});
    }

    report();
    const timer = window.setInterval(report, 60000);
    document.addEventListener("visibilitychange", report);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", report);
    };
  }, [signedIn]);

  return null;
}
