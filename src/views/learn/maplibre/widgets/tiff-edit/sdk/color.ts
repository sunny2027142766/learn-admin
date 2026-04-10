import type { RampStop } from "./types";

export const DEFAULT_COLOR_RAMP: RampStop[] = [
  { offset: 0, color: [30, 64, 175] },
  { offset: 0.25, color: [21, 128, 61] },
  { offset: 0.5, color: [250, 204, 21] },
  { offset: 0.75, color: [249, 115, 22] },
  { offset: 1, color: [190, 24, 93] },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(start: number, end: number, factor: number): number {
  return start + (end - start) * factor;
}

export function sampleRampColor(ramp: RampStop[], offset: number): [number, number, number] {
  const safeOffset = clamp01(offset);
  const safeRamp = ramp.length > 0 ? [...ramp].sort((left, right) => left.offset - right.offset) : DEFAULT_COLOR_RAMP;

  if (safeOffset <= safeRamp[0].offset)
    return safeRamp[0].color;

  const last = safeRamp[safeRamp.length - 1];
  if (safeOffset >= last.offset)
    return last.color;

  for (let index = 0; index < safeRamp.length - 1; index += 1) {
    const current = safeRamp[index];
    const next = safeRamp[index + 1];
    if (safeOffset >= current.offset && safeOffset <= next.offset) {
      const width = next.offset - current.offset || 1;
      const factor = (safeOffset - current.offset) / width;
      return [
        Math.round(lerp(current.color[0], next.color[0], factor)),
        Math.round(lerp(current.color[1], next.color[1], factor)),
        Math.round(lerp(current.color[2], next.color[2], factor)),
      ];
    }
  }

  return last.color;
}
