import { createFileRoute } from "@tanstack/react-router";
import { LegalSection, LegalShell } from "@/components/legal/legal-shell";

const EFFECTIVE_DATE = "1 December 2026";
// TODO: confirm these before going to production / Google verification.
const LEGAL_EMAIL = "legal@tekreminnovations.com";
const COMPANY = "Tekrem Innovation Solutions";
const GOVERNING_LAW = "the Republic of Zambia";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Tekrem Innovation Solutions" },
      {
        name: "description",
        content: "The terms that govern your use of the Tekrem Innovation Solutions service.",
      },
    ],
  }),
  component: TermsOfService,
});

function TermsOfService() {
  return (
    <LegalShell title="Terms of Service" effectiveDate={EFFECTIVE_DATE}>
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the web
        application and related services (the &ldquo;Service&rdquo;) provided by {COMPANY}
        (&ldquo;{COMPANY}&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;). By
        accessing or using the Service, you agree to be bound by these Terms.
      </p>

      <LegalSection title="1. Acceptance of terms">
        <p>
          If you use the Service on behalf of an organisation, you represent that you are authorised
          to accept these Terms on its behalf. If you do not agree, do not use the Service.
        </p>
      </LegalSection>

      <LegalSection title="2. The Service">
        <p>
          The Service provides business and operational tooling made available by {COMPANY}. We may
          add, change, or remove features at any time to improve the Service.
        </p>
      </LegalSection>

      <LegalSection title="3. Accounts">
        <p>
          You are responsible for the activity that occurs under your account and for keeping your
          credentials confidential. You must provide accurate information and notify us promptly of
          any unauthorised use. You may sign in using email and password or with your Google account.
        </p>
      </LegalSection>

      <LegalSection title="4. Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Use the Service for any unlawful purpose or in violation of these Terms.</li>
          <li>Attempt to gain unauthorised access to the Service, other accounts, or our systems.</li>
          <li>Interfere with or disrupt the integrity or performance of the Service.</li>
          <li>Reverse engineer or copy the Service except as permitted by law.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Your content">
        <p>
          You retain ownership of the content you submit to the Service. You grant us the limited
          rights needed to host, process, and display that content solely to provide the Service to
          you.
        </p>
      </LegalSection>

      <LegalSection title="6. Intellectual property">
        <p>
          The Service, including its software, design, and trademarks, is owned by {COMPANY} and its
          licensors and is protected by applicable laws. These Terms grant you no rights in our
          intellectual property except the limited right to use the Service.
        </p>
      </LegalSection>

      <LegalSection title="7. Privacy">
        <p>
          Our handling of personal information is described in our{" "}
          <a className="text-primary-glow hover:underline" href="/privacy">
            Privacy Policy
          </a>
          , which forms part of these Terms.
        </p>
      </LegalSection>

      <LegalSection title="8. Disclaimers">
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
          warranties of any kind, whether express or implied, to the fullest extent permitted by law.
        </p>
      </LegalSection>

      <LegalSection title="9. Limitation of liability">
        <p>
          To the maximum extent permitted by law, {COMPANY} will not be liable for any indirect,
          incidental, special, consequential, or punitive damages, or any loss of data, profits, or
          revenue, arising out of or relating to your use of the Service.
        </p>
      </LegalSection>

      <LegalSection title="10. Termination">
        <p>
          We may suspend or terminate your access to the Service if you breach these Terms or to
          protect the Service. You may stop using the Service at any time.
        </p>
      </LegalSection>

      <LegalSection title="11. Governing law">
        <p>These Terms are governed by the laws of {GOVERNING_LAW}, without regard to conflict-of-law rules.</p>
      </LegalSection>

      <LegalSection title="12. Changes to these terms">
        <p>
          We may update these Terms from time to time. We will revise the effective date above and,
          where appropriate, notify you of material changes. Continued use of the Service after
          changes take effect constitutes acceptance.
        </p>
      </LegalSection>

      <LegalSection title="13. Contact us">
        <p>
          Questions about these Terms? Email{" "}
          <a className="text-primary-glow hover:underline" href={`mailto:${LEGAL_EMAIL}`}>
            {LEGAL_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalShell>
  );
}
