/**
 * The default body of a stub's `vi.fn`: a spec that forgets to stub a call it triggers fails
 * loudly with the method's name instead of getting `undefined` back.
 */
export function notStubbed(method: string): () => never {
  return () => {
    throw new Error(`${method} is not stubbed`)
  }
}
