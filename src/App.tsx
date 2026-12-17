import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, Compass, Gauge, Waves } from "lucide-react";
import { ControlPanel } from "./components/ControlPanel";
import { OscillatorCanvas } from "./components/OscillatorCanvas";
import { PhaseSpaceChart } from "./components/PhaseSpaceChart";
import { ResonanceChart } from "./components/ResonanceChart";
import { TimeSeriesChart } from "./components/TimeSeriesChart";
import {
  DEFAULT_PARAMS,
  computeResonanceCurve,
  stepEuler,
  stepRK4,
  theoreticalAmplitude,
  type IntegratorMode,
  type OscillatorParams,
  type OscillatorState,
  type PresetConfig,
} from "./physics/oscillator";

const INITIAL_STATE: OscillatorState = { t: 0, x: 0, v: 0 };
const MAX_TIME_HISTORY = 1200;
const MAX_PHASE_HISTORY = 550;

export function App() {
  const [params, setParams] = useState<OscillatorParams>(DEFAULT_PARAMS);
  const [mode, setMode] = useState<IntegratorMode>("rk4");
  const [running, setRunning] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);

  const rk4Ref = useRef<OscillatorState>({ ...INITIAL_STATE });
  const eulerRef = useRef<OscillatorState>({ ...INITIAL_STATE });
  const rk4HistRef = useRef<OscillatorState[]>([{ ...INITIAL_STATE }]);
  const eulerHistRef = useRef<OscillatorState[]>([{ ...INITIAL_STATE }]);

  const [renderTick, setRenderTick] = useState(0);

  // Recompute resonance curve only when ω0, α, or F0 change (not when ω changes)
  const resonance = useMemo(
    () =>
      computeResonanceCurve({
        ...params,
      }),
    [params.omega0, params.alpha, params.f0]
  );

  const advanceSteps = useCallback(
    (count: number) => {
      for (let i = 0; i < count; i++) {
        rk4Ref.current = stepRK4(rk4Ref.current, params);
        eulerRef.current = stepEuler(eulerRef.current, params);

        rk4HistRef.current.push(rk4Ref.current);
        eulerHistRef.current.push(eulerRef.current);

        if (rk4HistRef.current.length > MAX_TIME_HISTORY) {
          rk4HistRef.current.shift();
        }
        if (eulerHistRef.current.length > MAX_TIME_HISTORY) {
          eulerHistRef.current.shift();
        }
      }
      setRenderTick((t) => t + 1);
    },
    [params]
  );

  const handleReset = useCallback(() => {
    rk4Ref.current = { ...INITIAL_STATE };
    eulerRef.current = { ...INITIAL_STATE };
    rk4HistRef.current = [{ ...INITIAL_STATE }];
    eulerHistRef.current = [{ ...INITIAL_STATE }];
    setRenderTick((t) => t + 1);
  }, []);

  const handleApplyPreset = useCallback((preset: PresetConfig) => {
    setParams({ ...preset.params });
    setMode(preset.mode);
    rk4Ref.current = { ...INITIAL_STATE };
    eulerRef.current = { ...INITIAL_STATE };
    rk4HistRef.current = [{ ...INITIAL_STATE }];
    eulerHistRef.current = [{ ...INITIAL_STATE }];
    setRunning(true);
    setRenderTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!running) return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000) * speed;
      lastTime = now;
      accumulator += dt;

      const stepH = Math.max(0.002, params.h);
      const maxStepsPerFrame = 40;
      let steps = 0;

      while (accumulator >= stepH && steps < maxStepsPerFrame) {
        rk4Ref.current = stepRK4(rk4Ref.current, params);
        eulerRef.current = stepEuler(eulerRef.current, params);

        rk4HistRef.current.push(rk4Ref.current);
        eulerHistRef.current.push(eulerRef.current);

        if (rk4HistRef.current.length > MAX_TIME_HISTORY) {
          rk4HistRef.current.shift();
        }
        if (eulerHistRef.current.length > MAX_TIME_HISTORY) {
          eulerHistRef.current.shift();
        }

        accumulator -= stepH;
        steps++;
      }

      if (steps > 0) {
        setRenderTick((t) => t + 1);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, speed, params]);

  // Triggered on renderTick to read current refs cleanly
  void renderTick;
  const activeState = mode === "euler" ? eulerRef.current : rk4Ref.current;
  const steadyAmp = theoreticalAmplitude(
    params.omega,
    params.omega0,
    params.alpha,
    params.f0
  );
  const energy =
    0.5 * activeState.v * activeState.v +
    0.5 * params.omega0 * params.omega0 * activeState.x * activeState.x;

  const phaseRk4 = rk4HistRef.current.slice(-MAX_PHASE_HISTORY);
  const phaseEuler = eulerHistRef.current.slice(-MAX_PHASE_HISTORY);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-abyss)] text-[var(--fg-primary)]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-4 p-3 sm:p-5">
        {/* Compact Scientific Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span className="font-mono-num text-[11px] uppercase tracking-widest text-[var(--fg-muted)]">
                Lab TNDS · Lezione 8.4 · Runge-Kutta 4
              </span>
            </div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight sm:text-xl">
              Oscillatore Smorzato, Forzato &amp; Risonanza
            </h1>
          </div>

          {/* Live Telemetry Pills */}
          <div className="flex flex-wrap items-center gap-2 font-mono-num text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
              <span className="text-[var(--fg-muted)]">t = </span>
              <span className="font-semibold text-[var(--fg-primary)]">
                {activeState.t.toFixed(2)} s
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
              <span className="text-[var(--fg-muted)]">x = </span>
              <span className="font-semibold text-[var(--accent)]">
                {Number.isFinite(activeState.x) ? activeState.x.toFixed(3) : "∞"} m
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
              <span className="text-[var(--fg-muted)]">A(ω) = </span>
              <span className="font-semibold text-[var(--accent-sky)]">
                {steadyAmp.toFixed(3)} m
              </span>
            </div>
            <div className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 sm:block">
              <span className="text-[var(--fg-muted)]">E = </span>
              <span className="font-semibold text-[var(--fg-primary)]">
                {Number.isFinite(energy) ? energy.toFixed(3) : "∞"} J/kg
              </span>
            </div>
          </div>
        </header>

        {/* Main Workspace: Controls + 4 Synchronized Panels */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 xl:col-span-3">
            <ControlPanel
              params={params}
              mode={mode}
              running={running}
              speed={speed}
              onChangeParams={setParams}
              onChangeMode={setMode}
              onToggleRun={() => setRunning((r) => !r)}
              onStepOnce={() => advanceSteps(1)}
              onReset={handleReset}
              onChangeSpeed={setSpeed}
              onApplyPreset={handleApplyPreset}
            />
          </div>

          <main className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8 xl:col-span-9">
            {/* 1. Physical Mass-Spring-Damper Rig */}
            <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Gauge className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Modello Fisico Live
                </div>
                <span className="font-mono-num text-[11px] text-[var(--fg-muted)]">
                  ẍ + αẋ + ω₀²x = F₀ sin(ωt)
                </span>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl bg-[var(--bg-abyss)]">
                <OscillatorCanvas
                  rk4State={rk4Ref.current}
                  eulerState={eulerRef.current}
                  mode={mode}
                  params={params}
                  scaleAmp={Math.max(steadyAmp, 0.5)}
                />
              </div>
            </section>

            {/* 2. Resonance Curve A(ω) */}
            <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Waves className="h-3.5 w-3.5 text-[var(--accent-sky)]" />
                  Curva di Risonanza A(ω)
                </div>
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Clicca per impostare ω
                </span>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl bg-[var(--bg-abyss)]">
                <ResonanceChart
                  points={resonance.points}
                  omegaMin={resonance.omegaMin}
                  omegaMax={resonance.omegaMax}
                  maxAmp={resonance.maxAmp}
                  params={params}
                  onSelectOmega={(w) => setParams((p) => ({ ...p, omega: w }))}
                />
              </div>
            </section>

            {/* 3. Time Series x(t) */}
            <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Andamento Temporale x(t)
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  {mode !== "euler" && (
                    <span className="flex items-center gap-1 text-[var(--accent)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                      RK4
                    </span>
                  )}
                  {mode !== "rk4" && (
                    <span className="flex items-center gap-1 text-[var(--accent-amber)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--accent-amber)]" />
                      Eulero
                    </span>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl bg-[var(--bg-abyss)]">
                <TimeSeriesChart
                  rk4History={rk4HistRef.current}
                  eulerHistory={eulerHistRef.current}
                  mode={mode}
                />
              </div>
            </section>

            {/* 4. Phase Space (x, v) */}
            <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Spazio delle Fasi (x, v)
                </div>
                <span className="font-mono-num text-[11px] text-[var(--fg-muted)]">
                  Transitorio → Ciclo limite
                </span>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl bg-[var(--bg-abyss)]">
                <PhaseSpaceChart
                  rk4History={phaseRk4}
                  eulerHistory={phaseEuler}
                  mode={mode}
                />
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
