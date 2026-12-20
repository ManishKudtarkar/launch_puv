import { MailService } from './mail.service';

describe('MailService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_SECURE;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_PASSWORD;
    delete process.env.SMTP_FROM;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('disables SMTP gracefully without throwing when env vars are unset', async () => {
    const service = new MailService();
    expect(service.isConfigured()).toBe(false);

    const result = await service.sendEventTicketEmail({
      to: 'student@paruluniversity.ac.in',
      attendeeName: 'Aarav Patel',
      enrollmentOrUgNumber: '2203031050042',
      eventTitle: 'AWS Cloud Summit',
      eventDate: new Date('2026-12-25T09:30:00Z'),
      eventVenue: 'Central Auditorium',
      ticketToken: 'PUV-TICKET-1234',
    });

    expect(result.sent).toBe(false);
    expect(result.error).toContain('not configured');
  });

  it('generates a valid PNG QR buffer', async () => {
    const service = new MailService();
    const buffer = await service.generateQrPngBuffer('PUV-TICKET-1234');
    expect(Buffer.isBuffer(buffer)).toBe(true);
    // PNG magic bytes: 89 50 4E 47
    expect(buffer.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });

  it('builds HTML with cid:event-ticket-qr (no data:image/png;base64) and plain-text fallback', () => {
    const service = new MailService();
    const { subject, html, text } = service.buildTicketEmailContent({
      to: 'student@paruluniversity.ac.in',
      attendeeName: 'Drashti',
      enrollmentOrUgNumber: '26UG123456',
      eventTitle: 'Gen AI Workshop',
      eventDate: new Date('2026-12-25T09:30:00Z'),
      eventTime: '10:00 AM',
      eventVenue: 'Seminar Hall 2',
      ticketToken: 'PUV-9988',
    });

    expect(subject).toContain('Gen AI Workshop');
    expect(html).toContain('cid:event-ticket-qr');
    expect(html).not.toContain('data:image/png;base64');
    expect(html).toContain('Drashti');
    expect(html).toContain('26UG123456');
    expect(html).toContain('Seminar Hall 2');
    expect(html).toContain('PUV-9988');
    expect(text).toContain('Gen AI Workshop');
    expect(text).toContain('PUV-9988');
  });

  it('attaches inline QR PNG via cid:event-ticket-qr and handles sendMail errors gracefully', async () => {
    process.env.SMTP_HOST = 'email-smtp.us-east-1.amazonaws.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'test-user';
    process.env.SMTP_PASS = 'test-pass';
    process.env.SMTP_FROM = 'PUVerse <tickets@puverse.in>';

    const service = new MailService();
    expect(service.isConfigured()).toBe(true);

    const sendMailMock = jest
      .fn()
      .mockResolvedValueOnce({ messageId: 'msg-123' })
      .mockRejectedValueOnce(new Error('SMTP connection timeout'));

    (service as unknown as { transporter: { sendMail: jest.Mock } }).transporter = {
      sendMail: sendMailMock,
    };

    const ok = await service.sendEventTicketEmail({
      to: 'student@paruluniversity.ac.in',
      attendeeName: 'Aarav Patel',
      enrollmentOrUgNumber: '2203031050042',
      eventTitle: 'AWS Cloud Summit',
      eventDate: new Date('2026-12-25T09:30:00Z'),
      eventVenue: 'Central Auditorium',
      ticketToken: 'PUV-TICKET-1234',
    });

    expect(ok).toEqual({ sent: true, messageId: 'msg-123' });
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'student@paruluniversity.ac.in',
        attachments: [
          expect.objectContaining({
            cid: 'event-ticket-qr',
            contentType: 'image/png',
          }),
        ],
      }),
    );

    const failed = await service.sendEventTicketEmail({
      to: 'student@paruluniversity.ac.in',
      attendeeName: 'Aarav Patel',
      eventTitle: 'AWS Cloud Summit',
      eventDate: new Date('2026-12-25T09:30:00Z'),
      ticketToken: 'PUV-TICKET-1234',
    });

    expect(failed.sent).toBe(false);
    expect(failed.error).toBe('SMTP connection timeout');
  });
});
