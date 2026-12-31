import { useProgress } from 'react-native-track-player'

import { useEngineProgress } from './use-engine-progress'

jest.mock('react-native-track-player', () => ({ useProgress: jest.fn() }))

describe('useEngineProgress (native)', () => {
  afterEach(() => {
    jest.mocked(useProgress).mockReset()
  })

  it('reports the native player position and duration in seconds', () => {
    jest.mocked(useProgress).mockReturnValue({ position: 12.5, duration: 180, buffered: 30 })
    expect(useEngineProgress()).toEqual({ positionSec: 12.5, durationSec: 180 })
  })

  it('polls the native player twice a second', () => {
    jest.mocked(useProgress).mockReturnValue({ position: 0, duration: 0, buffered: 0 })
    useEngineProgress()
    expect(useProgress).toHaveBeenCalledWith(500)
  })
})
