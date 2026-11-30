import type {
  DashboardStats,
  RevisionStage,
  RevisionSource,
  Topic,
  WorkspaceData,
} from '../types/domain'
import { getAssignmentProgress, getRevisionProgress, getTopicProgress } from './progress'

const revisionStages: { stage: RevisionStage; key: 'firstRevisionDate' | 'secondRevisionDate' | 'thirdRevisionDate' }[] = [
  { stage: 1, key: 'firstRevisionDate' },
  { stage: 2, key: 'secondRevisionDate' },
  { stage: 3, key: 'thirdRevisionDate' },
]

export function calculateDashboardStats(
  workspace: WorkspaceData,
): DashboardStats {
  const unitMap = new Map<string, DashboardStats['unitProgress'][number]>()
  let completedTopics = 0
  let pendingTopics = 0
  let inProgressTopics = 0
  let needsRevisionTopics = 0

  for (const topic of workspace.topics) {
    const progress = getTopicProgress(workspace, topic)
    const unit = topic.unitNumber === null
      ? topic.unitName || 'Unit not specified'
      : `Unit ${topic.unitNumber}`
    const unitStats = unitMap.get(unit) ?? { unit, total: 0, completed: 0, inProgress: 0, needsRevision: 0, pending: 0 }
    unitStats.total += 1
    if (progress.status === 'completed') {
      completedTopics += 1
      unitStats.completed += 1
    } else if (progress.status === 'in-progress') {
      inProgressTopics += 1
      unitStats.inProgress += 1
    } else if (progress.status === 'needs-revision' || progress.markedForRevision) {
      needsRevisionTopics += 1
      unitStats.needsRevision += 1
    } else {
      pendingTopics += 1
      unitStats.pending += 1
    }
    unitMap.set(unit, unitStats)
  }

  let completedAssignments = 0
  for (const assignment of workspace.assignments) {
    if (getAssignmentProgress(workspace, assignment).status === 'completed') completedAssignments += 1
  }

  let completedRevisions = 0
  let scheduledRevisions = 0
  const upcomingRevisions: DashboardStats['upcomingRevisions'] = []
  for (const revision of workspace.revisions) {
    const progress = getRevisionProgress(workspace, revision)
    for (const { stage, key } of revisionStages) {
      const date = progress[key]
      const completed = progress.completedStages.includes(stage)
      if (date || completed) {
        scheduledRevisions += 1
        if (completed) completedRevisions += 1
        else if (date) {
          const topic = findTopic(workspace.topics, revision)
          upcomingRevisions.push({ topic, revision, stage, date })
        }
      }
    }
  }

  upcomingRevisions.sort((left, right) => left.date.localeCompare(right.date))

  return {
    totalTopics: workspace.topics.length,
    completedTopics,
    pendingTopics,
    inProgressTopics,
    needsRevisionTopics,
    completionPercent: workspace.topics.length ? Math.round((completedTopics / workspace.topics.length) * 100) : 0,
    unitProgress: [...unitMap.values()].sort((left, right) => left.unit.localeCompare(right.unit)),
    completedAssignments,
    totalAssignments: workspace.assignments.length,
    completedRevisions,
    totalRevisions: scheduledRevisions,
    upcomingRevisions,
  }
}

export function getWeakTopics(workspace: WorkspaceData): Topic[] {
  return workspace.topics.filter((topic) => {
    const confidence = getTopicProgress(workspace, topic).confidence
    return confidence !== null && confidence <= 2
  })
}

function findTopic(topics: Topic[], revision: RevisionSource): Topic | null {
  return topics.find((topic) => topic.id === revision.topicId) ?? null
}
