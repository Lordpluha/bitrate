import { join } from 'node:path'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { classifyGenres } from './classify-genres'

type Callback = (error: Error | null, result?: { stdout: string }) => void
const execFile = jest.fn<(file: string, args: string[], options: object, done: Callback) => void>()
jest.mock('node:child_process', () => ({
  execFile: (...args: Parameters<typeof execFile>) => execFile(...args),
}))
const prints = (stdout: string) =>
  execFile.mockImplementation((_file, _args, _options, done) => done(null, { stdout }))

describe('classifyGenres', () => {
  beforeEach(() => {
    execFile.mockReset()
  })

  it('runs the model in a child process that sees none of the secrets', async () => {
    prints('["House","EDM"]')
    await expect(classifyGenres('/m.onnx', '/a', 200)).resolves.toEqual(['House', 'EDM'])
    expect(execFile).toHaveBeenCalledWith(
      process.execPath,
      [join(__dirname, 'classify.process.js'), '/m.onnx', '/a', '35', '95', '155'],
      { timeout: 180_000, killSignal: 'SIGKILL', env: { PATH: process.env.PATH } },
      expect.any(Function),
    )
  })

  it.each(['', '{}', '[1]'])('rejects the malformed output %p', async (stdout) => {
    prints(stdout)
    await expect(classifyGenres('/m.onnx', '/a', null)).rejects.toThrow()
  })
})
