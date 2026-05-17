const MAX_SNAPSHOTS = 12;

/**
 * @param {string} essayId
 * @returns {{ t: number, text: string, label?: string }[]}
 */
export function loadSnapshots(essayId) {
  try {
    const raw = localStorage.getItem(`paper-snapshots-${essayId}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/**
 * @param {string} essayId
 * @param {string} text
 * @param {string} [label]
 */
export function pushSnapshot(essayId, text, label) {
  const prev = loadSnapshots(essayId);
  const next = [
    {
      t: Date.now(),
      text,
      label: label || new Date().toLocaleString(),
    },
    ...prev,
  ].slice(0, MAX_SNAPSHOTS);
  localStorage.setItem(`paper-snapshots-${essayId}`, JSON.stringify(next));
  return next;
}

export function clearSnapshots(essayId) {
  localStorage.removeItem(`paper-snapshots-${essayId}`);
}
