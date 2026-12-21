/**
 * Email service using Resend
 * Sends transactional emails to users
 */

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export type EmailType =
  | 'campaign_approved'
  | 'campaign_rejected'
  | 'application_accepted'
  | 'application_rejected'
  | 'report_validated'
  | 'report_flagged'
  | 'payout_completed'
  | 'payout_failed'
  | 'weekly_digest'

interface EmailParams {
  to: string
  type: EmailType
  data: Record<string, any>
}

/**
 * Send email notification
 */
export async function sendEmail({ to, type, data }: EmailParams) {
  try {
    // Determine subject and HTML based on type
    const { subject, html } = getEmailTemplate(type, data)

    if (process.env.RESEND_TEST_EMAIL) {
      // In development, redirect to test email
      return await resend.emails.send({
        from: process.env.FEEDBACK_FROM_EMAIL || 'noreply@tryqualio.pro',
        to: process.env.RESEND_TEST_EMAIL,
        subject,
        html,
      })
    }

    return await resend.emails.send({
      from: process.env.FEEDBACK_FROM_EMAIL || 'noreply@tryqualio.pro',
      to,
      subject,
      html,
    })
  } catch (error) {
    console.error('Email send error:', error)
    throw error
  }
}

/**
 * Get email template based on type
 */
function getEmailTemplate(
  type: EmailType,
  data: Record<string, any>
): { subject: string; html: string } {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  switch (type) {
    case 'campaign_approved':
      return {
        subject: `✓ Votre campagne "${data.campaignName}" a été approuvée`,
        html: `
          <h1>Votre campagne a été approuvée!</h1>
          <p>Bravo! Votre campagne <strong>${data.campaignName}</strong> a été examinée et approuvée par notre équipe.</p>
          <p>Elle est maintenant active et les testeurs peuvent postuler.</p>
          <a href="${baseUrl}/client/campaigns/${data.campaignId}" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Voir ma campagne
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'campaign_rejected':
      return {
        subject: `Campagne "${data.campaignName}" non approuvée`,
        html: `
          <h1>Votre campagne n'a pas été approuvée</h1>
          <p>Votre campagne <strong>${data.campaignName}</strong> n'a pas pu être approuvée.</p>
          <p><strong>Raison:</strong> ${data.reason}</p>
          <a href="${baseUrl}/client/campaigns/${data.campaignId}" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Modifier ma campagne
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'application_accepted':
      return {
        subject: `✓ Vous avez été accepté(e) pour "${data.campaignName}"`,
        html: `
          <h1>Candidature acceptée!</h1>
          <p>Bravo! Vous avez été sélectionné(e) pour tester <strong>${data.campaignName}</strong>.</p>
          <p>Vous avez 48 heures pour compléter les tâches de test.</p>
          <a href="${baseUrl}/tester/missions/${data.campaignId}" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Commencer les tâches
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'application_rejected':
      return {
        subject: `Candidature pour "${data.campaignName}" non acceptée`,
        html: `
          <h1>Candidature non acceptée</h1>
          <p>Malheureusement, vous n'avez pas été sélectionné(e) pour tester <strong>${data.campaignName}</strong>.</p>
          <p>Ne vous découragez pas! D'autres missions vous attendent.</p>
          <a href="${baseUrl}/tester/missions" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Voir d'autres missions
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'report_validated':
      return {
        subject: `✓ Votre rapport a été validé (+${data.reward})`,
        html: `
          <h1>Rapport validé!</h1>
          <p>Votre rapport de test pour <strong>${data.campaignName}</strong> a été validé.</p>
          <p>Vous avez reçu <strong>${data.reward}</strong> sur votre portefeuille.</p>
          <a href="${baseUrl}/tester/wallet" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Voir mon portefeuille
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'report_flagged':
      return {
        subject: `Votre rapport a été signalé`,
        html: `
          <h1>Rapport signalé</h1>
          <p>Votre rapport de test pour <strong>${data.campaignName}</strong> a été signalé.</p>
          <p><strong>Raison:</strong> ${data.reason}</p>
          <p>Vous pouvez contacter notre support pour plus d'informations.</p>
          <a href="${baseUrl}/help/contact" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Contacter le support
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'payout_completed':
      return {
        subject: `✓ Votre retrait a été effectué (${data.amount})`,
        html: `
          <h1>Retrait effectué!</h1>
          <p>Votre demande de retrait de <strong>${data.amount}</strong> a été traitée avec succès.</p>
          <p>Les fonds devraient arriver sur votre compte dans les 2-5 jours ouvrables.</p>
          <p>Merci d'avoir utilisé Qualio!</p>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'payout_failed':
      return {
        subject: `Retrait échoué`,
        html: `
          <h1>Votre retrait n'a pas pu être traité</h1>
          <p>Votre demande de retrait de <strong>${data.amount}</strong> a échoué.</p>
          <p><strong>Raison:</strong> ${data.reason}</p>
          <p>Veuillez vérifier vos coordonnées bancaires et réessayer.</p>
          <a href="${baseUrl}/tester/wallet/payout" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Réessayer
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    case 'weekly_digest':
      return {
        subject: `📊 Votre résumé hebdomadaire Qualio`,
        html: `
          <h1>Résumé de la semaine</h1>
          <p>Bonjour ${data.userName},</p>
          <p>Voici votre résumé de la semaine sur Qualio:</p>
          <ul>
            <li>Missions complétées: ${data.missionsCompleted}</li>
            <li>Gains: ${data.earnings}</li>
            <li>Nouvelles missions: ${data.newMissions}</li>
          </ul>
          <a href="${baseUrl}/tester/missions" style="background-color: #0066FF; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Voir plus
          </a>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            Qualio Team
          </p>
        `,
      }

    default:
      return {
        subject: 'Notification de Qualio',
        html: '<p>Notification de Qualio</p>',
      }
  }
}
