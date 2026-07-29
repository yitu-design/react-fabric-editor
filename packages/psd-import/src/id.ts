let seq = 0;

/** Stable-enough unique id for Fabric objects / pages (no core dependency). */
export function createId(prefix = 'obj'): string {
  seq += 1;
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}_${seq}`;
}
