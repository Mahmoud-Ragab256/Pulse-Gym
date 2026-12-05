'use client'
import { useRef, useEffect } from 'react'
export type Decision = {
  title: string
  summary: string
  days?: boolean
  accept: (days: number) => void
}
export function DecisionDialog({
  value,
  close,
}: {
  value: Decision
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return (
    <dialog
      className="decision"
      ref={dialog}
      aria-labelledby="decision-title"
      onCancel={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          value.accept(Number(new FormData(e.currentTarget).get('days') || 0))
          close()
        }}
      >
        <h2 id="decision-title">{value.title}</h2>
        <p>{value.summary}</p>
        {value.days && (
          <label>
            تمديد الصلاحية بعدد أيام{' '}
            <input
              name="days"
              type="number"
              defaultValue={0}
              min="0"
              max="365"
              required
            />
          </label>
        )}
        <div className="actions">
          <button type="submit" className="btn">
            تأكيد
          </button>
          <button type="button" onClick={close}>
            رجوع
          </button>
        </div>
      </form>
    </dialog>
  )
}
