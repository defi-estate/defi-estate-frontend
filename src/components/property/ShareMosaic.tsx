'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import { buildOrder, easeOutBack, traceEdges, type Tile } from '@/lib/share-mosaic';

const SWEEP_MS = 900;
const BUILD_DELAY_MS = 450;
const BUILD_MS = 1500;
const TILE_MS = 420;
/** Edges are traced at a reduced size: fast, and it keeps lines from getting too thin. */
const TRACE_WIDTH = 560;
const LIFT_RADIUS = 110;

interface ShareMosaicProps {
  src: string;
  alt: string;
  sizes: string;
  cols: number;
  rows: number;
  /** Tiles that are already sold, shown as the photo. */
  sold: number;
  /** Tiles the visitor is considering, laid right after the sold ones and outlined. */
  mine?: number;
  priority?: boolean;
  className?: string;
}

interface Engine {
  setTarget: (sold: number, mine: number) => void;
  destroy: () => void;
}

/**
 * A property photo built out of shares. The photo is first traced into a
 * blueprint, then its tiles are laid from the ground up until they match the
 * shares sold. What is unsold stays a drawing.
 *
 * The canvas is decorative: the image keeps its alt text, stays visible when
 * JavaScript is off, and reduced motion skips straight to the final picture.
 */
export function ShareMosaic({
  src,
  alt,
  sizes,
  cols,
  rows,
  sold,
  mine = 0,
  priority,
  className,
}: ShareMosaicProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const targetRef = useRef({ sold, mine });

  useEffect(() => {
    targetRef.current = { sold, mine };
    engineRef.current?.setTarget(sold, mine);
  }, [sold, mine]);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const img = frame?.querySelector('img');
    if (!frame || !canvas || !img) return;

    let cancelIdle = () => {};
    const start = () => {
      if (engineRef.current || !img.naturalWidth) return;
      // Tracing the photo takes a moment, so let the page finish loading first.
      cancelIdle = whenIdle(() => {
        engineRef.current = createEngine(frame, canvas, img, cols, rows, targetRef.current);
      });
    };
    // Wait until the picture is on screen, so nobody misses the build.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        if (img.complete) start();
        else img.addEventListener('load', start, { once: true });
      },
      { threshold: 0.25 },
    );
    observer.observe(frame);

    return () => {
      observer.disconnect();
      cancelIdle();
      img.removeEventListener('load', start);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [src, cols, rows]);

  return (
    <div ref={frameRef} className={clsx('bg-surface-raised relative overflow-hidden', className)}>
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className="object-cover" />
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(run, { timeout: 800 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(run, 60);
  return () => window.clearTimeout(handle);
}

function createEngine(
  frame: HTMLElement,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  cols: number,
  rows: number,
  initial: { sold: number; mine: number },
): Engine {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setTarget: () => {}, destroy: () => {} };

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const order = buildOrder(cols, rows);
  const total = order.length;
  /** Position in the building order, by column and row. */
  const indexAt = new Map(order.map((tile, i) => [`${tile.col}:${tile.row}`, i]));
  /** Per tile: whether it should be laid, and when its current move starts. */
  const laid = new Array<boolean>(total).fill(false);
  const movedAt = new Float64Array(total).fill(-Infinity);

  let sold = 0;
  let mine = 0;
  let width = 0;
  let height = 0;
  let photo: HTMLCanvasElement | null = null;
  let blueprint: HTMLCanvasElement | null = null;
  /** Blueprint plus every sold tile already in place, so each is painted only once. */
  let settled: HTMLCanvasElement | null = null;
  let stamped = new Uint8Array(total);
  let accent = '';
  let line = '';
  let raf = 0;
  const pointer = { x: 0, y: 0, strength: 0, target: 0 };

  function layer(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /** Draws the image like `object-fit: cover`. */
  function cover(target: CanvasRenderingContext2D, w: number, h: number) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    target.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  const edge = (index: number, count: number, size: number) => Math.round((index * size) / count);

  function drawBlueprint() {
    const styles = getComputedStyle(frame);
    line = styles.getPropertyValue('--color-primary').trim();
    accent = styles.getPropertyValue('--color-accent').trim();

    const sheet = layer(width, height);
    const g = sheet.getContext('2d')!;
    g.fillStyle = styles.getPropertyValue('--color-surface-raised').trim();
    g.fillRect(0, 0, width, height);

    g.strokeStyle = styles.getPropertyValue('--color-border').trim();
    g.lineWidth = 1;
    g.beginPath();
    for (let c = 1; c < cols; c++) {
      const x = edge(c, cols, width) + 0.5;
      g.moveTo(x, 0);
      g.lineTo(x, height);
    }
    for (let r = 1; r < rows; r++) {
      const y = edge(r, rows, height) + 0.5;
      g.moveTo(0, y);
      g.lineTo(width, y);
    }
    g.stroke();

    try {
      const tw = Math.min(TRACE_WIDTH, width);
      const th = Math.max(3, Math.round((tw * height) / width));
      const trace = layer(tw, th);
      const tg = trace.getContext('2d', { willReadFrequently: true })!;
      cover(tg, tw, th);
      const pixels = tg.getImageData(0, 0, tw, th);
      const edges = traceEdges(pixels.data, tw, th);
      for (let i = 0; i < edges.length; i++) pixels.data[i * 4 + 3] = edges[i]!;
      tg.putImageData(pixels, 0, 0);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = line;
      tg.fillRect(0, 0, tw, th);
      g.drawImage(trace, 0, 0, width, height);
    } catch {
      // Pixels of a cross-origin image cannot be read: the plain grid remains.
    }
    blueprint = sheet;
    settled = layer(width, height);
    settled.getContext('2d')!.drawImage(sheet, 0, 0);
    stamped = new Uint8Array(total);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(frame.clientWidth * dpr);
    const h = Math.round(frame.clientHeight * dpr);
    if (!w || !h || (w === width && h === height)) return;
    width = canvas.width = w;
    height = canvas.height = h;
    photo = layer(w, h);
    cover(photo.getContext('2d')!, w, h);
    drawBlueprint();
    schedule();
  }

  function box(tile: Tile) {
    const x = edge(tile.col, cols, width);
    const y = edge(tile.row, rows, height);
    const w = edge(tile.col + 1, cols, width) - x;
    const h = edge(tile.row + 1, rows, height) - y;
    return [x, y, w, h] as const;
  }

  /** Copies one tile of the photo (or the blueprint, to remove it) to the settled layer. */
  function stamp(i: number, on: boolean) {
    const [x, y, w, h] = box(order[i]!);
    settled!.getContext('2d')!.drawImage(on ? photo! : blueprint!, x, y, w, h, x, y, w, h);
    stamped[i] = Number(on);
  }

  /** 0 = not laid, 1 = in place; may overshoot slightly while landing. */
  function presence(i: number, now: number): number {
    const t = Math.min(1, Math.max(0, (now - movedAt[i]!) / TILE_MS));
    return laid[i] ? easeOutBack(t) : 1 - t * t;
  }

  const isMine = (i: number | undefined) => i !== undefined && i >= sold && i < sold + mine;

  function drawTile(tile: Tile, index: number, p: number, lift: number) {
    const [x, y, w, h] = box(tile);
    const scale = p * (1 + lift * 0.16);
    const drop = (1 - p) * h * 1.4 + lift * h * 0.12;

    ctx!.save();
    ctx!.translate(x + w / 2, y + h / 2 - drop);
    ctx!.rotate((1 - p) * (tile.col % 2 ? 0.35 : -0.35));
    ctx!.scale(scale, scale);
    ctx!.globalAlpha = Math.min(1, p * 1.5);
    ctx!.drawImage(photo!, x, y, w, h, -w / 2, -h / 2, w, h);
    if (isMine(index)) {
      const weight = Math.max(2, width / 480);
      ctx!.globalAlpha *= 0.16;
      ctx!.fillStyle = accent;
      ctx!.fillRect(-w / 2, -h / 2, w, h);
      ctx!.globalAlpha = Math.min(1, p * 1.5);
      ctx!.strokeStyle = accent;
      ctx!.lineWidth = weight;
      // Outline the plot, not every tile: only sides facing someone else's tile.
      const [l, t, r, b] = [-w / 2, -h / 2, w / 2, h / 2];
      const i = weight / 2;
      const sides = [
        [-1, 0, l + i, t, l + i, b],
        [1, 0, r - i, t, r - i, b],
        [0, -1, l, t + i, r, t + i],
        [0, 1, l, b - i, r, b - i],
      ] as const;
      ctx!.beginPath();
      for (const [dc, dr, x1, y1, x2, y2] of sides) {
        if (isMine(indexAt.get(`${tile.col + dc}:${tile.row + dr}`))) continue;
        ctx!.moveTo(x1, y1);
        ctx!.lineTo(x2, y2);
      }
      ctx!.stroke();
    }
    ctx!.restore();
  }

  function draw(now: number) {
    raf = 0;
    if (!photo || !settled) return;
    const still = motion.matches;
    const sweep = still ? 1 : Math.min(1, (now - startedAt) / SWEEP_MS);
    let busy = sweep < 1;

    for (let i = 0; i < total; i++) {
      const inPlace = laid[i]! && i < sold && (still || now >= Math.max(movedAt[i]!, 0) + TILE_MS);
      if (inPlace !== Boolean(stamped[i])) stamp(i, inPlace);
    }

    // The drafting pass: the blueprint is drawn over the photo, left to right.
    ctx!.clearRect(0, 0, width, height);
    const reach = Math.ceil(width * (1 - (1 - sweep) ** 2));
    if (reach > 0) ctx!.drawImage(settled, 0, 0, reach, height, 0, 0, reach, height);
    if (sweep < 1) {
      ctx!.fillStyle = line;
      ctx!.fillRect(reach - 2, 0, Math.max(2, width / 400), height);
    }

    pointer.strength += (pointer.target - pointer.strength) * 0.18;
    if (Math.abs(pointer.target - pointer.strength) > 0.01) busy = true;
    else pointer.strength = pointer.target;

    const radius = LIFT_RADIUS * (width / frame.clientWidth);
    const lifted: [Tile, number, number, number][] = [];
    for (let i = 0; i < total; i++) {
      const p = still ? Number(laid[i]) : presence(i, now);
      if (!still && now < movedAt[i]! + TILE_MS) busy = true;
      if (p <= 0) continue;
      const tile = order[i]!;
      const dx = ((tile.col + 0.5) * width) / cols - pointer.x;
      const dy = ((tile.row + 0.5) * height) / rows - pointer.y;
      const near = pointer.strength * Math.max(0, 1 - Math.hypot(dx, dy) / radius);
      if (near > 0 || p !== 1) lifted.push([tile, i, p, near]);
      else if (!stamped[i]) drawTile(tile, i, 1, 0);
    }
    // Moving tiles go on top of the ones in place, nearest to the pointer last.
    lifted.sort((a, b) => a[3] - b[3]);
    for (const [tile, i, p, near] of lifted) drawTile(tile, i, p, near);

    if (busy) schedule();
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function setTarget(nextSold: number, nextMine: number) {
    sold = Math.min(total, Math.max(0, nextSold));
    mine = Math.min(total - sold, Math.max(0, nextMine));
    const now = performance.now();
    const intro = Math.max(0, startedAt + BUILD_DELAY_MS - now);
    const changed: number[] = [];
    for (let i = 0; i < total; i++) if (laid[i] !== i < sold + mine) changed.push(i);
    const step = Math.min(24, BUILD_MS / Math.max(1, changed.length));
    changed.forEach((i, n) => {
      laid[i] = !laid[i];
      movedAt[i] = now + intro + n * step;
    });
    schedule();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || motion.matches) return;
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * width;
    pointer.y = ((event.clientY - box.top) / box.height) * height;
    pointer.target = 1;
    schedule();
  }

  function onPointerLeave() {
    pointer.target = 0;
    schedule();
  }

  const resizer = new ResizeObserver(resize);
  resizer.observe(frame);
  const themes = new MutationObserver(() => {
    if (!width) return;
    drawBlueprint();
    schedule();
  });
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  frame.addEventListener('pointermove', onPointerMove);
  frame.addEventListener('pointerleave', onPointerLeave);

  // Prepare the layers first, so the clock starts when there is something to show.
  resize();
  const startedAt = performance.now();
  setTarget(initial.sold, initial.mine);

  return {
    setTarget,
    destroy() {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      themes.disconnect();
      frame.removeEventListener('pointermove', onPointerMove);
      frame.removeEventListener('pointerleave', onPointerLeave);
      ctx.clearRect(0, 0, width, height);
    },
  };
}
