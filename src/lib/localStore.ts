const STORAGE_KEY = 'reditus_labs_workspace_v1';

function readRoot(): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeRoot(data: Record<string, unknown>): void {
  try {
    // Strip transient blob: URLs so refreshed sessions do not keep dead object URLs
    const serialized = JSON.stringify(data, (_k, val) => {
      if (typeof val === 'string' && val.startsWith('blob:')) return undefined;
      return val;
    });
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadLocalState<T>(key: string, fallback: T): T {
  const parsed = readRoot();
  if (key in parsed && parsed[key] !== undefined) {
    return parsed[key] as T;
  }
  return fallback;
}

export function saveLocalSnapshot(data: Record<string, unknown>): void {
  const existing = readRoot();
  writeRoot({ ...existing, ...data });
}

export function saveLocalSlice(key: string, value: unknown): void {
  const existing = readRoot();
  writeRoot({ ...existing, [key]: value });
}

export function clearLocalSnapshot(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}
