import { delay, load, save, uid } from './storage'

export interface Mail {
  id: string
  at: number
  to: string
  kind: 'customer' | 'owner-review'
  subject: string
  body: string
  orderId: string
  attachment: string
}

export const listMails = (): Mail[] => load<Mail[]>('outbox', [])

/** Simulated email provider (production: Postmark / SES / Brevo with PDF attachment). */
export async function sendMail(m: Omit<Mail, 'id' | 'at'>): Promise<Mail> {
  await delay(400)
  const mail: Mail = { ...m, id: uid('m_'), at: Date.now() }
  save('outbox', [mail, ...listMails()])
  return mail
}
