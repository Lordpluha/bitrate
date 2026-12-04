import { Injectable } from '@angular/core'
import { DefaultTranspiler, type TranslocoTranspiler } from '@jsverse/transloco'
import { parse, type Token } from '@messageformat/parser'
import { createMessageLocale, type MessageParams, renderMessage } from './render-message'

type TranspileInput = Parameters<TranslocoTranspiler['transpile']>[0]

/**
 * ICU plurals and selects for Transloco. It interprets each message instead of compiling it, so
 * the console ships only the message parser, not the compiler behind
 * `@jsverse/transloco-messageformat` — about 100 kB of the initial bundle.
 */
@Injectable()
export class IcuTranspiler extends DefaultTranspiler {
  private locale = createMessageLocale('en')
  private readonly parsed = new Map<string, Token[]>()

  override transpile(input: TranspileInput): unknown {
    const value: unknown = super.transpile(input)
    if (typeof value !== 'string' || !value) return value
    return renderMessage(this.parse(value), (input.params ?? {}) as MessageParams, this.locale)
  }

  /** Transloco calls this on every language switch. */
  onLangChanged(lang: string): void {
    this.locale = createMessageLocale(lang)
  }

  private parse(message: string): Token[] {
    const cached = this.parsed.get(message)
    if (cached) return cached
    const tokens = parse(message)
    this.parsed.set(message, tokens)
    return tokens
  }
}
