import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock'

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage)

process.env.EXPO_PUBLIC_API_URL = 'https://api.test'
process.env.EXPO_PUBLIC_WEB_PLAYER_URL = 'https://player.test'
