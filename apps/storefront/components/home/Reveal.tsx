"use client";

import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import styles from "./Reveal.module.css";

/**
 * Editorial reveal, "Nocturne" (decision 0009). Content arrives once, when it scrolls into view:
 * - "rise" (default): drifts up into place, its pictures fading in;
 * - "cascade": its direct children rise one after another;
 * - "unveil": a photograph is uncovered from its lower edge while it settles from a slight enlargement.
 * Text is never faded, only moved, so it keeps full contrast at every frame. The server renders everything
 * visible, so nothing is hidden without JavaScript; whatever is already on screen
 * at load is left alone, and reduced motion turns it off. Uses transitions, never paused animations, so the page
 * is always at rest once they finish.
 */
export function Reveal({
  className,
  children,
  kind = "rise",
  as: Tag = "div",
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, "className" | "children"> & {
  className?: string | undefined;
  children: ReactNode;
  kind?: "rise" | "cascade" | "unveil";
  as?: "div" | "ul" | "li" | "section";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight) return; // already in view: don't hide it
    el.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset.reveal = "shown";
        observer.disconnect();
      },
      // Tall blocks (a product grid) never reach a large share of the viewport: start as their top arrives.
      { threshold: 0, rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const Element = Tag as "div";
  return (
    <Element
      {...rest}
      ref={ref as React.RefObject<HTMLDivElement>}
      className={[styles.reveal, styles[kind], className ?? ""].filter(Boolean).join(" ")}
    >
      {children}
    </Element>
  );
}
