export async function downloadCard(m: any, src: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 810
  const c = canvas.getContext('2d')
  if (!c) return
  const image = new Image()
  image.src = src
  await image.decode()
  c.fillStyle = '#191d19'
  c.fillRect(0, 0, 760, 810)
  c.textAlign = 'center'
  c.font = 'bold 40px Cairo'
  c.fillStyle = '#c4f34b'
  c.fillText('PULSE GYM', 380, 70)
  c.fillStyle = '#fff'
  c.font = 'bold 32px Cairo'
  c.fillText(m.name, 380, 130)
  c.font = '24px Cairo'
  c.fillText(m.terms.name + ' · ' + m.status, 380, 180)
  c.drawImage(image, 230, 215, 300, 300)
  c.fillText(m.id, 380, 565)
  c.fillText(
    [m.start, m.end]
      .map((t) =>
        new Date(t).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' }),
      )
      .join(' — '),
    380,
    630,
  )
  c.fillText('الزيارات المتبقية · ' + (m.remaining ?? 'غير محدودة'), 380, 695)
  const a = document.createElement('a')
  a.href = canvas.toDataURL('image/png')
  a.download = 'pulse-membership-' + m.id + '.png'
  a.click()
}
