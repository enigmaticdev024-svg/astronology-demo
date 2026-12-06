import { computeReading, type Reading } from '../astro/compute'
import type { BirthInput } from '../astro/types'
import { translate, type Lang } from '../i18n/dict'
import { sendMail } from './mail'
import { getOrbs, getSettings } from './settings'
import { delay, load, save, uid } from './storage'

export type OrderStatus = 'pending_payment' | 'paid' | 'awaiting_approval' | 'sent' | 'failed'

export interface OrderEvent { at: number; msg: string }

export interface Order {
  id: string
  number: number
  createdAt: number
  email: string
  name: string
  lang: Lang
  birth: BirthInput
  reading: Reading
  status: OrderStatus
  amountCents: number
  events: OrderEvent[]
  /** Transit keys without a text in the library at the time of PDF creation */
  missingTexts: string[]
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Pending payment',
  paid: 'Paid',
  awaiting_approval: 'Awaiting approval',
  sent: 'Sent',
  failed: 'Failed',
}

export const listOrders = (): Order[] => load<Order[]>('orders', [])
export const getOrder = (id: string) => listOrders().find(o => o.id === id) ?? null

function put(o: Order) {
  const all = listOrders()
  const i = all.findIndex(x => x.id === o.id)
  if (i >= 0) all[i] = o
  else all.unshift(o)
  save('orders', all)
  return o
}

const log = (o: Order, msg: string): Order => ({ ...o, events: [...o.events, { at: Date.now(), msg }] })
const nextNumber = () => listOrders().reduce((m, o) => Math.max(m, o.number), 10000) + 1

/** Count used for the public "readings delivered" counter. */
export const deliveredCount = () => getSettings().counterBase + listOrders().filter(o => o.status === 'sent').length

export async function createOrder(p: { email: string; name: string; lang: Lang; birth: BirthInput; reading: Reading }): Promise<Order> {
  await delay(200)
  const o: Order = {
    id: uid('o_'), number: nextNumber(), createdAt: Date.now(),
    ...p, status: 'pending_payment', amountCents: getSettings().priceCents, events: [], missingTexts: [],
  }
  return put(log(o, 'Order created, waiting for payment'))
}

/** Simulated payment webhook (production: Stripe checkout.session.completed). */
export async function markPaid(id: string): Promise<Order> {
  await delay(900)
  let o = getOrder(id)!
  o = put(log({ ...o, status: 'paid' }, `Payment received (${(o.amountCents / 100).toFixed(2)} ${getSettings().currency})`))
  return fulfil(o.id)
}

/** Create the PDF and send it — to the owner first if approval mode is on. */
export async function fulfil(id: string): Promise<Order> {
  let o = getOrder(id)!
  const report = (await import('../pdf/report')).buildReport({ lang: o.lang, name: o.name, birth: o.birth, reading: o.reading, orderNumber: o.number })
  o = log({ ...o, missingTexts: report.missing }, `PDF created: ${report.included.length} texts` + (report.missing.length ? `, ${report.missing.length} missing` : ''))
  const s = getSettings()
  if (s.approvalMode) {
    await sendMail({
      to: s.ownerEmail, kind: 'owner-review', orderId: o.id, attachment: report.filename,
      subject: `[Review] Order #${o.number} – ${o.email}`,
      body: `Order #${o.number} for ${o.email} is waiting for approval.\nTexts: ${report.included.length}${report.missing.length ? `\nMISSING: ${report.missing.join(', ')}` : ''}`,
    })
    o = put(log({ ...o, status: 'awaiting_approval' }, `PDF sent to owner (${s.ownerEmail}) for approval`))
  } else {
    o = await sendToCustomer(o)
  }
  return o
}

async function sendToCustomer(o: Order): Promise<Order> {
  const report = (await import('../pdf/report')).buildReport({ lang: o.lang, name: o.name, birth: o.birth, reading: o.reading, orderNumber: o.number })
  await sendMail({
    to: o.email, kind: 'customer', orderId: o.id, attachment: report.filename,
    subject: translate(o.lang, 'mail.subject'),
    body: translate(o.lang, 'mail.body', { name: o.name ? ' ' + o.name : '' }),
  })
  return put(log({ ...o, status: 'sent' }, `PDF emailed to customer (${o.email})`))
}

export async function approveOrder(id: string) {
  const o = getOrder(id)!
  return sendToCustomer(log(o, 'Approved by owner'))
}

export async function resendOrder(id: string, to?: string) {
  const o = getOrder(id)!
  const email = to?.trim() || o.email
  return sendToCustomer(log({ ...o, email }, `Resend requested${email !== o.email ? ` to ${email}` : ''}`))
}

export async function recalculateOrder(id: string) {
  const o = getOrder(id)!
  const reading = await computeReading(o.birth, getOrbs(), o.reading.nowMs)
  return put(log({ ...o, reading }, 'Transits recalculated with current orb settings'))
}

export async function setFailed(id: string, reason: string) {
  return put(log({ ...getOrder(id)!, status: 'failed' }, `Marked failed: ${reason}`))
}

export function deleteAllOrders() {
  save('orders', [])
  save('outbox', [])
}

// ---------- demo data ----------
const DEMO: { email: string; name: string; lang: Lang; birth: BirthInput; status: OrderStatus; daysAgo: number }[] = [
  { email: 'lena.m@example.com', name: 'Lena', lang: 'de', status: 'sent', daysAgo: 4,
    birth: { date: '1991-04-12', time: '08:20', place: { name: 'Munich, Germany', lat: 48.137, lon: 11.575, tz: 'Europe/Berlin' } } },
  { email: 'sophie.k@example.com', name: 'Sophie', lang: 'de', status: 'sent', daysAgo: 3,
    birth: { date: '1987-11-02', time: null, place: { name: 'Vienna, Austria', lat: 48.208, lon: 16.373, tz: 'Europe/Vienna' } } },
  { email: 'mia.r@example.com', name: 'Mia', lang: 'en', status: 'awaiting_approval', daysAgo: 1,
    birth: { date: '1996-07-23', time: '23:45', place: { name: 'London, United Kingdom', lat: 51.507, lon: -0.128, tz: 'Europe/London' } } },
  { email: 'jonas.b@example.com', name: '', lang: 'de', status: 'awaiting_approval', daysAgo: 0.3,
    birth: { date: '1979-01-30', time: '14:05', place: { name: 'Zurich, Switzerland', lat: 47.377, lon: 8.541, tz: 'Europe/Zurich' } } },
  { email: 'anna.p@example.com', name: 'Anna', lang: 'en', status: 'pending_payment', daysAgo: 0.1,
    birth: { date: '2001-09-09', time: null, place: { name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' } } },
]

/** Fills the admin with sample orders on first visit. */
export async function seedDemoOrders(): Promise<boolean> {
  if (load('seeded', false)) return false
  const orbs = getOrbs()
  const orders: Order[] = []
  let n = 10001
  for (const d of DEMO) {
    const created = Date.now() - d.daysAgo * 86_400_000
    const reading = await computeReading(d.birth, orbs, created)
    const report = (await import('../pdf/report')).buildReport({ lang: d.lang, name: d.name, birth: d.birth, reading, orderNumber: n })
    const ev: OrderEvent[] = [{ at: created, msg: 'Order created, waiting for payment' }]
    if (d.status !== 'pending_payment') {
      ev.push({ at: created + 60_000, msg: 'Payment received (19.00 EUR)' })
      ev.push({ at: created + 65_000, msg: `PDF created: ${report.included.length} texts${report.missing.length ? `, ${report.missing.length} missing` : ''}` })
      ev.push({ at: created + 70_000, msg: 'PDF sent to owner for approval' })
    }
    if (d.status === 'sent') {
      ev.push({ at: created + 3_600_000, msg: 'Approved by owner' })
      ev.push({ at: created + 3_600_000, msg: `PDF emailed to customer (${d.email})` })
    }
    orders.unshift({
      id: uid('o_'), number: n++, createdAt: created, email: d.email, name: d.name, lang: d.lang, birth: d.birth,
      reading, status: d.status, amountCents: 1900, events: ev,
      missingTexts: d.status === 'pending_payment' ? [] : report.missing,
    })
  }
  // merge with any real orders placed before the first admin visit, then renumber by date
  const merged = [...listOrders(), ...orders].sort((a, b) => a.createdAt - b.createdAt)
  merged.forEach((o, i) => { o.number = 10001 + i })
  save('orders', merged.reverse())
  save('seeded', true)
  return true
}
