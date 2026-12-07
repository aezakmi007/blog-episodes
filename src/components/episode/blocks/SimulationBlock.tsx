'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Slider from '@mui/material/Slider';
import Chip from '@mui/material/Chip';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import ReplayIcon from '@mui/icons-material/Replay';
import ScienceIcon from '@mui/icons-material/Science';
import { useTheme } from '@mui/material/styles';
import type { ContentBlock } from '@/models/content-block.model';

type SimulationBlockData = Extract<ContentBlock, { type: 'simulation' }>;

// ---------------------------------------------------------------------------
// Gradient Descent Simulator (bounded client-side math)
// ---------------------------------------------------------------------------
const GD_DATA = [
  { x: 1, y: 1 },
  { x: 2, y: 2 },
  { x: 3, y: 3 },
] as const;

const DIVERGENCE_THRESHOLD = 1e4;
const CONVERGENCE_GRAD_EPS = 0.005;

function computeCost(theta1: number): number {
  const m = GD_DATA.length;
  let sum = 0;
  for (const pt of GD_DATA) {
    const err = theta1 * pt.x - pt.y;
    sum += err * err;
  }
  return sum / (2 * m);
}

function computeGrad(theta1: number): number {
  const m = GD_DATA.length;
  let sum = 0;
  for (const pt of GD_DATA) {
    sum += (theta1 * pt.x - pt.y) * pt.x;
  }
  return sum / m;
}

interface GdStep {
  step: number;
  theta1: number;
  cost: number;
  grad: number;
}

function GradientDescentSimulator({ block }: { block: SimulationBlockData }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const maxSteps = Math.min(Math.max(block.maxSteps ?? 40, 5), 100);
  const defaultAlpha = Math.min(Math.max(block.defaultLearningRate ?? 0.1, 0.005), 1.15);
  const defaultInit = Math.min(Math.max(block.defaultInitialTheta1 ?? 0, -1), 3);

  const [alpha, setAlpha] = React.useState<number>(defaultAlpha);
  const [initTheta1, setInitTheta1] = React.useState<number>(defaultInit);
  const [history, setHistory] = React.useState<GdStep[]>(() => [
    {
      step: 0,
      theta1: defaultInit,
      cost: computeCost(defaultInit),
      grad: computeGrad(defaultInit),
    },
  ]);
  const [running, setRunning] = React.useState(false);

  const current = history[history.length - 1]!;
  const isDiverged =
    !Number.isFinite(current.cost) ||
    !Number.isFinite(current.theta1) ||
    Math.abs(current.theta1) > DIVERGENCE_THRESHOLD;
  const isConverged = !isDiverged && Math.abs(current.grad) < CONVERGENCE_GRAD_EPS;
  const isDone = isDiverged || isConverged || current.step >= maxSteps;

  const reset = React.useCallback(
    (nextInit: number = initTheta1) => {
      setRunning(false);
      setHistory([
        {
          step: 0,
          theta1: nextInit,
          cost: computeCost(nextInit),
          grad: computeGrad(nextInit),
        },
      ]);
    },
    [initTheta1],
  );

  const stepOnce = React.useCallback(() => {
    setHistory((prev) => {
      const last = prev[prev.length - 1]!;
      if (
        last.step >= maxSteps ||
        !Number.isFinite(last.cost) ||
        Math.abs(last.theta1) > DIVERGENCE_THRESHOLD ||
        Math.abs(last.grad) < CONVERGENCE_GRAD_EPS
      ) {
        return prev;
      }
      const nextTheta = last.theta1 - alpha * last.grad;
      const nextCost = computeCost(nextTheta);
      const nextGrad = computeGrad(nextTheta);
      return [
        ...prev,
        {
          step: last.step + 1,
          theta1: nextTheta,
          cost: nextCost,
          grad: nextGrad,
        },
      ];
    });
  }, [alpha, maxSteps]);

  React.useEffect(() => {
    if (!running || isDone) {
      if (isDone && running) setRunning(false);
      return;
    }
    const timer = window.setInterval(stepOnce, 320);
    return () => window.clearInterval(timer);
  }, [running, isDone, stepOnce]);

  // SVG coordinate helpers for Cost Bowl: theta1 in [-1, 3], cost in [0, 9.5]
  const bowlW = 320;
  const bowlH = 220;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const xToPx = (t: number) =>
    padL + ((Math.min(Math.max(t, -1.1), 3.1) - -1) / 4) * (bowlW - padL - padR);
  const yToPx = (c: number) =>
    bowlH - padB - (Math.min(Math.max(c, 0), 9.5) / 9.5) * (bowlH - padT - padB);

  const bowlPath = React.useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = -1 + (i / 80) * 4;
      const c = computeCost(t);
      pts.push(`${i === 0 ? 'M' : 'L'} ${xToPx(t).toFixed(1)} ${yToPx(c).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const trailPoints = history
    .slice(-20)
    .map((h) => `${xToPx(h.theta1).toFixed(1)},${yToPx(h.cost).toFixed(1)}`)
    .join(' ');

  // SVG coordinate helpers for Fitted Line: x in [0, 4], y in [-1, 5]
  const lineW = 320;
  const lineH = 220;
  const lxToPx = (x: number) => padL + (x / 4) * (lineW - padL - padR);
  const lyToPx = (y: number) =>
    lineH - padB - ((Math.min(Math.max(y, -1.5), 5.5) - -1) / 6) * (lineH - padT - padB);

  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
  const axisStroke = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
  const textFill = theme.palette.text.secondary;
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary.main;

  const statusChip = isDiverged ? (
    <Chip label="Diverged! 💥" color="error" size="small" />
  ) : isConverged ? (
    <Chip label="Converged ✓" color="success" size="small" />
  ) : running ? (
    <Chip label="Descending..." color="primary" size="small" />
  ) : (
    <Chip label="Ready" variant="outlined" size="small" />
  );

  return (
    <Box>
      {/* Controls & Preset Chips */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            variant="contained"
            size="small"
            startIcon={running ? <PauseIcon /> : <PlayArrowIcon />}
            onClick={() => setRunning((r) => !r)}
            disabled={isDone && !running}
          >
            {running ? 'Pause' : 'Play'}
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<SkipNextIcon />}
            onClick={stepOnce}
            disabled={running || isDone}
          >
            Step
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<ReplayIcon />}
            onClick={() => reset()}
          >
            Reset
          </Button>
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
            Presets:
          </Typography>
          <Chip
            label="α = 0.01 (Slow)"
            size="small"
            variant={Math.abs(alpha - 0.01) < 0.005 ? 'filled' : 'outlined'}
            onClick={() => {
              setAlpha(0.01);
              reset();
            }}
          />
          <Chip
            label="α = 0.1 (Just Right)"
            size="small"
            color="primary"
            variant={Math.abs(alpha - 0.1) < 0.005 ? 'filled' : 'outlined'}
            onClick={() => {
              setAlpha(0.1);
              reset();
            }}
          />
          <Chip
            label="α = 1.0 (Diverge!)"
            size="small"
            color="error"
            variant={Math.abs(alpha - 1.0) < 0.005 ? 'filled' : 'outlined'}
            onClick={() => {
              setAlpha(1.0);
              reset();
            }}
          />
        </Stack>
      </Stack>

      {/* Parameter Sliders */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 3,
          mb: 2.5,
          px: 1,
        }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">
            Learning Rate (α): <strong>{alpha.toFixed(2)}</strong>
          </Typography>
          <Slider
            value={alpha}
            min={0.01}
            max={1.15}
            step={0.01}
            size="small"
            aria-label="Learning rate alpha"
            onChange={(_e, val) => {
              setAlpha(val as number);
            }}
          />
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">
            Starting θ₁: <strong>{initTheta1.toFixed(1)}</strong> (Max steps: {maxSteps})
          </Typography>
          <Slider
            value={initTheta1}
            min={-1.0}
            max={3.0}
            step={0.1}
            size="small"
            aria-label="Starting theta1"
            onChange={(_e, val) => {
              const v = val as number;
              setInitTheta1(v);
              reset(v);
            }}
          />
        </Box>
      </Box>

      {/* Live Readout */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2 }}>
        {statusChip}
        <Chip label={`Step: ${current.step}/${maxSteps}`} size="small" variant="outlined" />
        <Chip
          label={`θ₁ = ${Number.isFinite(current.theta1) ? current.theta1.toFixed(3) : '∞'}`}
          size="small"
          variant="outlined"
        />
        <Chip
          label={`Cost J = ${Number.isFinite(current.cost) ? current.cost.toFixed(3) : '∞'}`}
          size="small"
          variant="outlined"
        />
        <Chip
          label={`Gradient = ${Number.isFinite(current.grad) ? current.grad.toFixed(3) : '∞'}`}
          size="small"
          variant="outlined"
        />
      </Stack>

      {/* Side-by-Side Animated SVGs */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
        }}
      >
        {/* Left: Cost Bowl */}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.6)',
          }}
        >
          <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.5 }}>
            1. Cost Function Bowl: J(θ₁)
          </Typography>
          <svg viewBox={`0 0 ${bowlW} ${bowlH}`} width="100%" role="img" aria-label="Cost Function Bowl">
            {/* Grid */}
            <line x1={padL} y1={padT} x2={padL} y2={bowlH - padB} stroke={axisStroke} />
            <line x1={padL} y1={bowlH - padB} x2={bowlW - padR} y2={bowlH - padB} stroke={axisStroke} />
            {[0, 1, 2].map((t) => (
              <line
                key={t}
                x1={xToPx(t)}
                y1={padT}
                x2={xToPx(t)}
                y2={bowlH - padB}
                stroke={gridStroke}
                strokeDasharray="3 3"
              />
            ))}
            {/* Global minimum marker */}
            <circle cx={xToPx(1)} cy={yToPx(0)} r={5} fill={theme.palette.success.main} opacity={0.45} />
            <text x={xToPx(1)} y={bowlH - 12} textAnchor="middle" fontSize="10" fill={textFill}>
              θ₁=1 (Min)
            </text>
            <text x={xToPx(0)} y={bowlH - 12} textAnchor="middle" fontSize="10" fill={textFill}>
              0
            </text>
            <text x={xToPx(2)} y={bowlH - 12} textAnchor="middle" fontSize="10" fill={textFill}>
              2
            </text>
            <text x={12} y={bowlH / 2} textAnchor="middle" fontSize="10" fill={textFill} transform={`rotate(-90 12 ${bowlH / 2})`}>
              Cost J
            </text>

            {/* Parabola */}
            <path d={bowlPath} fill="none" stroke={primaryColor} strokeWidth={2.5} />

            {/* Trail */}
            {history.length > 1 && (
              <polyline
                points={trailPoints}
                fill="none"
                stroke={secondaryColor}
                strokeWidth={1.75}
                strokeDasharray="4 3"
                opacity={0.8}
              />
            )}

            {/* Current ball */}
            <circle
              cx={xToPx(current.theta1)}
              cy={yToPx(current.cost)}
              r={6.5}
              fill={isDiverged ? theme.palette.error.main : secondaryColor}
              stroke="#fff"
              strokeWidth={2}
              style={{ transition: 'cx 260ms ease-out, cy 260ms ease-out' }}
            />
          </svg>
        </Box>

        {/* Right: Fitted Line */}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.6)',
          }}
        >
          <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.5 }}>
            2. Live Hypothesis Line: h(x) = {Number.isFinite(current.theta1) ? current.theta1.toFixed(2) : '∞'}·x
          </Typography>
          <svg viewBox={`0 0 ${lineW} ${lineH}`} width="100%" role="img" aria-label="Fitted Line">
            <line x1={padL} y1={padT} x2={padL} y2={lineH - padB} stroke={axisStroke} />
            <line x1={padL} y1={lineH - padB} x2={lineW - padR} y2={lineH - padB} stroke={axisStroke} />
            {[1, 2, 3].map((x) => (
              <text key={x} x={lxToPx(x)} y={lineH - 12} textAnchor="middle" fontSize="10" fill={textFill}>
                x={x}
              </text>
            ))}
            <text x={12} y={lineH / 2} textAnchor="middle" fontSize="10" fill={textFill} transform={`rotate(-90 12 ${lineH / 2})`}>
              y
            </text>

            {/* Residuals */}
            {!isDiverged &&
              GD_DATA.map((pt) => {
                const pred = current.theta1 * pt.x;
                return (
                  <line
                    key={pt.x}
                    x1={lxToPx(pt.x)}
                    y1={lyToPx(pt.y)}
                    x2={lxToPx(pt.x)}
                    y2={lyToPx(pred)}
                    stroke={theme.palette.error.main}
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    opacity={0.7}
                  />
                );
              })}

            {/* Hypothesis line */}
            {!isDiverged && (
              <line
                x1={lxToPx(0)}
                y1={lyToPx(0)}
                x2={lxToPx(3.6)}
                y2={lyToPx(current.theta1 * 3.6)}
                stroke={secondaryColor}
                strokeWidth={2.5}
                style={{ transition: 'y2 260ms ease-out' }}
              />
            )}

            {/* Data points */}
            {GD_DATA.map((pt) => (
              <circle
                key={pt.x}
                cx={lxToPx(pt.x)}
                cy={lyToPx(pt.y)}
                r={5.5}
                fill={primaryColor}
                stroke="#fff"
                strokeWidth={1.5}
              />
            ))}
          </svg>
        </Box>
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Outlier Impact Simulator (MSE vs MAE vs RMSE)
// ---------------------------------------------------------------------------
function OutlierImpactSimulator({ block }: { block: SimulationBlockData }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const defaultPrice = Math.min(Math.max(block.defaultOutlierPrice ?? 60, 35), 110);
  const [guptaPrice, setGuptaPrice] = React.useState<number>(defaultPrice);

  // Base 5 flats: residuals = [+1, -1, +1, -1, +1] -> sum |e| = 5, sum e^2 = 5
  const fairPrice = 50;
  const outlierErr = guptaPrice - fairPrice;
  const mae = (5 + Math.abs(outlierErr)) / 6;
  const mse = (5 + outlierErr * outlierErr) / 6;
  const rmse = Math.sqrt(mse);

  // Max MSE at price=110 (err=60) -> (5 + 3600)/6 = 600.8; keep visual scale clean up to 100L -> MSE ~417
  const maxBarScale = Math.max(mse, 20);

  const metrics = [
    { label: 'MAE', value: mae, multiplier: mae / 1, color: theme.palette.success.main },
    { label: 'RMSE', value: rmse, multiplier: rmse / 1, color: theme.palette.warning.main },
    { label: 'MSE', value: mse, multiplier: mse / 1, color: theme.palette.error.main },
  ];

  return (
    <Box>
      <Box sx={{ px: 1, mb: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
          <Typography variant="body2" fontWeight={600}>
            Gupta ji&apos;s Flat Quote: <strong>₹{guptaPrice} Lakh</strong>{' '}
            <Typography component="span" variant="caption" color="text.secondary">
              (Model Fair Price = ₹50L · Residual = {outlierErr >= 0 ? `+${outlierErr}` : outlierErr}L)
            </Typography>
          </Typography>
          <Button size="small" startIcon={<ReplayIcon />} onClick={() => setGuptaPrice(60)}>
            Reset (₹60L)
          </Button>
        </Stack>
        <Slider
          value={guptaPrice}
          min={35}
          max={100}
          step={1}
          aria-label="Gupta ji flat price"
          onChange={(_e, v) => setGuptaPrice(v as number)}
        />
      </Box>

      <Stack spacing={1.5}>
        {metrics.map((m) => {
          const pct = Math.min((m.value / maxBarScale) * 100, 100);
          return (
            <Box key={m.label}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.4 }}>
                <Typography variant="body2" fontWeight={700}>
                  {m.label}
                </Typography>
                <Typography variant="body2">
                  <strong>{m.value.toFixed(2)}</strong>{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    ({m.multiplier.toFixed(1)}× vs baseline 1.0)
                  </Typography>
                </Typography>
              </Stack>
              <Box
                sx={{
                  height: 18,
                  borderRadius: 1,
                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    height: '100%',
                    width: `${Math.max(pct, 2)}%`,
                    bgcolor: m.color,
                    borderRadius: 1,
                    transition: 'width 180ms ease-out',
                  }}
                />
              </Box>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

type GdVariant = 'batch' | 'mini-batch' | 'sgd';

// Deterministic 24-point dataset centered around y = 1 + 1*x
const VARIANT_DATASET: ReadonlyArray<{ x: number; y: number }> = Array.from(
  { length: 24 },
  (_, i) => {
    const x = -1.2 + (i / 23) * 2.4;
    const noise = Math.sin(i * 2.3 + 0.7) * 0.42;
    return { x, y: 1.0 + 1.0 * x + noise };
  },
);

function evalBatchCost(t0: number, t1: number): number {
  let sum = 0;
  for (const p of VARIANT_DATASET) {
    const err = t0 + t1 * p.x - p.y;
    sum += err * err;
  }
  return sum / (2 * VARIANT_DATASET.length);
}

function evalVariantGrad(
  t0: number,
  t1: number,
  variant: GdVariant,
  stepIdx: number,
): { g0: number; g1: number } {
  const m = VARIANT_DATASET.length;
  if (variant === 'batch') {
    let s0 = 0;
    let s1 = 0;
    for (const p of VARIANT_DATASET) {
      const err = t0 + t1 * p.x - p.y;
      s0 += err;
      s1 += err * p.x;
    }
    return { g0: s0 / m, g1: s1 / m };
  }
  const batchSize = variant === 'mini-batch' ? 6 : 1;
  let s0 = 0;
  let s1 = 0;
  for (let k = 0; k < batchSize; k++) {
    // Deterministic pseudo-shuffled index so behavior is reproducible & bounded
    const idx = ((stepIdx * 7 + k * 5) % m + m) % m;
    const p = VARIANT_DATASET[idx]!;
    const err = t0 + t1 * p.x - p.y;
    s0 += err;
    s1 += err * p.x;
  }
  return { g0: s0 / batchSize, g1: s1 / batchSize };
}

interface VariantPoint {
  step: number;
  t0: number;
  t1: number;
  cost: number;
}

function GdVariantsSimulator({ block }: { block: SimulationBlockData }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const maxSteps = Math.min(Math.max(block.maxSteps ?? 40, 5), 100);
  const [variant, setVariant] = React.useState<GdVariant>('mini-batch');
  const [alpha, setAlpha] = React.useState<number>(
    Math.min(Math.max(block.defaultLearningRate ?? 0.14, 0.02), 0.35),
  );
  const [history, setHistory] = React.useState<VariantPoint[]>(() => [
    { step: 0, t0: -0.7, t1: -0.4, cost: evalBatchCost(-0.7, -0.4) },
  ]);
  const [running, setRunning] = React.useState(false);

  const current = history[history.length - 1]!;
  const isDone =
    current.step >= maxSteps ||
    !Number.isFinite(current.cost) ||
    Math.abs(current.t0) > 50 ||
    Math.abs(current.t1) > 50;

  const reset = React.useCallback(() => {
    setRunning(false);
    setHistory([{ step: 0, t0: -0.7, t1: -0.4, cost: evalBatchCost(-0.7, -0.4) }]);
  }, []);

  const stepOnce = React.useCallback(() => {
    setHistory((prev) => {
      const last = prev[prev.length - 1]!;
      if (last.step >= maxSteps || !Number.isFinite(last.cost)) return prev;
      const { g0, g1 } = evalVariantGrad(last.t0, last.t1, variant, last.step);
      const nextT0 = last.t0 - alpha * g0;
      const nextT1 = last.t1 - alpha * g1;
      const nextCost = evalBatchCost(nextT0, nextT1);
      return [...prev, { step: last.step + 1, t0: nextT0, t1: nextT1, cost: nextCost }];
    });
  }, [alpha, maxSteps, variant]);

  React.useEffect(() => {
    if (!running || isDone) {
      if (isDone && running) setRunning(false);
      return;
    }
    const timer = window.setInterval(stepOnce, 220);
    return () => window.clearInterval(timer);
  }, [running, isDone, stepOnce]);

  // Contour SVG coordinates: t0 in [-1.2, 2.2], t1 in [-1.2, 2.2]
  const w = 320;
  const h = 220;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const cX = (t0: number) =>
    padL + ((Math.min(Math.max(t0, -1.2), 2.2) - -1.2) / 3.4) * (w - padL - padR);
  const cY = (t1: number) =>
    h - padB - ((Math.min(Math.max(t1, -1.2), 2.2) - -1.2) / 3.4) * (h - padT - padB);

  const trailPoints = history
    .map((p) => `${cX(p.t0).toFixed(1)},${cY(p.t1).toFixed(1)}`)
    .join(' ');

  // Cost curve coordinates: step in [0, maxSteps], cost in [0, 3.0]
  const kX = (s: number) => padL + (s / maxSteps) * (w - padL - padR);
  const kY = (c: number) =>
    h - padB - (Math.min(Math.max(c, 0), 3.0) / 3.0) * (h - padT - padB);
  const costTrail = history
    .map((p) => `${kX(p.step).toFixed(1)},${kY(p.cost).toFixed(1)}`)
    .join(' ');

  const gridStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.09)';
  const axisStroke = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
  const textFill = theme.palette.text.secondary;
  const variantColor =
    variant === 'batch'
      ? theme.palette.primary.main
      : variant === 'mini-batch'
        ? theme.palette.success.main
        : theme.palette.warning.main;

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            variant="contained"
            size="small"
            startIcon={running ? <PauseIcon /> : <PlayArrowIcon />}
            onClick={() => setRunning((r) => !r)}
            disabled={isDone && !running}
          >
            {running ? 'Pause' : 'Play'}
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<SkipNextIcon />}
            onClick={stepOnce}
            disabled={running || isDone}
          >
            Step
          </Button>
          <Button variant="outlined" size="small" startIcon={<ReplayIcon />} onClick={reset}>
            Reset
          </Button>
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
            Method:
          </Typography>
          <Chip
            label="Batch (m=24)"
            size="small"
            color="primary"
            variant={variant === 'batch' ? 'filled' : 'outlined'}
            onClick={() => {
              setVariant('batch');
              reset();
            }}
          />
          <Chip
            label="Mini-Batch (k=6)"
            size="small"
            color="success"
            variant={variant === 'mini-batch' ? 'filled' : 'outlined'}
            onClick={() => {
              setVariant('mini-batch');
              reset();
            }}
          />
          <Chip
            label="Stochastic / SGD (1)"
            size="small"
            color="warning"
            variant={variant === 'sgd' ? 'filled' : 'outlined'}
            onClick={() => {
              setVariant('sgd');
              reset();
            }}
          />
        </Stack>
      </Stack>

      <Box sx={{ px: 1, mb: 2 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          Learning Rate (α): <strong>{alpha.toFixed(2)}</strong> (Max steps: {maxSteps})
        </Typography>
        <Slider
          value={alpha}
          min={0.02}
          max={0.35}
          step={0.01}
          size="small"
          aria-label="Gradient descent variant learning rate"
          onChange={(_e, val) => setAlpha(val as number)}
        />
      </Box>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2 }}>
        <Chip label={`Step: ${current.step}/${maxSteps}`} size="small" variant="outlined" />
        <Chip
          label={`(θ₀, θ₁) = (${current.t0.toFixed(2)}, ${current.t1.toFixed(2)})`}
          size="small"
          variant="outlined"
        />
        <Chip label={`Full Cost J = ${current.cost.toFixed(3)}`} size="small" variant="outlined" />
        <Chip
          label={
            variant === 'batch'
              ? 'Smooth path'
              : variant === 'mini-batch'
                ? 'Fast + slight wiggle'
                : 'Noisy wedding dance!'
          }
          size="small"
          sx={{ borderColor: variantColor, color: variantColor }}
          variant="outlined"
        />
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {/* Left: 2D Contour Path */}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.6)',
          }}
        >
          <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.5 }}>
            1. Top-Down Bowl Contours (θ₀ vs θ₁)
          </Typography>
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Cost Contour Path">
            <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke={axisStroke} />
            <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke={axisStroke} />
            {[0.25, 0.5, 0.75, 1.0].map((scale) => (
              <ellipse
                key={scale}
                cx={cX(1.0)}
                cy={cY(1.0)}
                rx={scale * 110}
                ry={scale * 72}
                fill="none"
                stroke={gridStroke}
                strokeDasharray="3 3"
              />
            ))}
            <circle cx={cX(1.0)} cy={cY(1.0)} r={5} fill={theme.palette.success.main} opacity={0.55} />
            <text x={cX(1.0)} y={cY(1.0) - 9} textAnchor="middle" fontSize="9.5" fill={textFill}>
              Global Min (1, 1)
            </text>
            <text x={w / 2} y={h - 8} textAnchor="middle" fontSize="10" fill={textFill}>
              θ₀
            </text>
            <text
              x={12}
              y={h / 2}
              textAnchor="middle"
              fontSize="10"
              fill={textFill}
              transform={`rotate(-90 12 ${h / 2})`}
            >
              θ₁
            </text>

            {history.length > 1 && (
              <polyline points={trailPoints} fill="none" stroke={variantColor} strokeWidth={2} />
            )}
            <circle
              cx={cX(current.t0)}
              cy={cY(current.t1)}
              r={6}
              fill={variantColor}
              stroke="#fff"
              strokeWidth={2}
            />
          </svg>
        </Box>

        {/* Right: Cost vs Step */}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.6)',
          }}
        >
          <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.5 }}>
            2. Cost J Over Steps (Smooth vs Noisy)
          </Typography>
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Cost Over Steps">
            <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke={axisStroke} />
            <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke={axisStroke} />
            <text x={w / 2} y={h - 8} textAnchor="middle" fontSize="10" fill={textFill}>
              Step (0 → {maxSteps})
            </text>
            <text
              x={12}
              y={h / 2}
              textAnchor="middle"
              fontSize="10"
              fill={textFill}
              transform={`rotate(-90 12 ${h / 2})`}
            >
              Cost J
            </text>

            {history.length > 1 && (
              <polyline points={costTrail} fill="none" stroke={variantColor} strokeWidth={2.25} />
            )}
            <circle
              cx={kX(current.step)}
              cy={kY(current.cost)}
              r={5.5}
              fill={variantColor}
              stroke="#fff"
              strokeWidth={1.5}
            />
          </svg>
        </Box>
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Main Block Renderer
// ---------------------------------------------------------------------------
export default function SimulationBlock({ block }: { block: SimulationBlockData }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        my: 4,
        p: { xs: 2, md: 3 },
        borderRadius: 3,
        borderColor: 'secondary.main',
        borderWidth: 1.5,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <ScienceIcon color="secondary" fontSize="small" />
        <Typography variant="overline" color="secondary.main" sx={{ fontWeight: 700 }}>
          Interactive Lab
        </Typography>
      </Stack>

      <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mb: 2 }}>
        {block.title}
      </Typography>

      {block.preset === 'gradient-descent' ? (
        <GradientDescentSimulator block={block} />
      ) : block.preset === 'gd-variants' ? (
        <GdVariantsSimulator block={block} />
      ) : (
        <OutlierImpactSimulator block={block} />
      )}

      {block.caption && (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
          {block.caption}
        </Typography>
      )}
    </Paper>
  );
}
