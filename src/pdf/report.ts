import { jsPDF } from 'jspdf'
import type { Reading } from '../astro/compute'
import type { BirthInput } from '../astro/types'
import { getText } from '../api/texts'
import { translate, type Lang } from '../i18n/dict'
import { fmtBirthDate, fmtDate, fmtPeriod } from '../lib/format'

export interface ReportInput {
  lang: Lang
  name?: string
  birth: BirthInput
  reading: Reading
  orderNumber?: number
}

export interface ReportResult {
  doc: jsPDF
  included: string[]
  missing: string[]
  filename: string
}

const W = 210, H = 297, M = 20
const NAVY: [number, number, number] = [18, 14, 38]
const GOLD: [number, number, number] = [212, 175, 106]
const INK: [number, number, number] = [40, 36, 56]
const MUTED: [number, number, number] = [120, 114, 140]

function stars(doc: jsPDF, seed: number) {
  let s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  doc.setFillColor(255, 255, 255)
  for (let i = 0; i < 140; i++) doc.circle(rnd() * W, rnd() * H, rnd() * 0.45 + 0.05, 'F')
}

export function buildReport(input: ReportInput): ReportResult {
  const { lang, birth, reading } = input
  const t = (k: Parameters<typeof translate>[1], v?: Record<string, string | number>) => translate(lang, k, v)
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const items = reading.transits.map(tr => ({ tr, text: getText(tr.key, lang) }))
  const included = items.filter(i => i.text).map(i => i.tr.key)
  const missing = items.filter(i => !i.text).map(i => i.tr.key)
  const entries = items.filter(i => i.text) as { tr: (typeof items)[number]['tr']; text: NonNullable<(typeof items)[number]['text']> }[]

  // ---------- cover ----------
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, W, H, 'F')
  stars(doc, birth.date.split('-').reduce((a, b) => a + Number(b), 7))
  doc.setDrawColor(...GOLD)
  doc.setLineWidth(0.3)
  doc.circle(W / 2, 105, 38, 'S')
  doc.circle(W / 2, 105, 30, 'S')
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    doc.line(W / 2 + Math.cos(a) * 30, 105 + Math.sin(a) * 30, W / 2 + Math.cos(a) * 38, 105 + Math.sin(a) * 38)
  }
  doc.setFillColor(...GOLD)
  doc.circle(W / 2, 105, 2.2, 'F')

  doc.setTextColor(...GOLD)
  doc.setFont('times', 'bold')
  doc.setFontSize(30)
  doc.text(t('pdf.title'), W / 2, 170, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(235, 230, 245)
  if (input.name) doc.text(t('pdf.for', { name: input.name }), W / 2, 182, { align: 'center' })
  doc.setFontSize(10)
  doc.setTextColor(190, 184, 210)
  const born = t('pdf.born', {
    date: fmtBirthDate(birth.date, lang),
    time: birth.time ?? t('pdf.timeUnknown'),
    place: birth.place.name,
  })
  doc.text(doc.splitTextToSize(born, 150), W / 2, 192, { align: 'center' })
  doc.text(t('pdf.readingDate', { date: fmtDate(reading.nowMs, lang) }), W / 2, 204, { align: 'center' })

  // ---------- intro + contents ----------
  doc.addPage()
  let y = M + 6
  doc.setTextColor(...INK)
  doc.setFont('times', 'bold')
  doc.setFontSize(20)
  doc.text(t('pdf.contents'), M, y)
  y += 9
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor(...MUTED)
  const intro = doc.splitTextToSize(t('pdf.intro'), W - 2 * M)
  doc.text(intro, M, y)
  y += intro.length * 5 + 6

  entries.forEach(({ tr, text }, i) => {
    if (y > H - 30) { doc.addPage(); y = M + 6 }
    doc.setTextColor(...GOLD)
    doc.setFont('times', 'bold')
    doc.setFontSize(12)
    doc.text(String(i + 1).padStart(2, '0'), M, y)
    doc.setTextColor(...INK)
    doc.text(text.title, M + 10, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...MUTED)
    doc.text(fmtPeriod(tr, lang), M + 10, y + 5)
    y += 13
  })

  // ---------- one section per transit ----------
  for (const [i, { tr, text }] of entries.entries()) {
    doc.addPage()
    y = M + 4
    doc.setFillColor(...NAVY)
    doc.rect(0, 0, W, 4, 'F')
    doc.setTextColor(...GOLD)
    doc.setFont('times', 'bold')
    doc.setFontSize(11)
    doc.text(String(i + 1).padStart(2, '0'), M, y + 4)
    doc.setTextColor(...INK)
    doc.setFontSize(22)
    const title = doc.splitTextToSize(text.title, W - 2 * M)
    doc.text(title, M, y + 14)
    y += 14 + title.length * 9

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...MUTED)
    doc.text(`${t('pdf.period').toUpperCase()}:  ${fmtPeriod(tr, lang)}`, M, y)
    y += 5
    if (tr.exact.length) {
      doc.text(`${t('pdf.peak').toUpperCase()}:  ${tr.exact.map(e => fmtDate(e, lang, tr.withTime)).join('  ·  ')}`, M, y)
      y += 5
    }
    y += 3
    doc.setDrawColor(...GOLD)
    doc.setLineWidth(0.4)
    doc.line(M, y, M + 30, y)
    y += 9

    doc.setFont('times', 'italic')
    doc.setFontSize(13)
    doc.setTextColor(...INK)
    const core = doc.splitTextToSize(text.core, W - 2 * M)
    doc.text(core, M, y)
    y += core.length * 6 + 5

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.5)
    doc.setTextColor(60, 56, 76)
    for (const para of text.full.split(/\n\n+/)) {
      const lines = doc.splitTextToSize(para, W - 2 * M) as string[]
      for (const line of lines) {
        if (y > H - 22) { doc.addPage(); y = M + 6 }
        doc.text(line, M, y)
        y += 5.4
      }
      y += 3.5
    }
  }

  // ---------- footers ----------
  const pages = doc.getNumberOfPages()
  for (let p = 2; p <= pages; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text(t('brand'), M, H - 10)
    doc.text(t('pdf.page', { n: p - 1 }), W - M, H - 10, { align: 'right' })
  }

  const filename = `transit-reading${input.orderNumber ? '-' + input.orderNumber : ''}.pdf`
  return { doc, included, missing, filename }
}

export function downloadReport(input: ReportInput) {
  const r = buildReport(input)
  r.doc.save(r.filename)
  return r
}

export function openReport(input: ReportInput) {
  const r = buildReport(input)
  window.open(r.doc.output('bloburl'), '_blank')
  return r
}
