import { selectTargets } from './select-targets.mjs'

const isAffected = ({ workspace, mutate }, changed, mode) => {
  if (mode === 'all') return true
  if (mode === 'lines') return selectTargets({ changed, workspace, mutate }).length > 0
  return [...changed.keys()].some(
    (path) => path.startsWith(`${workspace}/`) && !path.endsWith('.md'),
  )
}

/**
 * CI jobs for the affected workspaces. `lines` (pull requests) tests only changed lines, so one
 * job is enough; `workspace` and `all` mutate whole workspaces and use their shards.
 */
export const planJobs = ({ workspaces, changed, mode }) =>
  workspaces
    .filter((entry) => isAffected(entry, changed, mode))
    .flatMap(({ workspace, shards }) => {
      const total = mode === 'lines' ? 1 : shards
      const slug = workspace.replace('/', '-')
      return Array.from({ length: total }, (_, index) => ({
        workspace,
        name: total === 1 ? slug : `${slug}-${index + 1}`,
        shard: `${index + 1}/${total}`,
      }))
    })
