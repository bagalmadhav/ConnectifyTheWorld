
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

type EmailProvider = "gmail" | "brevo";

let transporter: Transporter | null = null;

function getEmailProvider(): EmailProvider {
  const provider = (
    process.env.EMAIL_PROVIDER || "gmail"
  ).toLowerCase();

  if (provider !== "gmail" && provider !== "brevo") {
    throw new Error("Invalid EMAIL_PROVIDER. Use gmail or brevo.");
  }

  return provider;
}

function getSenderAddress(): string {
  const sender = process.env.EMAIL_FROM;

  if (!sender) {
    throw new Error("EMAIL_FROM is missing.");
  }

  return sender;
}

function getBrevoApiKey(): string {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is missing.");
  }

  return apiKey;
}

function getGmailTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_APP_PASSWORD;

  if (!emailUser || !emailPassword) {
    throw new Error("Gmail configuration is missing.");
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: emailPassword,
    },
  });

  return transporter;
}

function parseSender(sender: string): {
  email: string;
  name: string;
} {
  const match = sender.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);

  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, "").trim() || "Connectify",
      email: match[2].trim(),
    };
  }

  return {
    name: "Connectify",
    email: sender.trim(),
  };
}

async function brevoRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(`https://api.brevo.com/v3${endpoint}`, {
    ...options,
    headers: {
      "api-key": getBrevoApiKey(),
      "Content-Type": "application/json",
      Accept: "application/json",
      ...options.headers,
    },
  });
}

export async function verifyEmailConnection(): Promise<void> {
  if (getEmailProvider() === "gmail") {
    await getGmailTransporter().verify();

    console.log("Gmail SMTP connection verified successfully");
    return;
  }

  // Validate required Brevo configuration.
  getBrevoApiKey();
  getSenderAddress();

  console.log(
    "Brevo configuration loaded. API connectivity will be verified when sending an email."
  );
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  if (getEmailProvider() === "gmail") {
    await getGmailTransporter().sendMail({
      from: getSenderAddress(),
      to,
      subject,
      html,
    });
  } else {
    const sender = parseSender(getSenderAddress());

    const response = await brevoRequest("/smtp/email", {
      method: "POST",
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();

      throw new Error(
        `Brevo email sending failed (${response.status}): ${errorBody}`
      );
    }
  }

  console.log(`Email sent successfully to ${to}`);
}
