import type { Select, Token } from '@messageformat/parser'

export type MessageParams = Record<string, unknown>

/** What a message needs from its language: plural categories and how a count is written. */
export interface MessageLocale {
  plural: Intl.PluralRules
  ordinal: Intl.PluralRules
  number: Intl.NumberFormat
}

export function createMessageLocale(lang: string): MessageLocale {
  return {
    plural: new Intl.PluralRules(lang),
    ordinal: new Intl.PluralRules(lang, { type: 'ordinal' }),
    number: new Intl.NumberFormat(lang),
  }
}

/** An exact `=N` case wins over the plural category, which is chosen after the offset. */
function chooseCase(select: Select, value: unknown, locale: MessageLocale) {
  const byKey = (key: string) => select.cases.find((option) => option.key === key)
  if (select.type === 'select') return byKey(String(value)) ?? byKey('other')

  const rules = select.type === 'plural' ? locale.plural : locale.ordinal
  const category = rules.select(Number(value) - (select.pluralOffset ?? 0))
  return byKey(`=${String(value)}`) ?? byKey(category) ?? byKey('other')
}

/** Renders a parsed ICU message. `count` is the number `#` stands for inside a plural case. */
export function renderMessage(
  tokens: readonly Token[],
  params: MessageParams,
  locale: MessageLocale,
  count?: number,
): string {
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'content':
          return token.value
        case 'argument':
          return String(params[token.arg])
        case 'octothorpe':
          return count === undefined ? '#' : locale.number.format(count)
        case 'function':
          // Formatters such as `{x, date}` are not supported: pass a formatted value instead.
          throw new Error(`Unsupported message formatter: ${token.key}`)
        default: {
          const value = params[token.arg]
          const inner = token.type === 'select' ? count : Number(value) - (token.pluralOffset ?? 0)
          return renderMessage(
            chooseCase(token, value, locale)?.tokens ?? [],
            params,
            locale,
            inner,
          )
        }
      }
    })
    .join('')
}
