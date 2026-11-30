import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { createEmptyWorkspace } from '../data/emptyWorkspace'
import { calculateDashboardStats } from '../utils/dashboardStats'
import { applyWorkbookImport, isDuplicateWorkbook } from './workspaceImportService'
import { inspectWorkbook } from './workbookService'
import { exportPreparationWorkbook } from './workbookExportService'
import { createWorkspaceBackup, restoreWorkspaceBackup } from './workspaceBackupService'
import { loadWorkspace, saveWorkspace } from './workspaceDatabase'

function fixtureFile(): File {
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Dashboard'], [], ['Formula'], []]), 'Dashboard')
  workbook.Sheets.Dashboard.A3 = { t: 'n', f: 'SUM(1,1)', v: 2 }

  addSheet(workbook, 'Syllabus Tracker', [
    ['Subtopic', 'Unit Number', 'Unit Name', 'Topic', 'Learning Status', 'Confidence Level (1–5)', 'Personal Remarks'],
    ['Array basics', 1, 'Foundations', 'Data structures', 'Not Started', 6, null],
    ['Linked lists', 1, 'Foundations', 'Data structures', 'Practicing', null, null],
    ['', 1, 'Foundations', 'Data structures', 'Not Started', null, 'Row without a topic'],
  ])
  addSheet(workbook, 'YouTube Resources', [
    ['Unit', 'Topic', 'Video Title', 'YouTube Channel', 'Direct Video URL / Resource', 'Duration', 'Language', 'Why This Video Is Recommended', 'Video Watched (Yes/No)', 'My Rating', 'Verification Note'],
    [1, 'Array basics', 'Original lesson title', 'Channel', 'https://www.youtube.com/watch?v=real-source-id', '10:00', 'English', 'Source description', 'No', null, 'Verified by workbook'],
    ['Coverage note: links are provided in the source workbook.'],
  ])
  addSheet(workbook, 'Assignment Tracker', [
    ['Assignment Number', 'Question Number', 'Question', 'Related Unit', 'Related Topic', 'Question Type', 'Marks (if provided)', 'Difficulty Level', 'Solving Status', 'Solution / Reference', 'Remarks'],
    ['Tutorial 1', 'A1', 'Write an answer from the source question.', 1, 'Array basics', 'Theory', 2, 'Easy', 'Not Started', null, null],
  ])
  addSheet(workbook, 'Concepts & Algorithms', [
    ['Unit', 'Concept / Algorithm', 'Definition / Core Idea', 'Algorithm / Key Steps', 'Worked Example / Exam Use', 'Time Complexity', 'Space Complexity', 'Common Mistakes'],
    ['Unit 1', 'Source concept', 'Provided definition', 'Provided steps', 'Provided example', 'O(n)', 'O(1)', 'Provided warning'],
  ])
  addSheet(workbook, 'Revision Tracker', [
    ['Topic', 'First Study Date', 'First Revision', 'Second Revision', 'Third Revision', 'Confidence Level (1–5)', 'Revision Status', 'Weak Areas', 'Suggested cadence'],
    ['Array basics', null, '2025-01-02', null, null, null, 'Not Started', null, 'D+1'],
    ['Linked lists', null, null, null, null, null, 'Not Started', null, 'D+1'],
  ])
  addSheet(workbook, 'Practice & Mocks', [
    ['Unit', 'Question Type', 'Question / Task', 'Source', 'Marks', 'Difficulty', 'Solving Status', 'Marks Obtained', 'Mistakes / Improvement Notes'],
    [1, 'Trace', 'Trace the source example.', 'Tutorial 1 A1', 4, 'Medium', 'Not Started', null, null],
    [1, 'Estimated task', 'An explicitly estimated workbook practice item.', 'Estimated Practice', 'Not specified', 'Unspecified', 'Not Started', null, null],
  ])
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new File([bytes], 'workbook-fixture.xlsx')
}

function addSheet(workbook: XLSX.WorkBook, name: string, records: unknown[][]) {
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Workbook title'], ['Source note'], [], ...records]), name)
}

describe('workbook import and local data', () => {
  it('maps every worksheet by header name, keeps source values, and reports formulas and malformed rows', async () => {
    const preview = await inspectWorkbook(fixtureFile())

    expect(preview.sheetReports).toHaveLength(7)
    expect(preview.sheetReports.find((sheet) => sheet.sheetName === 'Syllabus Tracker')?.headerRow).toBe(4)
    expect(preview.sheetReports.find((sheet) => sheet.sheetName === 'Syllabus Tracker')?.columnTypes['Unit Number']).toContain('n')
    expect(preview.formulaCount).toBe(1)
    expect(preview.data.sourceDashboardRows).toHaveLength(2)
    expect(preview.data.sourceDashboardRows[1].cells[0]).toMatchObject({ address: 'A3', value: 2, formula: 'SUM(1,1)' })
    expect(preview.sheetReports.find((sheet) => sheet.sheetName === 'Dashboard')?.importedRecords).toBe(2)
    expect(preview.data.topics).toHaveLength(2)
    expect(preview.data.topics[0]).toMatchObject({ subtopic: 'Array basics', unitNumber: 1, sourceStatus: 'Not Started', sourceConfidence: null })
    expect(preview.data.topics[1].sourceStatus).toBe('Practicing')
    expect(preview.data.videos[0].url).toBe('https://www.youtube.com/watch?v=real-source-id')
    expect(preview.data.assignments[0].question).toBe('Write an answer from the source question.')
    expect(preview.data.concepts[0].definition).toBe('Provided definition')
    expect(preview.data.revisions[0].topicId).toBe(preview.data.topics[0].id)
    expect(preview.data.questions[0].assignmentQuestionId).toBe(preview.data.assignments[0].id)
    expect(preview.data.questions[1].kind).toBe('estimated')
    expect(preview.data.questions[1].marksLabel).toBe('Not specified')
    expect(preview.issues.some((issue) => issue.sheetName === 'Syllabus Tracker' && issue.message.includes('primary record title'))).toBe(true)
    expect(preview.issues.some((issue) => issue.sheetName === 'YouTube Resources' && issue.message.includes('primary record title'))).toBe(true)
    expect(preview.issues.some((issue) => issue.sheetName === 'Syllabus Tracker' && issue.message.includes('Confidence must be'))).toBe(true)
    expect(preview.issues.some((issue) => issue.sheetName === 'Syllabus Tracker' && issue.message.includes('Unrecognized status'))).toBe(true)
    expect(preview.issues.some((issue) => issue.message.includes('Marks is not numeric'))).toBe(false)
  })

  it('keeps progress through re-imports and calculates statistics from saved values', async () => {
    const preview = await inspectWorkbook(fixtureFile())
    let workspace = applyWorkbookImport(createEmptyWorkspace(), preview, '2025-01-01T00:00:00.000Z')
    expect(isDuplicateWorkbook(workspace, preview)).toBe(true)

    const firstTopic = workspace.topics[0]
    workspace = {
      ...workspace,
      progress: {
        ...workspace.progress,
        topics: {
          ...workspace.progress.topics,
          [firstTopic.id]: { status: 'completed', confidence: 1, completionDate: '2025-01-01', markedForRevision: false, notes: 'Keep this note' },
        },
        assignments: {
          ...workspace.progress.assignments,
          [workspace.assignments[0].id]: { status: 'completed', solution: 'My saved solution', notes: '' },
        },
      },
    }

    const secondImport = applyWorkbookImport(workspace, { ...preview, sha256: 'changed-workbook-digest' })
    expect(secondImport.progress.topics[firstTopic.id].notes).toBe('Keep this note')
    expect(secondImport.progress.topics[firstTopic.id].status).toBe('completed')
    expect(secondImport.progress.assignments[workspace.assignments[0].id].solution).toBe('My saved solution')

    const stats = calculateDashboardStats(secondImport)
    expect(stats).toMatchObject({
      totalTopics: 2,
      completedTopics: 1,
      pendingTopics: 1,
      completionPercent: 50,
      completedAssignments: 1,
      totalAssignments: 1,
      totalRevisions: 1,
    })
  })

  it('round-trips backups, persists the original file, and exports updated workbook records', async () => {
    const preview = await inspectWorkbook(fixtureFile())
    const workspace = applyWorkbookImport(createEmptyWorkspace(), preview)
    workspace.studyTasks.push({ id: 'task-test', title: 'Review arrays', topicId: workspace.topics[0].id, date: '2025-01-02', plannedMinutes: 45, completed: true })

    const backup = restoreWorkspaceBackup(createWorkspaceBackup(workspace))
    expect(backup.originalWorkbookBytes?.byteLength).toBe(preview.originalBytes.byteLength)
    expect(backup.studyTasks[0].title).toBe('Review arrays')

    await saveWorkspace(workspace)
    const loaded = await loadWorkspace()
    expect(loaded.originalWorkbookBytes?.byteLength).toBe(preview.originalBytes.byteLength)
    expect(loaded.topics).toHaveLength(2)
    expect(loaded.studyTasks[0].completed).toBe(true)

    const exported = XLSX.read(await exportPreparationWorkbook(loaded).arrayBuffer(), { type: 'array' })
    expect(exported.SheetNames).toContain('Syllabus Tracker')
    expect(exported.SheetNames).toContain('Workbook Dashboard Source')
    expect(exported.SheetNames).toContain('Import Notes')
    const exportedTopics = XLSX.utils.sheet_to_json(exported.Sheets['Syllabus Tracker'], { header: 1 }) as unknown[][]
    expect(exportedTopics).toHaveLength(3)
    expect(exportedTopics[1][11]).toBe('Not Started')
  })

  it('migrates schema-version 2 workspaces without losing progress or the archived source', async () => {
    const preview = await inspectWorkbook(fixtureFile())
    const workspace = applyWorkbookImport(createEmptyWorkspace(), preview)
    workspace.progress.topics[workspace.topics[0].id].notes = 'Preserve during migration'
    await saveWorkspace(workspace)

    const database = await openDB('dsa-prep-studio', 3)
    const legacy = JSON.parse(JSON.stringify({ ...workspace, schemaVersion: 2, originalWorkbookBytes: null })) as Record<string, unknown>
    delete legacy.sourceDashboardRows
    await database.put('workspace', legacy, 'current')
    await database.put('source', { sha256: preview.sha256, bytes: preview.originalBytes }, 'original')
    database.close()

    const migrated = await loadWorkspace()
    expect(migrated.schemaVersion).toBe(3)
    expect(migrated.topics).toHaveLength(2)
    expect(migrated.progress.topics[migrated.topics[0].id].notes).toBe('Preserve during migration')
    expect(migrated.originalWorkbookBytes?.byteLength).toBe(preview.originalBytes.byteLength)
    expect(Array.isArray(migrated.sourceDashboardRows)).toBe(true)
  })

  it('reports missing worksheets as blocking errors instead of importing an empty dataset', async () => {
    const workbook = XLSX.utils.book_new()
    addSheet(workbook, 'Syllabus Tracker', [['Subtopic'], ['One real topic']])
    const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const preview = await inspectWorkbook(new File([bytes], 'incomplete.xlsx'))
    expect(preview.issues.filter((issue) => issue.severity === 'error')).toHaveLength(5)
    expect(preview.data.topics).toHaveLength(0)
  })
})
