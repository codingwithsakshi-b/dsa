import { createEmptyProgress } from '../data/emptyWorkspace'
import type {
  AssignmentProgress,
  AssignmentQuestion,
  PracticeProgress,
  PracticeQuestion,
  RevisionProgress,
  RevisionSource,
  Topic,
  TopicProgress,
  TopicStatus,
  VideoProgress,
  VideoResource,
  WorkspaceData,
  WorkspaceProgress,
} from '../types/domain'

export function normalizeStatus(value: string | null | undefined): TopicStatus {
  const status = (value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-')
  if (['complete', 'completed', 'done', 'solved'].includes(status)) return 'completed'
  if (['in-progress', 'inprogress', 'working', 'attempted'].includes(status)) return 'in-progress'
  if (['needs-revision', 'needs-revise', 'revision-required', 'weak'].includes(status)) return 'needs-revision'
  return 'not-started'
}

export function initialTopicProgress(topic: Topic): TopicProgress {
  return {
    status: normalizeStatus(topic.sourceStatus),
    confidence: topic.sourceConfidence,
    completionDate: topic.sourceCompletionDate,
    markedForRevision: normalizeStatus(topic.sourceRevisionStatus) === 'needs-revision',
    notes: topic.sourceRemarks ?? '',
  }
}

export function initialVideoProgress(video: VideoResource): VideoProgress {
  const ratingText = video.sourceRating?.trim() ?? ''
  const rating = Number(ratingText)
  return {
    watched: /^(yes|true|watched)$/i.test(video.sourceWatched ?? ''),
    rating: Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : null,
    notes: '',
  }
}

export function initialAssignmentProgress(question: AssignmentQuestion): AssignmentProgress {
  return {
    status: normalizeStatus(question.sourceStatus),
    solution: question.sourceSolution ?? '',
    notes: question.sourceRemarks ?? '',
  }
}

export function initialRevisionProgress(revision: RevisionSource): RevisionProgress {
  return {
    firstStudyDate: revision.firstStudyDate,
    firstRevisionDate: revision.firstRevisionDate,
    secondRevisionDate: revision.secondRevisionDate,
    thirdRevisionDate: revision.thirdRevisionDate,
    completedStages: [],
    weakAreas: revision.weakAreas ?? '',
  }
}

export function initialPracticeProgress(question: PracticeQuestion): PracticeProgress {
  return {
    status: normalizeStatus(question.sourceStatus),
    marksObtained: question.sourceMarksObtained,
    notes: question.sourceNotes ?? '',
    attempts: [],
  }
}

export function createInitialProgress(data: Pick<WorkspaceData, 'topics' | 'videos' | 'assignments' | 'revisions' | 'questions'>): WorkspaceProgress {
  return {
    topics: Object.fromEntries(data.topics.map((topic) => [topic.id, initialTopicProgress(topic)])),
    videos: Object.fromEntries(data.videos.map((video) => [video.id, initialVideoProgress(video)])),
    assignments: Object.fromEntries(data.assignments.map((question) => [question.id, initialAssignmentProgress(question)])),
    revisions: Object.fromEntries(data.revisions.map((revision) => [revision.id, initialRevisionProgress(revision)])),
    practice: Object.fromEntries(data.questions.map((question) => [question.id, initialPracticeProgress(question)])),
  }
}

export function mergeImportedProgress(previous: WorkspaceProgress, data: Pick<WorkspaceData, 'topics' | 'videos' | 'assignments' | 'revisions' | 'questions'>): WorkspaceProgress {
  const defaults = createInitialProgress(data)
  return {
    topics: { ...defaults.topics, ...previous.topics },
    videos: { ...defaults.videos, ...previous.videos },
    assignments: { ...defaults.assignments, ...previous.assignments },
    revisions: { ...defaults.revisions, ...previous.revisions },
    practice: { ...defaults.practice, ...previous.practice },
  }
}

export function getTopicProgress(workspace: WorkspaceData, topic: Topic): TopicProgress {
  return workspace.progress.topics[topic.id] ?? initialTopicProgress(topic)
}

export function getVideoProgress(workspace: WorkspaceData, video: VideoResource): VideoProgress {
  return workspace.progress.videos[video.id] ?? initialVideoProgress(video)
}

export function getAssignmentProgress(workspace: WorkspaceData, question: AssignmentQuestion): AssignmentProgress {
  return workspace.progress.assignments[question.id] ?? initialAssignmentProgress(question)
}

export function getRevisionProgress(workspace: WorkspaceData, revision: RevisionSource): RevisionProgress {
  return workspace.progress.revisions[revision.id] ?? initialRevisionProgress(revision)
}

export function getPracticeProgress(workspace: WorkspaceData, question: PracticeQuestion): PracticeProgress {
  return workspace.progress.practice[question.id] ?? initialPracticeProgress(question)
}

export function withOrphanedProgress(current: WorkspaceProgress | undefined): WorkspaceProgress {
  return current ?? createEmptyProgress()
}
