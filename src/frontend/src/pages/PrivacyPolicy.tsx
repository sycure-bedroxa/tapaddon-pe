import { Link } from "@tanstack/react-router";
import { ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPolicy() {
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
          <Shield size={20} style={{ color: "#22C55E" }} />
        </div>
        <div>
          <h1 className="text-3xl font-bold" style={{ color: "#E5E7EB" }}>
            Privacy Policy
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
          Welcome to <strong style={{ color: "#E5E7EB" }}>TapAddon</strong>.
          Your privacy and data security are our top priorities. This policy
          outlines how we handle your information and what remains visible to
          the community.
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
            1. Data Visibility &amp; Profile Information
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              We believe in a &ldquo;minimalist&rdquo; approach to public data.
              To keep the community transparent yet private, only the following
              information is visible to other users and visitors:
            </p>
            <ul className="space-y-2 mb-4">
              {[
                {
                  label: "Username:",
                  desc: "Your chosen identity on the platform.",
                },
                {
                  label: "Projects:",
                  desc: "Any mods, textures, or add-ons you have uploaded.",
                },
              ].map(({ label, desc }) => (
                <li
                  key={label}
                  className="flex items-start gap-2"
                  style={{ color: "#D1D5DB" }}
                >
                  <span
                    className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: "#22C55E" }}
                  />
                  <span>
                    <strong style={{ color: "#E5E7EB" }}>{label}</strong> {desc}
                  </span>
                </li>
              ))}
            </ul>
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              <strong style={{ color: "#E5E7EB" }}>
                All other personal details
              </strong>{" "}
              (such as email addresses or account settings) are strictly
              confidential and are never visible to the public or third parties.
            </p>
          </div>
        </section>

        {/* Section 2 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            2. External Author Links &amp; Monetization
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p
              className="mb-4"
              style={{ color: "#D1D5DB", lineHeight: "1.75" }}
            >
              We support our creators! Authors have the option to include
              external links (e.g. Linkvertise) to aid in earning revenue from
              their work.
            </p>
            <div
              className="rounded-lg p-4"
              style={{
                backgroundColor: "rgba(234,179,8,0.08)",
                border: "1px solid rgba(234,179,8,0.2)",
              }}
            >
              <p style={{ color: "#FCD34D", lineHeight: "1.75" }}>
                <strong>Please Note:</strong> Once you click an external link
                provided by an author, you are leaving our website. We do not
                control the privacy practices of these external sites, so be
                sure to check their individual policies.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            3. Security Commitment
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              We utilize industry-standard encryption and security protocols to
              ensure your data is{" "}
              <strong style={{ color: "#22C55E" }}>100% secure</strong>. We do
              not sell, trade, or leak your personal information to outside
              marketers. Your account is your castle, and we&rsquo;re here to
              help you defend the gates.
            </p>
          </div>
        </section>

        {/* Section 4 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            4. Cookies
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              We use basic cookies to keep you logged in and to remember your
              site preferences. These are essential for the website to function
              smoothly while you browse for your next favorite mod.
            </p>
          </div>
        </section>

        {/* Section 5 */}
        <section>
          <h2
            className="text-lg font-semibold mb-3"
            style={{ color: "#22C55E" }}
          >
            5. Consent
          </h2>
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
          >
            <p style={{ color: "#D1D5DB", lineHeight: "1.75" }}>
              By using <strong style={{ color: "#E5E7EB" }}>TapAddon</strong>,
              you agree to the terms outlined in this Privacy Policy. We reserve
              the right to update this text as the site grows, so feel free to
              check back occasionally.
            </p>
          </div>
        </section>
      </div>

      {/* Footer note */}
      <div className="mt-10 text-center">
        <p className="text-sm" style={{ color: "#6B7280" }}>
          Questions? Contact us at{" "}
          <a
            href="mailto:privacy@tapaddon.pe"
            className="transition-colors hover:text-primary"
            style={{ color: "#22C55E" }}
          >
            privacy@tapaddon.pe
          </a>
        </p>
      </div>
    </div>
  );
}
