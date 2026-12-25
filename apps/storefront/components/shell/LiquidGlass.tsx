"use client";

import { useEffect, useRef, useState } from "react";
import { isChromium, isLowPowerDevice } from "@/lib/motion";
import styles from "./Shell.module.css";

/**
 * Liquid glass for the header capsule. Whatever scrolls under it is bent at the rim like light through a thick
 * lens, with a faint colour split at the very edge; the middle stays clear and readable.
 *
 * How: an SVG filter used as the capsule's backdrop-filter. A displacement map, drawn once per size on a canvas,
 * pushes each rim pixel to sample the page from further inside the capsule, most strongly at the edge. Red, green
 * and blue are bent by slightly different amounts for the colour split. Only Chromium renders SVG filters in
 * backdrop-filter; every other browser, and low-power devices, keep the frosted glass from Shell.module.css.
 * Styles are written through the CSS object model, which the style policy allows (decision 0005).
 */

const FILTER_ID = "av-liquid-glass";
/** Strongest bend at the rim, in CSS pixels (half the displacement scale). */
const BEND = 22;

type Map = { width: number; height: number; href: string };

/** Lens profile of a rounded capsule: offsets point inward, growing towards the edge (quadratic falloff). */
function drawMap(width: number, height: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const image = ctx.createImageData(width, height);
  const hx = width / 2;
  const hy = height / 2;
  const radius = Math.min(hx, hy);
  const bezel = Math.max(8, Math.min(height * 0.42, 26));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const qx = Math.abs(px) - hx + radius;
      const qy = Math.abs(py) - hy + radius;
      let distance: number;
      let nx: number;
      let ny: number;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        distance = radius - length;
        nx = (qx / length) * Math.sign(px);
        ny = (qy / length) * Math.sign(py);
      } else if (qx > qy) {
        distance = radius - qx;
        nx = Math.sign(px) || 1;
        ny = 0;
      } else {
        distance = radius - qy;
        nx = 0;
        ny = Math.sign(py) || 1;
      }
      const t = Math.min(1, Math.max(0, 1 - distance / bezel));
      const strength = t * t;
      const i = (y * width + x) * 4;
      image.data[i] = Math.round(128 - nx * strength * 127);
      image.data[i + 1] = Math.round(128 - ny * strength * 127);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

export function LiquidGlass() {
  const ref = useRef<SVGSVGElement>(null);
  const [map, setMap] = useState<Map | null>(null);

  useEffect(() => {
    const glass = ref.current?.parentElement;
    if (!glass || !isChromium() || isLowPowerDevice() || typeof ResizeObserver === "undefined")
      return;
    let size = "";
    let timer = 0;
    const measure = () => {
      timer = 0;
      const width = Math.round(glass.offsetWidth);
      const height = Math.round(glass.offsetHeight);
      if (width < 40 || height < 20 || `${width}x${height}` === size) return;
      size = `${width}x${height}`;
      const href = drawMap(width, height);
      if (href) setMap({ width, height, href });
    };
    const observer = new ResizeObserver(() => {
      if (!timer) timer = window.setTimeout(measure, 120);
    });
    observer.observe(glass);
    measure();
    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
      glass.style.removeProperty("backdrop-filter");
      glass.style.removeProperty("-webkit-backdrop-filter");
      glass.removeAttribute("data-liquid");
    };
  }, []);

  useEffect(() => {
    const glass = ref.current?.parentElement;
    if (!glass || !map) return;
    // Applied once the filter it names exists, so the capsule is never briefly unfiltered or empty.
    const value = `url(#${FILTER_ID}) saturate(1.5)`;
    glass.style.setProperty("backdrop-filter", value);
    glass.style.setProperty("-webkit-backdrop-filter", value);
    glass.setAttribute("data-liquid", "");
  }, [map]);

  const scale = BEND * 2;
  return (
    <svg ref={ref} className={styles.glassDefs} aria-hidden="true" focusable="false">
      {map ? (
        <filter
          id={FILTER_ID}
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={map.width}
          height={map.height}
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="soft" />
          <feImage
            href={map.href}
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            preserveAspectRatio="none"
            result="lens"
          />
          <feDisplacementMap
            in="soft"
            in2="lens"
            scale={scale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="bentR"
          />
          <feColorMatrix
            in="bentR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="r"
          />
          <feDisplacementMap
            in="soft"
            in2="lens"
            scale={scale * 1.07}
            xChannelSelector="R"
            yChannelSelector="G"
            result="bentG"
          />
          <feColorMatrix
            in="bentG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="g"
          />
          <feDisplacementMap
            in="soft"
            in2="lens"
            scale={scale * 1.14}
            xChannelSelector="R"
            yChannelSelector="G"
            result="bentB"
          />
          <feColorMatrix
            in="bentB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="b"
          />
          <feBlend in="r" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b" mode="screen" />
        </filter>
      ) : null}
    </svg>
  );
}
