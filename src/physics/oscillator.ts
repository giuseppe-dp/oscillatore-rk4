export interface OscillatorParams {
  /** Natural angular frequency ω0 [rad/s] */
  omega0: number;
  /** Driving angular frequency ω [rad/s] */
  omega: number;
  /** Damping coefficient α [1/s] */
  alpha: number;
  /** Driving force amplitude per unit mass F0 [m/s^2] */
  f0: number;
  /** Integration step size h [s] */
  h: number;
}

export interface OscillatorState {
  t: number;
  x: number;
  v: number;
}

export type IntegratorMode = "rk4" | "euler" | "compare";

export interface ResonancePoint {
  omega: number;
  amplitudeRK4: number;
  amplitudeTheory: number;
}

export interface PresetConfig {
  id: string;
  label: string;
  description: string;
  params: OscillatorParams;
  mode: IntegratorMode;
}

export const DEFAULT_PARAMS: OscillatorParams = {
  omega0: 10.0,
  omega: 10.0,
  alpha: Number((1 / 30).toFixed(3)),
  f0: 1.0,
  h: 0.01,
};

export const PRESETS: PresetConfig[] = [
  {
    id: "resonance",
    label: "Risonanza",
    description: "Condizione di risonanza classica: ω = ω0 = 10 rad/s, α = 1/30.",
    params: { ...DEFAULT_PARAMS },
    mode: "rk4",
  },
  {
    id: "beats",
    label: "Battimenti",
    description: "Forzante vicina alla risonanza con smorzamento debole: modulazione dell'ampiezza.",
    params: {
      omega0: 10.0,
      omega: 9.2,
      alpha: 0.04,
      f0: 1.0,
      h: 0.01,
    },
    mode: "rk4",
  },
  {
    id: "damped",
    label: "Smorzamento Forte",
    description: "Transitorio rapido e curva di risonanza larga e smussata.",
    params: {
      omega0: 10.0,
      omega: 8.5,
      alpha: 1.8,
      f0: 2.0,
      h: 0.01,
    },
    mode: "rk4",
  },
  {
    id: "euler-instability",
    label: "RK4 vs Eulero",
    description: "Passo h = 0.08 s: confronta la stabilità di RK4 contro la deriva di Eulero.",
    params: {
      omega0: 10.0,
      omega: 10.0,
      alpha: 0.15,
      f0: 1.0,
      h: 0.08,
    },
    mode: "compare",
  },
];

/**
 * Evaluates d/dt [x, v] for:
 * x'' + alpha * x' + omega0^2 * x = f0 * sin(omega * t)
 */
function evalDerivative(
  t: number,
  x: number,
  v: number,
  params: OscillatorParams
): [number, number] {
  const { omega0, omega, alpha, f0 } = params;
  const dvdt = -(omega0 * omega0 * x) - alpha * v + f0 * Math.sin(omega * t);
  return [v, dvdt];
}

/**
 * 4th-order Runge-Kutta integration step.
 */
export function stepRK4(
  state: OscillatorState,
  params: OscillatorParams
): OscillatorState {
  const { t, x, v } = state;
  const h = params.h;

  const [k1x, k1v] = evalDerivative(t, x, v, params);
  const [k2x, k2v] = evalDerivative(
    t + h * 0.5,
    x + k1x * (h * 0.5),
    v + k1v * (h * 0.5),
    params
  );
  const [k3x, k3v] = evalDerivative(
    t + h * 0.5,
    x + k2x * (h * 0.5),
    v + k2v * (h * 0.5),
    params
  );
  const [k4x, k4v] = evalDerivative(t + h, x + k3x * h, v + k3v * h, params);

  return {
    t: t + h,
    x: x + ((k1x + 2 * k2x + 2 * k3x + k4x) * h) / 6,
    v: v + ((k1v + 2 * k2v + 2 * k3v + k4v) * h) / 6,
  };
}

/**
 * Explicit Euler integration step.
 */
export function stepEuler(
  state: OscillatorState,
  params: OscillatorParams
): OscillatorState {
  const { t, x, v } = state;
  const h = params.h;
  const [dxdt, dvdt] = evalDerivative(t, x, v, params);

  return {
    t: t + h,
    x: x + dxdt * h,
    v: v + dvdt * h,
  };
}

/**
 * Analytical steady-state amplitude A(omega).
 */
export function theoreticalAmplitude(
  omega: number,
  omega0: number,
  alpha: number,
  f0: number
): number {
  const denomSq =
    Math.pow(omega0 * omega0 - omega * omega, 2) +
    Math.pow(alpha * omega, 2);
  return f0 / Math.max(Math.sqrt(denomSq), 1e-6);
}

/**
 * Analytical resonance peak frequency: sqrt(omega0^2 - alpha^2 / 2), or 0 if overdamped.
 */
export function resonancePeakFrequency(omega0: number, alpha: number): number {
  const disc = omega0 * omega0 - 0.5 * alpha * alpha;
  return disc > 0 ? Math.sqrt(disc) : 0;
}

/**
 * Computes the resonance curve A(omega) around omega0 using RK4 after
 * skipping the transient (with safe step caps for interactive rendering).
 */
export function computeResonanceCurve(
  params: OscillatorParams,
  numPoints = 39
): { points: ResonancePoint[]; omegaMin: number; omegaMax: number; maxAmp: number } {
  const { omega0, alpha, f0 } = params;
  const span = Math.max(0.25 * omega0, Math.min(0.6 * omega0, 1.5 * alpha + 0.25 * omega0));
  const omegaMin = Math.max(0.5, omega0 - span);
  const omegaMax = omega0 + span;

  // Skip transient (~10 / alpha) with a safe upper cap for browser responsiveness
  const dampTime = Math.min(310, Math.max(12, 10 / Math.max(alpha, 0.02)));
  const measureWindow = Math.max(8, (4 * Math.PI) / Math.max(omega0, 1));
  const sweepH = Math.min(0.02, Math.max(0.005, 0.15 / Math.max(omega0, 1)));

  const peakW = resonancePeakFrequency(omega0, alpha);
  const peakTheory =
    peakW >= omegaMin && peakW <= omegaMax
      ? theoreticalAmplitude(peakW, omega0, alpha, f0)
      : 0;

  const points: ResonancePoint[] = [];
  let maxAmp = Math.max(0.01, peakTheory);

  for (let i = 0; i < numPoints; i++) {
    const w =
      omegaMin + ((omegaMax - omegaMin) * i) / Math.max(1, numPoints - 1);
    const localParams: OscillatorParams = {
      omega0,
      omega: w,
      alpha,
      f0,
      h: sweepH,
    };

    let state: OscillatorState = { t: 0, x: 0, v: 0 };
    const transientSteps = Math.floor(dampTime / sweepH);
    for (let s = 0; s < transientSteps; s++) {
      state = stepRK4(state, localParams);
    }

    let ampMax = 0;
    let prevV = state.v;
    const measureSteps = Math.floor(measureWindow / sweepH);
    for (let s = 0; s < measureSteps; s++) {
      state = stepRK4(state, localParams);
      if (prevV * state.v <= 0) {
        ampMax = Math.max(ampMax, Math.abs(state.x));
      }
      prevV = state.v;
    }

    const ampTheory = theoreticalAmplitude(w, omega0, alpha, f0);
    if (ampMax === 0) {
      ampMax = Math.abs(state.x);
    }

    maxAmp = Math.max(maxAmp, ampMax, ampTheory);
    points.push({
      omega: w,
      amplitudeRK4: ampMax,
      amplitudeTheory: ampTheory,
    });
  }

  return { points, omegaMin, omegaMax, maxAmp };
}
