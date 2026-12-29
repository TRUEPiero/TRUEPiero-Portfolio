export const mobileQuery =
  '(max-width: 760px), (pointer: coarse) and (max-width: 960px) and (max-height: 500px)'

export function isMobileLayout() {
  return window.matchMedia(mobileQuery).matches
}
