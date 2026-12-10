import { after } from 'next/server'
import { appOrigin, resolveRecipient, sendQualioEmail } from '@/lib/email/send'
import {
  applicationAcceptedEmail, campaignApprovedEmail, campaignRejectedEmail, reportFlaggedEmail, reportReceivedEmail, reportValidatedEmail,
} from './notify-templates'

export type TestNotification =
  | { kind: 'application_accepted'; userId: string; key: string; campaignId: string; campaignName: string }
  | { kind: 'report_validated'; userId: string; key: string; campaignId: string; campaignName: string; reward: string | null }
  | { kind: 'report_flagged'; userId: string; key: string; campaignId: string; campaignName: string; reason: string }
  | { kind: 'campaign_approved'; userId: string; key: string; campaignId: string; campaignName: string }
  | { kind: 'campaign_rejected'; userId: string; key: string; campaignId: string; campaignName: string; reason: string }
  | { kind: 'report_received'; userId: string; key: string; campaignId: string; campaignName: string; testerName: string }

export function buildNotificationEmail(notification: TestNotification, origin: string) {
  const base = { origin, campaignName: notification.campaignName, campaignId: notification.campaignId }
  switch (notification.kind) {
    case 'application_accepted': return applicationAcceptedEmail(base)
    case 'report_validated': return reportValidatedEmail({ ...base, reward: notification.reward })
    case 'report_flagged': return reportFlaggedEmail({ ...base, reason: notification.reason })
    case 'campaign_approved': return campaignApprovedEmail(base)
    case 'campaign_rejected': return campaignRejectedEmail({ ...base, reason: notification.reason })
    case 'report_received': return reportReceivedEmail({ ...base, testerName: notification.testerName })
  }
}

async function deliver(admin: unknown, notification: TestNotification) {
  try {
    const recipient = await resolveRecipient(admin, notification.userId)
    if (!recipient) return
    const email = buildNotificationEmail(notification, appOrigin('https://tryqualio.pro'))
    await sendQualioEmail(admin, { userId: notification.userId, type: `test_${notification.kind}`, eventKey: notification.key, recipient, ...email })
  } catch (error) {
    // Un e-mail raté ne doit jamais faire échouer l'action du créateur ou du testeur.
    console.error('[test notification] échec', notification.kind, error instanceof Error ? error.message : error)
  }
}

/** Envoie la notification après la réponse HTTP (ou immédiatement hors requête, par exemple en cron ou en test). */
export function queueNotification(admin: unknown, notification: TestNotification) {
  const task = () => deliver(admin, notification)
  try {
    after(task)
  } catch {
    void task()
  }
}
