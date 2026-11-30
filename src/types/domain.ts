export type TopicStatus = 'not-started' | 'in-progress' | 'completed' | 'needs-revision'
export type Difficulty = 'easy' | 'medium' | 'hard' | 'unspecified'
export type PracticeKind = 'assignment' | 'estimated'
export type RevisionStage = 1 | 2 | 3

export interface Topic {
  id: string
  sourceRow: number
  unitNumber: number | null
  unitName: string
  topic: string
  subtopic: string
  importance: string | null
  estimatedStudyHours: number | null
  recommendedVideo: string | null
  videoDuration: string | null
  studyMaterial: string | null
  practiceQuestions: string | null
  assignmentReference: string | null
  sourceStatus: string | null
  sourceConfidence: number | null
  sourceCompletionDate: string | null
  sourceRevisionStatus: string | null
  sourceRemarks: string | null
  studyOrder: number | null
}

export interface VideoResource {
  id: string
  sourceRow: number
  unitNumber: number | null
  topic: string
  title: string
  channel: string | null
  url: string
  duration: string | null
  language: string | null
  recommendation: string | null
  sourceWatched: string | null
  sourceRating: string | null
  verificationNote: string | null
}

export interface AssignmentQuestion {
  id: string
  sourceRow: number
  assignment: string
  questionNumber: string
  question: string
  unitNumber: number | null
  topic: string | null
  questionType: string | null
  marks: number | null
  marksLabel: string | null
  difficulty: Difficulty
  sourceStatus: string | null
  sourceSolution: string | null
  sourceRemarks: string | null
}

export interface AlgorithmConcept {
  id: string
  sourceRow: number
  unit: string
  title: string
  definition: string | null
  keySteps: string | null
  example: string | null
  timeComplexity: string | null
  spaceComplexity: string | null
  commonMistakes: string | null
}

export interface RevisionSource {
  id: string
  sourceRow: number
  topicName: string
  topicId: string | null
  firstStudyDate: string | null
  firstRevisionDate: string | null
  secondRevisionDate: string | null
  thirdRevisionDate: string | null
  sourceConfidence: number | null
  sourceStatus: string | null
  weakAreas: string | null
  suggestedCadence: string | null
}

export interface PracticeQuestion {
  id: string
  sourceRow: number
  unitNumber: number | null
  questionType: string | null
  prompt: string
  source: string
  marks: number | null
  marksLabel: string | null
  difficulty: Difficulty
  sourceStatus: string | null
  sourceMarksObtained: number | null
  sourceNotes: string | null
  kind: PracticeKind
  assignmentQuestionId: string | null
}

export interface TopicProgress {
  status: TopicStatus
  confidence: number | null
  completionDate: string | null
  markedForRevision: boolean
  notes: string
}

export interface VideoProgress {
  watched: boolean
  rating: number | null
  notes: string
}

export interface AssignmentProgress {
  status: TopicStatus
  solution: string
  notes: string
}

export interface RevisionProgress {
  firstStudyDate: string | null
  firstRevisionDate: string | null
  secondRevisionDate: string | null
  thirdRevisionDate: string | null
  completedStages: RevisionStage[]
  weakAreas: string
}

export interface QuestionAttempt {
  id: string
  attemptedAt: string
  answer: string
  marksAwarded: number | null
  notes: string
}

export interface PracticeProgress {
  status: TopicStatus
  marksObtained: number | null
  notes: string
  attempts: QuestionAttempt[]
}

export interface WorkspaceProgress {
  topics: Record<string, TopicProgress>
  videos: Record<string, VideoProgress>
  assignments: Record<string, AssignmentProgress>
  revisions: Record<string, RevisionProgress>
  practice: Record<string, PracticeProgress>
}

export interface MockTest {
  id: string
  title: string
  questionIds: string[]
  startedAt: string
  submittedAt: string | null
  answers: Record<string, string>
  marksAwarded: Record<string, number | null>
}

export interface StudyTask {
  id: string
  title: string
  topicId: string | null
  date: string
  plannedMinutes: number
  completed: boolean
}

export interface WorkbookImportMetadata {
  fileName: string
  importedAt: string
  sha256: string
  fileSize: number
  sheetNames: string[]
  sheetRowCounts: Record<string, number>
  formulaCount: number
}

export interface WorkbookImportIssue {
  severity: 'info' | 'warning' | 'error'
  sheetName: string
  row: number | null
  message: string
  values?: unknown[]
}

export interface WorkbookSheetReport {
  sheetName: string
  headerRow: number | null
  headers: string[]
  nonEmptyRows: number
  importedRecords: number
  formulaCount: number
  columnTypes: Record<string, string[]>
}

export interface WorkbookDashboardCell {
  address: string
  value: string | number | boolean | null
  formula: string | null
  type: string
}

export interface WorkbookDashboardRow {
  rowNumber: number
  cells: WorkbookDashboardCell[]
}

export interface WorkspaceData {
  schemaVersion: 3
  importMetadata: WorkbookImportMetadata | null
  originalWorkbookBytes: ArrayBuffer | null
  importIssues: WorkbookImportIssue[]
  sourceDashboardRows: WorkbookDashboardRow[]
  topics: Topic[]
  videos: VideoResource[]
  assignments: AssignmentQuestion[]
  concepts: AlgorithmConcept[]
  revisions: RevisionSource[]
  questions: PracticeQuestion[]
  mockTests: MockTest[]
  studyTasks: StudyTask[]
  progress: WorkspaceProgress
}

export interface DashboardStats {
  totalTopics: number
  completedTopics: number
  pendingTopics: number
  inProgressTopics: number
  needsRevisionTopics: number
  completionPercent: number
  unitProgress: { unit: string; total: number; completed: number; inProgress: number; needsRevision: number; pending: number }[]
  completedAssignments: number
  totalAssignments: number
  completedRevisions: number
  totalRevisions: number
  upcomingRevisions: { topic: Topic | null; revision: RevisionSource; stage: RevisionStage; date: string }[]
}
