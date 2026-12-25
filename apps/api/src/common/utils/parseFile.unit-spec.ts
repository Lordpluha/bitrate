import { join } from 'node:path'
import { describe, expect, it } from '@jest/globals'
import ts from 'typescript'
import { parseFileByPath } from './parseFile'

const SOURCE = join(__dirname, 'parseFile.ts')

describe('parseFileByPath', () => {
  it('parses a source file with parent links set', () => {
    const sourceFile = parseFileByPath(SOURCE)

    const firstStatement = sourceFile.statements[0]
    expect(firstStatement && ts.isImportDeclaration(firstStatement)).toBe(true)
    expect(firstStatement?.parent).toBe(sourceFile)
  })

  it('returns the same parsed file for repeated reads of one path', () => {
    expect(parseFileByPath(SOURCE)).toBe(parseFileByPath(SOURCE))
  })
})
