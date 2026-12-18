"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; dx: number; dy: number; size: number; tone: string };

const ART = "/landing/pixora-titanium.webp";
const HOLD = 4800;
const DISSOLVE = 6200;
const REFORM = 5400;
const CYCLE = HOLD + DISSOLVE + REFORM;

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function sample(source: CanvasRenderingContext2D, width: number, height: number, minLight: number) {
  const pixels = source.getImageData(0, 0, width, height).data;
  const points: Point[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const [r, g, b, a] = pixels.subarray(offset, offset + 4);
      const light = (r + g + b) / 3;
      if (a < 50 || light < minLight) continue;
      const u = x / width;
      const v = y / height;
      const drift = Math.sin(x * 65.3 + y * 121.5);
      points.push({
        x: u, y: v,
        dx: (u - .5) * .27 + drift * .18,
        dy: (v - .5) * .4 + Math.cos(x * 31.6 + y * 47.1) * .3,
        size: .8 + light / 150,
        tone: `rgb(${r},${g},${b})`,
      });
    }
  }
  return points;
}

function prepareCanvas(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 1.6);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

function paintParticles(context: CanvasRenderingContext2D, points: Point[], width: number, height: number, movement: number, reveal: number, scale: number) {
  context.clearRect(0, 0, width, height);
  if (movement === 0) return;
  context.globalAlpha = (1 - reveal) * .94;
  for (const point of points) {
    context.fillStyle = point.tone;
    const x = (point.x + point.dx * movement) * width;
    const y = (point.y + point.dy * movement) * height;
    const size = point.size * scale;
    context.fillRect(x, y, size, size);
  }
}

export function MotionStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const artwork = useRef<HTMLImageElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const captionCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvas.current;
    const image = artwork.current;
    const copy = caption.current;
    const textLayer = captionCanvas.current;
    const ctx = target?.getContext("2d");
    const textCtx = textLayer?.getContext("2d");
    if (!target || !image || !copy || !textLayer || !ctx || !textCtx) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let points: Point[] = [];
    let captionPoints: Point[] = [];
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let visible = true;
    let artSize = { width: 1, height: 1 };
    let textSize = { width: 1, height: 1 };

    const resize = () => {
      artSize = prepareCanvas(target, ctx);
      textSize = prepareCanvas(textLayer, textCtx);
      if (preference.matches || !textSize.width || !textSize.height) return;
      const raster = document.createElement("canvas");
      const scale = .62;
      raster.width = Math.max(1, Math.ceil(textSize.width * scale));
      raster.height = Math.max(1, Math.ceil(textSize.height * scale));
      const rasterCtx = raster.getContext("2d");
      if (!rasterCtx) return;
      rasterCtx.scale(scale, scale);
      rasterCtx.textAlign = "center";
      rasterCtx.textBaseline = "middle";
      const top = copy.getBoundingClientRect().top;
      for (const line of Array.from(copy.children)) {
        const style = getComputedStyle(line);
        const rect = line.getBoundingClientRect();
        rasterCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        rasterCtx.fillStyle = style.color;
        rasterCtx.fillText(line.textContent ?? "", textSize.width / 2, rect.top - top + rect.height / 2);
      }
      captionPoints = sample(rasterCtx, raster.width, raster.height, 0);
    };

    const paint = (now: number) => {
      if (previous) elapsed = (elapsed + Math.min(now - previous, 40)) % CYCLE;
      previous = now;
      const movement = elapsed < HOLD ? 0 : elapsed < HOLD + DISSOLVE
        ? ease((elapsed - HOLD) / DISSOLVE)
        : 1 - ease((elapsed - HOLD - DISSOLVE) / REFORM);
      const reveal = 1 - ease(movement * 1.75);
      image.style.opacity = copy.style.opacity = String(reveal);
      paintParticles(ctx, points, artSize.width, artSize.height, movement, reveal, Math.max(.65, artSize.width / 800));
      paintParticles(textCtx, captionPoints, textSize.width, textSize.height, movement, reveal, .65);
      frame = requestAnimationFrame(paint);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (preference.matches) {
        image.style.opacity = copy.style.opacity = "1";
        ctx.clearRect(0, 0, artSize.width, artSize.height);
        textCtx.clearRect(0, 0, textSize.width, textSize.height);
      } else if (visible && points.length) {
        frame = requestAnimationFrame(paint);
      }
    };

    const prepare = () => {
      if (!image.naturalWidth) return;
      const raster = document.createElement("canvas");
      raster.width = 155;
      raster.height = Math.round(raster.width * image.naturalHeight / image.naturalWidth);
      const source = raster.getContext("2d");
      if (!source) return;
      source.drawImage(image, 0, 0, raster.width, raster.height);
      points = sample(source, raster.width, raster.height, 48);
      sync();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(target);
    resizeObserver.observe(textLayer);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    intersection.observe(target);
    preference.addEventListener("change", sync);
    resize();
    if (image.complete) prepare();
    else image.addEventListener("load", prepare);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      image.removeEventListener("load", prepare);
      preference.removeEventListener("change", sync);
    };
  }, []);

  return (
    <figure className="kinetic-stage">
      <div className="kinetic-field">
        {/* The canvas samples the same pixels visible in the artwork. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={artwork} src={ART} alt="PIXORA in brushed titanium" width={1800} height={600} fetchPriority="high" />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <figcaption className="kinetic-caption">
        <div ref={caption} className="kinetic-copy">
          <p>Bring your ideas into focus.</p>
          <p>Find the frame. Give it motion.</p>
        </div>
        <canvas ref={captionCanvas} aria-hidden="true" />
      </figcaption>
    </figure>
  );
}
