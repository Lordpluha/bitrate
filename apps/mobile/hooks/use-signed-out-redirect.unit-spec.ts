import { useSignedOutRedirect } from './use-signed-out-redirect'

type RecordedEffect = { run: () => void; deps: readonly unknown[] | undefined }

const mockEffects: RecordedEffect[] = []
const mockRouter = { replace: jest.fn() }
let mockSegments: string[]

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useEffect: (run: () => void, deps?: readonly unknown[]) => {
    mockEffects.push({ run, deps })
  },
}))
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useSegments: () => mockSegments,
}))

function render(signedOut: boolean, segments: string[]): void {
  mockSegments = segments
  useSignedOutRedirect(signedOut)
  for (const effect of mockEffects) effect.run()
}

describe('useSignedOutRedirect', () => {
  beforeEach(() => {
    mockEffects.length = 0
    mockRouter.replace.mockClear()
  })

  it.each([[['(app)', 'library']], [['now-playing']]])('sends a signed-out listener on %j to login', (segments) => {
    render(true, segments)

    expect(mockRouter.replace).toHaveBeenCalledWith('/login')
  })

  it('leaves a signed-in listener on a signed-in screen', () => {
    render(false, ['(app)', 'library'])

    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it.each([[['(auth)', 'login']], [['legal']], [[]]])('leaves a signed-out listener on %j alone', (segments) => {
    render(true, segments)

    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it('re-checks when the session, the screen or the router changes', () => {
    render(true, ['(app)'])

    expect(mockEffects[0]?.deps).toEqual([true, '(app)', mockRouter])
  })
})
