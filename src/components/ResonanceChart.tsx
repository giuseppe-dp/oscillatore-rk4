import { useEffect, useRef, type MouseEvent } from "react";
import {
  theoreticalAmplitude,
  type OscillatorParams,
  type ResonancePoint,
} from "../physics/oscillator";
import { prepareCanvas, useCanvasSize } from "../utils/canvas";

interface ResonanceChartProps {
  points: ResonancePoint[];
  omegaMin: number;
  omegaMax: number;
  maxAmp: number;
  params: OscillatorParams;
  onSelectOmega: (omega: number) => void;
}

export function ResonanceChart({
  points,
  omegaMin,
  omegaMax,
  maxAmp,
  params,
  onSelectOmega,
}: ResonanceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(containerRef);

  const pad = { top: 18, right: 16, bottom: 26, left: 46 };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, size);
    if (!ctx) return;

    const { width, height } = size;
    const plotW = Math.max(40, width - pad.left - pad.right);
    const plotH = Math.max(40, height - pad.top - pad.bottom);
    const yMax = Math.max(0.1, maxAmp * 1.12);
    const span = Math.max(1e-3, omegaMax - omegaMin);

    const mapX = (w: number) => pad.left + ((w - omegaMin) / span) * plotW;
    const mapY = (a: number) =>
      pad.top + plotH - (Math.min(yMax, Math.max(0, a)) / yMax) * plotH;

    // Grid
    ctx.strokeStyle = "rgba(221, 230, 218, 0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = pad.top + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(width - pad.right, gy);
      ctx.stroke();
    }

    // Natural frequency vertical marker ω0
    if (params.omega0 >= omegaMin && params.omega0 <= omegaMax) {
      const w0x = mapX(params.omega0);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(221, 230, 218, 0.28)";
      ctx.beginPath();
      ctx.moveTo(w0x, pad.top);
      ctx.lineTo(w0x, height - pad.bottom);
      ctx.stroke();
      ctx.restore();
    }

    // Labels
    ctx.fillStyle = "rgba(221, 230, 218, 0.55)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(yMax.toFixed(2), 6, pad.top + 8);
    ctx.fillText("0.00", 12, height - pad.bottom);
    ctx.fillText(`${omegaMin.toFixed(1)}`, pad.left, height - 7);
    ctx.textAlign = "right";
    ctx.fillText(`${omegaMax.toFixed(1)} rad/s`, width - pad.right, height - 7);
    ctx.textAlign = "left";

    // Theoretical continuous curve (dense sampling so sharp resonance peaks never clip)
    const theorySamples = 200;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= theorySamples; i++) {
      const w = omegaMin + (span * i) / theorySamples;
      const amp = theoreticalAmplitude(w, params.omega0, params.alpha, params.f0);
      const px = mapX(w);
      const py = mapY(amp);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (points.length >= 2) {
      // Numerical RK4 sample markers
      ctx.fillStyle = "#c8ff2e";
      for (const pt of points) {
        const px = mapX(pt.omega);
        const py = mapY(pt.amplitudeRK4);
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Current omega vertical cursor + glowing point
    const clampedW = Math.max(omegaMin, Math.min(omegaMax, params.omega));
    const curX = mapX(clampedW);
    const curAmp = theoreticalAmplitude(
      clampedW,
      params.omega0,
      params.alpha,
      params.f0
    );
    const curY = mapY(curAmp);

    ctx.strokeStyle = "rgba(200, 255, 46, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(curX, pad.top);
    ctx.lineTo(curX, height - pad.bottom);
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = "rgba(200, 255, 46, 0.65)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#c8ff2e";
    ctx.beginPath();
    ctx.arc(curX, curY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [points, omegaMin, omegaMax, maxAmp, params, size]);

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const plotW = Math.max(40, rect.width - pad.left - pad.right);
    const ratio = Math.max(0, Math.min(1, (clickX - pad.left) / plotW));
    const nextOmega = Number((omegaMin + ratio * (omegaMax - omegaMin)).toFixed(2));
    onSelectOmega(nextOmega);
  };

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[160px]">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        title="Clicca sulla curva per impostare ω"
        className="block h-full w-full cursor-crosshair"
      />
    </div>
  );
}
