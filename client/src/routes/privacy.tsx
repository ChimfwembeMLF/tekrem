import { createFileRoute } from "@tanstack/react-router";
import { LegalSection, LegalShell } from "@/components/legal/legal-shell";

const EFFECTIVE_DATE = "1 December 2026";
// TODO: confirm these before going to production / Google verification.
const PRIVACY_EMAIL = "privacy@tekreminnovations.com";
const COMPANY = "Tekrem Innovation Solutions";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Tekrem Innovation Solutions" },
      {
        name: "description",
        content:
          "How Tekrem Innovation Solutions collects, uses, and protects your personal information.",
      },
    ],
  }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <LegalShell title="Privacy Policy" effectiveDate={EFFECTIVE_DATE}>
      <p>
        This Privacy Policy explains how {COMPANY} (&ldquo;{COMPANY}&rdquo;, &ldquo;we&rdquo;,
        &ldquo;us&rdquo;, or &ldquo;our&rdquo;) collects, uses, and safeguards your information when
        you use our web application and related services (the &ldquo;Service&rdquo;). By using the
        Service, you agree to the practices described here.
      </p>

      <LegalSection title="1. Who we are">
        <p>
          {COMPANY} is a technology company based in Lusaka, Zambia. We can be reached at{" "}
          <a className="text-primary-glow hover:underline" href={`mailto:${PRIVACY_EMAIL}`}>
            {PRIVACY_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <p>We collect only the information needed to operate the Service:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Account information.</strong> When you register or are invited, we store your
            name, email address, and the password you set (stored only as a secure hash).
          </li>
          <li>
            <strong>Google sign-in information.</strong> If you choose &ldquo;Continue with
            Google&rdquo;, Google provides us a signed identity token from which we read your Google
            account identifier, email address, email-verification status, name, and profile picture.
            We do not receive or store your Google password, and we request no access to any other
            Google data (such as Gmail, Drive, or Calendar).
          </li>
          <li>
            <strong>Usage and device data.</strong> To keep your account secure we record session
            metadata such as your IP address and browser user-agent when you sign in.
          </li>
          <li>
            <strong>Content you create.</strong> Information you enter into the Service in the course
            of your work (for example records you add or edit) is stored to provide the Service.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How we use your information">
        <ul className="list-disc space-y-2 pl-6">
          <li>To create and authenticate your account and keep you signed in.</li>
          <li>To provide, maintain, and improve the Service.</li>
          <li>
            To send you essential account email, such as verification links and password resets.
          </li>
          <li>To secure the Service, detect abuse, and comply with legal obligations.</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Google user data">
        <p>
          Our use of information received from Google APIs adheres to the{" "}
          <a
            className="text-primary-glow hover:underline"
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , including its Limited Use requirements. We use the Google account information described
          above solely to authenticate you and provide the Service&rsquo;s user-facing features. We
          do not sell this data, use it for advertising, or share it with third parties except as
          described in this policy.
        </p>
      </LegalSection>

      <LegalSection title="5. Cookies">
        <p>
          We use a single strictly-necessary, HttpOnly cookie to maintain your signed-in session
          (the refresh token). It is not used for advertising or cross-site tracking. Blocking it
          will prevent you from staying signed in.
        </p>
      </LegalSection>

      <LegalSection title="6. How we share information">
        <p>
          We do not sell your personal information. We share it only with service providers that help
          us run the Service under confidentiality obligations &mdash; for example our hosting
          provider and our transactional email provider (Resend) &mdash; and where required by law.
        </p>
      </LegalSection>

      <LegalSection title="7. Data retention">
        <p>
          We retain your information for as long as your account is active and as needed to provide
          the Service. When an account is deleted, we remove or anonymise associated personal data
          except where we must keep it to meet legal, accounting, or security obligations.
        </p>
      </LegalSection>

      <LegalSection title="8. Security">
        <p>
          We protect your data with measures including encrypted transport (HTTPS), hashed passwords,
          and HttpOnly session cookies. No method of transmission or storage is completely secure,
          but we work to protect your information and review our safeguards regularly.
        </p>
      </LegalSection>

      <LegalSection title="9. Your rights">
        <p>
          You may request access to, correction of, or deletion of your personal information by
          contacting us at{" "}
          <a className="text-primary-glow hover:underline" href={`mailto:${PRIVACY_EMAIL}`}>
            {PRIVACY_EMAIL}
          </a>
          . You can also revoke Tekrem&rsquo;s access to your Google account at any time from your{" "}
          <a
            className="text-primary-glow hover:underline"
            href="https://myaccount.google.com/permissions"
            target="_blank"
            rel="noreferrer"
          >
            Google Account permissions
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="10. Children">
        <p>The Service is intended for business use and is not directed to children under 16.</p>
      </LegalSection>

      <LegalSection title="11. Changes to this policy">
        <p>
          We may update this policy from time to time. We will revise the effective date above and,
          where appropriate, notify you of material changes.
        </p>
      </LegalSection>

      <LegalSection title="12. Contact us">
        <p>
          Questions about this policy? Email{" "}
          <a className="text-primary-glow hover:underline" href={`mailto:${PRIVACY_EMAIL}`}>
            {PRIVACY_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalShell>
  );
}
