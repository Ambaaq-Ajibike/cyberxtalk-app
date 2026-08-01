import "server-only";

import { ApplicationError } from "@/domain/shared/application-error";

export type EmailContent = {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
};

export type EmailTemplateData = {
  readonly name: string;
  readonly reportReference?: string;
  readonly actionUrl?: string;
  readonly appUrl: string;
};

type TemplateView = {
  readonly subject: string;
  readonly preheader: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly introduction: string;
  readonly detail: string;
  readonly actionLabel: string;
  readonly actionUrl: string;
  readonly noticeTitle: string;
  readonly notice: string;
  readonly noticeTone: "primary" | "warning" | "critical";
  readonly securityNote: string;
};

export function buildNotificationContent(
  templateKey: string,
  data: EmailTemplateData,
): EmailContent {
  const view = createTemplateView(templateKey, data);

  return {
    subject: view.subject,
    text: renderPlainText(view, data),
    html: renderHtml(view, data),
  };
}

function createTemplateView(
  templateKey: string,
  data: EmailTemplateData,
): TemplateView {
  const reportsUrl = joinUrl(data.appUrl, "/reports");
  const reference = data.reportReference ?? "your report";

  switch (templateKey) {
    case "EMAIL_VERIFICATION": {
      const actionUrl = requireActionUrl(data.actionUrl, templateKey);
      return {
        subject: "Verify your email to secure your CyberXTalk account",
        preheader:
          "One quick identity check is needed before you can access CyberXTalk.",
        eyebrow: "IDENTITY CHECK",
        title: "Confirm it’s really you",
        introduction:
          "Your CyberXTalk account has been created. Verify this email address to activate secure access and begin reporting incidents.",
        detail:
          "This verification protects your reports and ensures account updates reach the right person.",
        actionLabel: "Verify email address",
        actionUrl,
        noticeTitle: "This link expires in 24 hours",
        notice:
          "If it expires, return to CyberXTalk and request a new verification email.",
        noticeTone: "primary",
        securityNote:
          "You did not create this account? You can safely ignore this email. No account access is possible until the address is verified.",
      };
    }
    case "PASSWORD_RESET": {
      const actionUrl = requireActionUrl(data.actionUrl, templateKey);
      return {
        subject: "Reset your CyberXTalk password",
        preheader:
          "Use this secure, time-limited link to choose a new password.",
        eyebrow: "SECURITY REQUEST",
        title: "Reset your password",
        introduction:
          "We received a request to reset the password for your CyberXTalk account.",
        detail:
          "Use the secure link below to choose a new password. Your existing password remains active until the reset is completed.",
        actionLabel: "Reset password",
        actionUrl,
        noticeTitle: "This link expires in 1 hour",
        notice:
          "The link can only be used for this account. Request another reset if it has expired.",
        noticeTone: "warning",
        securityNote:
          "Didn’t request this change? Do not click the link. You can ignore this email; your password will remain unchanged.",
      };
    }
    case "REPORT_CLARIFICATION_REQUESTED":
      return {
        subject: `Action needed: more information for report ${reference}`,
        preheader:
          "An administrator needs additional information to continue reviewing your report.",
        eyebrow: "ACTION REQUIRED",
        title: "We need a little more detail",
        introduction: `An administrator reviewing report ${reference} has requested additional information.`,
        detail:
          "Open your report to read the specific question and respond securely. Please do not send sensitive incident details by replying to this email.",
        actionLabel: "Review and respond",
        actionUrl: reportsUrl,
        noticeTitle: "Your report remains protected",
        notice:
          "The review will continue after your response is submitted through CyberXTalk.",
        noticeTone: "warning",
        securityNote:
          "CyberXTalk will never ask for passwords, PINs, one-time codes, recovery phrases, card security codes, or private keys.",
      };
    case "REPORT_OUT_OF_SCOPE":
      return {
        subject: `Review update for report ${reference}`,
        preheader:
          "Your report may not be cybersecurity-related. You can review the explanation or request human review.",
        eyebrow: "REPORT UPDATE",
        title: "Your report needs your attention",
        introduction: `Our initial review indicates that report ${reference} may not describe a cybersecurity incident.`,
        detail:
          "This is not a final operational decision. Open the report to read the explanation. If you believe the assessment is incorrect, you can provide a reason and request human review.",
        actionLabel: "View report decision",
        actionUrl: reportsUrl,
        noticeTitle: "Human review is available",
        notice:
          "Your original report remains unchanged and securely stored while you decide whether to request a review.",
        noticeTone: "critical",
        securityNote:
          "For your security, sign in directly through CyberXTalk before sharing any additional incident information.",
      };
    default:
      throw new ApplicationError(
        "VALIDATION_FAILED",
        `Unsupported notification template: ${templateKey}`,
      );
  }
}

function renderHtml(view: TemplateView, data: EmailTemplateData): string {
  const name = escapeHtml(data.name);
  const actionUrl = escapeHtml(view.actionUrl);
  const tone = toneStyles[view.noticeTone];

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${escapeHtml(view.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#0B1120;color:#F8FAFC;font-family:Inter,Segoe UI,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(view.preheader)}
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#0B1120;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:620px;">
            <tr>
              <td style="padding:0 4px 22px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td width="42" height="42" align="center" style="width:42px;height:42px;border:1px solid #164E63;border-radius:12px;background:#083344;color:#67E8F9;font-size:13px;font-weight:800;letter-spacing:-0.5px;">CX</td>
                    <td style="padding-left:12px;">
                      <div style="color:#F8FAFC;font-size:19px;font-weight:750;letter-spacing:-0.4px;">Cyber<span style="color:#22D3EE;">X</span>Talk</div>
                      <div style="padding-top:2px;color:#64748B;font-size:11px;letter-spacing:1.5px;">SECURE INCIDENT REPORTING</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="overflow:hidden;border:1px solid #1E293B;border-radius:20px;background:#111827;">
                <div style="height:4px;background:linear-gradient(90deg,#06B6D4 0%,#3B82F6 100%);font-size:0;line-height:0;">&nbsp;</div>
                <div style="padding:44px 42px 40px;">
                  <div style="margin-bottom:18px;color:#22D3EE;font-size:11px;font-weight:800;letter-spacing:2px;">${escapeHtml(view.eyebrow)}</div>
                  <h1 style="margin:0 0 18px;color:#F8FAFC;font-size:30px;line-height:1.2;font-weight:750;letter-spacing:-0.8px;">${escapeHtml(view.title)}</h1>
                  <p style="margin:0 0 16px;color:#CBD5E1;font-size:16px;line-height:1.7;">Hello ${name},</p>
                  <p style="margin:0 0 14px;color:#CBD5E1;font-size:16px;line-height:1.7;">${escapeHtml(view.introduction)}</p>
                  <p style="margin:0 0 28px;color:#94A3B8;font-size:14px;line-height:1.7;">${escapeHtml(view.detail)}</p>
                  <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                      <td align="center" style="border-radius:10px;background:#06B6D4;">
                        <a href="${actionUrl}" style="display:inline-block;padding:14px 24px;color:#06202A;font-size:15px;font-weight:800;text-decoration:none;">${escapeHtml(view.actionLabel)} &rarr;</a>
                      </td>
                    </tr>
                  </table>
                  <div style="margin-top:30px;padding:18px;border:1px solid ${tone.border};border-radius:12px;background:${tone.background};">
                    <div style="margin-bottom:6px;color:${tone.foreground};font-size:13px;font-weight:800;">${escapeHtml(view.noticeTitle)}</div>
                    <div style="color:#CBD5E1;font-size:13px;line-height:1.6;">${escapeHtml(view.notice)}</div>
                  </div>
                  <div style="margin-top:28px;padding-top:24px;border-top:1px solid #1E293B;">
                    <p style="margin:0 0 8px;color:#64748B;font-size:12px;line-height:1.6;">If the button does not work, copy and paste this secure link into your browser:</p>
                    <p style="margin:0;word-break:break-all;color:#22D3EE;font-size:12px;line-height:1.6;"><a href="${actionUrl}" style="color:#22D3EE;text-decoration:underline;">${actionUrl}</a></p>
                  </div>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 12px 0;text-align:center;">
                <p style="margin:0 0 8px;color:#94A3B8;font-size:12px;line-height:1.6;">&#128737; ${escapeHtml(view.securityNote)}</p>
                <p style="margin:0;color:#475569;font-size:11px;line-height:1.6;">This is an automated security notification from CyberXTalk. Please do not reply with incident details.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderPlainText(
  view: TemplateView,
  data: EmailTemplateData,
): string {
  return [
    "CYBERXTALK — SECURE INCIDENT REPORTING",
    "",
    view.title,
    "",
    `Hello ${data.name},`,
    "",
    view.introduction,
    "",
    view.detail,
    "",
    `${view.actionLabel}: ${view.actionUrl}`,
    "",
    `${view.noticeTitle}: ${view.notice}`,
    "",
    `Security note: ${view.securityNote}`,
    "",
    "This is an automated notification. Do not reply with incident details.",
  ].join("\n");
}

function requireActionUrl(
  actionUrl: string | undefined,
  templateKey: string,
): string {
  if (actionUrl) return actionUrl;
  throw new ApplicationError(
    "VALIDATION_FAILED",
    `Notification ${templateKey} requires an action URL.`,
  );
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character] ?? character;
  });
}

const toneStyles = {
  primary: {
    border: "#155E75",
    background: "#083344",
    foreground: "#67E8F9",
  },
  warning: {
    border: "#92400E",
    background: "#2B1D0B",
    foreground: "#FBBF24",
  },
  critical: {
    border: "#7F1D1D",
    background: "#2A1218",
    foreground: "#FCA5A5",
  },
} as const;
