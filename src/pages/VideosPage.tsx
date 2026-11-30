import { ExternalLink, PlayCircle, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { VideoProgress, VideoResource } from '../types/domain'
import { getVideoProgress } from '../utils/progress'

const emptyVideos: VideoResource[] = []

export function VideosPage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [query, setQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('all')
  const [topicFilter, setTopicFilter] = useState('all')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [watchedFilter, setWatchedFilter] = useState('all')
  const videos = workspace?.videos ?? emptyVideos

  const units = [...new Set(videos.map((video) => video.unitNumber).filter((value): value is number => value !== null))].sort((a, b) => a - b)
  const topics = [...new Set(videos.map((video) => video.topic).filter(Boolean))].sort()
  const languages = [...new Set(videos.map((video) => video.language).filter((value): value is string => Boolean(value)))].sort()
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return videos.filter((video) => {
      const progress = getVideoProgress(workspace!, video)
      const matchesSearch = !search || [video.title, video.topic, video.channel, video.recommendation, video.verificationNote]
        .some((value) => value?.toLowerCase().includes(search))
      return matchesSearch
        && (unitFilter === 'all' || String(video.unitNumber) === unitFilter)
        && (topicFilter === 'all' || video.topic === topicFilter)
        && (languageFilter === 'all' || video.language === languageFilter)
        && (watchedFilter === 'all' || String(progress.watched) === watchedFilter)
    })
  }, [workspace, videos, query, unitFilter, topicFilter, languageFilter, watchedFilter])

  async function updateVideo(videoId: string, patch: Partial<VideoProgress>) {
    await commit((current) => {
      const video = current.videos.find((item) => item.id === videoId)
      if (!video) throw new Error('This video is no longer in the imported workbook.')
      return {
        ...current,
        progress: {
          ...current.progress,
          videos: {
            ...current.progress.videos,
            [videoId]: { ...getVideoProgress(current, video), ...patch },
          },
        },
      }
    })
  }

  return (
    <>
      <PageHeader eyebrow="Learning resources" title="YouTube learning hub" description="Browse workbook resources and track what you watch. Resource links are preserved exactly as supplied." />
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}

      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative block sm:col-span-2 xl:col-span-1">
            <span className="sr-only">Search resources</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search videos…" className="field-control w-full pl-9" />
          </label>
          <select aria-label="Filter by unit" value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)} className="field-control">
            <option value="all">All units</option>{units.map((unit) => <option key={unit} value={unit}>Unit {unit}</option>)}
          </select>
          <select aria-label="Filter by topic" value={topicFilter} onChange={(event) => setTopicFilter(event.target.value)} className="field-control">
            <option value="all">All topics</option>{topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </select>
          <select aria-label="Filter by language" value={languageFilter} onChange={(event) => setLanguageFilter(event.target.value)} className="field-control">
            <option value="all">All languages</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}
          </select>
          <select aria-label="Filter by watch status" value={watchedFilter} onChange={(event) => setWatchedFilter(event.target.value)} className="field-control">
            <option value="all">Watched & unwatched</option><option value="true">Watched</option><option value="false">Unwatched</option>
          </select>
        </div>
        <p className="mt-3 text-xs text-muted">{filtered.length} of {videos.length} resources</p>
      </Card>

      {videos.length === 0 ? (
        <EmptyState icon={PlayCircle} title="No learning resources imported" description="Import the workbook from Settings to see its actual video titles and URLs." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No resources match these filters" description="Try a different search or clear one of the selected filters." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((video) => {
            const progress = getVideoProgress(workspace!, video)
            const safeUrl = isHttpUrl(video.url)
            return (
              <Card key={video.id} className="flex flex-col p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><PlayCircle size={19} aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-paper text-muted">{video.unitNumber === null ? 'Unit not specified' : `Unit ${video.unitNumber}`}</Badge>
                      <Badge value={progress.watched ? 'watched' : 'unwatched'}>{progress.watched ? 'Watched' : 'Unwatched'}</Badge>
                    </div>
                    <h2 className="mt-2 text-sm font-semibold leading-5 text-ink">{video.title}</h2>
                    <p className="mt-1 text-xs text-muted">{[video.topic, video.channel, video.duration, video.language].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>

                {video.recommendation && <p className="mt-3 text-xs leading-5 text-muted">{video.recommendation}</p>}
                {video.verificationNote && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-900">{video.verificationNote}</p>}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {safeUrl ? (
                    <a href={video.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-teal px-3 text-xs font-semibold text-white hover:bg-teal-dark">
                      Open original resource <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted">{video.url ? 'The supplied URL is not an HTTP(S) link.' : 'No URL was supplied in the workbook.'}</span>
                  )}
                  {video.url && <span className="max-w-full break-all text-[10px] text-muted">{video.url}</span>}
                </div>

                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[auto_150px_1fr] sm:items-end">
                  <label className="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-ink">
                    <input type="checkbox" checked={progress.watched} onChange={(event) => void updateVideo(video.id, { watched: event.target.checked })} className="size-4 rounded border-line accent-teal" />
                    Mark watched
                  </label>
                  <label className="text-[11px] font-medium text-muted">
                    Rating
                    <select aria-label={`Rating for ${video.title}`} value={progress.rating ?? ''} onChange={(event) => void updateVideo(video.id, { rating: event.target.value ? Number(event.target.value) : null })} className="field-control mt-1 w-full">
                      <option value="">Not rated</option>{[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-medium text-muted">
                    <span className="sr-only">Personal notes for {video.title}</span>
                    <input aria-label={`Personal notes for ${video.title}`} defaultValue={progress.notes} onBlur={(event) => void updateVideo(video.id, { notes: event.target.value })} placeholder="Personal notes…" className="field-control w-full" />
                  </label>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}
