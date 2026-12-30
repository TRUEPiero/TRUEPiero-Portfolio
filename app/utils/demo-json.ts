type Format = 'TypeScript' | 'Zod'

const MAX_INPUT_LENGTH = 2000
const MAX_DEPTH = 6

function describeArray(items: unknown[], format: Format, depth: number): string {
  const types = new Set(items.map((item) => describeValue(item, format, depth + 1)))
  if (format === 'TypeScript') {
    return types.size ? `Array<${[...types].join(' | ')}>` : 'unknown[]'
  }
  if (!types.size) {
    return 'z.array(z.unknown())'
  }
  const schemas = [...types].join(', ')
  const element = types.size === 1 ? schemas : `z.union([${schemas}])`
  return `z.array(${element})`
}

function describeObject(value: object, format: Format, depth: number): string {
  const indent = '  '.repeat(depth)
  const fields = Object.entries(value).map(([key, item]) => {
    // В литерале объекта JavaScript этот ключ может изменить прототип схемы.
    if (key === '__proto__') {
      throw new Error('Демо не поддерживает ключ «__proto__».')
    }
    const type = describeValue(item, format, depth + 1)
    return `${indent}  ${JSON.stringify(key)}: ${type}`
  })
  if (!fields.length) {
    return format === 'TypeScript' ? 'Record<string, unknown>' : 'z.object({})'
  }
  const separator = format === 'TypeScript' ? ';\n' : ',\n'
  const shape = `{\n${fields.join(separator)}\n${indent}}`
  return format === 'TypeScript' ? shape : `z.object(${shape})`
}

function describeValue(value: unknown, format: Format, depth: number): string {
  if (value === null) {
    return format === 'TypeScript' ? 'null' : 'z.null()'
  }
  if (typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error('Число выходит за допустимые пределы.')
    }
    return format === 'TypeScript' ? typeof value : `z.${typeof value}()`
  }
  if (depth >= MAX_DEPTH) {
    throw new Error(`Допустимо не более ${MAX_DEPTH} уровней вложенности.`)
  }
  if (Array.isArray(value)) {
    return describeArray(value, format, depth)
  }
  return describeObject(value, format, depth)
}

export function convertJson(input: string, format: Format): string {
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error(`Длина JSON не должна превышать ${MAX_INPUT_LENGTH} символов.`)
  }
  let value: unknown
  try {
    value = JSON.parse(input)
  } catch {
    throw new Error('Некорректный JSON. Проверьте кавычки, запятые и скобки.')
  }
  const result = describeValue(value, format, 0)
  return format === 'TypeScript' ? `type Result = ${result}` : `const schema = ${result}`
}
