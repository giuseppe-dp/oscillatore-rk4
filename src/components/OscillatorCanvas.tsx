import { useEffect, useRef } from "react";
import type { IntegratorMode, OscillatorParams, OscillatorState } from "../physics/oscillator";
import { prepareCanvas, useCanvasSize } from "../utils/canvas";

interface OscillatorCanvasProps {
  rk4State: OscillatorState;
  eulerState: OscillatorState;
  mode: IntegratorMode;
  params: OscillatorParams;
  scaleAmp: number;
}

export function OscillatorCanvas({
  rk4State,
  eulerState,
  mode,
  params,
  scaleAmp,
}: OscillatorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(containerRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, size);
    if (!ctx) return;

    const { width, height } = size;
    const wallX = 34;
    const eqX = width * 0.56;
    const maxTravel = Math.max(40, width * 0.28);
    const safeScale = Math.max(scaleAmp, 0.25);

    const mapX = (xVal: number) => {
      const clamped = Math.max(-1.35, Math.min(1.35, xVal / safeScale));
      return eqX + clamped * maxTravel;
    };

    const centerY = height * 0.54;

    // Background grid lines
    ctx.strokeStyle = "rgba(221, 230, 218, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = wallX; gx < width - 16; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, 16);
      ctx.lineTo(gx, height - 16);
      ctx.stroke();
    }

    // Equilibrium dashed line
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(221, 230, 218, 0.22)";
    ctx.beginPath();
    ctx.moveTo(eqX, 24);
    ctx.lineTo(eqX, height - 22);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(221, 230, 218, 0.5)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText("x = 0", eqX - 14, height - 8);

    // Fixed anchor wall
    ctx.fillStyle = "rgba(221, 230, 218, 0.16)";
    ctx.fillRect(wallX - 6, centerY - 46, 6, 92);
    ctx.strokeStyle = "rgba(221, 230, 218, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wallX, centerY - 46);
    ctx.lineTo(wallX, centerY + 46);
    ctx.stroke();

    const activeState = mode === "euler" ? eulerState : rk4State;
    const massX = mapX(activeState.x);

    // Draw Euler ghost mass in compare mode
    if (mode === "compare") {
      const eulerX = mapX(eulerState.x);
      ctx.save();
      ctx.strokeStyle = "rgba(251, 146, 60, 0.8)";
      ctx.fillStyle = "rgba(251, 146, 60, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.roundRect(eulerX - 18, centerY - 18, 36, 36, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw helical spring (top lane)
    const springY = centerY - 12;
    const coils = 12;
    const springStart = wallX + 4;
    const springEnd = massX - 24;
    const span = Math.max(24, springEnd - springStart);

    ctx.strokeStyle = "#98aea4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallX, springY);
    ctx.lineTo(springStart, springY);
    for (let i = 1; i < coils; i++) {
      const px = springStart + (span * i) / coils;
      const py = springY + (i % 2 === 0 ? -9 : 9);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(springEnd, springY);
    ctx.lineTo(massX - 20, springY);
    ctx.stroke();

    // Draw viscous damper (bottom lane)
    const damperY = centerY + 14;
    const cylX = wallX + Math.min(72, Math.max(36, (eqX - wallX) * 0.38));
    ctx.strokeStyle = "rgba(221, 230, 218, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wallX, damperY);
    ctx.lineTo(cylX, damperY);
    ctx.stroke();

    // Damper cylinder
    ctx.strokeRect(cylX, damperY - 7, 26, 14);
    // Piston rod to mass
    const pistonX = Math.max(cylX + 6, Math.min(cylX + 22, massX - 42));
    ctx.beginPath();
    ctx.moveTo(pistonX, damperY - 5);
    ctx.lineTo(pistonX, damperY + 5);
    ctx.moveTo(pistonX, damperY);
    ctx.lineTo(massX - 20, damperY);
    ctx.stroke();

    // Draw primary mass block
    const blockColor = mode === "euler" ? "#fb923c" : "#c8ff2e";
    ctx.save();
    ctx.shadowColor =
      mode === "euler" ? "rgba(251, 146, 60, 0.35)" : "rgba(200, 255, 46, 0.35)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#183d35";
    ctx.strokeStyle = blockColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(massX - 20, centerY - 22, 40, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#dde6da";
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("m", massX, centerY + 4);
    ctx.textAlign = "left";

    // Draw external driving force vector F0 * sin(omega * t)
    const force = params.f0 * Math.sin(params.omega * activeState.t);
    const arrowLen = (force / Math.max(params.f0, 0.1)) * 42;
    if (Math.abs(arrowLen) > 3) {
      const startX = massX + (arrowLen > 0 ? 24 : -24);
      const endX = startX + arrowLen;
      ctx.strokeStyle = "#38bdf8";
      ctx.fillStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, centerY - 32);
      ctx.lineTo(endX, centerY - 32);
      ctx.stroke();

      const dir = arrowLen > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(endX, centerY - 32);
      ctx.lineTo(endX - dir * 6, centerY - 36);
      ctx.lineTo(endX - dir * 6, centerY - 28);
      ctx.closePath();
      ctx.fill();

      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText("F(t)", Math.min(startX, endX), centerY - 40);
    }
  }, [rk4State, eulerState, mode, params, scaleAmp, size]);

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[160px]">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
