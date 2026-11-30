import * as XLSX from 'xlsx'
import type { WorkspaceData } from '../types/domain'
import { getAssignmentProgress, getPracticeProgress, getRevisionProgress, getTopicProgress, getVideoProgress } from '../utils/progress'
import { calculateDashboardStats } from '../utils/dashboardStats'
import { getTopicStatusLabel } from '../utils/format'

function addSheet(workbook: XLSX.WorkBook, name: string, rows: unknown[][]) {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  workbook.Sheets[name] = sheet
  workbook.SheetNames.push(name)
}

export function exportPreparationWorkbook(workspace: WorkspaceData): Blob {
  const workbook = XLSX.utils.book_new()
  const stats = calculateDashboardStats(workspace)
  addSheet(workbook, 'Dashboard', [
    ['DSA Prep Studio — preparation export'],
    ['Imported source', workspace.importMetadata?.fileName ?? 'No workbook imported'],
    ['Total syllabus topics', stats.totalTopics],
    ['Completed topics', stats.completedTopics],
    ['Pending topics', stats.pendingTopics],
    ['In progress', stats.inProgressTopics],
    ['Needs revision', stats.needsRevisionTopics],
    ['Overall completion %', stats.completionPercent],
    ['Assignments completed', stats.completedAssignments],
    ['Total assignments', stats.totalAssignments],
    ['Revisions completed', stats.completedRevisions],
    ['Scheduled revisions', stats.totalRevisions],
  ])
  addSheet(workbook, 'Workbook Dashboard Source', [
    ['Source row', 'Cell', 'Value', 'Formula', 'Cell type'],
    ...workspace.sourceDashboardRows.flatMap((row) => row.cells.map((cell) => [row.rowNumber, cell.address, cell.value, cell.formula, cell.type])),
  ])
  addSheet(workbook, 'Import Notes', [
    ['Severity', 'Worksheet', 'Source row', 'Validation note', 'Source values'],
    ...workspace.importIssues.map((issue) => [
      issue.severity,
      issue.sheetName,
      issue.row,
      issue.message,
      issue.values?.map((value) => String(value ?? '')).join(' | ') ?? '',
    ]),
  ])
  addSheet(workbook, 'Syllabus Tracker', [
    ['Unit Number', 'Unit Name', 'Topic', 'Subtopic', 'Topic Importance', 'Estimated Study Time (hrs)', 'Recommended YouTube Lecture', 'Video Duration', 'Notes / Study Material', 'Practice Questions', 'Assignment Reference', 'Learning Status', 'Confidence Level (1–5)', 'Completion Date', 'Revision Status', 'Personal Remarks', 'Study Order'],
    ...workspace.topics.map((topic) => {
      const progress = getTopicProgress(workspace, topic)
      return [
        topic.unitNumber, topic.unitName, topic.topic, topic.subtopic, topic.importance, topic.estimatedStudyHours,
        topic.recommendedVideo, topic.videoDuration, topic.studyMaterial, topic.practiceQuestions,
        topic.assignmentReference, getTopicStatusLabel(progress.status), progress.confidence, progress.completionDate,
        progress.markedForRevision ? 'Needs Revision' : topic.sourceRevisionStatus,
        progress.notes, topic.studyOrder,
      ]
    }),
  ])
  addSheet(workbook, 'YouTube Resources', [
    ['Unit', 'Topic', 'Video Title', 'YouTube Channel', 'Direct Video URL / Resource', 'Duration', 'Language', 'Why This Video Is Recommended', 'Video Watched (Yes/No)', 'My Rating', 'Verification Note', 'Personal Notes'],
    ...workspace.videos.map((video) => {
      const progress = getVideoProgress(workspace, video)
      return [video.unitNumber, video.topic, video.title, video.channel, video.url, video.duration, video.language, video.recommendation, progress.watched ? 'Yes' : 'No', progress.rating, video.verificationNote, progress.notes]
    }),
  ])
  addSheet(workbook, 'Assignment Tracker', [
    ['Assignment Number', 'Question Number', 'Question', 'Related Unit', 'Related Topic', 'Question Type', 'Marks (if provided)', 'Difficulty Level', 'Solving Status', 'Solution / Reference', 'Remarks'],
    ...workspace.assignments.map((question) => {
      const progress = getAssignmentProgress(workspace, question)
      return [question.assignment, question.questionNumber, question.question, question.unitNumber, question.topic, question.questionType, question.marks ?? question.marksLabel, question.difficulty, getTopicStatusLabel(progress.status), progress.solution, progress.notes]
    }),
  ])
  addSheet(workbook, 'Concepts & Algorithms', [
    ['Unit', 'Concept / Algorithm', 'Definition / Core Idea', 'Algorithm / Key Steps', 'Worked Example / Exam Use', 'Time Complexity', 'Space Complexity', 'Common Mistakes'],
    ...workspace.concepts.map((concept) => [concept.unit, concept.title, concept.definition, concept.keySteps, concept.example, concept.timeComplexity, concept.spaceComplexity, concept.commonMistakes]),
  ])
  addSheet(workbook, 'Revision Tracker', [
    ['Topic', 'First Study Date', 'First Revision', 'Second Revision', 'Third Revision', 'Confidence Level (1–5)', 'Revision Status', 'Weak Areas', 'Suggested cadence', 'Completed stages'],
    ...workspace.revisions.map((revision) => {
      const progress = getRevisionProgress(workspace, revision)
      return [
        revision.topicName, progress.firstStudyDate, progress.firstRevisionDate, progress.secondRevisionDate,
        progress.thirdRevisionDate, revision.sourceConfidence,
        progress.completedStages.length === 3 ? 'Completed' : progress.completedStages.length ? 'In Progress' : revision.sourceStatus,
        progress.weakAreas, revision.suggestedCadence, progress.completedStages.join(', '),
      ]
    }),
  ])
  addSheet(workbook, 'Practice & Mocks', [
    ['Unit', 'Question Type', 'Question / Task', 'Source', 'Marks', 'Difficulty', 'Solving Status', 'Marks Obtained', 'Mistakes / Improvement Notes', 'Practice classification', 'Attempts'],
    ...workspace.questions.map((question) => {
      const progress = getPracticeProgress(workspace, question)
      return [question.unitNumber, question.questionType, question.prompt, question.source, question.marks ?? question.marksLabel, question.difficulty, getTopicStatusLabel(progress.status), progress.marksObtained, progress.notes, question.kind, progress.attempts.length]
    }),
  ])
  addSheet(workbook, 'Mock Test Results', [
    ['Test', 'Started', 'Submitted', 'Question count', 'Marks awarded', 'Available marks'],
    ...workspace.mockTests.map((test) => {
      const available = test.questionIds.reduce((total, questionId) => total + (workspace.questions.find((question) => question.id === questionId)?.marks ?? 0), 0)
      const awarded = test.questionIds.reduce((total, questionId) => total + (test.marksAwarded[questionId] ?? 0), 0)
      return [test.title, test.startedAt, test.submittedAt, test.questionIds.length, awarded, available]
    }),
  ])
  addSheet(workbook, 'Study Planner', [
    ['Task', 'Topic', 'Date', 'Estimated minutes', 'Completed'],
    ...workspace.studyTasks.map((task) => [task.title, workspace.topics.find((topic) => topic.id === task.topicId)?.subtopic ?? '', task.date, task.plannedMinutes, task.completed ? 'Yes' : 'No']),
  ])

  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
