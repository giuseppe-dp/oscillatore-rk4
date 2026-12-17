import { useEffect, useRef } from "react";
import type { IntegratorMode, OscillatorState } from "../physics/oscillator";
import { prepareCanvas, useCanvasSize } from "../utils/canvas";

interface TimeSeriesChartProps {
  rk4History: OscillatorState[];
  eulerHistory: OscillatorState[];
  mode: IntegratorMode;
}

export function TimeSeriesChart({
  rk4History,
  eulerHistory,
  mode,
}: TimeSeriesChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(containerRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, size);
    if (!ctx) return;

    const { width, height } = size;
    const pad = { top: 18, right: 16, bottom: 26, left: 46 };
    const plotW = Math.max(40, width - pad.left - pad.right);
    const plotH = Math.max(40, height - pad.top - pad.bottom);

    const active = mode === "euler" ? eulerHistory : rk4History;
    const tMin = active.length > 0 ? active[0].t : 0;
    const tMax =
      active.length > 1 ? active[active.length - 1].t : tMin + 10;
    const tSpan = Math.max(1e-3, tMax - tMin);

    let maxAbsX = 0.2;
    if (mode !== "euler") {
      for (const p of rk4History) {
        if (Number.isFinite(p.x)) maxAbsX = Math.max(maxAbsX, Math.abs(p.x));
      }
    }
    if (mode !== "rk4") {
      for (const p of eulerHistory) {
        if (Number.isFinite(p.x)) {
          maxAbsX = Math.max(maxAbsX, Math.min(50, Math.abs(p.x)));
        }
      }
    }
    maxAbsX *= 1.12;

    const mapX = (t: number) => pad.left + ((t - tMin) / tSpan) * plotW;
    const mapY = (x: number) => {
      const clamped = Math.max(-maxAbsX, Math.min(maxAbsX, x));
      return pad.top + plotH * 0.5 - (clamped / maxAbsX) * (plotH * 0.48);
    };

    // Grid & zero axis
    ctx.strokeStyle = "rgba(221, 230, 218, 0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = pad.top + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(width - pad.right, gy);
      ctx.stroke();
    }

    const zeroY = mapY(0);
    ctx.strokeStyle = "rgba(221, 230, 218, 0.24)";
    ctx.beginPath();
    ctx.moveTo(pad.left, zeroY);
    ctx.lineTo(width - pad.right, zeroY);
    ctx.stroke();

    // Y labels
    ctx.fillStyle = "rgba(221, 230, 218, 0.55)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(`+${maxAbsX.toFixed(2)}`, 6, pad.top + 8);
    ctx.fillText("0.00", 12, zeroY + 3);
    ctx.fillText(`-${maxAbsX.toFixed(2)}`, 6, height - pad.bottom);

    // X time labels
    ctx.fillText(`${tMin.toFixed(1)}s`, pad.left, height - 7);
    ctx.textAlign = "right";
    ctx.fillText(`${tMax.toFixed(1)}s`, width - pad.right, height - 7);
    ctx.textAlign = "left";

    const drawSeries = (
      points: OscillatorState[],
      color: string,
      dashed: boolean
    ) => {
      if (points.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 1.8 : 2.2;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let started = false;
      for (const pt of points) {
        if (!Number.isFinite(pt.x)) continue;
        const px = mapX(pt.t);
        const py = mapY(pt.x);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    if (mode === "compare" || mode === "euler") {
      drawSeries(eulerHistory, "#fb923c", mode === "compare");
    }
    if (mode === "compare" || mode === "rk4") {
      drawSeries(rk4History, "#c8ff2e", false);
    }
  }, [rk4History, eulerHistory, mode, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[160px]">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
