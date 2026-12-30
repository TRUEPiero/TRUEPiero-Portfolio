export function applyOperation(
  balanceKopecks: number,
  amount: string,
  kind: 'income' | 'expense',
): number {
  if (!Number.isSafeInteger(balanceKopecks)) {
    throw new Error('Баланс должен быть целым числом копеек в допустимом диапазоне.')
  }

  const parts = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(amount.trim())
  if (!parts?.[1]) {
    throw new Error('Введите сумму в рублях, например 125 или 125,50.')
  }

  // Собираем целое число из цифр, чтобы не округлять дробные рубли.
  const kopecks = (parts[2] ?? '').padEnd(2, '0')
  const amountKopecks = Number(parts[1] + kopecks)
  if (!Number.isSafeInteger(amountKopecks)) {
    throw new Error('Слишком большая сумма операции.')
  }
  if (amountKopecks === 0) {
    throw new Error('Сумма должна быть больше нуля.')
  }

  const delta = kind === 'income' ? amountKopecks : -amountKopecks
  const result = balanceKopecks + delta
  if (!Number.isSafeInteger(result)) {
    throw new Error('Итоговый баланс выходит за допустимые пределы.')
  }
  return result
}
