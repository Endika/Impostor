/** Parsed JSON stored under `key`; null when it is missing, corrupt or storage is unavailable. */
export function readJson(key: string): unknown {
  try {
    return JSON.parse(String(window.localStorage.getItem(key)))
  } catch {
    return null
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore persistence failures (private mode, quota, no storage)
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore persistence failures
  }
}
