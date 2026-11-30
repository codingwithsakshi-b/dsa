import type { TopicStatus } from '../types/domain'
import { topicStatusOptions } from '../data/topicStatuses'

export function StatusSelect({
  status,
  label,
  onChange,
}: {
  status: TopicStatus
  label: string
  onChange: (status: TopicStatus) => void
}) {
  return (
    <select
      aria-label={label}
      value={status}
      onChange={(event) => onChange(event.target.value as TopicStatus)}
      className="field-control w-full"
    >
      {topicStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  )
}
