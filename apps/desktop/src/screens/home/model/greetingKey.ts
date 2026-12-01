/** The greeting for an hour of the listener's day. */
export type GreetingKey = 'content.home.morning' | 'content.home.afternoon' | 'content.home.evening'

const MORNING_STARTS = 5
const AFTERNOON_STARTS = 12
const EVENING_STARTS = 18

/** Morning from 05:00, afternoon from 12:00, evening from 18:00 until the night is over. */
export const greetingKey = (hour: number): GreetingKey => {
  if (hour >= MORNING_STARTS && hour < AFTERNOON_STARTS) return 'content.home.morning'
  if (hour >= AFTERNOON_STARTS && hour < EVENING_STARTS) return 'content.home.afternoon'
  return 'content.home.evening'
}
