import { readFile } from 'node:fs/promises'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import { audioFeatures } from './audio-features'
import { decodeExcerpt } from './excerpts'
import { hearGenres } from './hear-genres'

jest.mock('node:fs/promises', () => ({ readFile: jest.fn() }))
jest.mock('./excerpts', () => ({ decodeExcerpt: jest.fn() }))
jest.mock('onnxruntime-web/wasm', () => ({
  env: { wasm: {} },
  InferenceSession: { create: jest.fn() },
  Tensor: jest.fn((type: string, data: unknown, dims: number[]) => ({ type, data, dims })),
}))

const model = Buffer.from('model')
const run = jest.fn<(feeds: object) => Promise<object>>()
const session = (names: { inputNames: string[]; outputNames: string[] }) =>
  jest.mocked(InferenceSession.create).mockResolvedValue({ ...names, run } as never)
const heard = (index: number) => ({
  logits: { data: Float32Array.from({ length: 527 }, (_, i) => (i === index ? 1 : -9)) },
})

describe('hearGenres', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(readFile).mockResolvedValue(model)
    jest.mocked(decodeExcerpt).mockResolvedValue(Float32Array.of(0.1))
  })

  it('feeds every excerpt to the model on one thread and merges what it heard', async () => {
    session({ inputNames: ['input_values'], outputNames: ['logits'] })
    run.mockResolvedValueOnce(heard(240)).mockResolvedValueOnce(heard(242))
    await expect(hearGenres('/m.onnx', '/a', [35, 95])).resolves.toEqual(['House', 'Dubstep'])
    expect(env.wasm.numThreads).toBe(1)
    expect(readFile).toHaveBeenCalledWith('/m.onnx')
    expect(InferenceSession.create).toHaveBeenCalledWith(model)
    expect(jest.mocked(decodeExcerpt).mock.calls).toEqual([
      ['/a', 35],
      ['/a', 95],
    ])
    const features = audioFeatures(Float32Array.of(0.1))
    expect(Tensor).toHaveBeenCalledWith('float32', features, [1, 1024, 128])
    expect(run).toHaveBeenCalledWith({
      input_values: { type: 'float32', data: features, dims: [1, 1024, 128] },
    })
  })

  it.each([
    { inputNames: [], outputNames: ['logits'] },
    { inputNames: ['input_values'], outputNames: [] },
  ])('refuses a model shaped like %j', async (names) => {
    session(names)
    await expect(hearGenres('/m.onnx', '/a', [0])).rejects.toThrow('no input or output')
  })
})
