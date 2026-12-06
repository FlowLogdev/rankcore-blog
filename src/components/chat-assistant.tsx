"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { usePathname } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { MAX_MESSAGE_CHARS } from "@/lib/assistant/constants";
import { currentPostSlug } from "@/lib/assistant/slug";
import { assistantMessages } from "@/lib/localization/assistant";
import type { Locale } from "@/lib/localization/locale";
import { MAIN_SITE } from "@/lib/site";

function allowedHref(href?: string) {
  if (!href) return false;
  try {
    const url = new URL(href, "https://blog.rankcore.ai");
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname;
    return (
      host === "blog.rankcore.ai" ||
      host === "rankcore.ai" ||
      host === "www.rankcore.ai" ||
      host.endsWith(".rankcore.ai")
    );
  } catch {
    return false;
  }
}

function AssistantMarkdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) =>
          allowedHref(href) ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ) : (
            <span>{children}</span>
          ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

export function ChatAssistant({ locale = "en" }: { locale?: Locale }) {
  const labels = assistantMessages[locale];
  const pathname = usePathname();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const pageSlug = currentPostSlug(pathname);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/assistant",
        prepareSendMessagesRequest: ({ id, messages, body, trigger, messageId }) => ({
          body: {
            ...body,
            id,
            messages,
            trigger,
            messageId,
            slug: pageSlug,
          },
        }),
      }),
    [pageSlug],
  );

  const { messages, sendMessage, status, error, stop } = useChat({ transport });

  const busy = status === "submitted" || status === "streaming";
  const charsLeft = MAX_MESSAGE_CHARS - input.length;
  const remainingLabel = charsLeft <= 80 ? labels.remaining(charsLeft) : "";

  const hidden = pathname?.startsWith("/admin");

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (busy) stop();
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, busy, stop]);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, status, open]);

  if (hidden) return null;

  function submit() {
    const text = input.trim();
    if (!text || busy) return;
    if (text.length > MAX_MESSAGE_CHARS) return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="rc-assistant">
      {open ? (
        <div
          ref={panelRef}
          id="rc-assistant-panel"
          className="rc-assistant-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <header className="rc-assistant-head">
            <div className="brand-mark" aria-hidden="true" />
            <div>
              <h2 id={titleId}>RankCore Assistant</h2>
              <p>{labels.description}</p>
            </div>
            <button
              type="button"
              className="rc-assistant-icon-btn"
              aria-label={labels.close}
              onClick={() => {
                if (busy) stop();
                setOpen(false);
                launcherRef.current?.focus();
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div ref={logRef} className="rc-assistant-log" aria-live="polite">
            {messages.length === 0 ? (
              <div className="rc-assistant-msg assistant">
                <p>
                  {labels.greeting}
                </p>
              </div>
            ) : null}
            {messages.map((message) => {
              const text = message.parts
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join("\n")
                .trim();
              if (!text && message.role === "assistant" && busy) return null;
              return (
                <div key={message.id} className={`rc-assistant-msg ${message.role}`}>
                  <p className="rc-assistant-who">
                    {message.role === "user" ? labels.you : "RankCore Assistant"}
                  </p>
                  {message.role === "assistant" ? (
                    text ? (
                      <AssistantMarkdown text={text} />
                    ) : (
                      <p>
                        {labels.incomplete}
                        <a href={MAIN_SITE} target="_blank" rel="noopener noreferrer">
                          rankcore.ai
                        </a>
                        .
                      </p>
                    )
                  ) : (
                    <p>{text}</p>
                  )}
                </div>
              );
            })}
            {status === "submitted" ? (
              <p className="rc-assistant-status" role="status">
                {labels.searching}
              </p>
            ) : null}
            {error ? (
              <p className="rc-assistant-error" role="alert">
                {labels.error}
                <a href={MAIN_SITE} target="_blank" rel="noopener noreferrer">
                  rankcore.ai
                </a>
                .
              </p>
            ) : null}
          </div>

          <form
            className="rc-assistant-form"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <label htmlFor="rc-assistant-input" className="sr-only">
              {labels.question}
            </label>
            <textarea
              id="rc-assistant-input"
              ref={inputRef}
              className="rc-assistant-input"
              rows={2}
              maxLength={MAX_MESSAGE_CHARS}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
              disabled={busy}
              placeholder={labels.placeholder}
              autoComplete="off"
            />
            <div className="rc-assistant-actions">
              <span className="rc-assistant-count" aria-live="polite">
                {remainingLabel}
              </span>
              {busy ? (
                <button type="button" className="btn btn-ghost" onClick={() => stop()}>
                  {labels.stop}
                </button>
              ) : (
                <button type="submit" className="btn" disabled={!input.trim() || input.trim().length > MAX_MESSAGE_CHARS}>
                  {labels.send}
                </button>
              )}
            </div>
          </form>
        </div>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className="rc-assistant-launcher"
        aria-expanded={open}
        aria-controls="rc-assistant-panel"
        aria-label={open ? labels.opened : labels.open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="brand-mark" aria-hidden="true" />
        <span>{labels.ask}</span>
      </button>
    </div>
  );
}
