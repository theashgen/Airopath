// Positive distance moves the drawer down. Compress only the part past a stop.
export function dragPosition(distance: number, travel: number) {
  "worklet";
  const bounded = Math.max(0, Math.min(distance, travel));
  const extra = distance - bounded;
  return bounded + (extra * 0.35) / (1 + Math.abs(extra) / 64);
}

export function shouldCollapse(distance: number, travel: number, velocity: number) {
  "worklet";
  // Project the release a little ahead so a short flick can cross the midpoint.
  return distance + velocity * 0.16 > travel / 2;
}
