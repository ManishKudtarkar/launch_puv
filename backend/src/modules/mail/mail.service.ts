import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import * as QRCode from 'qrcode';

export interface EventTicketEmailPayload {
  to: string;
  attendeeName: string;
  enrollmentOrUgNumber?: string | null;
  eventTitle: string;
  eventDate: Date | string;
  eventTime?: string | null;
  eventVenue?: string | null;
  ticketToken: string;
  ticketsPageUrl?: string;
}

export interface SendMailResult {
  sent: boolean;
  messageId?: string;
  error?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private readonly smtpFrom: string;

  constructor() {
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT || '587');
    const secure = process.env.SMTP_SECURE === 'true';
    const user = process.env.SMTP_USER?.trim();
    const pass = (process.env.SMTP_PASS || process.env.SMTP_PASSWORD)?.trim();
    this.smtpFrom =
      process.env.SMTP_FROM?.trim() || 'PUVerse <noreply@puverse.in>';

    if (!host || !user || !pass) {
      this.logger.warn(
        'SMTP env vars (SMTP_HOST, SMTP_USER, SMTP_PASS) are not fully configured; event ticket emails are disabled.',
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  isConfigured(): boolean {
    return this.transporter !== null;
  }

  async generateQrPngBuffer(ticketToken: string): Promise<Buffer> {
    return QRCode.toBuffer(ticketToken, {
      type: 'png',
      width: 320,
      margin: 2,
      color: {
        dark: '#1C1917',
        light: '#FFFFFF',
      },
    });
  }

  buildTicketEmailContent(payload: EventTicketEmailPayload): {
    subject: string;
    html: string;
    text: string;
  } {
    const dateObj =
      payload.eventDate instanceof Date
        ? payload.eventDate
        : new Date(payload.eventDate);
    const formattedDate = Number.isNaN(dateObj.getTime())
      ? String(payload.eventDate)
      : dateObj.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Kolkata',
        });

    const dateTimeDisplay = payload.eventTime
      ? `${formattedDate} · ${payload.eventTime}`
      : formattedDate;
    const venueDisplay = payload.eventVenue?.trim() || 'Parul University Campus';
    const idDisplay = payload.enrollmentOrUgNumber?.trim() || '—';
    const frontendUrl =
      process.env.FRONTEND_URL?.replace(/\/$/, '') || 'http://localhost:3000';
    const ticketsPageUrl =
      payload.ticketsPageUrl || `${frontendUrl}/student/tickets`;

    const subject = `Your Entry Pass: ${payload.eventTitle}`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${this.escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1917;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E7E2DA;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #E7E2DA;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#C2592B;">
                PUVERSE ENTRY PASS
              </p>
              <h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:800;color:#1C1917;">
                ${this.escapeHtml(payload.eventTitle)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;text-align:center;background-color:#FAF8F5;border-bottom:1px solid #E7E2DA;">
              <img src="cid:event-ticket-qr" alt="Event Entry QR Code" width="200" height="200" style="display:block;margin:0 auto 12px;border:1px solid #E7E2DA;border-radius:12px;background-color:#FFFFFF;padding:8px;" />
              <p style="margin:0;font-size:12px;font-weight:600;letter-spacing:0.08em;color:#57534E;">
                TICKET ID: <span style="color:#1C1917;font-family:monospace;">${this.escapeHtml(payload.ticketToken)}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;width:40%;">Attendee</td>
                  <td style="padding:8px 0;font-size:14px;font-weight:600;color:#1C1917;text-align:right;">${this.escapeHtml(payload.attendeeName)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;border-top:1px solid #F5F0E8;">Enrollment / UG</td>
                  <td style="padding:8px 0;font-size:14px;font-weight:600;color:#1C1917;text-align:right;border-top:1px solid #F5F0E8;">${this.escapeHtml(idDisplay)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;border-top:1px solid #F5F0E8;">Date &amp; Time</td>
                  <td style="padding:8px 0;font-size:14px;font-weight:600;color:#1C1917;text-align:right;border-top:1px solid #F5F0E8;">${this.escapeHtml(dateTimeDisplay)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;border-top:1px solid #F5F0E8;">Venue</td>
                  <td style="padding:8px 0;font-size:14px;font-weight:600;color:#1C1917;text-align:right;border-top:1px solid #F5F0E8;">${this.escapeHtml(venueDisplay)}</td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                <tr>
                  <td align="center">
                    <a href="${this.escapeHtml(ticketsPageUrl)}" style="display:inline-block;background-color:#141413;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:999px;">
                      View Pass in PUVerse
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const text = [
      `PUVerse Entry Pass — ${payload.eventTitle}`,
      '',
      `Attendee: ${payload.attendeeName}`,
      `Enrollment / UG: ${idDisplay}`,
      `Date & Time: ${dateTimeDisplay}`,
      `Venue: ${venueDisplay}`,
      `Ticket ID: ${payload.ticketToken}`,
      '',
      `View your pass: ${ticketsPageUrl}`,
    ].join('\n');

    return { subject, html, text };
  }

  async sendEventTicketEmail(
    payload: EventTicketEmailPayload,
  ): Promise<SendMailResult> {
    if (!this.transporter) {
      return {
        sent: false,
        error: 'SMTP transporter is not configured',
      };
    }

    try {
      const qrBuffer = await this.generateQrPngBuffer(payload.ticketToken);
      const { subject, html, text } = this.buildTicketEmailContent(payload);

      const info = await this.transporter.sendMail({
        from: this.smtpFrom,
        to: payload.to,
        subject,
        html,
        text,
        attachments: [
          {
            filename: 'event-ticket-qr.png',
            content: qrBuffer,
            cid: 'event-ticket-qr',
            contentType: 'image/png',
          },
        ],
      });

      return {
        sent: true,
        messageId: info?.messageId,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown SMTP error';
      this.logger.error(
        `Failed to send event ticket email to ${payload.to}: ${message}`,
      );
      return {
        sent: false,
        error: message,
      };
    }
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
