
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
    "Connectify The World - Brevo Test Email",
    `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Welcome to Connectify The World!</h2>

        <p>
          This is a test email from your Connectify The World application.
        </p>

        <p>
          Your Brevo email API integration is working successfully.
        </p>

        <p>
          Regards,<br />
          Connectify The World Team
        </p>
      </div>
    `
  );

  console.log("Test email sent successfully.");
}

main().catch((error: unknown) => {
  console.error("Test email failed:");
  console.dir(error, { depth: 5 });

  process.exitCode = 1;
});
