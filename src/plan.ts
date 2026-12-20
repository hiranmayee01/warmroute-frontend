import type { Workspace } from './types'

export function bestDonation(workspace: Workspace) {
  const candidate = workspace.plan.recommendations[0]
  return candidate && (candidate.priorityGain > 0 || candidate.gain > 0) ? candidate : undefined
}
