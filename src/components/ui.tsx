import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** 모바일에서는 아래에서 올라오는 시트, PC에서는 가운데 모달 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="flex max-h-[90dvh] w-full flex-col rounded-t-3xl border border-slate-800 bg-slate-900 md:max-w-lg md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button className="rounded-full p-1 text-slate-400 hover:bg-slate-800" onClick={onClose} aria-label="닫기">
            ✕
          </button>
        </div>
        <div className="overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

/** 숫자 입력 (빈칸 허용) */
export function NumInput({
  value,
  onChange,
  placeholder,
  className = '',
  step = 'any',
  ariaLabel,
}: {
  value: number | null
  onChange: (v: number | null) => void
  placeholder?: string
  className?: string
  step?: string
  ariaLabel?: string
}) {
  const [text, setText] = useState(value == null ? '' : String(value))
  useEffect(() => {
    const parsed = text === '' ? null : Number(text)
    if (parsed !== value) setText(value == null ? '' : String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <input
      type="number"
      inputMode="decimal"
      step={step}
      aria-label={ariaLabel}
      className={`input text-center ${className}`}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value)
        const v = e.target.value === '' ? null : Number(e.target.value)
        if (v === null || !Number.isNaN(v)) onChange(v)
      }}
    />
  )
}

export function MacroBar({ label, value, target, color, unit = 'g' }: { label: string; value: number; target: number; color: string; unit?: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0
  const over = value > target * 1.05
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className={over ? 'text-rose-400' : 'text-slate-400'}>
          {Math.round(value)} / {target}
          {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

export function Ring({ value, target, size = 140 }: { value: number; target: number; size?: number }) {
  const r = size / 2 - 10
  const c = 2 * Math.PI * r
  const pct = target > 0 ? Math.min(1, value / target) : 0
  const over = value > target
  const left = target - value
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e293b" strokeWidth={12} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? '#f43f5e' : 'var(--color-accent)'}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-all"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-bold">{Math.abs(Math.round(left)).toLocaleString()}</div>
          <div className="text-xs text-slate-400">{over ? 'kcal 초과' : 'kcal 남음'}</div>
        </div>
      </div>
    </div>
  )
}

// --- 간단한 토스트 ---
let toasts: { id: number; text: string }[] = []
const tl = new Set<() => void>()
export function toast(text: string) {
  const id = Date.now() + Math.random()
  toasts = [...toasts.slice(-1), { id, text }]
  tl.forEach((l) => l())
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    tl.forEach((l) => l())
  }, 2500)
}
export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      tl.add(l)
      return () => tl.delete(l)
    },
    () => toasts,
  )
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 md:bottom-6">
      {list.map((t) => (
        <div key={t.id} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 shadow-lg">
          {t.text}
        </div>
      ))}
    </div>
  )
}

export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">{children}</h1>
      {right}
    </div>
  )
}
