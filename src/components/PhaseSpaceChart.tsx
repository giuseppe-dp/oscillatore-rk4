import { useEffect, useRef } from "react";
import type { IntegratorMode, OscillatorState } from "../physics/oscillator";
import { prepareCanvas, useCanvasSize } from "../utils/canvas";

interface PhaseSpaceChartProps {
  rk4History: OscillatorState[];
  eulerHistory: OscillatorState[];
  mode: IntegratorMode;
}

export function PhaseSpaceChart({
  rk4History,
  eulerHistory,
  mode,
}: PhaseSpaceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(containerRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, size);
    if (!ctx) return;

    const { width, height } = size;
    const pad = 22;
    const plotW = Math.max(40, width - pad * 2);
    const plotH = Math.max(40, height - pad * 2);

    const active = mode === "euler" ? eulerHistory : rk4History;
    let maxX = 0.2;
    let maxV = 0.5;
    for (const p of active) {
      if (Number.isFinite(p.x)) maxX = Math.max(maxX, Math.min(50, Math.abs(p.x)));
      if (Number.isFinite(p.v)) maxV = Math.max(maxV, Math.min(200, Math.abs(p.v)));
    }
    maxX *= 1.15;
    maxV *= 1.15;

    const cx = pad + plotW * 0.5;
    const cy = pad + plotH * 0.5;
    const mapX = (x: number) => cx + (Math.max(-maxX, Math.min(maxX, x)) / maxX) * (plotW * 0.46);
    const mapY = (v: number) => cy - (Math.max(-maxV, Math.min(maxV, v)) / maxV) * (plotH * 0.46);

    // Axes
    ctx.strokeStyle = "rgba(221, 230, 218, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, cy);
    ctx.lineTo(width - pad, cy);
    ctx.moveTo(cx, pad);
    ctx.lineTo(cx, height - pad);
    ctx.stroke();

    ctx.fillStyle = "rgba(221, 230, 218, 0.5)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText("x", width - pad - 8, cy - 6);
    ctx.fillText("v", cx + 6, pad + 8);

    if (active.length >= 2) {
      const len = active.length;
      for (let i = 1; i < len; i++) {
        const p0 = active[i - 1];
        const p1 = active[i];
        if (!Number.isFinite(p0.x) || !Number.isFinite(p1.x)) continue;
        const alpha = 0.12 + 0.88 * (i / len);
        ctx.strokeStyle =
          mode === "euler"
            ? `rgba(251, 146, 60, ${alpha.toFixed(2)})`
            : `rgba(200, 255, 46, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(mapX(p0.x), mapY(p0.v));
        ctx.lineTo(mapX(p1.x), mapY(p1.v));
        ctx.stroke();
      }

      const last = active[len - 1];
      if (Number.isFinite(last.x) && Number.isFinite(last.v)) {
        ctx.fillStyle = mode === "euler" ? "#fb923c" : "#c8ff2e";
        ctx.beginPath();
        ctx.arc(mapX(last.x), mapY(last.v), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [rk4History, eulerHistory, mode, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[160px]">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
