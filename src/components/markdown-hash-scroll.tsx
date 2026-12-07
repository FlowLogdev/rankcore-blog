"use client";

import { useEffect } from "react";

function headingTarget(): HTMLElement | null {
  const hash = window.location.hash;
  if (hash.length < 2) return null;
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    return null;
  }
  const el = document.getElementById(id);
  if (!el || !el.closest(".rc-markdown")) return null;
  const tag = el.tagName;
  if (tag !== "H2" && tag !== "H3" && tag !== "H4") return null;
  return el;
}

/** Scroll a post heading into view when the URL hash or an in-page link targets it. */
export function MarkdownHashScroll() {
  useEffect(() => {
    let observer: MutationObserver | null = null;
    let timer = 0;
    const stop = () => {
      observer?.disconnect();
      observer = null;
      window.clearTimeout(timer);
    };
    const scroll = () => {
      const el = headingTarget();
      if (!el) return false;
      el.scrollIntoView();
      return true;
    };
    const watch = () => {
      stop();
      if (scroll() || window.location.hash.length < 2) return;
      observer = new MutationObserver(() => {
        if (scroll()) stop();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      timer = window.setTimeout(stop, 4000);
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || !anchor.closest(".rc-markdown")) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("#") || href.length < 2) return;
      let id = href.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        return;
      }
      const el = document.getElementById(id);
      if (!el || (el.tagName !== "H2" && el.tagName !== "H3" && el.tagName !== "H4")) return;
      requestAnimationFrame(() => el.scrollIntoView());
    };
    watch();
    window.addEventListener("hashchange", watch);
    document.addEventListener("click", onClick);
    return () => {
      stop();
      window.removeEventListener("hashchange", watch);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
