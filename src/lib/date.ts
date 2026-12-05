export function today(): string {
  return toISODate(new Date())
}

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return toISODate(new Date(y, m - 1, d + n))
}

const WD = ['일', '월', '화', '수', '목', '금', '토']
export function prettyDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const t = today()
  const label = iso === t ? '오늘' : iso === addDays(t, -1) ? '어제' : iso === addDays(t, 1) ? '내일' : ''
  return `${m}월 ${d}일 (${WD[dt.getDay()]})${label ? ' · ' + label : ''}`
}
