export interface SendEmailPayload {
  to: Array<{ email: string; name?: string }>;
  subject: string;
  htmlContent: string;
  textContent?: string;
}

/**
 * Server-only helper to send transactional emails via Brevo REST API.
 * Never import this file into Client Components.
 */
export async function sendBrevoEmail(payload: SendEmailPayload): Promise<{ messageId?: string }> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "Deskmate Nigeria";

  if (!apiKey || !senderEmail) {
    throw new Error(
      "Brevo environment variables are missing. Check BREVO_API_KEY and BREVO_SENDER_EMAIL."
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: payload.to,
      subject: payload.subject,
      htmlContent: payload.htmlContent,
      textContent: payload.textContent,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Brevo request failed");
    throw new Error(`Brevo email failed (${response.status}): ${errorText}`);
  }

  return (await response.json()) as { messageId?: string };
}
