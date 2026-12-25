/**
 * Shared checks for decorative motion and effects (decision 0009). Browser-only: call from effects, never while
 * rendering on the server.
 */

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
  userAgentData?: { brands?: { brand: string }[] };
};

/** The shopper asked the system for less motion. */
export function prefersReducedMotion(): boolean {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/** Motion paused with the page's pause control (WCAG 2.2.2). */
export function motionPaused(): boolean {
  return document.documentElement.hasAttribute("data-motion-paused");
}

/**
 * A phone or computer that should get still images instead of running effects: Data Saver on, 2 GB of memory or
 * less, or two processor cores or fewer. Browsers that don't report a value are given the benefit of the doubt;
 * the aurora also measures its own frame rate and stops if it can't keep up.
 */
export function isLowPowerDevice(): boolean {
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) return true;
  return false;
}

/**
 * Chromium is the only engine that renders SVG filters in backdrop-filter (the liquid glass). Others report
 * support but draw nothing, so they get frosted glass instead.
 */
export function isChromium(): boolean {
  const brands = (navigator as NavigatorHints).userAgentData?.brands ?? [];
  return brands.some((b) => /Chromium/i.test(b.brand));
}
