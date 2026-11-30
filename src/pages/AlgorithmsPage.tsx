import { BookOpen, Search } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import type { AlgorithmConcept } from '../types/domain'

const emptyConcepts: AlgorithmConcept[] = []

export function AlgorithmsPage() {
  const { workspace } = useWorkspace()
  const [query, setQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('all')
  const concepts = workspace?.concepts ?? emptyConcepts
  const units = [...new Set(concepts.map((concept) => concept.unit).filter(Boolean))].sort()
  const search = query.trim().toLowerCase()
  const filtered = concepts.filter((concept) => {
    const matchesSearch = !search || [
      concept.unit, concept.title, concept.definition, concept.keySteps,
      concept.example, concept.timeComplexity, concept.spaceComplexity, concept.commonMistakes,
    ].some((value) => value?.toLowerCase().includes(search))
    return matchesSearch && (unitFilter === 'all' || concept.unit === unitFilter)
  })

  return (
    <>
      <PageHeader eyebrow="Reference library" title="Algorithms & concepts" description="Search the concepts, worked examples and complexity notes that were supplied in your workbook." />
      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(240px,1fr)_220px]">
          <label className="relative block">
            <span className="sr-only">Search concepts</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search concepts, steps or complexity…" className="field-control w-full pl-9" />
          </label>
          <select aria-label="Filter by unit" value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)} className="field-control">
            <option value="all">All units</option>{units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
          </select>
        </div>
        <p className="mt-3 text-xs text-muted">{filtered.length} of {concepts.length} concepts</p>
      </Card>

      {concepts.length === 0 ? (
        <EmptyState icon={BookOpen} title="No concepts imported" description="The concept library only shows material present in your workbook; no explanations or code are generated." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No concepts match these filters" description="Try a different search or select all units." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((concept) => (
            <Card key={concept.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-paper text-muted">{concept.unit || 'Unit not specified'}</Badge>
                <h2 className="min-w-0 flex-1 text-sm font-semibold text-ink">{concept.title}</h2>
              </div>
              <div className="mt-4 space-y-4">
                <SourceField label="Definition / core idea" value={concept.definition} />
                <SourceField label="Algorithm / key steps" value={concept.keySteps} />
                <SourceField label="Worked example / exam use" value={concept.example} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <SourceField label="Time complexity" value={concept.timeComplexity} mono />
                  <SourceField label="Space complexity" value={concept.spaceComplexity} mono />
                </div>
                <SourceField label="Common mistakes" value={concept.commonMistakes} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}

function SourceField({ label, value, mono = false }: { label: string; value: string | null; mono?: boolean }) {
  if (!value) return null
  return (
    <section>
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</h3>
      <p className={`mt-1 whitespace-pre-wrap text-xs leading-5 text-ink ${mono ? 'font-mono' : ''}`}>{value}</p>
    </section>
  )
}
