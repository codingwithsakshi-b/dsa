import * as XLSX from 'xlsx'
import type {
  AlgorithmConcept,
  AssignmentQuestion,
  Difficulty,
  PracticeQuestion,
  RevisionSource,
  Topic,
  VideoResource,
  WorkbookDashboardRow,
  WorkbookImportIssue,
  WorkbookSheetReport,
  WorkspaceData,
} from '../types/domain'
import { localDateKey } from '../utils/format'

export interface WorkbookImportPreview {
  fileName: string
  fileSize: number
  sha256: string
  originalBytes: ArrayBuffer
  sheetReports: WorkbookSheetReport[]
  issues: WorkbookImportIssue[]
  formulaCount: number
  data: Pick<WorkspaceData, 'topics' | 'videos' | 'assignments' | 'concepts' | 'revisions' | 'questions' | 'sourceDashboardRows'>
}

interface SheetRows {
  sheetName: string
  worksheet: XLSX.WorkSheet
  headerRow: number | null
  headers: string[]
  headerColumns: Map<string, number>
  rows: { rowNumber: number; values: unknown[] }[]
  columnTypes: Record<string, string[]>
  formulaCount: number
  nonEmptyRows: number
}

type FieldMap = Record<string, string[]>

const sheetAliases: Record<string, string[]> = {
  syllabus: ['Syllabus Tracker', 'Complete Syllabus Tracker'],
  videos: ['YouTube Resources', 'YouTube Learning Resources'],
  assignments: ['Assignment Tracker'],
  concepts: ['Concepts & Algorithms', 'Important DSA Concepts & Algorithms'],
  revisions: ['Revision Tracker', 'Spaced Revision Tracker'],
  practice: ['Practice & Mocks', 'Practice & Mock Tests'],
}

const fieldAliases: Record<string, FieldMap> = {
  syllabus: {
    unitNumber: ['Unit Number'],
    unitName: ['Unit Name'],
    topic: ['Topic'],
    subtopic: ['Subtopic'],
    importance: ['Topic Importance', 'Importance'],
    estimatedStudyHours: ['Estimated Study Time (hrs)', 'Estimated Study Time'],
    recommendedVideo: ['Recommended YouTube Lecture'],
    videoDuration: ['Video Duration'],
    studyMaterial: ['Notes / Study Material', 'Study Material'],
    practiceQuestions: ['Practice Questions'],
    assignmentReference: ['Assignment Reference'],
    sourceStatus: ['Learning Status', 'Status'],
    sourceConfidence: ['Confidence Level (1–5)', 'Confidence Level (1-5)', 'Confidence'],
    sourceCompletionDate: ['Completion Date'],
    sourceRevisionStatus: ['Revision Status'],
    sourceRemarks: ['Personal Remarks', 'Personal Notes'],
    studyOrder: ['Study Order'],
  },
  videos: {
    unitNumber: ['Unit'],
    topic: ['Topic'],
    title: ['Video Title'],
    channel: ['YouTube Channel', 'Channel'],
    url: ['Direct Video URL / Resource', 'Video URL', 'URL'],
    duration: ['Duration'],
    language: ['Language'],
    recommendation: ['Why This Video Is Recommended', 'Recommendation'],
    sourceWatched: ['Video Watched (Yes/No)', 'Watched'],
    sourceRating: ['My Rating', 'Rating'],
    verificationNote: ['Verification Note'],
  },
  assignments: {
    assignment: ['Assignment Number'],
    questionNumber: ['Question Number'],
    question: ['Question'],
    unitNumber: ['Related Unit'],
    topic: ['Related Topic'],
    questionType: ['Question Type'],
    marks: ['Marks (if provided)', 'Marks'],
    difficulty: ['Difficulty Level', 'Difficulty'],
    sourceStatus: ['Solving Status', 'Status'],
    sourceSolution: ['Solution / Reference', 'Solution'],
    sourceRemarks: ['Remarks', 'Notes'],
  },
  concepts: {
    unit: ['Unit'],
    title: ['Concept / Algorithm', 'Concept', 'Algorithm'],
    definition: ['Definition / Core Idea', 'Definition', 'Core Idea'],
    keySteps: ['Algorithm / Key Steps', 'Algorithm', 'Key Steps'],
    example: ['Worked Example / Exam Use', 'Worked Example', 'Exam Use'],
    timeComplexity: ['Time Complexity'],
    spaceComplexity: ['Space Complexity'],
    commonMistakes: ['Common Mistakes'],
  },
  revisions: {
    topicName: ['Topic'],
    firstStudyDate: ['First Study Date'],
    firstRevisionDate: ['First Revision', 'First Revision Date'],
    secondRevisionDate: ['Second Revision', 'Second Revision Date'],
    thirdRevisionDate: ['Third Revision', 'Third Revision Date'],
    sourceConfidence: ['Confidence Level (1–5)', 'Confidence Level (1-5)', 'Confidence'],
    sourceStatus: ['Revision Status', 'Status'],
    weakAreas: ['Weak Areas'],
    suggestedCadence: ['Suggested Cadence', 'Suggested cadence'],
  },
  practice: {
    unitNumber: ['Unit'],
    questionType: ['Question Type'],
    prompt: ['Question / Task', 'Question', 'Task'],
    source: ['Source'],
    marks: ['Marks'],
    difficulty: ['Difficulty'],
    sourceStatus: ['Solving Status', 'Status'],
    sourceMarksObtained: ['Marks Obtained'],
    sourceNotes: ['Mistakes / Improvement Notes', 'Improvement Notes'],
  },
}

const requiredFields: Record<string, string[]> = {
  syllabus: ['subtopic'],
  videos: ['title'],
  assignments: ['assignment', 'questionNumber', 'question'],
  concepts: ['title'],
  revisions: ['topicName'],
  practice: ['prompt', 'source'],
}

const sourceFields: Record<string, string[]> = {
  syllabus: Object.keys(fieldAliases.syllabus),
  videos: Object.keys(fieldAliases.videos),
  assignments: Object.keys(fieldAliases.assignments),
  concepts: Object.keys(fieldAliases.concepts),
  revisions: Object.keys(fieldAliases.revisions),
  practice: ['unitNumber', 'questionType', 'prompt', 'source', 'marks', 'difficulty', 'sourceStatus'],
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function asText(value: unknown): string | null {
  if (value === null || value === undefined) return null
  const text = value instanceof Date ? localDateKey(value) : String(value).trim()
  return text === '' ? null : text
}

function rawCellValue(value: unknown): unknown {
  if (value instanceof Date) return localDateKey(value)
  return value ?? null
}

function workbookCellValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null
  if (value instanceof Date) return localDateKey(value)
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  return String(value)
}

function parseDashboardRows(worksheet: XLSX.WorkSheet | undefined, sheetName: string, issues: WorkbookImportIssue[]): WorkbookDashboardRow[] {
  if (!worksheet) return []
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1')
  const rows: WorkbookDashboardRow[] = []
  for (let row = range.s.r; row <= range.e.r; row += 1) {
    const cells: WorkbookDashboardRow['cells'] = []
    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const address = XLSX.utils.encode_cell({ r: row, c: column })
      const cell = worksheet[address]
      if (!cell || (cell.v === undefined && !cell.f)) continue
      if (cell.t === 'e') addIssue(issues, 'warning', sheetName, row + 1, `Dashboard cell ${address} contains a workbook error.`, [cell.v])
      cells.push({
        address,
        value: workbookCellValue(cell.v),
        formula: cell.f ?? null,
        type: cell.t,
      })
    }
    if (cells.length) rows.push({ rowNumber: row + 1, cells })
  }
  return rows
}

function stableId(namespace: string, key: string, seen: Map<string, number>): string {
  const normalized = key.trim().toLowerCase().replace(/\s+/g, ' ')
  let hash = 2166136261
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  const base = `${namespace}-${(hash >>> 0).toString(36)}`
  const occurrence = (seen.get(base) ?? 0) + 1
  seen.set(base, occurrence)
  return occurrence === 1 ? base : `${base}-${occurrence}`
}

function normalizedName(value: string | null): string {
  return (value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function addIssue(
  issues: WorkbookImportIssue[],
  severity: WorkbookImportIssue['severity'],
  sheetName: string,
  row: number | null,
  message: string,
  values?: unknown[],
) {
  issues.push({ severity, sheetName, row, message, values })
}

function cellValue(sheet: XLSX.WorkSheet, row: number, column: number): unknown {
  const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })]
  if (!cell) return null
  if (cell.t === 'e') return cell.v ?? 'Workbook cell error'
  return cell.v ?? null
}

function nonEmpty(value: unknown): boolean {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

function findHeaderRow(
  worksheet: XLSX.WorkSheet,
  requiredKeys: string[],
  aliases: FieldMap,
): { row: number; headers: string[]; columns: Map<string, number> } | null {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1')
  const lastSearchRow = Math.min(range.e.r, range.s.r + 30)
  for (let row = range.s.r; row <= lastSearchRow; row += 1) {
    const headers: string[] = []
    const columns = new Map<string, number>()
    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const label = asText(cellValue(worksheet, row, column)) ?? ''
      headers.push(label)
      if (label) columns.set(normalizeHeader(label), column - range.s.c)
    }
    const matches = requiredKeys.every((key) =>
      (aliases[key] ?? []).some((candidate) => columns.has(normalizeHeader(candidate))),
    )
    if (matches) return { row, headers, columns }
  }
  return null
}

function findColumn(columns: Map<string, number>, aliases: string[]): number | undefined {
  for (const alias of aliases) {
    const column = columns.get(normalizeHeader(alias))
    if (column !== undefined) return column
  }
  return undefined
}

function getField(row: unknown[], columns: Map<string, number>, aliases: string[]): unknown {
  const column = findColumn(columns, aliases)
  return column === undefined ? null : row[column] ?? null
}

function toNumber(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number, field: string): number | null {
  if (!nonEmpty(value)) return null
  if (typeof value === 'string' && /^(not specified|not applicable|n\/a|na|-)$/i.test(value.trim())) return null
  const number = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim())
  if (!Number.isFinite(number)) {
    addIssue(issues, 'warning', sheetName, row, `${field} is not numeric; its original value remains in the archived workbook.`, [value])
    return null
  }
  return number
}

function toConfidence(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number): number | null {
  const confidence = toNumber(value, issues, sheetName, row, 'Confidence')
  if (confidence === null) return null
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    addIssue(issues, 'warning', sheetName, row, 'Confidence must be a whole number from 1 to 5; it was not imported.', [value])
    return null
  }
  return confidence
}

function warnUnknownStatus(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number) {
  if (!nonEmpty(value)) return
  const status = String(value).trim().toLowerCase().replace(/[\s_]+/g, '-')
  const known = ['not-started', 'not-started-yet', 'pending', 'in-progress', 'inprogress', 'working', 'attempted', 'complete', 'completed', 'done', 'solved', 'needs-revision', 'needs-revise', 'revision-required', 'weak']
  if (!known.includes(status)) {
    addIssue(issues, 'warning', sheetName, row, 'Unrecognized status is retained in source data; the progress view defaults to Not started.', [value])
  }
}

function warnUnknownWatched(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number) {
  if (!nonEmpty(value)) return
  if (!/^(yes|no|true|false|watched|unwatched)$/i.test(String(value).trim())) {
    addIssue(issues, 'warning', sheetName, row, 'Unrecognized watched value; the progress view defaults to unwatched.', [value])
  }
}

function toUnitNumber(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number): number | null {
  if (!nonEmpty(value)) return null
  const match = String(value).match(/\d+/)
  if (!match) {
    addIssue(issues, 'warning', sheetName, row, 'Unit number could not be read; the source label is retained in the workbook.')
    return null
  }
  return Number(match[0])
}

function toDate(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number, field: string): string | null {
  if (!nonEmpty(value)) return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) return localDateKey(value)
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value)
    if (parsed) return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`
  }
  const text = String(value).trim()
  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`
  addIssue(issues, 'warning', sheetName, row, `${field} has an unrecognized date format; it was not interpreted.`, [value])
  return null
}

function mapDifficulty(value: unknown, issues: WorkbookImportIssue[], sheetName: string, row: number): Difficulty {
  const normalized = String(value ?? '').trim().toLowerCase()
  if (normalized === 'easy') return 'easy'
  if (normalized === 'medium') return 'medium'
  if (normalized === 'hard') return 'hard'
  if (normalized) addIssue(issues, 'warning', sheetName, row, 'Difficulty is not one of Easy, Medium or Hard; it is retained only in the original workbook.', [value])
  return 'unspecified'
}

function analyzeSheet(sheetName: string, worksheet: XLSX.WorkSheet, typeKey: string | null, issues: WorkbookImportIssue[]): SheetRows {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1')
  const formulaCount = Object.keys(worksheet).filter((key) => /^[A-Z]+[0-9]+$/.test(key) && worksheet[key]?.f).length
  const columnTypeSets = new Map<number, Set<string>>()
  let nonEmptyRows = 0
  for (let row = range.s.r; row <= range.e.r; row += 1) {
    let hasValue = false
    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const address = XLSX.utils.encode_cell({ r: row, c: column })
      const cell = worksheet[address]
      if (!cell) continue
      hasValue = hasValue || nonEmpty(cell.v)
      const types = columnTypeSets.get(column) ?? new Set<string>()
      types.add(cell.t)
      columnTypeSets.set(column, types)
    }
    if (hasValue) nonEmptyRows += 1
  }

  if (!typeKey) {
    return {
      sheetName,
      worksheet,
      headerRow: null,
      headers: [],
      headerColumns: new Map(),
      rows: [],
      columnTypes: Object.fromEntries([...columnTypeSets].map(([column, types]) => [XLSX.utils.encode_col(column), [...types]])),
      formulaCount,
      nonEmptyRows,
    }
  }

  const aliases = fieldAliases[typeKey]
  const header = findHeaderRow(worksheet, requiredFields[typeKey], aliases)
  if (!header) {
    addIssue(issues, 'error', sheetName, null, `Could not find a header row containing: ${requiredFields[typeKey].join(', ')}.`)
    return {
      sheetName,
      worksheet,
      headerRow: null,
      headers: [],
      headerColumns: new Map(),
      rows: [],
      columnTypes: Object.fromEntries([...columnTypeSets].map(([column, types]) => [XLSX.utils.encode_col(column), [...types]])),
      formulaCount,
      nonEmptyRows,
    }
  }

  for (const field of sourceFields[typeKey]) {
    if (findColumn(header.columns, aliases[field] ?? []) === undefined) {
      addIssue(issues, 'warning', sheetName, header.row + 1, `Column for "${field}" is missing; that field will remain empty for imported records.`)
    }
  }

  const rows: SheetRows['rows'] = []
  for (let row = header.row + 1; row <= range.e.r; row += 1) {
    const values: unknown[] = []
    for (let column = range.s.c; column <= range.e.c; column += 1) values.push(cellValue(worksheet, row, column))
    if (values.some(nonEmpty)) rows.push({ rowNumber: row + 1, values })
  }
  return {
    sheetName,
    worksheet,
    headerRow: header.row + 1,
    headers: header.headers,
    headerColumns: header.columns,
    rows,
    columnTypes: Object.fromEntries(
      [...columnTypeSets].map(([column, types]) => [header.headers[column - range.s.c] || XLSX.utils.encode_col(column), [...types]]),
    ),
    formulaCount,
    nonEmptyRows,
  }
}

function readSheetRecord(
  sheet: SheetRows,
  values: unknown[],
  primaryField: string,
  issues: WorkbookImportIssue[],
): Record<string, unknown> | null {
  const record: Record<string, unknown> = {}
  for (const [field, candidates] of Object.entries(fieldAliasesForSheet(sheet.sheetName))) {
    record[field] = getField(values, sheet.headerColumns, candidates)
  }
  if (!nonEmpty(record[primaryField])) {
    addIssue(
      issues,
      'warning',
      sheet.sheetName,
      sheet.rows.find((row) => row.values === values)?.rowNumber ?? null,
      'This non-empty row has no primary record title and was not interpreted as a data item; it is retained in the original workbook.',
      values.map(rawCellValue),
    )
    return null
  }
  return record
}

function fieldAliasesForSheet(sheetName: string): FieldMap {
  const typeKey = Object.keys(sheetAliases).find((key) => sheetAliases[key].some((alias) => normalizeHeader(alias) === normalizeHeader(sheetName)))
  return typeKey ? fieldAliases[typeKey] : {}
}

function makeReport(sheet: SheetRows, importedRecords: number): WorkbookSheetReport {
  return {
    sheetName: sheet.sheetName,
    headerRow: sheet.headerRow,
    headers: sheet.headers.filter(Boolean),
    nonEmptyRows: sheet.nonEmptyRows,
    importedRecords,
    formulaCount: sheet.formulaCount,
    columnTypes: sheet.columnTypes,
  }
}

function recordIdFactory(namespace: string) {
  const seen = new Map<string, number>()
  return (key: string) => stableId(namespace, key, seen)
}

function mapRows<T>(
  sheet: SheetRows,
  primaryField: string,
  issues: WorkbookImportIssue[],
  mapper: (record: Record<string, unknown>, rowNumber: number) => T,
): T[] {
  const output: T[] = []
  for (const row of sheet.rows) {
    const record = readSheetRecord(sheet, row.values, primaryField, issues)
    if (record) {
      warnUnknownStatus(record.sourceStatus, issues, sheet.sheetName, row.rowNumber)
      warnUnknownWatched(record.sourceWatched, issues, sheet.sheetName, row.rowNumber)
      output.push(mapper(record, row.rowNumber))
    }
  }
  return output
}

function text(record: Record<string, unknown>, field: string): string | null {
  return asText(record[field])
}

function mapWorkbookRows(rows: Record<string, SheetRows>, issues: WorkbookImportIssue[]) {
  const id = {
    topic: recordIdFactory('topic'),
    video: recordIdFactory('video'),
    assignment: recordIdFactory('assignment'),
    concept: recordIdFactory('concept'),
    revision: recordIdFactory('revision'),
    practice: recordIdFactory('practice'),
  }

  const topics: Topic[] = mapRows(rows.syllabus, 'subtopic', issues, (record, sourceRow) => ({
    id: id.topic(`${record.unitNumber}|${record.subtopic}`),
    sourceRow,
    unitNumber: toUnitNumber(record.unitNumber, issues, rows.syllabus.sheetName, sourceRow),
    unitName: text(record, 'unitName') ?? '',
    topic: text(record, 'topic') ?? '',
    subtopic: text(record, 'subtopic') ?? '',
    importance: text(record, 'importance'),
    estimatedStudyHours: toNumber(record.estimatedStudyHours, issues, rows.syllabus.sheetName, sourceRow, 'Estimated study time'),
    recommendedVideo: text(record, 'recommendedVideo'),
    videoDuration: text(record, 'videoDuration'),
    studyMaterial: text(record, 'studyMaterial'),
    practiceQuestions: text(record, 'practiceQuestions'),
    assignmentReference: text(record, 'assignmentReference'),
    sourceStatus: text(record, 'sourceStatus'),
    sourceConfidence: toConfidence(record.sourceConfidence, issues, rows.syllabus.sheetName, sourceRow),
    sourceCompletionDate: toDate(record.sourceCompletionDate, issues, rows.syllabus.sheetName, sourceRow, 'Completion date'),
    sourceRevisionStatus: text(record, 'sourceRevisionStatus'),
    sourceRemarks: text(record, 'sourceRemarks'),
    studyOrder: toNumber(record.studyOrder, issues, rows.syllabus.sheetName, sourceRow, 'Study order'),
  }))

  const videos: VideoResource[] = mapRows(rows.videos, 'title', issues, (record, sourceRow) => {
    const url = text(record, 'url') ?? ''
    if (url && !/^https?:\/\//i.test(url)) addIssue(issues, 'warning', rows.videos.sheetName, sourceRow, 'Resource URL is not HTTP(S); the original value is preserved.', [url])
    if (!url) addIssue(issues, 'warning', rows.videos.sheetName, sourceRow, 'This video has no URL. No link was generated.')
    return {
      id: id.video(url || `${record.unitNumber}|${text(record, 'topic')}|${text(record, 'title')}`),
      sourceRow,
      unitNumber: toUnitNumber(record.unitNumber, issues, rows.videos.sheetName, sourceRow),
      topic: text(record, 'topic') ?? '',
      title: text(record, 'title') ?? '',
      channel: text(record, 'channel'),
      url,
      duration: text(record, 'duration'),
      language: text(record, 'language'),
      recommendation: text(record, 'recommendation'),
      sourceWatched: text(record, 'sourceWatched'),
      sourceRating: text(record, 'sourceRating'),
      verificationNote: text(record, 'verificationNote'),
    }
  })

  const assignments: AssignmentQuestion[] = mapRows(rows.assignments, 'question', issues, (record, sourceRow) => {
    const rawMarks = record.marks
    const marks = toNumber(rawMarks, issues, rows.assignments.sheetName, sourceRow, 'Marks')
    return {
      id: id.assignment(`${text(record, 'assignment')}|${text(record, 'questionNumber')}`),
      sourceRow,
      assignment: text(record, 'assignment') ?? '',
      questionNumber: text(record, 'questionNumber') ?? '',
      question: text(record, 'question') ?? '',
      unitNumber: toUnitNumber(record.unitNumber, issues, rows.assignments.sheetName, sourceRow),
      topic: text(record, 'topic'),
      questionType: text(record, 'questionType'),
      marks,
      marksLabel: marks === null ? text(record, 'marks') : null,
      difficulty: mapDifficulty(record.difficulty, issues, rows.assignments.sheetName, sourceRow),
      sourceStatus: text(record, 'sourceStatus'),
      sourceSolution: text(record, 'sourceSolution'),
      sourceRemarks: text(record, 'sourceRemarks'),
    }
  })

  const concepts: AlgorithmConcept[] = mapRows(rows.concepts, 'title', issues, (record, sourceRow) => ({
    id: id.concept(`${text(record, 'unit')}|${text(record, 'title')}`),
    sourceRow,
    unit: text(record, 'unit') ?? '',
    title: text(record, 'title') ?? '',
    definition: text(record, 'definition'),
    keySteps: text(record, 'keySteps'),
    example: text(record, 'example'),
    timeComplexity: text(record, 'timeComplexity'),
    spaceComplexity: text(record, 'spaceComplexity'),
    commonMistakes: text(record, 'commonMistakes'),
  }))

  const topicIdsByName = new Map<string, string[]>()
  for (const topic of topics) {
    const key = normalizedName(topic.subtopic)
    const ids = topicIdsByName.get(key) ?? []
    ids.push(topic.id)
    topicIdsByName.set(key, ids)
  }
  const revisionOccurrences = new Map<string, number>()
  const revisions: RevisionSource[] = mapRows(rows.revisions, 'topicName', issues, (record, sourceRow) => {
    const topicName = text(record, 'topicName') ?? ''
    const normalized = normalizedName(topicName)
    const occurrence = revisionOccurrences.get(normalized) ?? 0
    revisionOccurrences.set(normalized, occurrence + 1)
    const topicId = topicIdsByName.get(normalized)?.[occurrence] ?? null
    if (!topicId) addIssue(issues, 'warning', rows.revisions.sheetName, sourceRow, `No exact syllabus subtopic match was found for "${topicName}".`)
    return {
      id: id.revision(topicId ?? topicName),
      sourceRow,
      topicName,
      topicId,
      firstStudyDate: toDate(record.firstStudyDate, issues, rows.revisions.sheetName, sourceRow, 'First study date'),
      firstRevisionDate: toDate(record.firstRevisionDate, issues, rows.revisions.sheetName, sourceRow, 'First revision date'),
      secondRevisionDate: toDate(record.secondRevisionDate, issues, rows.revisions.sheetName, sourceRow, 'Second revision date'),
      thirdRevisionDate: toDate(record.thirdRevisionDate, issues, rows.revisions.sheetName, sourceRow, 'Third revision date'),
      sourceConfidence: toConfidence(record.sourceConfidence, issues, rows.revisions.sheetName, sourceRow),
      sourceStatus: text(record, 'sourceStatus'),
      weakAreas: text(record, 'weakAreas'),
      suggestedCadence: text(record, 'suggestedCadence'),
    }
  })

  const assignmentIds = new Map(assignments.map((question) => [`${normalizedName(question.assignment)}|${normalizedName(question.questionNumber)}`, question.id]))
  const questions: PracticeQuestion[] = mapRows(rows.practice, 'prompt', issues, (record, sourceRow) => {
    const source = text(record, 'source') ?? ''
    const sourceMatch = source.match(/^Tutorial\s+(\d+)\s+([A-Z]\d+)/i)
    const assignmentQuestionId = sourceMatch
      ? assignmentIds.get(`${normalizedName(`Tutorial ${sourceMatch[1]}`)}|${normalizedName(sourceMatch[2])}`) ?? null
      : null
    const marks = toNumber(record.marks, issues, rows.practice.sheetName, sourceRow, 'Marks')
    return {
      id: id.practice(assignmentQuestionId ?? `${record.unitNumber}|${source}|${text(record, 'prompt')}`),
      sourceRow,
      unitNumber: toUnitNumber(record.unitNumber, issues, rows.practice.sheetName, sourceRow),
      questionType: text(record, 'questionType'),
      prompt: text(record, 'prompt') ?? '',
      source,
      marks,
      marksLabel: marks === null ? text(record, 'marks') : null,
      difficulty: mapDifficulty(record.difficulty, issues, rows.practice.sheetName, sourceRow),
      sourceStatus: text(record, 'sourceStatus'),
      sourceMarksObtained: toNumber(record.sourceMarksObtained, issues, rows.practice.sheetName, sourceRow, 'Marks obtained'),
      sourceNotes: text(record, 'sourceNotes'),
      kind: /estimated practice/i.test(source) ? 'estimated' : 'assignment',
      assignmentQuestionId,
    }
  })

  return { topics, videos, assignments, concepts, revisions, questions }
}

export async function inspectWorkbook(file: File): Promise<WorkbookImportPreview> {
  if (!/\.(xlsx|xls)$/i.test(file.name)) throw new Error('Choose an .xlsx or .xls workbook.')
  if (file.size === 0) throw new Error('The selected workbook is empty.')

  const originalBytes = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', originalBytes)
  const sha256 = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  let workbook: XLSX.WorkBook
  try {
    workbook = XLSX.read(originalBytes, { type: 'array', cellDates: true, cellFormula: true, raw: true })
  } catch (error) {
    throw new Error(`The workbook could not be opened: ${error instanceof Error ? error.message : 'unknown workbook error'}`)
  }
  if (workbook.SheetNames.length === 0) throw new Error('The workbook contains no worksheets.')

  const issues: WorkbookImportIssue[] = []
  const sheetByType = new Map<string, { name: string; worksheet: XLSX.WorkSheet }>()
  const analyzed = new Map<string, SheetRows>()
  let dashboardName: string | null = null
  for (const name of workbook.SheetNames) {
    const worksheet = workbook.Sheets[name]
    const matched = Object.entries(sheetAliases).find(([, aliases]) => aliases.some((alias) => normalizeHeader(alias) === normalizeHeader(name)))
    if (normalizeHeader(name) === normalizeHeader('Dashboard')) {
      dashboardName = name
      analyzed.set('dashboard', analyzeSheet(name, worksheet, null, issues))
    } else if (matched) {
      sheetByType.set(matched[0], { name, worksheet })
      analyzed.set(matched[0], analyzeSheet(name, worksheet, matched[0], issues))
    } else {
      addIssue(issues, 'info', name, null, 'This worksheet is not mapped to an application module. Its original content remains in the archived workbook.')
      analyzed.set(`other:${normalizeHeader(name)}`, analyzeSheet(name, worksheet, null, issues))
    }
  }

  const requiredSheetTypes = Object.keys(sheetAliases)
  for (const typeKey of requiredSheetTypes) {
    if (!sheetByType.has(typeKey)) {
      addIssue(issues, 'error', sheetAliases[typeKey][0], null, 'Required worksheet is missing.')
    }
  }

  const dashboardSheet = dashboardName ? workbook.Sheets[dashboardName] : undefined
  if (!dashboardSheet) addIssue(issues, 'info', 'Dashboard', null, 'No Dashboard worksheet was found; dashboard values will be calculated from imported records.')
  const sourceDashboardRows = parseDashboardRows(dashboardSheet, dashboardName ?? 'Dashboard', issues)

  const rows = Object.fromEntries([...analyzed].filter(([key]) => !key.startsWith('other:') && key !== 'dashboard').map(([key, value]) => [key, value])) as Record<string, SheetRows>
  const data = requiredSheetTypes.every((key) => Boolean(rows[key]?.headerRow))
    ? { ...mapWorkbookRows(rows, issues), sourceDashboardRows }
    : { topics: [], videos: [], assignments: [], concepts: [], revisions: [], questions: [], sourceDashboardRows }

  const sheetReports: WorkbookSheetReport[] = [...analyzed.values()].map((sheet) => {
    const typeKey = Object.keys(sheetAliases).find((key) => sheetAliases[key].some((alias) => normalizeHeader(alias) === normalizeHeader(sheet.sheetName)))
    const importedRecords = normalizeHeader(sheet.sheetName) === normalizeHeader('Dashboard')
      ? sourceDashboardRows.length
      : typeKey
      ? data[typeKey === 'syllabus' ? 'topics' : typeKey === 'videos' ? 'videos' : typeKey === 'assignments' ? 'assignments' : typeKey === 'concepts' ? 'concepts' : typeKey === 'revisions' ? 'revisions' : 'questions'].length
      : 0
    return makeReport(sheet, importedRecords)
  })

  return {
    fileName: file.name,
    fileSize: file.size,
    sha256,
    originalBytes,
    sheetReports,
    issues,
    formulaCount: sheetReports.reduce((total, sheet) => total + sheet.formulaCount, 0),
    data,
  }
}
