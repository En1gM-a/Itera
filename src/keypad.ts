export type Draft = { text: string; start: number; end: number }
export const scientificKeys = [
  'sin',
  'cos',
  'tan',
  'ln',
  'log₁₀',
  '|x|',
  'sin⁻¹',
  'cos⁻¹',
  'tan⁻¹',
  'eˣ',
  '10ˣ',
  '1/x',
  'x²',
  'x³',
  'xⁿ',
  '√',
  '∛',
  'a/b',
  '(',
  ')',
  'π',
  'e',
  '±',
  '×10ⁿ',
]
export const numberKeys = [
  '7',
  '8',
  '9',
  '⌫',
  'AC',
  '4',
  '5',
  '6',
  '×',
  '÷',
  '1',
  '2',
  '3',
  '+',
  '−',
  '0',
  '.',
  'x',
  '=',
]
const functions: Record<string, string> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  'sin⁻¹': 'asin',
  'cos⁻¹': 'acos',
  'tan⁻¹': 'atan',
  '√': 'sqrt',
  '∛': 'cbrt',
  ln: 'ln',
  'log₁₀': 'log10',
  '|x|': 'abs',
  eˣ: 'e^',
  '10ˣ': '10^',
  '1/x': '1/',
}
const operators: Record<string, string> = { '×': '*', '÷': '/', '−': '-' }
const emptyPair = /(?:\(\)\/\(\)|(?:a?sin|a?cos|a?tan|ln|log10|abs|sqrt|cbrt|e\^|10\^|\/|\^)?\(\))$/
const at = (text: string, start: number): Draft => ({ text, start, end: start })

// Toggle the current term, leaving factors like 2x and cos(x) together.
function changeSign(left: string) {
  let depth = 0
  for (let i = left.length - 1; i >= 0; i--) {
    const c = left[i]
    if (c === ')') depth++
    if ((c === '(' && depth === 0) || c === '=') return left.slice(0, i + 1) + '-' + left.slice(i + 1)
    if (c === '(') depth--
    if (depth !== 0 || !'+-−'.includes(c)) continue
    const before = left.slice(0, i)
    if (/[\d.]e$/i.test(before)) continue
    const unary = !before.trim() || /[+\-*/^=(−×÷]\s*$/.test(before)
    return before + (c === '+' ? '-' : unary ? '' : '+') + left.slice(i + 1)
  }
  return '-' + left
}

export function pressKey({ text, start, end }: Draft, key: string): Draft {
  const left = text.slice(0, start)
  const selected = text.slice(start, end)
  const right = text.slice(end)
  const replace = (insert: string, move = 0) => at(left + insert + right, start + insert.length + move)
  const operand = /[\da-zπ)²³]\s*$/i.test(left)
  if (key === 'AC') return at('', 0)
  if (key === '←')
    return at(text, selected ? start : Math.max(0, start - (left.endsWith(')/(') ? 3 : 1)))
  if (key === '→')
    return at(text, selected ? end : Math.min(text.length, start + (right.startsWith(')/(') ? 3 : 1)))
  if (key === ')' && !selected && right.startsWith(')'))
    return at(text, start + (right.startsWith(')/(') ? 3 : 1))
  if (key === '⌫') {
    if (selected) return replace('')
    if (left.endsWith('(') && right.startsWith(')')) {
      const suffix = right.startsWith(')/()') ? 4 : 1
      const prefix = (left + right.slice(0, suffix)).match(emptyPair)?.[0]
      if (prefix) {
        const cut = start + suffix - prefix.length
        return at(text.slice(0, cut) + right.slice(suffix), cut)
      }
    }
    const cut = Math.max(0, start - 1)
    return at(text.slice(0, cut) + right, cut)
  }
  if (key === '±') {
    if (selected) return replace('-(' + selected + ')')
    const value = /[*/^÷×]\s*$/.test(left) ? left + '-' : changeSign(left)
    return at(value + right, value.length)
  }
  if (key === 'a/b' || (key === '÷' && !operand)) {
    if (selected) return replace('(' + selected + ')/()', -1)
    return operand ? replace('/()', -1) : replace('()/()', -4)
  }
  if (key === 'x²' || key === 'x³' || key === 'xⁿ') {
    const base = selected ? '(' + selected + ')' : operand ? '' : 'x'
    return key === 'xⁿ' ? replace(base + '^()', -1) : replace(base + (key === 'x²' ? '^2' : '^3'))
  }
  if (key === '×10ⁿ')
    return replace((selected ? '(' + selected + ')*' : operand ? '*' : '') + '10^()', -1)
  const fn = functions[key]
  if (fn !== undefined || key === '(') {
    const prefix = operand ? '*' : ''
    return replace(prefix + (fn ?? '') + '(' + selected + ')', selected ? 0 : -1)
  }
  if (key === '=' && (left + right).includes('=')) return at(text, text.indexOf('=') + 1)
  if (key === '=' && /^\)+$/.test(right)) return at(left + right + '=', left.length + right.length + 1)
  if (key === 'π' || key === 'x' || key === 'e') {
    const multiply = operand && (/[a-zπ]\s*$/i.test(left) || key === 'e')
    return replace((multiply ? '*' : '') + (key === 'π' ? 'pi' : key))
  }
  if (/^[0-9.]$/.test(key) && /[a-zπ)]\s*$/i.test(left)) return replace('*' + key)
  return replace(operators[key] ?? key)
}
