
import "dotenv/config";
import { sendEmail } from "../services/email.service";

async function main(): Promise<void> {
  const recipient = process.argv[2];

  if (!recipient) {
    throw new Error(
      "Please provide a recipient email address."
    );
  }

  await sendEmail(
    recipient,
    "Connectify - SMTP Test Email",
    `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Welcome to Connectify!</h2>

        <p>
          This is a test email from your Connectify application.
        </p>

        <p>
          Your Gmail SMTP integration is working successfully.
        </p>

        <p>
          Regards,<br />
          Connectify Team
        </p>
      </div>
    `
  );

  console.log("Test email sent successfully.");
}

main().catch((error: unknown) => {
  console.error(
    "Test email failed:",
    error instanceof Error ? error.message : error
  );

  process.exitCode = 1;
});
