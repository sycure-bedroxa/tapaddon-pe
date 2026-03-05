import { Link } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";

export default function TermsOfService() {
  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-6 py-12">
      {/* Back link */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm mb-8 transition-colors hover:text-primary"
        style={{ color: "#9CA3AF" }}
      >
        <ArrowLeft size={16} />
        Back to Home
      </Link>

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "rgba(34,197,94,0.15)" }}
        >
          <FileText size={20} style={{ color: "#22C55E" }} />
        </div>
        <div>
          <h1 className="text-3xl font-bold" style={{ color: "#E5E7EB" }}>
            Terms of Service
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "#6B7280" }}>
            Last updated: {new Date().getFullYear()}
          </p>
        </div>
      </div>

      {/* Intro */}
      <div
        className="rounded-xl p-5 mb-8"
        style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
      >
        <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
          Welcome to <strong style={{ color: "#E5E7EB" }}>TapAddon</strong>. By
          accessing or using our platform, you agree to be bound by these Terms
          of Service. Please read them carefully before uploading content,
          creating an account, or browsing the site.
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-8">
        {/* Section 1 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            1. Acceptance of Terms
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              By using <strong style={{ color: "#E5E7EB" }}>TapAddon</strong>,
              you confirm that you are at least 13 years of age and have the
              legal capacity to enter into these Terms. If you are using the
              platform on behalf of an organization, you represent that you have
              the authority to bind that organization to these Terms. Continued
              use of the site constitutes your ongoing acceptance of any updates
              we make.
            </p>
          </div>
        </section>

        {/* Section 2 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            2. User Accounts &amp; Eligibility
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              To upload content or interact with the community, you must create
              an account. You are responsible for:
            </p>
            <ul className="space-y-2">
              {[
                "Keeping your login credentials secure and confidential.",
                "All activity that occurs under your account.",
                "Choosing a username that is not offensive, misleading, or impersonating another person or brand.",
                "Notifying us immediately if you suspect unauthorized access to your account.",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2"
                  style={{ color: "#D1D5DB" }}
                >
                  <span
                    className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: "#22C55E" }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            3. Content Ownership &amp; Uploaded Mods
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              You retain ownership of any content you upload to TapAddon. By
              submitting a mod, texture pack, shader, map, or script, you grant
              us a non-exclusive, royalty-free license to host, display, and
              distribute your content on the platform.
            </p>
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              You confirm that your uploaded content is your original work or
              that you have the necessary rights and permissions to share it.
              Content that infringes on third-party intellectual property rights
              will be removed, and repeat offenders may have their accounts
              suspended.
            </p>
          </div>
        </section>

        {/* Section 4 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            4. Prohibited Conduct
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              To keep TapAddon a safe and welcoming community, the following are
              strictly prohibited:
            </p>
            <ul className="space-y-2">
              {[
                "Uploading malicious files, viruses, or any software designed to harm users.",
                "Posting content that is hateful, discriminatory, or harassing.",
                "Impersonating other creators, users, or TapAddon staff.",
                "Attempting to exploit, hack, or disrupt the platform or its infrastructure.",
                "Spamming comments, reviews, or upload submissions.",
                "Uploading content that violates copyright or other intellectual property laws.",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2"
                  style={{ color: "#D1D5DB" }}
                >
                  <span
                    className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: "#EF4444" }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Section 5 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            5. External Links &amp; Third-Party Sites
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              TapAddon allows creators to include external download links (such
              as Linkvertise) as part of their monetization strategy. We do not
              endorse, control, or take responsibility for the content or
              privacy practices of any third-party websites.
            </p>
            <div
              className="rounded-lg p-4"
              style={{
                backgroundColor: "rgba(234,179,8,0.08)",
                border: "1px solid rgba(234,179,8,0.2)",
              }}
            >
              <p style={{ color: "#FCD34D", lineHeight: "1.75" }}>
                <strong>Reminder:</strong> When you leave TapAddon by clicking
                an external link, you are subject to the terms and privacy
                policies of that external site. Proceed with caution and review
                their policies before providing any personal information.
              </p>
            </div>
          </div>
        </section>

        {/* Section 6 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            6. Disclaimer of Warranties
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              TapAddon is provided on an &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo; basis without warranties of any kind, either
              express or implied. We do not warrant that the platform will be
              uninterrupted, error-free, or free of harmful components. All
              content downloaded from TapAddon is done at your own risk — always
              scan files with up-to-date antivirus software before use.
            </p>
          </div>
        </section>

        {/* Section 7 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            7. Limitation of Liability
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              To the fullest extent permitted by applicable law, TapAddon and
              its operators shall not be liable for any indirect, incidental,
              special, consequential, or punitive damages arising from your use
              of — or inability to use — the platform, including but not limited
              to loss of data, loss of profits, or damage to your device
              resulting from downloaded content.
            </p>
          </div>
        </section>

        {/* Section 8 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            8. Changes to Terms
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              We reserve the right to modify these Terms of Service at any time.
              When we make significant changes, we will update the &ldquo;Last
              updated&rdquo; date at the top of this page. Your continued use of{" "}
              <strong style={{ color: "#E5E7EB" }}>TapAddon</strong> after any
              changes constitutes your acceptance of the new Terms. We encourage
              you to review this page periodically to stay informed.
            </p>
          </div>
        </section>
      </div>

      {/* Footer note */}
      <div className="mt-10 text-center">
        <p className="text-sm" style={{ color: "#6B7280" }}>
          Questions about these terms? Contact us at{" "}
          <a
            href="mailto:legal@tapaddon.pe"
            className="transition-colors hover:text-primary"
            style={{ color: "#22C55E" }}
          >
            legal@tapaddon.pe
          </a>
        </p>
      </div>
    </div>
  );
}
