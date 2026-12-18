
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

type EmailProvider = "gmail" | "brevo";

let transporter: Transporter | null = null;

function getEmailProvider(): EmailProvider {
  const provider = (
    process.env.EMAIL_PROVIDER || "gmail"
  ).toLowerCase();

  if (provider !== "gmail" && provider !== "brevo") {
    throw new Error(
      "Invalid EMAIL_PROVIDER. Use gmail or brevo."
    );
  }

  return provider;
}

function getTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const provider = getEmailProvider();

  if (provider === "gmail") {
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
  } else {
    const host = process.env.BREVO_SMTP_HOST;
    const port = Number(process.env.BREVO_SMTP_PORT);
    const username = process.env.BREVO_SMTP_USER;
    const password = process.env.BREVO_SMTP_KEY;

    if (
      !host ||
      !Number.isInteger(port) ||
      port <= 0 ||
      !username ||
      !password
    ) {
      throw new Error(
        "Brevo SMTP configuration is missing or invalid."
      );
    }

    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: username,
        pass: password,
      },
    });
  }

  return transporter;
}

function getSenderAddress(): string {
  const sender = process.env.EMAIL_FROM;

  if (!sender) {
    throw new Error("EMAIL_FROM is missing.");
  }

  return sender;
}

export async function verifyEmailConnection(): Promise<void> {
  await getTransporter().verify();

  console.log(
    `${getEmailProvider().toUpperCase()} SMTP connection verified successfully`
  );
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  await getTransporter().sendMail({
    from: getSenderAddress(),
    to,
    subject,
    html,
  });

  console.log(`Email sent successfully to ${to}`);
}
