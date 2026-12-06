"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { applyToggle, nextReactionOp, parseSnapshot } from "@/lib/reactions/toggle";
import { messages } from "@/lib/localization/messages";
import type { Locale } from "@/lib/localization/locale";
import { REACTIONS, type ReactionName, type ReactionSnapshot } from "@/lib/reactions/types";

const reactionLabels = { up: "thumbsUp", down: "thumbsDown", heart: "heart" } as const;

type Variant = "compact" | "full";

type ReactionsContextValue = {
  snapshot: ReactionSnapshot;
  busy: boolean;
  error: string | null;
  errorVariant: Variant | null;
  toggle: (reaction: ReactionName, variant: Variant) => void;
};

const ReactionsContext = createContext<ReactionsContextValue | null>(null);

function ThumbIcon({ direction, filled }: { direction: "up" | "down"; filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className={direction === "down" ? "post-reaction-flip" : undefined}>
      <path
        d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PostReactionsProvider({
  postId,
  initial,
  children,
}: {
  postId: string;
  initial: ReactionSnapshot;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorVariant, setErrorVariant] = useState<Variant | null>(null);
  const serverRef = useRef(initial);
  const desiredRef = useRef(initial);
  const variantRef = useRef<Variant>("full");
  const pumping = useRef(false);

  async function pump() {
    if (pumping.current) return;
    pumping.current = true;
    setBusy(true);
    try {
      for (let step = 0; step < 4; step += 1) {
        const op = nextReactionOp(serverRef.current, desiredRef.current);
        if (!op) break;
        const res = await fetch(`/api/posts/${postId}/reactions`, {
          method: op.method,
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ reaction: op.reaction }),
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok) throw new Error("save failed");
        const next = parseSnapshot(await res.json());
        if (!next) throw new Error("bad response");
        serverRef.current = next;
        if (!nextReactionOp(next, desiredRef.current)) {
          desiredRef.current = next;
          setSnapshot(next);
        }
      }
      if (nextReactionOp(serverRef.current, desiredRef.current)) {
        throw new Error("reaction state did not converge");
      }
    } catch {
      desiredRef.current = serverRef.current;
      setSnapshot(serverRef.current);
      setError("Couldn't save that reaction. Please try again.");
      setErrorVariant(variantRef.current);
    } finally {
      pumping.current = false;
      setBusy(false);
      if (nextReactionOp(serverRef.current, desiredRef.current)) {
        void pump();
      }
    }
  }

  function toggle(reaction: ReactionName, variant: Variant) {
    variantRef.current = variant;
    const next = applyToggle(desiredRef.current, reaction);
    desiredRef.current = next;
    setSnapshot(next);
    setError(null);
    void pump();
  }

  return (
    <ReactionsContext.Provider value={{ snapshot, busy, error, errorVariant, toggle }}>
      {children}
    </ReactionsContext.Provider>
  );
}

export function PostReactions({ variant, locale = "en" }: { variant: Variant; locale?: Locale }) {
  const text = messages[locale];
  const ctx = useContext(ReactionsContext);
  if (!ctx) return null;
  const { snapshot, busy, error, errorVariant, toggle } = ctx;
  const showError = Boolean(error) && errorVariant === variant;

  return (
    <div
      className={`post-reactions${variant === "compact" ? " is-compact" : " is-full"}`}
      role="group"
      aria-label={variant === "compact" ? text.postReactions : text.endReactions}
      aria-busy={busy}
    >
      {REACTIONS.map((reaction) => {
        const active = snapshot.mine[reaction];
        const count = snapshot.counts[reaction];
        return (
          <button
            key={reaction}
            type="button"
            className={`post-reaction is-${reaction}${active ? " is-active" : ""}`}
            aria-pressed={active}
            aria-label={`${text[reactionLabels[reaction]]}, ${count}`}
            onClick={() => toggle(reaction, variant)}
          >
            {reaction === "heart" ? (
              <HeartIcon filled={active} />
            ) : (
              <ThumbIcon direction={reaction} filled={active} />
            )}
            <span className="post-reaction-count">{count}</span>
          </button>
        );
      })}
      {showError ? (
        <p role="alert" className="post-reaction-error">
          {text.reactionError}
        </p>
      ) : null}
    </div>
  );
}
