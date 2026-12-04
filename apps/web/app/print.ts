export function printRecord(id: string) {
  const row = document.getElementById(id)
  if (!row) return
  row.classList.add('print-record')
  const clear = () => row.classList.remove('print-record')
  window.addEventListener('afterprint', clear, { once: true })
  window.print()
}
