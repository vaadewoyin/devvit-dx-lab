import { cellCount, targetCount } from '../../shared/api.ts';

export function patternFor(day: string): number[] {
  // Hash the ISO date before shuffling so consecutive dates have varied patterns.
  let seed = 2166136261;
  for (const character of day) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  }
  const cells = Array.from({ length: cellCount }, (_, i) => i);
  for (let i = 0; i < targetCount; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = i + Math.floor((seed / 2 ** 32) * (cellCount - i));
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
  }
  return cells.slice(0, targetCount);
}

export function isSelection(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === targetCount &&
    value.every(
      (cell) => Number.isInteger(cell) && cell >= 0 && cell < cellCount
    ) &&
    new Set(value).size === targetCount
  );
}

export function score(day: string, cells: number[]): number {
  const targets = patternFor(day);
  return cells.filter((cell) => targets.includes(cell)).length;
}
