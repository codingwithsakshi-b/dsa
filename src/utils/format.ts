export function formatDate(date: string): string {
  const parsedDate = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return date
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(parsedDate)
}

export function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTopicStatusLabel(status: string): string {
  return status.replace('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}
