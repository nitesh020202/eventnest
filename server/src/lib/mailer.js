import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { config } from '../config.js';

const smtpConfigured = Boolean(config.smtp.host);

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function formatWhen(event) {
  const date = event.startsAt.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return `${date}, ${time(event.startsAt)} - ${time(event.endsAt)}`;
}

export async function sendRegistrationEmail({ event, registration, ticketName }) {
  const ticketUrl = `${config.appUrl}/ticket/${registration.code}`;
  const qr = await QRCode.toBuffer(ticketUrl, { width: 240, margin: 1 });
  const where = event.mode === 'ONLINE' ? 'Online event' : event.venue;

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
    <h2 style="margin-bottom:4px">You're registered!</h2>
    <p>Hi ${escapeHtml(registration.name)}, your spot for <strong>${escapeHtml(event.name)}</strong> is confirmed.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="padding:6px 0;color:#64748b">Registration ID</td><td><strong>${registration.code}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Ticket</td><td>${escapeHtml(ticketName)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">When</td><td>${escapeHtml(formatWhen(event))}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Where</td><td>${escapeHtml(where)}</td></tr>
    </table>
    <p>Show this QR code at the entry:</p>
    <img src="cid:ticket-qr" alt="Ticket QR code" width="180" height="180" />
    <p><a href="${ticketUrl}">View or download your ticket</a></p>
    <p style="color:#64748b;font-size:12px">Questions? Reply to ${escapeHtml(event.contactEmail)}.</p>
  </div>`;

  const info = await transporter.sendMail({
    from: config.mailFrom,
    to: registration.email,
    replyTo: event.contactEmail,
    subject: `Registration confirmed: ${event.name}`,
    text: `Hi ${registration.name}, you're registered for ${event.name}.\nRegistration ID: ${registration.code}\nTicket: ${ticketName}\nWhen: ${formatWhen(event)}\nWhere: ${where}\nYour ticket: ${ticketUrl}`,
    html,
    attachments: [{ filename: 'ticket-qr.png', content: qr, cid: 'ticket-qr' }],
  });

  if (!smtpConfigured) {
    console.log(`[mail] SMTP not configured. Confirmation for ${registration.email} (${registration.code}) was not sent. Ticket: ${ticketUrl}`);
  }
  return info;
}
