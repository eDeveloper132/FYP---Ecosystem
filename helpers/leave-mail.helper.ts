import { LeaveUser } from '../models/leave/User.js';

export interface LeaveEmailMessage {
  subject: string;
  html: string;
}

export interface LeaveSubmittedEmailPayload {
  employeeName: string;
  employeeEmail: string;
  employeeDepartment?: string | null | undefined;
  leaveTypeName: string;
  startDate: Date | string;
  endDate: Date | string;
  totalDays: number;
  reason: string;
}

export interface LeaveApprovedEmailPayload {
  employeeName: string;
  employeeEmail: string;
  leaveTypeName: string;
  startDate: Date | string;
  endDate: Date | string;
  totalDays: number;
  approverName: string;
  approvedAt: Date | string;
}

export interface LeaveRejectedEmailPayload {
  employeeName: string;
  employeeEmail: string;
  leaveTypeName: string;
  startDate: Date | string;
  endDate: Date | string;
  totalDays: number;
  approverName: string;
  approvedAt: Date | string;
  rejectionReason: string;
}

export type LeaveMailTransport = (to: string, message: LeaveEmailMessage) => Promise<void> | void;

let customTransport: LeaveMailTransport | null = null;

export function setLeaveMailTransport(transport: LeaveMailTransport | null): void {
  customTransport = transport;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatLongDate(value: Date | string): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function formatShortMonthDay(value: Date | string, includeYear: boolean): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    ...(includeYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC'
  });
}

function formatDateTime(value: Date | string): string {
  const d = toDate(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC'
  });
}

/**
 * Port of resources/views/emails/leave-request-submitted.blade.php + App\Mail\LeaveRequestSubmitted
 */
export function renderLeaveRequestSubmittedEmail(data: LeaveSubmittedEmailPayload): LeaveEmailMessage {
  const year = new Date().getUTCFullYear();
  const company = escapeHtml(process.env.COMPANY_NAME || 'Your Company Name');
  const employeeName = escapeHtml(data.employeeName);
  const employeeEmail = escapeHtml(data.employeeEmail);
  const department = escapeHtml(data.employeeDepartment || 'N/A');
  const leaveType = escapeHtml(data.leaveTypeName);
  const startDate = escapeHtml(formatLongDate(data.startDate));
  const endDate = escapeHtml(formatLongDate(data.endDate));
  const reason = escapeHtml(data.reason);

  return {
    subject: `New Leave Request Submitted - ${data.employeeName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Leave Request</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background-color: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }
    .info-box { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #4F46E5; border-radius: 4px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .info-row:last-child { border-bottom: none; }
    .label { font-weight: bold; color: #6b7280; }
    .value { color: #111827; }
    .reason-box { background-color: #f3f4f6; padding: 15px; margin: 15px 0; border-radius: 4px; font-style: italic; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header"><h1>New Leave Request Submitted</h1></div>
  <div class="content">
    <p>Hello Admin,</p>
    <p>A new leave request has been submitted and requires your review.</p>
    <div class="info-box">
      <h3 style="margin-top: 0; color: #4F46E5;">Employee Details</h3>
      <div class="info-row"><span class="label">Name:</span><span class="value">${employeeName}</span></div>
      <div class="info-row"><span class="label">Email:</span><span class="value">${employeeEmail}</span></div>
      <div class="info-row"><span class="label">Department:</span><span class="value">${department}</span></div>
    </div>
    <div class="info-box">
      <h3 style="margin-top: 0; color: #4F46E5;">Leave Request Details</h3>
      <div class="info-row"><span class="label">Leave Type:</span><span class="value">${leaveType}</span></div>
      <div class="info-row"><span class="label">Start Date:</span><span class="value">${startDate}</span></div>
      <div class="info-row"><span class="label">End Date:</span><span class="value">${endDate}</span></div>
      <div class="info-row"><span class="label">Total Days:</span><span class="value">${data.totalDays} working day(s)</span></div>
      <div class="info-row"><span class="label">Status:</span><span class="value" style="color: #f59e0b; font-weight: bold;">PENDING APPROVAL</span></div>
    </div>
    <div class="reason-box"><strong>Reason:</strong><br>${reason}</div>
    <p style="text-align: center; margin-top: 30px;"><strong>Please review this request at your earliest convenience.</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from Employee Leave Management System.</p>
    <p>&copy; ${year} ${company}. All rights reserved.</p>
  </div>
</body>
</html>`
  };
}

/**
 * Port of resources/views/emails/leave-approved.blade.php + App\Mail\LeaveApproved
 */
export function renderLeaveApprovedEmail(data: LeaveApprovedEmailPayload): LeaveEmailMessage {
  const year = new Date().getUTCFullYear();
  const company = escapeHtml(process.env.COMPANY_NAME || 'Your Company Name');
  const employeeName = escapeHtml(data.employeeName);
  const approverName = escapeHtml(data.approverName);
  const leaveType = escapeHtml(data.leaveTypeName);
  const startLong = escapeHtml(formatLongDate(data.startDate));
  const endLong = escapeHtml(formatLongDate(data.endDate));
  const startShort = escapeHtml(formatShortMonthDay(data.startDate, false));
  const endShort = escapeHtml(formatShortMonthDay(data.endDate, true));
  const approvedOn = escapeHtml(formatDateTime(data.approvedAt));

  return {
    subject: `Leave Request Approved - ${data.leaveTypeName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Leave Request Approved</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #10b981; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background-color: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }
    .success-badge { background-color: #d1fae5; color: #065f46; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: bold; margin: 20px 0; }
    .info-box { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #10b981; border-radius: 4px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .info-row:last-child { border-bottom: none; }
    .label { font-weight: bold; color: #6b7280; }
    .value { color: #111827; }
    .highlight-box { background-color: #ecfdf5; border: 2px solid #10b981; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header"><h1>Leave Request Approved!</h1></div>
  <div class="content">
    <p>Dear ${employeeName},</p>
    <div style="text-align: center;"><span class="success-badge">APPROVED</span></div>
    <p>Great news! Your leave request has been approved by ${approverName}.</p>
    <div class="info-box">
      <h3 style="margin-top: 0; color: #10b981;">Approved Leave Details</h3>
      <div class="info-row"><span class="label">Leave Type:</span><span class="value">${leaveType}</span></div>
      <div class="info-row"><span class="label">Start Date:</span><span class="value">${startLong}</span></div>
      <div class="info-row"><span class="label">End Date:</span><span class="value">${endLong}</span></div>
      <div class="info-row"><span class="label">Total Days:</span><span class="value">${data.totalDays} working day(s)</span></div>
      <div class="info-row"><span class="label">Approved By:</span><span class="value">${approverName}</span></div>
      <div class="info-row"><span class="label">Approved On:</span><span class="value">${approvedOn}</span></div>
    </div>
    <div class="highlight-box">
      <p style="margin: 0; font-size: 16px;"><strong>Your leave is confirmed from<br>${startShort} to ${endShort}</strong></p>
    </div>
    <p style="margin-top: 20px;">Please ensure all your pending work is completed or delegated before your leave begins.</p>
    <p>Have a great time off!</p>
    <p>Best regards,<br><strong>HR Department</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from Employee Leave Management System.</p>
    <p>&copy; ${year} ${company}. All rights reserved.</p>
  </div>
</body>
</html>`
  };
}

/**
 * Port of resources/views/emails/leave-rejected.blade.php + App\Mail\LeaveRejected
 */
export function renderLeaveRejectedEmail(data: LeaveRejectedEmailPayload): LeaveEmailMessage {
  const year = new Date().getUTCFullYear();
  const company = escapeHtml(process.env.COMPANY_NAME || 'Your Company Name');
  const employeeName = escapeHtml(data.employeeName);
  const approverName = escapeHtml(data.approverName);
  const leaveType = escapeHtml(data.leaveTypeName);
  const startShort = escapeHtml(formatShortMonthDay(data.startDate, false));
  const endShort = escapeHtml(formatShortMonthDay(data.endDate, true));
  const processedOn = escapeHtml(formatDateTime(data.approvedAt));
  const reason = escapeHtml(data.rejectionReason);

  return {
    subject: `Leave Request Rejected - ${data.leaveTypeName}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Leave Request Rejected</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #ef4444; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background-color: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }
    .rejection-badge { background-color: #fee2e2; color: #991b1b; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: bold; margin: 20px 0; }
    .info-box { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #ef4444; border-radius: 4px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .info-row:last-child { border-bottom: none; }
    .label { font-weight: bold; color: #6b7280; }
    .value { color: #111827; }
    .reason-box { background-color: #fef2f2; border: 2px solid #ef4444; padding: 20px; margin: 20px 0; border-radius: 8px; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header"><h1>Leave Request Not Approved</h1></div>
  <div class="content">
    <p>Dear ${employeeName},</p>
    <div style="text-align: center;"><span class="rejection-badge">REJECTED</span></div>
    <p>We regret to inform you that your leave request has not been approved.</p>
    <div class="info-box">
      <h3 style="margin-top: 0; color: #ef4444;">Leave Request Details</h3>
      <div class="info-row"><span class="label">Leave Type:</span><span class="value">${leaveType}</span></div>
      <div class="info-row"><span class="label">Requested Dates:</span><span class="value">${startShort} - ${endShort}</span></div>
      <div class="info-row"><span class="label">Total Days:</span><span class="value">${data.totalDays} working day(s)</span></div>
      <div class="info-row"><span class="label">Processed By:</span><span class="value">${approverName}</span></div>
      <div class="info-row"><span class="label">Processed On:</span><span class="value">${processedOn}</span></div>
    </div>
    <div class="reason-box">
      <h4 style="margin-top: 0; color: #ef4444;">Reason for Rejection:</h4>
      <p style="margin-bottom: 0;">${reason}</p>
    </div>
    <p style="margin-top: 20px;">If you would like to discuss this decision or submit a new request for different dates, please feel free to contact your supervisor or HR department.</p>
    <p>Thank you for your understanding.</p>
    <p>Best regards,<br><strong>HR Department</strong></p>
  </div>
  <div class="footer">
    <p>This is an automated notification from Employee Leave Management System.</p>
    <p>&copy; ${year} ${company}. All rights reserved.</p>
  </div>
</body>
</html>`
  };
}

export async function dispatchLeaveEmail(to: string, message: LeaveEmailMessage): Promise<void> {
  try {
    if (customTransport) {
      await customTransport(to, message);
      return;
    }
    if (process.env.LEAVE_MAIL_LOG !== 'false') {
      console.info(`[LeaveMail] To: ${to} | Subject: ${message.subject}`);
    }
  } catch (err) {
    console.error('[LeaveMail] Failed to dispatch notification:', err instanceof Error ? err.message : String(err));
  }
}

export async function notifyAdminsLeaveSubmitted(payload: LeaveSubmittedEmailPayload): Promise<void> {
  try {
    const admins = await LeaveUser.find({ role: 'admin' }).select('email').lean();
    if (!admins.length) return;
    const message = renderLeaveRequestSubmittedEmail(payload);
    await Promise.all(admins.map((admin) => dispatchLeaveEmail(admin.email, message)));
  } catch (err) {
    console.error(
      '[LeaveMail] Failed to send leave request notification:',
      err instanceof Error ? err.message : String(err)
    );
  }
}

export async function notifyEmployeeLeaveApproved(payload: LeaveApprovedEmailPayload): Promise<void> {
  try {
    const message = renderLeaveApprovedEmail(payload);
    await dispatchLeaveEmail(payload.employeeEmail, message);
  } catch (err) {
    console.error(
      '[LeaveMail] Failed to send leave approval notification:',
      err instanceof Error ? err.message : String(err)
    );
  }
}

export async function notifyEmployeeLeaveRejected(payload: LeaveRejectedEmailPayload): Promise<void> {
  try {
    const message = renderLeaveRejectedEmail(payload);
    await dispatchLeaveEmail(payload.employeeEmail, message);
  } catch (err) {
    console.error(
      '[LeaveMail] Failed to send leave rejection notification:',
      err instanceof Error ? err.message : String(err)
    );
  }
}
