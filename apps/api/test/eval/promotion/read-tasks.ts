import { EVAL_TASKS, type EvalTask } from './eval-types'

const isTask = (value: string): value is EvalTask =>
  (EVAL_TASKS as readonly string[]).includes(value)

/** `PROMOTION_EVAL_TASKS=copy,uk` runs only those tasks; unset runs all of them. */
export function readTasks(value: string | undefined): readonly EvalTask[] {
  if (!value) return EVAL_TASKS
  const names = value.split(',').map((name) => name.trim())
  const unknown = names.filter((name) => !isTask(name))
  if (unknown.length > 0) {
    throw new Error(`Unknown eval tasks: ${unknown.join(', ')}. Use ${EVAL_TASKS.join(', ')}`)
  }
  return EVAL_TASKS.filter((task) => names.includes(task))
}
