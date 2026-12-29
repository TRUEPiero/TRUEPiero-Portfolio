export type Side = 'left' | 'right'
export const minWindowWidth = 360

export function splitWindows(width: number, position: number) {
  const edge = Math.max(minWindowWidth, Math.min(Math.round(position), width - minWindowWidth))
  return {
    left: { x: 0, width: edge },
    right: { x: edge, width: width - edge },
  }
}
