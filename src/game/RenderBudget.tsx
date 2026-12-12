import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { nextRenderTier, RENDER_SCALES } from "./render-performance";

// Measure wall-clock frames, not the simulation's deliberately clamped delta.
export function RenderBudget() {
  const sample = useRef({ last: 0, elapsed: 0, frames: 0, total: 0, tier: 0, stable: 0 });
  useFrame(({ gl, setDpr }) => {
    const s = sample.current, now = performance.now(), ms = now - s.last;
    s.last = now;
    if (document.hidden || ms <= 0 || ms > 1000) { s.elapsed = s.total = s.frames = s.stable = 0; return; }
    s.elapsed += ms; s.total += ms; s.frames++; s.stable += ms / 1000;
    if (s.elapsed < 4000) return;
    const averageMs = s.total / s.frames;
    const tier = nextRenderTier(s.tier, averageMs, s.stable);
    if (tier !== s.tier) { s.tier = tier; s.stable = 0; setDpr(RENDER_SCALES[tier] ?? 1); }
    if (import.meta.env.DEV) Object.assign(window, { __renderPerformance: {
      averageFrameMs: averageMs, pixelRatio: gl.getPixelRatio(), calls: gl.info.render.calls,
      triangles: gl.info.render.triangles, tier,
    } });
    s.elapsed = s.total = s.frames = 0;
  }, -3);
  return null;
}