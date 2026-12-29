type WindowGeometry = [x: number, y: number, width: number, height: number]

export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    // Браузер может запретить даже чтение настроек.
    return null
  }
}

export function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Если хранилище недоступно, настройки продолжают действовать в текущем сеансе.
    return
  }
}

function isGeometry(value: unknown): value is WindowGeometry {
  if (!Array.isArray(value) || value.length !== 4 || !value.every(Number.isFinite)) {
    return false
  }
  const [, , width, height] = value
  return width > 0 && height > 0
}

export function parseGeometry(raw: string | null): WindowGeometry | null {
  if (!raw) {
    return null
  }

  try {
    const value: unknown = JSON.parse(raw)
    return isGeometry(value) ? value : null
  } catch {
    return null
  }
}
