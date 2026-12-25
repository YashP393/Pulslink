import 'dotenv/config';
import os from 'os';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import connectDB from './config/db.js';

function getLocalNetworkIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

connectDB();

// ==================== IN-MEMORY OTP STORE ====================
const otpStore = new Map();
const REQUEST_TTL_MINUTES = 15;

// ==================== MONGOOSE MODELS ====================

const adminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

const donorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, required: true, min: 18, max: 65 },
  gender: { type: String, required: true },
  weight: { type: Number, required: true, min: 50 },
  blood: { type: String, required: true },
  state: { type: String, required: true },
  city: { type: String, required: true },
  area: { type: String, required: true },
  pincode: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  donatedPreviously: { type: Boolean, default: false },
  lastDonationDate: { type: Date, default: null },
  reactivationNotifiedForDate: { type: Date, default: null },
  medicalCertificate: { type: String, default: '' },
  medicalCertificateName: { type: String, default: '' },
  healthDeclared: { type: Boolean, default: true },
  available: { type: Boolean, default: true },
  verified: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  lastActive: { type: Date, default: Date.now }
});

const bloodRequestSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  blood: { type: String, required: true },
  hospital: { type: String, required: true },
  state: { type: String, required: true },
  city: { type: String, required: true },
  area: { type: String, required: true },
  pincode: { type: String, required: true },
  contactPhone: { type: String, required: true },
  contactEmail: { type: String, required: true },
  status: { type: String, enum: ['active', 'matched', 'expired'], default: 'active' },
  alertedDonorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],
  previousDonorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],
  standbyDonorIds: [
    {
      donor: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor' },
      joinedAt: { type: Date, default: Date.now }
    }
  ],
  previousDonorLastDonationDate: { type: Date, default: null },
  previousDonorDonatedPreviously: { type: Boolean, default: false },
  acceptedDonorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', default: null },
  expiresAt: { type: Date, required: true },
  timeoutNotified: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
const Donor = mongoose.models.Donor || mongoose.model('Donor', donorSchema);
const BloodRequest = mongoose.models.BloodRequest || mongoose.model('BloodRequest', bloodRequestSchema);

// ==================== NODEMAILER TRANSPORTER & PRIMARY-INBOX HELPER ====================

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendPulseLinkMail({ to, subject, html, text, replyTo }) {
  const plainText =
    text ||
    html
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  return transporter.sendMail({
    from: `"PulseLink" <${process.env.EMAIL_USER}>`,
    to,
    replyTo: replyTo || process.env.EMAIL_USER,
    subject,
    text: plainText,
    html,
    headers: {
      'X-Entity-Ref-ID': `pulselink-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }
  });
}

// ==================== PULSELINK BRANDED EMAIL & PAGE WRAPPER ====================

function buildPulseLinkEmail({ kicker, title, subtitle, badgeText, badgeBg = '#fef2f2', badgeColor = '#e56254', bodyHtml, ctaText, ctaUrl, formAction, hiddenFields }) {
  return `
    <div style="margin:0; padding:28px 16px; background-color:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0f172a;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 8px 24px rgba(15, 23, 42, 0.06);">
        <tr>
          <td style="padding:22px 28px; border-bottom:1px solid #f1f5f9; background:#ffffff;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="font-size:20px; font-weight:800; letter-spacing:-0.4px; color:#0f172a;">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#e56254; margin-right:8px; vertical-align:middle;"></span>
                  pulse<span style="color:#e56254;">link</span>
                </td>
                <td align="right">
                  ${badgeText ? `<span style="display:inline-block; padding:5px 12px; border-radius:999px; font-size:12px; font-weight:700; background:${badgeBg}; color:${badgeColor};">${badgeText}</span>` : ''}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 28px 10px;">
            <div style="font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; color:#e56254; margin-bottom:8px;">
              ${kicker}
            </div>
            <h1 style="margin:0 0 8px; font-size:24px; line-height:1.25; font-weight:800; color:#0f172a;">
              ${title}
            </h1>
            <p style="margin:0; font-size:15px; line-height:1.6; color:#475569;">
              ${subtitle}
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 28px 24px;">
            ${bodyHtml}
            ${formAction ? `
              <form method="POST" action="${formAction}" style="text-align:center; margin-top:26px;">
                ${Object.entries(hiddenFields || {}).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}" />`).join('')}
                <button type="submit" style="display:inline-block; padding:14px 28px; background-color:#e56254; color:#ffffff; border:none; border-radius:10px; font-weight:700; font-size:15px; cursor:pointer; box-shadow:0 4px 12px rgba(229, 98, 84, 0.3);">
                  ${ctaText}
                </button>
              </form>
            ` : ctaText && ctaUrl ? `
              <div style="text-align:center; margin-top:26px;">
                <a href="${ctaUrl}" style="display:inline-block; padding:14px 28px; background-color:#e56254; color:#ffffff; text-decoration:none; border-radius:10px; font-weight:700; font-size:15px; box-shadow:0 4px 12px rgba(229, 98, 84, 0.3);">
                  ${ctaText}
                </a>
              </div>
            ` : ''}
          </td>
        </tr>
        <tr>
          <td style="padding:18px 28px; background:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; color:#64748b;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td>Built for the moments that matter.</td>
                <td align="right">© 2026 PulseLink</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;
}

// ==================== 90-DAY AUTO-REACTIVATION & EMAIL WORKER ====================

async function reactivateEligibleDonors() {
  try {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    const readyDonors = await Donor.find({
      isDeleted: { $ne: true },
      lastDonationDate: { $ne: null, $lte: ninetyDaysAgo },
      $or: [
        { available: false },
        { medicalCertificate: { $ne: '' } }
      ]
    });

    for (const donor of readyDonors) {
      const alreadyNotified =
        donor.reactivationNotifiedForDate &&
        donor.lastDonationDate &&
        new Date(donor.reactivationNotifiedForDate).getTime() === new Date(donor.lastDonationDate).getTime();

      donor.available = true;
      donor.medicalCertificate = '';
      donor.medicalCertificateName = '';
      if (!alreadyNotified) {
        donor.reactivationNotifiedForDate = donor.lastDonationDate;
      }
      await donor.save();

      if (!alreadyNotified && donor.email) {
        const html = buildPulseLinkEmail({
          kicker: 'DONOR STATUS: ACTIVE AGAIN',
          title: `Welcome back, ${donor.name}! You are active again`,
          subtitle: `Your 90-day post-donation recovery period is now complete. Your <strong>${donor.blood}</strong> donor profile on PulseLink is automatically <strong>Active</strong> again—no re-registration needed.`,
          badgeText: 'Active Donor',
          badgeBg: '#dcfce7',
          badgeColor: '#15803d',
          bodyHtml: `
            <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:16px 20px; font-size:14px; color:#166534; line-height:1.6;">
              <strong>Your Active Profile Summary:</strong><br/>
- Blood Group: <strong>${donor.blood}</strong><br/>
- Location: <strong>${donor.area}, ${donor.city}, ${donor.state}</strong><br/>
- Status: <strong>Available for Emergency Requests</strong>
            </div>
          `
        });

        sendPulseLinkMail({
          to: donor.email,
          subject: `You are active again on PulseLink (${donor.blood} Donor)`,
          text: `Hello ${donor.name}, your 90-day recovery window is complete and your ${donor.blood} donor profile on PulseLink is Active again. No re-registration is needed.`,
          html
        }).catch(err => console.error('90-day reactivation email failed:', err.message));
      }
    }
  } catch (err) {
    console.error('90-day reactivation worker error:', err.message);
  }
}

// ==================== HELPER: CONFIRMATION CARDS & FIFO REOPEN ====================

function buildConfirmationCards(bloodRequest, donor, isPromotedBackup = false) {
  const requesterHtml = buildPulseLinkEmail({
    kicker: isPromotedBackup ? 'STANDBY DONOR PROMOTED TO #1' : 'DONOR CONFIRMED',
    title: `${donor.name} confirmed your blood request`,
    subtitle: isPromotedBackup
      ? `Your previous donor was unavailable, so <strong>${donor.name}</strong> (next in priority standby queue) has been automatically assigned for <strong>${bloodRequest.patientName}</strong> at <strong>${bloodRequest.hospital}</strong>.`
      : `A verified donor has confirmed availability for <strong>${bloodRequest.patientName}</strong> at <strong>${bloodRequest.hospital}</strong>. Reach out directly using the details below.`,
    badgeText: 'Confirmed Match',
    badgeBg: '#dcfce7',
    badgeColor: '#15803d',
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px 20px; font-size:14px;">
        <tr><td style="padding:8px 0; color:#64748b; width:38%;">Donor Name</td><td style="padding:8px 0; font-weight:700; color:#0f172a;">${donor.name}</td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Blood Group</td><td style="padding:8px 0; border-top:1px solid #e2e8f0;"><span style="display:inline-block; padding:2px 10px; border-radius:999px; background:#fef2f2; color:#e56254; font-weight:800;">${donor.blood}</span></td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Age / Gender / Weight</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;">${donor.age} yrs &bull; ${donor.gender} &bull; ${donor.weight} kg</td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Direct Phone</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;"><a href="tel:${donor.phone}" style="color:#15803d; text-decoration:none;">${donor.phone}</a></td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Email Address</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;"><a href="mailto:${donor.email}" style="color:#334155; text-decoration:none;">${donor.email}</a></td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Donor Location</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;">${donor.area}, ${donor.city}, ${donor.state} - ${donor.pincode}</td></tr>
      </table>
    `,
    ctaText: `Call ${donor.name} (${donor.phone})`,
    ctaUrl: `tel:${donor.phone}`
  });

  const donorHtml = buildPulseLinkEmail({
    kicker: isPromotedBackup ? 'STANDBY ACTIVATED — YOU ARE NOW #1' : 'DONATION CONFIRMED',
    title: isPromotedBackup ? `You are now the Primary Donor, ${donor.name}!` : `Thank you, ${donor.name}!`,
    subtitle: isPromotedBackup
      ? `The previous donor could not make it, so the request reopened and you have been promoted from Standby #1 to Primary Donor for <strong>${bloodRequest.patientName}</strong>. Please contact the attendant immediately.`
      : `You have confirmed your donation for <strong>${bloodRequest.patientName}</strong>. Here are the complete hospital and attendant contact details you need.`,
    badgeText: `${bloodRequest.blood} Confirmed`,
    badgeBg: '#dcfce7',
    badgeColor: '#15803d',
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px 20px; font-size:14px;">
        <tr><td style="padding:8px 0; color:#64748b; width:38%;">Patient Name</td><td style="padding:8px 0; font-weight:700; color:#0f172a;">${bloodRequest.patientName}</td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Blood Group</td><td style="padding:8px 0; border-top:1px solid #e2e8f0;"><span style="display:inline-block; padding:2px 10px; border-radius:999px; background:#fef2f2; color:#e56254; font-weight:800;">${bloodRequest.blood}</span></td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Hospital / Clinic</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;">${bloodRequest.hospital}</td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Full Address</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;">${bloodRequest.area}, ${bloodRequest.city}, ${bloodRequest.state} - ${bloodRequest.pincode}</td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Attendant Phone</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;"><a href="tel:${bloodRequest.contactPhone}" style="color:#15803d; text-decoration:none;">${bloodRequest.contactPhone}</a></td></tr>
        <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Attendant Email</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;"><a href="mailto:${bloodRequest.contactEmail}" style="color:#334155; text-decoration:none;">${bloodRequest.contactEmail}</a></td></tr>
      </table>
    `,
    ctaText: `Call Attendant (${bloodRequest.contactPhone})`,
    ctaUrl: `tel:${bloodRequest.contactPhone}`
  });

  return { requesterHtml, donorHtml };
}

async function reopenRequestWithStandbyPromotion(bloodRequest) {
  let previousDonor = null;
  const prevId = bloodRequest.acceptedDonorId;

  if (prevId) {
    previousDonor = await Donor.findByIdAndUpdate(
      prevId,
      {
        available: true,
        lastDonationDate: bloodRequest.previousDonorLastDonationDate || null,
        donatedPreviously: Boolean(bloodRequest.previousDonorDonatedPreviously)
      },
      { returnDocument: 'after' }
    );
  }

  if (previousDonor?.email) {
    const droppedHtml = buildPulseLinkEmail({
      kicker: 'DONATION ASSIGNMENT UPDATE',
      title: `Blood request for ${bloodRequest.patientName} has been reopened`,
      subtitle: `Hello <strong>${previousDonor.name}</strong>, the attendant reported a delay or availability issue and reopened the <strong>${bloodRequest.blood}</strong> blood request so the next priority donor can step in.`,
      badgeText: 'Request Reopened',
      badgeBg: '#fef3c7',
      badgeColor: '#b45309',
      bodyHtml: `
        <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:16px 20px; font-size:14px; color:#92400e; line-height:1.6;">
          Your donor profile has been marked <strong>Available</strong> again.<br/>
          If you need any clarification regarding <strong>${bloodRequest.patientName}</strong> at <strong>${bloodRequest.hospital}</strong>, you can reach the attendant at <strong>${bloodRequest.contactPhone}</strong>.
        </div>
      `,
      ctaText: `Call Attendant (${bloodRequest.contactPhone})`,
      ctaUrl: `tel:${bloodRequest.contactPhone}`
    });

    sendPulseLinkMail({
      to: previousDonor.email,
      subject: `Update: Blood request for ${bloodRequest.patientName} (${bloodRequest.blood}) was reopened`,
      text: `Hello ${previousDonor.name}, the blood request for ${bloodRequest.patientName} (${bloodRequest.blood}) at ${bloodRequest.hospital} was reopened by the attendant (${bloodRequest.contactPhone}). Your profile is marked Available again.`,
      html: droppedHtml
    }).catch(err => console.error('Previous donor drop email failed:', err.message));
  }

  const sortedStandby = [...(bloodRequest.standbyDonorIds || [])].sort(
    (a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
  );

  let promotedDonor = null;
  const remainingStandby = [];

  for (const entry of sortedStandby) {
    if (!promotedDonor) {
      const candidate = await Donor.findOne({
        _id: entry.donor,
        available: true,
        verified: true,
        isDeleted: { $ne: true }
      });
      if (candidate) {
        promotedDonor = candidate;
        continue;
      }
    }
    remainingStandby.push(entry);
  }

  const now = new Date();
  const baseSet = {
    isDeleted: false,
    deletedAt: null,
    timeoutNotified: false,
    standbyDonorIds: remainingStandby
  };

  if (promotedDonor) {
    const prevSnapshotDate = promotedDonor.lastDonationDate;
    const prevSnapshotBool = Boolean(promotedDonor.donatedPreviously);

    promotedDonor.available = false;
    promotedDonor.donatedPreviously = true;
    promotedDonor.lastDonationDate = new Date();
    await promotedDonor.save();

    const updateOps = {
      $set: {
        ...baseSet,
        acceptedDonorId: promotedDonor._id,
        status: 'matched',
        previousDonorLastDonationDate: prevSnapshotDate,
        previousDonorDonatedPreviously: prevSnapshotBool
      }
    };
    if (prevId) {
      updateOps.$addToSet = { previousDonorIds: prevId };
    }

    const updatedRequest = await BloodRequest.findByIdAndUpdate(
      bloodRequest._id,
      updateOps,
      { returnDocument: 'after' }
    );

    const { requesterHtml, donorHtml } = buildConfirmationCards(updatedRequest, promotedDonor, true);

    await Promise.allSettled([
      sendPulseLinkMail({
        to: updatedRequest.contactEmail,
        replyTo: promotedDonor.email,
        subject: `Standby Donor Promoted: ${promotedDonor.name} (${promotedDonor.blood}) is now your #1 donor`,
        text: `Your previous donor was unavailable. Standby donor ${promotedDonor.name} (${promotedDonor.blood}) has been promoted to Primary Donor for ${updatedRequest.patientName} at ${updatedRequest.hospital}. Phone: ${promotedDonor.phone}.`,
        html: requesterHtml
      }),
      sendPulseLinkMail({
        to: promotedDonor.email,
        replyTo: updatedRequest.contactEmail,
        subject: `Priority Promotion: You are now #1 Donor for ${updatedRequest.patientName} at ${updatedRequest.hospital}`,
        text: `Hello ${promotedDonor.name}, the first donor was unavailable so you have been promoted from Standby #1 to Primary Donor for ${updatedRequest.patientName} at ${updatedRequest.hospital}. Attendant Phone: ${updatedRequest.contactPhone}.`,
        html: donorHtml
      })
    ]);

    return {
      request: updatedRequest,
      promotedDonor,
      message: `Request reopened and Standby #1 donor (${promotedDonor.name}) was automatically promoted to Primary Donor!`
    };
  }

  const updateOps = {
    $set: {
      ...baseSet,
      acceptedDonorId: null,
      previousDonorLastDonationDate: null,
      previousDonorDonatedPreviously: false,
      status: 'active',
      createdAt: now,
      expiresAt: new Date(now.getTime() + REQUEST_TTL_MINUTES * 60 * 1000)
    }
  };
  if (prevId) {
    updateOps.$addToSet = { previousDonorIds: prevId };
  }

  const updatedRequest = await BloodRequest.findByIdAndUpdate(
    bloodRequest._id,
    updateOps,
    { returnDocument: 'after' }
  );

  return {
    request: updatedRequest,
    promotedDonor: null,
    message: 'Emergency request reopened. Previous donor has been excluded from re-alerting.'
  };
}

// ==================== BACKGROUND WORKERS ====================

async function expireStaleRequests() {
  try {
    const now = new Date();
    const fifteenMinsAgo = new Date(now.getTime() - REQUEST_TTL_MINUTES * 60 * 1000);

    const newlyExpired = await BloodRequest.find({
      status: 'active',
      acceptedDonorId: null,
      expiresAt: { $lte: now }
    });

    for (const reqDoc of newlyExpired) {
      reqDoc.status = 'expired';
      reqDoc.timeoutNotified = true;
      await reqDoc.save();

      const timeoutHtml = buildPulseLinkEmail({
        kicker: 'REQUEST STATUS UPDATE',
        title: `No ${reqDoc.blood} donor found within 15 minutes`,
        subtitle: `Hello, no verified donor confirmed availability for <strong>${reqDoc.patientName}</strong> within 15 minutes of submitting your request, so the broadcast has closed automatically.`,
        badgeText: 'No Donor Found',
        badgeBg: '#fef3c7',
        badgeColor: '#b45309',
        bodyHtml: `
          <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:16px 20px; font-size:14px; color:#92400e; line-height:1.6;">
            <strong>Next steps:</strong><br/>
- Contact the nearest hospital blood bank directly.<br/>
- If you still need blood, open PulseLink and enter your attendant phone number (<strong>${reqDoc.contactPhone}</strong>) in the tracker to reopen your request with all saved details.
          </div>
        `
      });

      sendPulseLinkMail({
        to: reqDoc.contactEmail,
        subject: `Update on your ${reqDoc.blood} blood request for ${reqDoc.patientName}`,
        text: `No ${reqDoc.blood} donor confirmed for ${reqDoc.patientName} within 15 minutes. You can reopen your request on PulseLink using phone number ${reqDoc.contactPhone}.`,
        html: timeoutHtml
      }).catch(err => console.error('Timeout email failed:', err.message));
    }

    await BloodRequest.updateMany(
      {
        acceptedDonorId: null,
        status: { $ne: 'expired' },
        createdAt: { $lte: fifteenMinsAgo }
      },
      {
        $set: { status: 'expired', timeoutNotified: true }
      }
    );
  } catch (err) {
    console.error('Expiry worker error:', err.message);
  }
}

setInterval(() => {
  expireStaleRequests();
  reactivateEligibleDonors();
}, 30 * 1000);

// ==================== OTP VERIFICATION ROUTE ====================

app.post('/api/otp/send', async (req, res) => {
  try {
    const { email, purpose } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore.set(email.toLowerCase().trim(), {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    const html = buildPulseLinkEmail({
      kicker: 'IDENTITY VERIFICATION',
      title: 'Verify your email address',
      subtitle: `Use the 6-digit verification code below to complete your <strong>${purpose || 'PulseLink'}</strong>.`,
      badgeText: 'Expires in 10 mins',
      bodyHtml: `
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px; text-align:center;">
          <span style="font-size:32px; font-weight:800; letter-spacing:10px; color:#0f172a;">${otp}</span>
        </div>
      `
    });

    await sendPulseLinkMail({
      to: email,
      subject: `${otp} is your PulseLink verification code`,
      text: `Your PulseLink verification code is ${otp}. It expires in 10 minutes.`,
      html
    });

    return res.status(200).json({ message: 'OTP sent successfully' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to send OTP email: ' + err.message });
  }
});

// ==================== ADMIN & DONOR ROUTES ====================

app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const count = await Admin.countDocuments();
    if (count === 0 && username === 'admin' && password === 'admin123') {
      await Admin.create({ username: 'admin', password: 'admin123' });
    }
    const admin = await Admin.findOne({ username, password });
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET || 'pulselink_secret', { expiresIn: '1d' });
    return res.json({ token, username: admin.username });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    await expireStaleRequests();
    await reactivateEligibleDonors();
    const [totalDonors, verifiedDonors, totalRequests, matchedRequests] = await Promise.all([
      Donor.countDocuments({}),
      Donor.countDocuments({ verified: true, isDeleted: { $ne: true } }),
      BloodRequest.countDocuments({}),
      BloodRequest.countDocuments({ $or: [{ status: 'matched' }, { acceptedDonorId: { $ne: null } }] })
    ]);

    return res.json({
      totalDonors,
      verifiedDonors,
      totalRequests,
      matchedRequests
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/donors', async (req, res) => {
  try {
    await reactivateEligibleDonors();

    const filter = req.query.includeDeleted === 'true' ? {} : { isDeleted: { $ne: true } };
    const donors = await Donor.find(filter).sort({ lastActive: -1 });
    return res.json(donors);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/donors/status/:query', async (req, res) => {
  try {
    await reactivateEligibleDonors();

    const q = req.params.query.trim();
    const donor = await Donor.findOne({
      isDeleted: { $ne: true },
      $or: [{ phone: q }, { email: { $regex: new RegExp(`^${q}$`, 'i') } }]
    });
    if (!donor) return res.status(404).json({ message: 'No donor found with this phone or email.' });
    return res.json(donor);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.post('/api/donors', async (req, res) => {
  try {
    const {
      email,
      otp,
      phone,
      weight,
      donatedPreviously,
      lastDonationDate,
      medicalCertificate,
      healthDeclared
    } = req.body;

    const record = otpStore.get((email || '').toLowerCase().trim());
    if (!record || record.otp !== String(otp || '').trim() || Date.now() > record.expiresAt) {
      return res.status(400).json({ message: 'Invalid or expired OTP code.' });
    }

    if (Number(weight) < 50) {
      return res.status(400).json({ message: 'Minimum donor weight is 50 kg.' });
    }

    if (!healthDeclared) {
      return res.status(400).json({ message: 'Please confirm the basic health eligibility declaration.' });
    }

    let daysSince = 999;
    if (donatedPreviously) {
      if (!lastDonationDate) {
        return res.status(400).json({ message: 'Please select your last donation date.' });
      }
      daysSince = Math.floor((Date.now() - new Date(lastDonationDate).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince < 90 && !medicalCertificate) {
        return res.status(400).json({
          message: `You donated ${daysSince} days ago (under 90 days). A medical fitness certificate is required.`
        });
      }
    }

    otpStore.delete(email.toLowerCase().trim());

    const existing = await Donor.findOne({ phone });
    if (existing) {
      if (existing.isDeleted) {
        const restored = await Donor.findByIdAndUpdate(
          existing._id,
          {
            ...req.body,
            lastDonationDate: donatedPreviously && lastDonationDate ? new Date(lastDonationDate) : null,
            verified: false,
            available: daysSince >= 90,
            isDeleted: false,
            deletedAt: null,
            lastActive: new Date()
          },
          { returnDocument: 'after' }
        );
        return res.status(201).json({
          message: 'Donor re-registered successfully. Pending admin verification.',
          donor: restored
        });
      }
      return res.status(400).json({
        message: 'This phone number is already registered on PulseLink. Your profile automatically reactivates after 90 days.'
      });
    }

    const donor = new Donor({
      ...req.body,
      lastDonationDate: donatedPreviously && lastDonationDate ? new Date(lastDonationDate) : null,
      available: daysSince >= 90,
      verified: false
    });
    await donor.save();

    return res.status(201).json({
      message:
        daysSince < 90
          ? `Registered! Since you donated ${daysSince} days ago, your profile will automatically become Active in ${90 - daysSince} days and you will receive an email.`
          : 'Donor registered successfully. Pending admin verification.',
      donor
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.patch('/api/donors/:id/verify', async (req, res) => {
  try {
    const existing = await Donor.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Donor not found' });
    const nextVerified = typeof req.body?.verified === 'boolean' ? req.body.verified : !existing.verified;
    const donor = await Donor.findByIdAndUpdate(req.params.id, { verified: nextVerified }, { returnDocument: 'after' });
    return res.json(donor);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/donors/:id/availability', async (req, res) => {
  try {
    const existing = await Donor.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Donor not found' });
    const nextAvailable = typeof req.body?.available === 'boolean' ? req.body.available : !existing.available;
    const donor = await Donor.findByIdAndUpdate(req.params.id, { available: nextAvailable }, { returnDocument: 'after' });
    return res.json(donor);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/donors/:id/restore', async (req, res) => {
  try {
    const donor = await Donor.findByIdAndUpdate(
      req.params.id,
      { isDeleted: false, deletedAt: null },
      { returnDocument: 'after' }
    );
    if (!donor) return res.status(404).json({ error: 'Donor not found' });
    return res.json(donor);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/donors/:id', async (req, res) => {
  try {
    const donor = await Donor.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true });
    if (!donor) return res.status(404).json({ error: 'Donor not found' });
    return res.json(donor);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/donors/:id', async (req, res) => {
  try {
    await Donor.findByIdAndUpdate(req.params.id, {
      isDeleted: true,
      available: false,
      deletedAt: new Date()
    });
    return res.json({ message: 'Donor archived (soft deleted)' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==================== BLOOD REQUEST, PHONE LOOKUP & REOPEN ROUTES ====================

app.post(['/api/requests', '/api/alerts'], async (req, res) => {
  try {
    const { contactEmail, otp, patientName, blood, hospital, state, city, area, pincode, contactPhone } = req.body;
    const cleanEmail = (contactEmail || '').toLowerCase().trim();
    const record = otpStore.get(cleanEmail);

    if (!record || record.otp !== String(otp || '').trim() || Date.now() > record.expiresAt) {
      return res.status(400).json({ error: 'Invalid or expired OTP code. Please request a new OTP.' });
    }

    otpStore.delete(cleanEmail);

    // Check if at least 1 verified & available donor matches blood group + state
    const matchingDonorsCount = await Donor.countDocuments({
      blood,
      state: { $regex: new RegExp(`^${String(state || '').trim()}$`, 'i') },
      available: true,
      verified: true,
      isDeleted: { $ne: true }
    });

    // If 0 donors match: DO NOT create an emergency in DB; tell frontend to display Home empty state
    if (matchingDonorsCount === 0) {
      return res.status(200).json({
        noDonors: true,
        message: 'No matching donors available right now.'
      });
    }

    const cleanPhone = String(contactPhone || '').replace(/\D/g, '');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + REQUEST_TTL_MINUTES * 60 * 1000);

    const newRequest = new BloodRequest({
      patientName,
      blood,
      hospital,
      state,
      city,
      area,
      pincode,
      contactPhone: cleanPhone,
      contactEmail,
      status: 'active',
      createdAt: now,
      expiresAt
    });
    await newRequest.save();

    return res.status(201).json({
      message: 'Blood request created successfully',
      request: newRequest
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/requests/track-phone/:phone', async (req, res) => {
  try {
    await expireStaleRequests();

    const cleanPhone = req.params.phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit attendant phone number.' });
    }

    const request = await BloodRequest.findOne({ contactPhone: cleanPhone, isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .populate('acceptedDonorId', 'name phone email blood area city state age gender weight')
      .populate('standbyDonorIds.donor', 'name phone email blood area city')
      .populate('alertedDonorIds', 'name blood area city');

    if (!request) {
      return res.status(404).json({ error: 'No emergency request found for this phone number.' });
    }

    return res.json(request);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/requests/:id/reopen-by-phone', async (req, res) => {
  try {
    const cleanPhone = String(req.body?.contactPhone || '').replace(/\D/g, '');
    const bloodRequest = await BloodRequest.findById(req.params.id);

    if (!bloodRequest) {
      return res.status(404).json({ error: 'Emergency request not found.' });
    }

    if (bloodRequest.contactPhone !== cleanPhone) {
      return res.status(403).json({ error: 'Phone number does not match the attendant phone on this request.' });
    }

    const result = await reopenRequestWithStandbyPromotion(bloodRequest);
    return res.json({
      message: result.message,
      request: result.request,
      promotedDonor: result.promotedDonor
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/requests/:id/reopen', async (req, res) => {
  try {
    const existing = await BloodRequest.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Request not found' });

    const result = await reopenRequestWithStandbyPromotion(existing);
    return res.json(result.request);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/requests/alert', async (req, res) => {
  try {
    const { requestId, donorId, donorIds } = req.body;

    const bloodRequest = await BloodRequest.findById(requestId);
    if (!bloodRequest) return res.status(404).json({ error: 'Blood request not found' });

    if (bloodRequest.status === 'matched' && bloodRequest.acceptedDonorId) {
      return res.status(400).json({ error: 'This emergency already has a confirmed donor.' });
    }

    if (bloodRequest.status === 'expired' || new Date() > new Date(bloodRequest.expiresAt)) {
      bloodRequest.status = 'expired';
      await bloodRequest.save();
      return res.status(400).json({ error: 'This emergency request expired after 15 minutes. Reopen it with your phone number to alert donors again.' });
    }

    const excludedIds = new Set((bloodRequest.previousDonorIds || []).map(id => String(id)));
    let targetDonors = [];

    if (donorId) {
      if (excludedIds.has(String(donorId))) {
        return res.status(400).json({ error: 'This donor is marked as Previous Donor on this request and cannot be re-alerted.' });
      }
      const singleDonor = await Donor.findOne({ _id: donorId, isDeleted: { $ne: true } });
      if (singleDonor) targetDonors.push(singleDonor);
    } else if (Array.isArray(donorIds) && donorIds.length > 0) {
      const safeIds = donorIds.filter(id => !excludedIds.has(String(id)));
      targetDonors = await Donor.find({ _id: { $in: safeIds }, available: true, verified: true, isDeleted: { $ne: true } });
    } else {
      const candidates = await Donor.find({
        blood: bloodRequest.blood,
        state: { $regex: new RegExp(`^${bloodRequest.state.trim()}$`, 'i') },
        available: true,
        verified: true,
        isDeleted: { $ne: true }
      });
      targetDonors = candidates.filter(d => !excludedIds.has(String(d._id)));
    }

    if (targetDonors.length === 0) {
      return res.status(404).json({ error: 'No verified eligible donors found to alert' });
    }

    const incomingHost = req.get('host') || `localhost:${process.env.PORT || 5000}`;
    const resolvedHost =
      incomingHost.startsWith('localhost') || incomingHost.startsWith('127.0.0.1')
        ? incomingHost.replace(/^(localhost|127\.0\.0\.1)/, getLocalNetworkIP())
        : incomingHost;
    const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${resolvedHost}`;

    const emailPromises = targetDonors.map((donor) => {
      const acceptLink = `${baseUrl}/api/requests/accept?requestId=${bloodRequest._id}&donorId=${donor._id}`;
      const html = buildPulseLinkEmail({
        kicker: 'BLOOD DONATION REQUEST',
        title: `${bloodRequest.blood} Blood Needed at ${bloodRequest.hospital}`,
        subtitle: `Hello <strong>${donor.name}</strong>, a patient near you needs <strong>${bloodRequest.blood}</strong> blood. Please review the details below and confirm if you can donate.`,
        badgeText: `${bloodRequest.blood} Request`,
        bodyHtml: `
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px 20px; font-size:14px;">
            <tr><td style="padding:8px 0; color:#64748b; width:38%;">Patient Name</td><td style="padding:8px 0; font-weight:700; color:#0f172a;">${bloodRequest.patientName}</td></tr>
            <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Blood Group</td><td style="padding:8px 0; border-top:1px solid #e2e8f0;"><span style="display:inline-block; padding:2px 10px; border-radius:999px; background:#fef2f2; color:#e56254; font-weight:800;">${bloodRequest.blood}</span></td></tr>
            <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Hospital / Clinic</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;">${bloodRequest.hospital}</td></tr>
            <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Location</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;">${bloodRequest.area}, ${bloodRequest.city}, ${bloodRequest.state} - ${bloodRequest.pincode}</td></tr>
            <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Attendant Phone</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;"><a href="tel:${bloodRequest.contactPhone}" style="color:#e56254; text-decoration:none;">${bloodRequest.contactPhone}</a></td></tr>
            <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Attendant Email</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;"><a href="mailto:${bloodRequest.contactEmail}" style="color:#334155; text-decoration:none;">${bloodRequest.contactEmail}</a></td></tr>
          </table>
        `,
        ctaText: 'Review & Confirm Donation',
        ctaUrl: acceptLink
      });

      const plainText = `Hello ${donor.name}, ${bloodRequest.blood} blood is needed for ${bloodRequest.patientName} at ${bloodRequest.hospital} (${bloodRequest.area}, ${bloodRequest.city}, ${bloodRequest.state} - ${bloodRequest.pincode}). Attendant phone: ${bloodRequest.contactPhone}. Confirm here: ${acceptLink}`;

      return sendPulseLinkMail({
        to: donor.email,
        replyTo: bloodRequest.contactEmail,
        subject: `Blood donation request: ${bloodRequest.blood} needed at ${bloodRequest.hospital}`,
        text: plainText,
        html
      });
    });

    await Promise.all(emailPromises);

    const newIds = targetDonors.map(d => d._id);
    await BloodRequest.findByIdAndUpdate(requestId, {
      $addToSet: { alertedDonorIds: { $each: newIds } }
    });

    return res.status(200).json({
      message: donorId
        ? `Alert sent to ${targetDonors[0].name}`
        : `Alerts sent to all ${targetDonors.length} matching donors`
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to send alerts: ' + err.message });
  }
});

// STEP 1 (GET): Preview Page
app.get('/api/requests/accept', async (req, res) => {
  try {
    const { requestId, donorId } = req.query;
    if (!requestId || !donorId) {
      return res.status(400).send('<h3>Missing request or donor ID in link.</h3>');
    }

    const bloodRequest = await BloodRequest.findById(requestId);
    const donor = await Donor.findById(donorId);

    if (!bloodRequest || !donor) {
      return res.status(404).send('<h3>Invalid or expired request link.</h3>');
    }

    if (bloodRequest.acceptedDonorId && String(bloodRequest.acceptedDonorId) === String(donor._id)) {
      const { donorHtml } = buildConfirmationCards(bloodRequest, donor);
      return res.send(donorHtml);
    }

    const standbyIndex = (bloodRequest.standbyDonorIds || []).findIndex(
      (entry) => String(entry.donor) === String(donor._id)
    );

    if (standbyIndex !== -1) {
      return res.send(
        buildPulseLinkEmail({
          kicker: `STANDBY PRIORITY #${standbyIndex + 1}`,
          title: `You are #${standbyIndex + 1} in the Standby Queue, ${donor.name}`,
          subtitle: `Another donor confirmed first for <strong>${bloodRequest.patientName}</strong>. Please stay available and ready—if the 1st donor cannot reach the hospital and the request reopens, you will automatically move up in priority.`,
          badgeText: `Standby #${standbyIndex + 1}`,
          badgeBg: '#fef3c7',
          badgeColor: '#b45309',
          bodyHtml: ''
        })
      );
    }

    if (!bloodRequest.acceptedDonorId && (bloodRequest.status === 'expired' || new Date() > new Date(bloodRequest.expiresAt))) {
      return res.send(
        buildPulseLinkEmail({
          kicker: 'REQUEST EXPIRED',
          title: 'This request window has closed',
          subtitle: `Thank you for responding, <strong>${donor.name}</strong>. No donor accepted within 15 minutes of submission, so this request has closed.`,
          badgeText: 'Expired',
          badgeBg: '#fef3c7',
          badgeColor: '#b45309',
          bodyHtml: ''
        })
      );
    }

    const hasPrimaryDonor = Boolean(bloodRequest.acceptedDonorId);
    const nextStandbyRank = (bloodRequest.standbyDonorIds || []).length + 1;

    const standbyWarningBanner = hasPrimaryDonor
      ? `
        <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:14px 18px; margin-bottom:16px; font-size:14px; color:#92400e; line-height:1.55;">
          <strong>Notice:</strong> Someone has already applied first for this request. Please click below to register as <strong>Standby Priority #${nextStandbyRank}</strong> and stay ready in case the emergency reopens if the 1st donor does not reach out.
        </div>
      `
      : '';

    const confirmPageHtml = buildPulseLinkEmail({
      kicker: hasPrimaryDonor ? `STANDBY BACKUP (PRIORITY #${nextStandbyRank})` : 'CONFIRM DONATION',
      title: hasPrimaryDonor
        ? `Join Standby Queue (#${nextStandbyRank}) for ${bloodRequest.blood}`
        : `Ready to donate ${bloodRequest.blood} blood?`,
      subtitle: hasPrimaryDonor
        ? `Hello <strong>${donor.name}</strong>, review the details below and confirm if you can stay ready as Standby #${nextStandbyRank} for <strong>${bloodRequest.patientName}</strong>.`
        : `Hello <strong>${donor.name}</strong>, click the button below to confirm your donation for <strong>${bloodRequest.patientName}</strong>. Once confirmed, both you and the attendant will receive direct contact details.`,
      badgeText: hasPrimaryDonor ? `Standby #${nextStandbyRank}` : `${bloodRequest.blood} Request`,
      badgeBg: hasPrimaryDonor ? '#fef3c7' : '#fef2f2',
      badgeColor: hasPrimaryDonor ? '#b45309' : '#e56254',
      bodyHtml: `
        ${standbyWarningBanner}
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px 20px; font-size:14px;">
          <tr><td style="padding:8px 0; color:#64748b; width:38%;">Patient Name</td><td style="padding:8px 0; font-weight:700; color:#0f172a;">${bloodRequest.patientName}</td></tr>
          <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Hospital / Clinic</td><td style="padding:8px 0; font-weight:700; color:#0f172a; border-top:1px solid #e2e8f0;">${bloodRequest.hospital}</td></tr>
          <tr><td style="padding:8px 0; color:#64748b; border-top:1px solid #e2e8f0;">Location</td><td style="padding:8px 0; font-weight:600; color:#334155; border-top:1px solid #e2e8f0;">${bloodRequest.area}, ${bloodRequest.city}, ${bloodRequest.state} - ${bloodRequest.pincode}</td></tr>
        </table>
      `,
      ctaText: hasPrimaryDonor ? `Confirm Standby #${nextStandbyRank} (Stay Ready)` : 'Yes, Confirm & Share Contact Details',
      formAction: '/api/requests/accept',
      hiddenFields: { requestId: String(bloodRequest._id), donorId: String(donor._id) }
    });

    return res.send(confirmPageHtml);
  } catch (err) {
    console.error('Accept GET error:', err);
    return res.status(500).send(`<h3>Error loading request: ${err.message}</h3>`);
  }
});

// STEP 2 (POST): 1st Responder becomes Primary; 2nd/3rd Responders enter FIFO Standby Queue
app.post('/api/requests/accept', async (req, res) => {
  try {
    const { requestId, donorId } = req.body;
    if (!requestId || !donorId) {
      return res.status(400).send('<h3>Missing request or donor ID.</h3>');
    }

    const bloodRequest = await BloodRequest.findById(requestId);
    const donor = await Donor.findById(donorId);

    if (!bloodRequest || !donor) {
      return res.status(404).send('<h3>Invalid or expired request.</h3>');
    }

    if (bloodRequest.acceptedDonorId && String(bloodRequest.acceptedDonorId) === String(donor._id)) {
      const { donorHtml } = buildConfirmationCards(bloodRequest, donor);
      return res.send(donorHtml);
    }

    const claimedRequest = await BloodRequest.findOneAndUpdate(
      { _id: requestId, acceptedDonorId: null },
      {
        $set: {
          acceptedDonorId: donor._id,
          status: 'matched',
          previousDonorLastDonationDate: donor.lastDonationDate,
          previousDonorDonatedPreviously: Boolean(donor.donatedPreviously)
        }
      },
      { returnDocument: 'after' }
    );

    if (!claimedRequest) {
      const updatedWithStandby = await BloodRequest.findOneAndUpdate(
        { _id: requestId, 'standbyDonorIds.donor': { $ne: donor._id } },
        { $push: { standbyDonorIds: { donor: donor._id, joinedAt: new Date() } } },
        { returnDocument: 'after' }
      ) || await BloodRequest.findById(requestId);

      const rank = (updatedWithStandby?.standbyDonorIds || []).findIndex(
        (entry) => String(entry.donor) === String(donor._id)
      ) + 1;

      return res.send(
        buildPulseLinkEmail({
          kicker: `STANDBY PRIORITY #${rank || 1} CONFIRMED`,
          title: `You are #${rank || 1} in the Standby Queue, ${donor.name}`,
          subtitle: `Another donor confirmed first for <strong>${bloodRequest.patientName}</strong> at <strong>${bloodRequest.hospital}</strong>. Your availability is saved at <strong>Standby #${rank || 1}</strong>—if the 1st donor cannot make it and the emergency reopens, you will automatically move up to #1.`,
          badgeText: `Standby #${rank || 1}`,
          badgeBg: '#fef3c7',
          badgeColor: '#b45309',
          bodyHtml: ''
        })
      );
    }

    donor.available = false;
    donor.donatedPreviously = true;
    donor.lastDonationDate = new Date();
    await donor.save();

    const { requesterHtml, donorHtml } = buildConfirmationCards(claimedRequest, donor, false);

    await Promise.allSettled([
      sendPulseLinkMail({
        to: claimedRequest.contactEmail,
        replyTo: donor.email,
        subject: `${donor.name} (${donor.blood}) confirmed your blood request`,
        text: `Donor ${donor.name} (${donor.blood}) confirmed your request for ${claimedRequest.patientName} at ${claimedRequest.hospital}. Donor Phone: ${donor.phone}, Email: ${donor.email}.`,
        html: requesterHtml
      }),
      sendPulseLinkMail({
        to: donor.email,
        replyTo: claimedRequest.contactEmail,
        subject: `Donation details for ${claimedRequest.patientName} at ${claimedRequest.hospital}`,
        text: `Thank you ${donor.name}! Patient: ${claimedRequest.patientName} (${claimedRequest.blood}), Hospital: ${claimedRequest.hospital}, Address: ${claimedRequest.area}, ${claimedRequest.city}, ${claimedRequest.state} - ${claimedRequest.pincode}. Attendant Phone: ${claimedRequest.contactPhone}.`,
        html: donorHtml
      })
    ]);

    return res.send(donorHtml);
  } catch (err) {
    console.error('Accept POST error:', err);
    return res.status(500).send(`<h3>Error processing acceptance: ${err.message}. Please try again.</h3>`);
  }
});

app.delete('/api/requests/:id', async (req, res) => {
  try {
    await BloodRequest.findByIdAndUpdate(req.params.id, {
      isDeleted: true,
      deletedAt: new Date()
    });
    return res.json({ message: 'Request archived (soft deleted)' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get(['/api/requests', '/api/alerts'], async (req, res) => {
  try {
    await expireStaleRequests();

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const filter = req.query.includeExpired === 'true'
      ? {}
      : {
          isDeleted: { $ne: true },
          $or: [
            { status: 'active' },
            { status: 'matched', createdAt: { $gte: twentyFourHoursAgo } }
          ]
        };

    const requests = await BloodRequest.find(filter)
      .populate('acceptedDonorId', 'name phone email blood area city')
      .populate('standbyDonorIds.donor', 'name phone email blood area city')
      .populate('previousDonorIds', 'name phone blood area')
      .populate('alertedDonorIds', 'name phone blood area')
      .sort({ createdAt: -1 });

    return res.json(requests);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.use('/api', (req, res) => {
  return res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error(err);
  return res.status(500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalNetworkIP();
  console.log(`Server running on port ${PORT}`);
  console.log(`Open on Phone (same Wi-Fi/Hotspot): http://${localIP}:5173`);
});