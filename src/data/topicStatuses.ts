import type { TopicStatus } from '../types/domain'

export const topicStatusOptions: { value: TopicStatus; label: string }[] = [
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'needs-revision', label: 'Needs revision' },
]
