import { expect, test } from 'bun:test'

import { parseGeometry, readSetting, writeSetting } from '../app/utils/window-settings'

test('Отклоняет повреждённую геометрию, сохраняя допустимые координаты', () => {
  for (const raw of [
    null,
    '{',
    'null',
    '{}',
    '[1,2,3]',
    '[1,2,3,4,5]',
    '["1",2,3,4]',
    '[1,null,3,4]',
    '[1,2,0,4]',
    '[1,2,3,-4]',
    '[1e400,2,3,4]',
    '[1,2,3,1e400]',
  ]) {
    expect(parseGeometry(raw)).toBeNull()
  }
  expect(parseGeometry('[-10,2.5,760,454]')).toEqual([-10, 2.5, 760, 454])
})

test('Отказ доступа к хранилищу и запрет записи не прерывают работу', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  function denied(): never {
    throw new Error('Access denied')
  }
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: denied })
    expect(readSetting('view')).toBeNull()
    expect(() => writeSetting('light', '1')).not.toThrow()

    const data = new Map([
      ['winhome', '{'],
      ['winlab', '[0,10,960,660]'],
    ])
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (key: string) => data.get(key), setItem: denied },
    })
    expect(parseGeometry(readSetting('winhome'))).toBeNull()
    writeSetting('winhome', '[0,0,760,454]')
    expect(parseGeometry(readSetting('winlab'))).toEqual([0, 10, 960, 660])
  } finally {
    if (original) {
      Object.defineProperty(globalThis, 'localStorage', original)
    } else {
      Reflect.deleteProperty(globalThis, 'localStorage')
    }
  }
})
