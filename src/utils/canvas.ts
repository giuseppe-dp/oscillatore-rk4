import { useEffect, useState, type RefObject } from "react";

export interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

/**
 * Tracks a container element's CSS pixel size and devicePixelRatio
 * so Canvas 2D renders stay crisp on HiDPI displays.
 */
export function useCanvasSize(ref: RefObject<HTMLElement | null>): CanvasSize {
  const [size, setSize] = useState<CanvasSize>({
    width: 400,
    height: 220,
    dpr: 1,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      setSize({
        width: Math.max(120, Math.floor(rect.width)),
        height: Math.max(100, Math.floor(rect.height)),
        dpr,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [ref]);

  return size;
}

export function prepareCanvas(
  canvas: HTMLCanvasElement,
  size: CanvasSize
): CanvasRenderingContext2D | null {
  const { width, height, dpr } = size;
  const targetW = Math.floor(width * dpr);
  const targetH = Math.floor(height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}
