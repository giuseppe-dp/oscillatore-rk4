import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import {
  PRESETS,
  type IntegratorMode,
  type OscillatorParams,
  type PresetConfig,
} from "../physics/oscillator";

interface ControlPanelProps {
  params: OscillatorParams;
  mode: IntegratorMode;
  running: boolean;
  speed: number;
  onChangeParams: (next: OscillatorParams) => void;
  onChangeMode: (next: IntegratorMode) => void;
  onToggleRun: () => void;
  onStepOnce: () => void;
  onReset: () => void;
  onChangeSpeed: (next: number) => void;
  onApplyPreset: (preset: PresetConfig) => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  symbol: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}

function SliderRow({
  id,
  label,
  symbol,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="text-[var(--fg-muted)]">
          <span className="font-semibold text-[var(--fg-primary)]">{symbol}</span>{" "}
          · {label}
        </label>
        <span className="font-mono-num rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
          {value.toFixed(step < 0.01 ? 3 : 2)} {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="sim-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function ControlPanel({
  params,
  mode,
  running,
  speed,
  onChangeParams,
  onChangeMode,
  onToggleRun,
  onStepOnce,
  onReset,
  onChangeSpeed,
  onApplyPreset,
}: ControlPanelProps) {
  const setField = (key: keyof OscillatorParams, value: number) => {
    onChangeParams({ ...params, [key]: value });
  };

  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
      {/* Playback toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleRun}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-fg)] transition hover:brightness-105 cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? "Pausa" : "Avvia"}
        </button>

        <button
          type="button"
          onClick={onStepOnce}
          disabled={running}
          title="Avanza di un singolo passo h"
          className="inline-flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] transition hover:bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
        >
          <StepForward className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Ripristina stato iniziale (x=0, v=0, t=0)"
          className="inline-flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] transition hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Integrator Mode */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Metodo Numerico
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-abyss)] p-1">
          {(
            [
              { id: "rk4", label: "RK4" },
              { id: "euler", label: "Eulero" },
              { id: "compare", label: "Confronto" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeMode(item.id)}
              className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                mode === item.id
                  ? "bg-[var(--bg-elevated)] text-[var(--accent)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Physics Parameters */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Parametri Fisici
        </div>

        <SliderRow
          id="omega0"
          symbol="ω₀"
          label="Pulsazione propria"
          value={params.omega0}
          min={2}
          max={20}
          step={0.1}
          unit="rad/s"
          onChange={(v) => setField("omega0", v)}
        />

        <SliderRow
          id="omega"
          symbol="ω"
          label="Forzante"
          value={params.omega}
          min={1}
          max={25}
          step={0.05}
          unit="rad/s"
          onChange={(v) => setField("omega", v)}
        />

        <SliderRow
          id="alpha"
          symbol="α"
          label="Smorzamento"
          value={params.alpha}
          min={0.01}
          max={2.5}
          step={0.01}
          unit="s⁻¹"
          onChange={(v) => setField("alpha", v)}
        />

        <SliderRow
          id="f0"
          symbol="F₀"
          label="Ampiezza forzante"
          value={params.f0}
          min={0.2}
          max={4.0}
          step={0.1}
          unit="m/s²"
          onChange={(v) => setField("f0", v)}
        />

        <SliderRow
          id="stepsize"
          symbol="h"
          label="Passo integrazione"
          value={params.h}
          min={0.002}
          max={0.1}
          step={0.002}
          unit="s"
          onChange={(v) => setField("h", v)}
        />
      </div>

      {/* Playback Speed */}
      <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          <span>Velocità</span>
          <span className="font-mono-num text-[var(--fg-primary)]">{speed}x</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[0.25, 0.5, 1, 2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`rounded-lg border py-1 text-xs font-mono-num transition cursor-pointer ${
                speed === s
                  ? "border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Didactic Presets */}
      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Preset Didattici
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              title={preset.description}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-left text-[11px] font-medium text-[var(--fg-primary)] transition hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
