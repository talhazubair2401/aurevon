"use client";

import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";

/**
 * Depth on scroll (decision 0009). While the element is on screen, its position in the viewport is written to
 * the custom property --av-drift, from -1 (just entering from below) through 0 (centred) to 1 (leaving at the
 * top); CSS decides what moves and how far. Written through the CSS object model, which the style policy
 * allows (decision 0005: no style attributes). Off for reduced motion and while motion is paused (WCAG 2.2.2).
 */
export function Parallax({
  className,
  children,
  as: Tag = "div",
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, "className" | "children"> & {
  className?: string | undefined;
  children: ReactNode;
  as?: "div" | "section" | "figure";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    const paused = () =>
      Boolean(reduce?.matches) || document.documentElement.hasAttribute("data-motion-paused");
    const measure = () => {
      frame = 0;
      if (!visible) return;
      if (paused()) {
        el.style.setProperty("--av-drift", "0");
        return;
      }
      const box = el.getBoundingClientRect();
      const view = window.innerHeight || 1;
      const centre = box.top + box.height / 2;
      const drift = Math.max(-1, Math.min(1, (view / 2 - centre) / (view / 2 + box.height / 2)));
      el.style.setProperty("--av-drift", drift.toFixed(4));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      request();
    });
    observer.observe(el);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    document.addEventListener("aurevon:motion", request);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      document.removeEventListener("aurevon:motion", request);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  const Element = Tag as "div";
  return (
    <Element {...rest} ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </Element>
  );
}
