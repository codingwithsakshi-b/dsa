import { ClipboardList, FileCheck2, Play, Search, Trophy } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { StatusSelect } from '../components/StatusSelect'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { MockTest, PracticeProgress, PracticeQuestion, TopicStatus } from '../types/domain'
import { createId } from '../utils/id'
import { getPracticeProgress } from '../utils/progress'

const emptyQuestions: PracticeQuestion[] = []

export function PracticePage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [query, setQuery] = useState('')
  const [kindFilter, setKindFilter] = useState('all')
  const [unitFilter, setUnitFilter] = useState('all')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [testTitle, setTestTitle] = useState('')
  const [testUnit, setTestUnit] = useState('all')
  const [testCount, setTestCount] = useState('10')
  const [testError, setTestError] = useState<string | null>(null)
  const questions = workspace?.questions ?? emptyQuestions
  const units = [...new Set(questions.map((question) => question.unitNumber).filter((value): value is number => value !== null))].sort((a, b) => a - b)

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return questions.filter((question) => {
      const progress = getPracticeProgress(workspace!, question)
      const matchesSearch = !search || [question.prompt, question.source, question.questionType, progress.notes]
        .some((value) => value?.toLowerCase().includes(search))
      return matchesSearch
        && (kindFilter === 'all' || question.kind === kindFilter)
        && (unitFilter === 'all' || String(question.unitNumber) === unitFilter)
        && (difficultyFilter === 'all' || question.difficulty === difficultyFilter)
    })
  }, [questions, workspace, query, kindFilter, unitFilter, difficultyFilter])

  const mockQuestionPool = useMemo(
    () => questions.filter((question) => testUnit === 'all' || String(question.unitNumber) === testUnit),
    [questions, testUnit],
  )

  async function updateQuestion(question: PracticeQuestion, patch: Partial<PracticeProgress>) {
    await commit((current) => ({
      ...current,
      progress: {
        ...current.progress,
        practice: {
          ...current.progress.practice,
          [question.id]: { ...getPracticeProgress(current, question), ...patch },
        },
      },
    }))
  }

  async function recordAttempt(question: PracticeQuestion, answer: string, marksInput: string, notes: string) {
    const awarded = marksInput.trim() === '' ? null : Number(marksInput)
    if (awarded !== null && (!Number.isFinite(awarded) || awarded < 0 || (question.marks !== null && awarded > question.marks))) {
      throw new Error(question.marks === null
        ? 'Marks must be a non-negative number.'
        : `Marks must be between 0 and ${question.marks}.`)
    }
    const attempt = {
      id: createId('attempt'),
      attemptedAt: new Date().toISOString(),
      answer,
      marksAwarded: awarded,
      notes,
    }
    await commit((current) => ({
      ...current,
      progress: {
        ...current.progress,
        practice: {
          ...current.progress.practice,
          [question.id]: {
            ...getPracticeProgress(current, question),
            status: 'in-progress',
            marksObtained: awarded,
            notes,
            attempts: [...getPracticeProgress(current, question).attempts, attempt],
          },
        },
      },
    }))
  }

  async function createMockTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTestError(null)
    const count = Number(testCount)
    if (!Number.isInteger(count) || count < 1 || count > mockQuestionPool.length) {
      setTestError(`Choose between 1 and ${mockQuestionPool.length} questions available for this selection.`)
      return
    }
    const test: MockTest = {
      id: createId('mock-test'),
      title: testTitle.trim() || `Practice test · ${testUnit === 'all' ? 'All units' : `Unit ${testUnit}`}`,
      questionIds: mockQuestionPool.slice(0, count).map((question) => question.id),
      startedAt: new Date().toISOString(),
      submittedAt: null,
      answers: {},
      marksAwarded: {},
    }
    const success = await commit((current) => ({ ...current, mockTests: [...current.mockTests, test] }))
    if (success) {
      setTestTitle('')
      setTestCount('10')
    }
  }

  async function updateTest(testId: string, transform: (test: MockTest) => MockTest) {
    await commit((current) => ({
      ...current,
      mockTests: current.mockTests.map((test) => test.id === testId ? transform(test) : test),
    }))
  }

  const tests = [...(workspace?.mockTests ?? [])].sort((a, b) => b.startedAt.localeCompare(a.startedAt))

  return (
    <>
      <PageHeader eyebrow="Active recall" title="Practice & mock tests" description="Attempt the workbook’s practice set, record marks and review saved mock-test results. Practice sources remain labeled." />
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}

      <div className="mb-5 grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Play size={18} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-semibold text-ink">Build a mock test</h2><p className="mt-1 text-xs leading-5 text-muted">Create a saved test from the workbook’s practice-question pool. No questions are invented.</p></div>
          </div>
          <form onSubmit={(event) => void createMockTest(event)} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted sm:col-span-2">
              Test title <span className="font-normal">(optional)</span>
              <input value={testTitle} onChange={(event) => setTestTitle(event.target.value)} maxLength={100} placeholder="Name this practice test" className="field-control mt-1 w-full" />
            </label>
            <label className="text-xs font-medium text-muted">
              Question unit
              <select value={testUnit} onChange={(event) => setTestUnit(event.target.value)} className="field-control mt-1 w-full">
                <option value="all">All units ({questions.length})</option>
                {units.map((unit) => <option key={unit} value={unit}>Unit {unit} ({questions.filter((question) => question.unitNumber === unit).length})</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-muted">
              Number of questions
              <input type="number" min={1} max={mockQuestionPool.length || 1} step={1} value={testCount} onChange={(event) => setTestCount(event.target.value)} className="field-control mt-1 w-full" />
            </label>
            {testError && <p className="text-xs text-rose-700 sm:col-span-2" role="alert">{testError}</p>}
            <Button type="submit" className="sm:col-span-2" disabled={!mockQuestionPool.length || saving}><Play size={15} aria-hidden="true" />Start mock test · {mockQuestionPool.length} available</Button>
          </form>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff1fa] text-[#6672a0]"><Trophy size={18} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-semibold text-ink">Performance history</h2><p className="mt-1 text-xs text-muted">{tests.filter((test) => test.submittedAt).length} submitted · {tests.length} total</p></div>
          </div>
          {tests.length ? (
            <ul className="mt-4 space-y-2">
              {tests.slice(0, 3).map((test) => (
                <li key={test.id} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2.5">
                  <span className="min-w-0 truncate text-xs font-medium text-ink">{test.title}</span>
                  <span className="shrink-0 text-[11px] text-muted">{test.submittedAt ? formatScore(workspace!, test) : 'In progress'}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-xl bg-paper p-3 text-xs text-muted">Your submitted test results will appear here.</p>}
        </Card>
      </div>

      {tests.length > 0 && (
        <section className="mb-6 space-y-3">
          <h2 className="text-sm font-semibold text-ink">Mock test sessions</h2>
          {tests.map((test) => (
            <MockTestCard key={test.id} test={test} questions={workspace?.questions ?? []} updateTest={updateTest} />
          ))}
        </section>
      )}

      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative block sm:col-span-2 xl:col-span-1">
            <span className="sr-only">Search practice questions</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search questions…" className="field-control w-full pl-9" />
          </label>
          <select aria-label="Filter by question source" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)} className="field-control">
            <option value="all">All practice categories</option><option value="assignment">Assignment-linked</option><option value="estimated">Estimated practice</option>
          </select>
          <select aria-label="Filter by unit" value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)} className="field-control">
            <option value="all">All units</option>{units.map((unit) => <option key={unit} value={unit}>Unit {unit}</option>)}
          </select>
          <select aria-label="Filter by difficulty" value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)} className="field-control">
            <option value="all">All difficulties</option>{['easy', 'medium', 'hard', 'unspecified'].map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty === 'unspecified' ? 'Not specified' : difficulty}</option>)}
          </select>
        </div>
        <p className="mt-3 text-xs text-muted">{filtered.length} of {questions.length} practice records</p>
      </Card>

      {questions.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No practice questions imported" description="Practice questions from your workbook will be shown here. They are kept separate from assignment tracking." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No practice questions match these filters" description="Try a different search or clear one of the selected filters." />
      ) : (
        <div className="space-y-3">
          {filtered.map((question) => (
            <PracticeQuestionCard
              key={question.id}
              question={question}
              progress={getPracticeProgress(workspace!, question)}
              recordAttempt={recordAttempt}
              updateQuestion={updateQuestion}
            />
          ))}
        </div>
      )}
    </>
  )
}

function PracticeQuestionCard({
  question,
  progress,
  recordAttempt,
  updateQuestion,
}: {
  question: PracticeQuestion
  progress: PracticeProgress
  recordAttempt: (question: PracticeQuestion, answer: string, marks: string, notes: string) => Promise<void>
  updateQuestion: (question: PracticeQuestion, patch: Partial<PracticeProgress>) => Promise<void>
}) {
  const [answer, setAnswer] = useState(progress.attempts.at(-1)?.answer ?? '')
  const [marks, setMarks] = useState(progress.marksObtained === null ? '' : String(progress.marksObtained))
  const [notes, setNotes] = useState(progress.notes)
  const [attemptError, setAttemptError] = useState<string | null>(null)
  const [savingAttempt, setSavingAttempt] = useState(false)

  async function saveAttempt() {
    setAttemptError(null)
    setSavingAttempt(true)
    try {
      await recordAttempt(question, answer, marks, notes)
    } catch (error) {
      setAttemptError(error instanceof Error ? error.message : 'The attempt could not be saved.')
    } finally {
      setSavingAttempt(false)
    }
  }

  const category = question.kind === 'estimated' ? 'Estimated practice · workbook' : 'Assignment-linked practice'
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={question.kind === 'estimated' ? 'bg-amber-50 text-amber-800' : 'bg-mint text-teal-dark'}>{category}</Badge>
            {question.unitNumber !== null && <Badge className="bg-paper text-muted">Unit {question.unitNumber}</Badge>}
            {question.difficulty !== 'unspecified' && <Badge value={question.difficulty} />}
          </div>
          <h2 className="mt-3 whitespace-pre-wrap text-sm font-medium leading-6 text-ink">{question.prompt}</h2>
          <p className="mt-2 text-xs text-muted">
            {[question.questionType, question.source, question.marks !== null ? `${question.marks} marks` : question.marksLabel]
              .filter(Boolean).join(' · ')}
          </p>
          {question.assignmentQuestionId && <Link to="/assignments" className="mt-2 inline-flex text-xs font-semibold text-teal hover:text-teal-dark">See assignment tracker</Link>}
        </div>
        <div className="w-full sm:w-44">
          <StatusSelect status={progress.status} label={`Practice status for source row ${question.sourceRow}`} onChange={(status: TopicStatus) => void updateQuestion(question, { status })} />
        </div>
      </div>

      <div className="mt-4 grid gap-3 border-t border-line pt-4 lg:grid-cols-[1fr_180px]">
        <label className="text-[11px] font-medium text-muted">
          Your answer / attempt
          <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={3} placeholder="Write an answer or outline your solution…" className="field-control mt-1 w-full resize-y" />
        </label>
        <div className="space-y-3">
          <label className="block text-[11px] font-medium text-muted">
            Marks awarded {question.marks !== null ? `(max ${question.marks})` : '(not specified)'}
            <input type="number" min={0} max={question.marks ?? undefined} step="any" value={marks} onChange={(event) => setMarks(event.target.value)} placeholder="Optional" className="field-control mt-1 w-full" />
          </label>
          <Button size="sm" className="w-full" onClick={() => void saveAttempt()} disabled={savingAttempt || !answer.trim()}>
            <FileCheck2 size={14} aria-hidden="true" />Record attempt
          </Button>
        </div>
        <label className="text-[11px] font-medium text-muted lg:col-span-2">
          Mistakes / improvement notes
          <textarea value={notes} onChange={(event) => {
            setNotes(event.target.value)
          }} onBlur={() => void updateQuestion(question, { notes })} rows={2} placeholder="Record what you want to improve…" className="field-control mt-1 w-full resize-y" />
        </label>
      </div>

      {attemptError && <p className="mt-3 text-xs text-rose-700" role="alert">{attemptError}</p>}
      {progress.attempts.length > 0 && (
        <details className="mt-3 rounded-xl border border-line p-3">
          <summary className="cursor-pointer text-xs font-semibold text-ink">{progress.attempts.length} saved attempt{progress.attempts.length === 1 ? '' : 's'}</summary>
          <ol className="mt-3 space-y-2">
            {[...progress.attempts].reverse().map((attempt) => (
              <li key={attempt.id} className="rounded-lg bg-paper p-3">
                <p className="text-[10px] text-muted">{new Date(attempt.attemptedAt).toLocaleString()}{attempt.marksAwarded === null ? '' : ` · ${attempt.marksAwarded} marks`}</p>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-ink">{attempt.answer}</p>
                {attempt.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-muted">{attempt.notes}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </Card>
  )
}

function MockTestCard({
  test,
  questions,
  updateTest,
}: {
  test: MockTest
  questions: PracticeQuestion[]
  updateTest: (testId: string, transform: (test: MockTest) => MockTest) => Promise<void>
}) {
  const testQuestions = test.questionIds.map((id) => questions.find((question) => question.id === id)).filter((question): question is PracticeQuestion => Boolean(question))
  const availableMarks = testQuestions.reduce((total, question) => total + (question.marks ?? 0), 0)
  const awardedMarks = Object.values(test.marksAwarded).reduce<number>((total, mark) => total + (mark ?? 0), 0)
  const knownMarkQuestions = testQuestions.filter((question) => question.marks !== null).length

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">{test.title}</h3>
          <p className="mt-1 text-xs text-muted">{testQuestions.length} questions · Started {new Date(test.startedAt).toLocaleString()}</p>
        </div>
        <div className="flex items-center gap-3">
          {test.submittedAt
            ? <Badge className="bg-emerald-50 text-emerald-800">Submitted · {awardedMarks}{knownMarkQuestions ? ` / ${availableMarks}` : ''}</Badge>
            : <Badge className="bg-amber-50 text-amber-800">In progress</Badge>}
          {!test.submittedAt && <Button size="sm" onClick={() => void updateTest(test.id, (current) => ({ ...current, submittedAt: new Date().toISOString() }))}>Submit test</Button>}
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {testQuestions.map((question, index) => (
          <div key={question.id} className="grid gap-3 rounded-xl bg-paper p-3 md:grid-cols-[minmax(0,1fr)_180px]">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-muted">Question {index + 1} · {question.kind === 'estimated' ? 'Estimated practice' : 'Assignment-linked'}</p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-ink">{question.prompt}</p>
              <textarea
                aria-label={`Mock test answer for ${question.sourceRow}`}
                defaultValue={test.answers[question.id] ?? ''}
                onBlur={(event) => void updateTest(test.id, (current) => ({ ...current, answers: { ...current.answers, [question.id]: event.target.value } }))}
                disabled={Boolean(test.submittedAt)}
                rows={2}
                placeholder="Your answer…"
                className="field-control mt-2 w-full resize-y"
              />
            </div>
            <label className="text-[11px] font-medium text-muted">
              Marks {question.marks === null ? '(not specified)' : `(max ${question.marks})`}
              <input
                type="number"
                min={0}
                max={question.marks ?? undefined}
                step="any"
                value={test.marksAwarded[question.id] ?? ''}
                onChange={(event) => {
                  const value = event.target.value === '' ? null : Number(event.target.value)
                  void updateTest(test.id, (current) => ({ ...current, marksAwarded: { ...current.marksAwarded, [question.id]: value } }))
                }}
                disabled={Boolean(test.submittedAt)}
                className="field-control mt-1 w-full"
              />
            </label>
          </div>
        ))}
        {!testQuestions.length && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">The source questions for this test are no longer available.</p>}
      </div>
    </Card>
  )
}

function formatScore(workspace: NonNullable<ReturnType<typeof useWorkspace>['workspace']>, test: MockTest): string {
  const awarded = Object.values(test.marksAwarded).reduce<number>((total, mark) => total + (mark ?? 0), 0)
  const knownQuestions = test.questionIds.filter((id) => {
    const question = workspace.questions.find((item) => item.id === id)
    return question !== undefined && question.marks !== null
  })
  if (!knownQuestions.length) return `${test.questionIds.length} questions`
  const maximum = knownQuestions.reduce((total, id) => total + (workspace.questions.find((question) => question.id === id)?.marks ?? 0), 0)
  return `${awarded} / ${maximum} marks`
}
