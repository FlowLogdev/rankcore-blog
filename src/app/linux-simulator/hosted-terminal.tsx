"use client";

import { useEffect, useRef, useState } from "react";
import type { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";

export function HostedTerminal() {
  const screen = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!opened) return;
    const abort = new AbortController();
    let socket: WebSocket | undefined;
    let term: Terminal | undefined;
    let observer: ResizeObserver | undefined;

    async function connect() {
      try {
        const result = await fetch("/api/linux-simulator/connect", {
          method: "POST", signal: abort.signal,
        });
        if (!result.ok) throw new Error(result.status === 403
          ? "Your pass has expired or used its terminal hours."
          : "The VM host is unavailable. Try again shortly.");
        const { url, ticket } = await result.json();
        const [{ Terminal }, { FitAddon }] = await Promise.all([
          import("@xterm/xterm"), import("@xterm/addon-fit"),
        ]);
        if (abort.signal.aborted || !screen.current) return;
        term = new Terminal({
          cursorBlink: true, fontSize: 14,
          theme: { background: "#080d14", foreground: "#d9f4ec", cursor: "#78f6bb" },
        });
        const fit = new FitAddon();
        term.loadAddon(fit);
        term.open(screen.current);
        fit.fit();
        observer = new ResizeObserver(() => fit.fit());
        observer.observe(screen.current);
        socket = new WebSocket(url);
        socket.binaryType = "arraybuffer";
        socket.onopen = () => socket?.send(ticket);
        socket.onmessage = ({ data }) => {
          if (typeof data === "string") {
            setStatus(data);
            if (data === "Connected") term?.focus();
          } else {
            term?.write(new Uint8Array(data));
          }
        };
        socket.onerror = () => setStatus("The VM connection was interrupted.");
        socket.onclose = ({ reason }) => setStatus(reason || "Disconnected. Reconnect to resume.");
        term.onData((data) => {
          if (socket?.readyState === WebSocket.OPEN) socket.send(data);
        });
      } catch (error) {
        if (!abort.signal.aborted) setStatus(error instanceof Error ? error.message : "Connection unavailable.");
      }
    }

    function disconnectOnLeave() { socket?.close(1000); }
    window.addEventListener("pagehide", disconnectOnLeave);
    void connect();
    return () => {
      abort.abort();
      window.removeEventListener("pagehide", disconnectOnLeave);
      if (socket) { socket.onclose = null; socket.onerror = null; socket.onmessage = null; socket.close(); }
      observer?.disconnect();
      term?.dispose();
    };
  }, [opened]);

  return (
    <div className="mt-5">
      <button className="btn" onClick={() => {
        setStatus(opened ? "" : "Connecting to your machine…");
        setOpened(!opened);
      }}>{opened ? "Disconnect" : "Open terminal"}</button>
      {opened && <>
        <p role="status" className="my-3 text-sm text-muted">{status}</p>
        <div ref={screen} className="h-[380px] overflow-hidden rounded-lg border border-line bg-[#080d14] p-2" aria-label="Linux terminal" />
      </>}
    </div>
  );
}
