import { startMotion } from '~/utils/window-motion'
import { splitWindows } from '~/utils/window-placement'
import { writeSetting } from '~/utils/window-settings'

import type { AppId } from '~/data/apps'
import type { Side } from '~/utils/window-placement'

export function usePlacement() {
  const members = useState<Partial<Record<Side, AppId>>>('members', () => ({}))
  const offer = useState<Side | null>('offer', () => null)
  const ratio = useState('splitRatio', () => 0.5)
  const area = useState('placementArea', () => ({ width: 0, height: 0 }))
  const boxes = computed(() => splitWindows(area.value.width, area.value.width * ratio.value))

  function sideOf(id: AppId) {
    if (members.value.left === id) {
      return 'left'
    }
    if (members.value.right === id) {
      return 'right'
    }
  }

  function detach(id: AppId) {
    const side = sideOf(id)
    if (side) {
      members.value[side] = undefined
      offer.value = null
    }
  }

  function save(side: Side) {
    const id = members.value[side]
    if (id) {
      const { x, width } = boxes.value[side]
      writeSetting('win' + id, JSON.stringify([x, 0, width, area.value.height]))
    }
  }

  function pin(id: AppId, side: Side, suggest: boolean) {
    startMotion(id, 'snap')
    members.value = { [side]: id }
    ratio.value = 0.5
    const opposite = side === 'left' ? 'right' : 'left'
    offer.value = suggest ? opposite : null
    save(side)
  }

  return { members, offer, ratio, area, boxes, sideOf, detach, save, pin }
}
