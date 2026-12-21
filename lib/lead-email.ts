import { QUESTIONS } from "./questions";
import type { LeadWebhookPayload } from "./lead-payload";

/**
 * The lead notification email: the same flat payload the CRM webhook gets,
 * laid out for a person to read. Sent straight from this app through Resend,
 * so a lead reaches the client's inbox without going through any CRM.
 *
 * Built with tables and inline styles because that is what Gmail and Outlook
 * render reliably.
 */

// Sent by MarketBetter on behalf of the client, so it wears MarketBetter's brand
// (colours from marketbetter.io) and names the client and funnel in the copy.
const CLIENT = "Arena Strategic AI";
const FUNNEL = "AI Readiness Roadmap";
const LOGO_URL = "https://marketbetter.io/mb-logo.png"; // 1247×717, black on transparent
const SITE_URL = "https://marketbetter.io";

const INK = "#161519";
const SOFT = "#605e68";
const FAINT = "#605e68";
const ACCENT = "#432ead"; // MarketBetter purple
const DEEP = "#432ead";
const HOT = "#ff4124"; // MarketBetter red-orange
const RULE = "#e2ddcf";
const PAPER = "#efeadc"; // MarketBetter cream

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function str(payload: LeadWebhookPayload, key: string): string {
  const value = payload[key];
  return value === undefined || value === null ? "" : String(value).trim();
}

/** "a | b | c" from the payload back into a list. */
function list(payload: LeadWebhookPayload, key: string): string[] {
  return str(payload, key)
    .split(" | ")
    .map((item) => item.trim())
    .filter(Boolean);
}

function row(label: string, value: string): string {
  if (!value) return "";
  return `<tr>
  <td style="padding:8px 12px 8px 0;vertical-align:top;width:38%;font-size:13px;color:${FAINT}">${esc(label)}</td>
  <td style="padding:8px 0;vertical-align:top;font-size:14px;color:${INK};word-break:break-word;overflow-wrap:anywhere">${esc(value)}</td>
</tr>`;
}

function section(title: string, body: string): string {
  if (!body.trim()) return "";
  return `<tr><td style="padding:24px 28px 0">
  <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${ACCENT}">${esc(title)}</p>
  ${body}
</td></tr>`;
}

function table(rows: string): string {
  if (!rows.trim()) return "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:1px solid ${RULE}">${rows}</table>`;
}

function bullets(items: string[]): string {
  if (!items.length) return "";
  return `<ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.55;color:${INK}">${items
    .map((item) => `<li style="margin:0 0 6px">${esc(item)}</li>`)
    .join("")}</ul>`;
}

export function leadEmailSubject(payload: LeadWebhookPayload): string {
  const name = str(payload, "name") || str(payload, "email");
  if (str(payload, "event") === "complete") {
    const step = str(payload, "readiness_step");
    const stepName = str(payload, "readiness_step_name");
    return step
      ? `Roadmap completed: ${name} is at step ${step} (${stepName})`
      : `Roadmap completed: ${name}`;
  }
  return `New lead: ${name} started the ${FUNNEL}`;
}

export function leadEmailHtml(payload: LeadWebhookPayload): string {
  const complete = str(payload, "event") === "complete";
  const name = str(payload, "name");
  const email = str(payload, "email");
  const step = str(payload, "readiness_step");

  const intro = complete
    ? `${name} finished the ${FUNNEL}. Their answers and the roadmap they were shown are below.`
    : `${name} just entered their details on the ${FUNNEL}. You will get a second email with their answers if they finish it.`;

  const contact = table(
    row("Name", name) +
      row("Email", email) +
      row("Lead source", str(payload, "lead_source")) +
      row("Channel", str(payload, "source_channel")) +
      row("Campaign", str(payload, "utm_campaign")) +
      row("Came from", str(payload, "referrer")) +
      row("Submitted", new Date(str(payload, "submitted_at") || Date.now()).toUTCString())
  );

  const answers = table(
    QUESTIONS.map((q) => row(q.prompt, str(payload, `answer_${q.id}`))).join("")
  );

  const actions = list(payload, "result_next_actions");
  const opportunities = list(payload, "result_opportunities");

  const result = complete
    ? [
        step
          ? `<p style="margin:0 0 10px;font-size:20px;line-height:1.3;font-weight:700;color:${DEEP}">Step ${esc(step)} of 5: ${esc(str(payload, "readiness_step_name"))}</p>`
          : "",
        str(payload, "result_headline")
          ? `<p style="margin:0 0 8px;font-size:15px;font-weight:600;color:${INK}">${esc(str(payload, "result_headline"))}</p>`
          : "",
        str(payload, "result_where_you_are")
          ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:${SOFT}">${esc(str(payload, "result_where_you_are"))}</p>`
          : "",
        list(payload, "result_strengths").length
          ? `<p style="margin:0 0 4px;font-size:13px;font-weight:600;color:${INK}">Strengths</p>${bullets(list(payload, "result_strengths"))}`
          : "",
        list(payload, "result_gaps").length
          ? `<p style="margin:12px 0 4px;font-size:13px;font-weight:600;color:${INK}">Gaps</p>${bullets(list(payload, "result_gaps"))}`
          : "",
        actions.length
          ? `<p style="margin:12px 0 4px;font-size:13px;font-weight:600;color:${INK}">Next actions</p>${bullets(actions)}`
          : "",
        opportunities.length
          ? `<p style="margin:12px 0 4px;font-size:13px;font-weight:600;color:${INK}">Opportunities</p>${bullets(opportunities)}`
          : "",
      ].join("")
    : "";

  const replyButton = email
    ? `<tr><td style="padding:24px 28px 0">
  <a href="mailto:${esc(email)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:${ACCENT};color:#ffffff;font-size:14px;font-weight:600;text-decoration:none">Reply to ${esc(name || email)}</a>
</td></tr>`
    : "";

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(leadEmailSubject(payload))}</title></head>
<body style="margin:0;padding:0;background:${PAPER};font-family:Poppins,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:14px;overflow:hidden">
  <tr><td style="padding:24px 28px 18px;border-bottom:4px solid ${HOT}">
    <a href="${SITE_URL}" style="text-decoration:none"><img src="${LOGO_URL}" width="92" height="53" alt="MarketBetter" style="display:block;border:0;width:92px;height:auto"></a>
    <p style="margin:18px 0 0;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${ACCENT}">${esc(CLIENT)} · ${esc(FUNNEL)}</p>
    <p style="margin:4px 0 0;font-size:24px;line-height:1.25;font-weight:700;color:${INK}">${complete ? "Roadmap completed" : "New lead"}</p>
  </td></tr>
  <tr><td style="padding:22px 28px 0;font-size:15px;line-height:1.55;color:${INK}">${esc(intro)}</td></tr>
  ${replyButton}
  ${section("Contact", contact)}
  ${complete ? section("Their roadmap", result) : ""}
  ${complete ? section("Their answers", answers) : ""}
  <tr><td style="padding:28px 28px 24px;font-size:12px;line-height:1.5;color:${FAINT}">Reply to this email to write to the lead directly.</td></tr>
  <tr><td style="padding:16px 28px;background:${INK};font-size:12px;line-height:1.5;color:#efeadc">Lead delivered by <a href="${SITE_URL}" style="color:#ffffff;font-weight:700;text-decoration:none">MarketBetter</a> from ${esc(CLIENT)}'s ${esc(FUNNEL)}.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Plain-text twin, for clients that do not render HTML and for spam filters. */
export function leadEmailText(payload: LeadWebhookPayload): string {
  const lines = [
    leadEmailSubject(payload),
    "",
    `Name: ${str(payload, "name")}`,
    `Email: ${str(payload, "email")}`,
    `Lead source: ${str(payload, "lead_source")}`,
    `Channel: ${str(payload, "source_channel")}`,
  ];
  if (str(payload, "event") === "complete") {
    lines.push("", "Answers:");
    for (const q of QUESTIONS) {
      const answer = str(payload, `answer_${q.id}`);
      if (answer) lines.push(`- ${q.prompt} ${answer}`);
    }
    if (str(payload, "result_headline")) lines.push("", `Result: ${str(payload, "result_headline")}`);
  }
  return lines.join("\n");
}

/** Comma-separated list from an env var. */
export function recipients(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
}

/**
 * Sends one lead email through Resend's REST API. Returns "sent", or a short
 * reason it did not go out (never a secret value). Never throws: a failed
 * email must not break the visitor's flow.
 */
export async function sendLeadEmail(payload: LeadWebhookPayload): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = recipients(process.env.ARENA_LEAD_EMAIL_TO);

  // No recipients configured means no email: nothing goes to a client until
  // someone sets ARENA_LEAD_EMAIL_TO on purpose.
  if (!apiKey) return "missing RESEND_API_KEY";
  if (to.length === 0) return "missing ARENA_LEAD_EMAIL_TO";

  const from =
    process.env.ARENA_LEAD_EMAIL_FROM || "MarketBetter Leads <leads@marketbetter.io>";
  const email = str(payload, "email");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        cc: recipients(process.env.ARENA_LEAD_EMAIL_CC),
        reply_to: email || undefined,
        subject: leadEmailSubject(payload),
        html: leadEmailHtml(payload),
        text: leadEmailText(payload),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("[lead] email rejected", response.status, detail);
      return `resend ${response.status}`;
    }
    console.log(`[lead] emailed ${str(payload, "event")} for ${email} to ${to.join(", ")}`);
    return "sent";
  } catch (error) {
    console.error("[lead] email failed", error);
    return "error";
  }
}
