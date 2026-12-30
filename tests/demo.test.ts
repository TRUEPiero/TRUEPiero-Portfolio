import { expect, test } from 'bun:test'

import { applyOperation } from '../app/utils/demo-balance'
import { convertJson } from '../app/utils/demo-json'

test('JSON сохраняет вложенность и учитывает все типы элементов массива', () => {
  const input = '{"rows":[{"values":[1,2,"три",null],"active":true}]}'
  const type = convertJson(input, 'TypeScript')
  expect(type).toContain('"rows": Array<{')
  expect(type).toContain('"values": Array<number | string | null>')
  expect(type).toContain('"active": boolean')
  const schema = convertJson(input, 'Zod')
  expect(schema).toContain('"rows": z.array(z.object({')
  expect(schema).toContain('z.array(z.union([z.number(), z.string(), z.null()]))')
  expect(schema).toContain('"active": z.boolean()')
})

test('Примитивы и пустые массивы допустимы в корне', () => {
  expect(convertJson('null', 'TypeScript')).toBe('type Result = null')
  expect(convertJson('"строка"', 'Zod')).toBe('const schema = z.string()')
  expect(convertJson('[]', 'TypeScript')).toContain('unknown[]')
  expect(convertJson('[]', 'Zod')).toContain('z.array(z.unknown())')
})

test('Ключи экранируются, пользовательский текст не исполняется', () => {
  const key = 'имя"\n}); example()'
  const input = JSON.stringify({ [key]: 'только значение' })
  for (const format of ['TypeScript', 'Zod'] as const) {
    const output = convertJson(input, format)
    expect(output).toContain(JSON.stringify(key) + ': ')
    expect(output).not.toContain('только значение')
    expect(() => convertJson('{"__proto__":{}}', format)).toThrow(/ключ/)
  }
})

test('JSON ограничен 2000 символами и шестью уровнями объектов и массивов', () => {
  const input = '{"a":[[{"b":[{}]}]]}'
  expect(convertJson(input.padEnd(2000), 'TypeScript')).toContain('type Result')
  expect(() => convertJson(input.padEnd(2001), 'Zod')).toThrow(/2000/)
  expect(() => convertJson(`[${input}]`, 'Zod')).toThrow(/6 уровней/)
  expect(() => convertJson('{', 'TypeScript')).toThrow(/Некорректный JSON/)
  expect(() => convertJson('1e400', 'Zod')).toThrow(/Число/)
})

test('Доходы и расходы считаются в копейках, остаток может быть отрицательным', () => {
  expect(applyOperation(0, '1.15', 'income')).toBe(115)
  expect(applyOperation(10, '0,3', 'expense')).toBe(-20)
  expect(applyOperation(-1, '1', 'income')).toBe(99)
  expect(applyOperation(1, '0,01', 'expense')).toBe(0)
})

test('Нулевая, отрицательная и некорректная суммы отклоняются', () => {
  for (const amount of ['', '0', '0,00', '-1', '1.234', '1,2.3', '1e3', '12 руб.']) {
    expect(() => applyOperation(100, amount, 'income')).toThrow(/сумм/i)
  }
})

test('Проверяются исходный баланс, сумма и обе границы результата', () => {
  const max = Number.MAX_SAFE_INTEGER
  expect(applyOperation(0, '90071992547409.91', 'income')).toBe(max)
  expect(() => applyOperation(-1, '90071992547409.92', 'income')).toThrow(/сумма/)
  expect(() => applyOperation(0.5, '1', 'expense')).toThrow(/Баланс/)
  expect(() => applyOperation(max, '0.01', 'income')).toThrow(/баланс/)
  expect(() => applyOperation(-max, '0.01', 'expense')).toThrow(/баланс/)
})
