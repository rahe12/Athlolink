"use client";
import PageShell from "../../components/PageShell";
import { useTheme } from "../../components/ThemeProvider";

const sections = [
  {
    title: "1. Information We Collect",
    content: `We collect information you provide directly when creating an account, completing verification, or using our services. This includes:
    
• Identity information: name, email, phone number, date of birth
• Verification documents: encrypted Passport/NID images retained in the document vault for manual administrator review
• Athletic data: CV combine test recordings, performance statistics, combine scores
• Profile information: bio, playing position, academy affiliation, highlight videos
• Payment information: processed via third-party providers (MTN MoMo, M-Pesa, Flutterwave); we do not store payment card data`,
  },
  {
    title: "2. How We Use Your Information",
    content: `We use collected information to:

• Provide and improve the AthloLink platform and services
• Verify athlete identity through our L0–L4 Trust Ladder system
• Match athletes with scout partners and scholarship opportunities via our dispatch engine
• Process payments for verification and subscription services
• Send platform notifications, scout activity alerts, and opportunity matches
• Comply with legal obligations and prevent fraud`,
  },
  {
    title: "3. Data Sharing",
    content: `We share your information only in these circumstances:

• With scout partners: verified profile data (not raw identity documents) is shared with approved scout organizations when you opt into the dispatch system
• With verification providers: no automated identity verification provider is currently connected
• With payment processors: billing information is shared with MTN MoMo, Airtel Money, M-Pesa, and Flutterwave for payment processing
• Legal compliance: when required by law or to protect rights and safety
• We do not sell your personal data to any third party.`,
  },
  {
    title: "4. Athlete Data Sovereignty",
    content: `Athletes own their verified credentials. This means:

• Your verified profile data is portable — you can export it at any time
• No academy, club, or organization can claim ownership of your AthloLink credentials
• You may withdraw consent for scout dispatch at any time from your profile settings
• You may request full account deletion, which removes all personal data within 30 days`,
  },
  {
    title: "5. Data Security",
    content: `We implement industry-standard security measures:

• All data transmitted via TLS/HTTPS encryption
• Identity documents processed in encrypted environments with zero raw storage after verification
• Biometric data is converted to mathematical templates — original images are not retained
• Regular security audits and penetration testing
• Access controls: minimal access principle for all staff`,
  },
  {
    title: "6. Cookies & Tracking",
    content: `We use essential cookies to operate the platform (session management, authentication). We do not use advertising tracking cookies. Analytics cookies (if used) are anonymized and opt-out is available via your account settings.`,
  },
  {
    title: "7. Your Rights",
    content: `Depending on your location, you have the right to:

• Access the personal data we hold about you
• Correct inaccurate data
• Request deletion of your data
• Object to or restrict certain processing
• Data portability (receive your data in a structured format)

To exercise any of these rights, contact privacy@athlolink.com`,
  },
  {
    title: "8. Contact",
    content: `Privacy Officer: AthloLink Ltd
Address: Kigali, Rwanda
Email: privacy@athlolink.com

This policy was last updated: November 2026`,
  },
];

export default function PrivacyPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const head = dark ? "text-white" : "text-[#0A1A0A]";
  const sub  = dark ? "text-white/50" : "text-black/50";
  const cardBg = dark ? "bg-[#0F0F0F] border-white/8" : "bg-white border-black/6";

  return (
    <PageShell
      badge="Legal"
      title="Privacy Policy"
      subtitle="How AthloLink collects, uses, and protects your personal information."
    >
      <section className={`py-24 ${dark ? "bg-[#0A0A0A]" : "bg-[#F4F9F4]"}`}>
        <div className="mx-auto max-w-3xl px-5 lg:px-10">
          <div className={`mb-8 rounded-2xl border border-[#1DB954]/20 bg-[#1DB954]/5 p-5`}>
            <p className={`text-sm leading-relaxed ${sub}`}>
              <span className="font-bold text-[#1DB954]">Effective date:</span> November 15, 2026. 
              AthloLink is committed to protecting athlete data sovereignty. Athletes own their verified credentials — no academy, club, or platform can claim them.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            {sections.map((section) => (
              <div key={section.title} className={`rounded-2xl border p-6 ${cardBg}`}>
                <h2 className={`text-lg font-black mb-4 ${head}`}>{section.title}</h2>
                <div className={`text-sm leading-relaxed whitespace-pre-line ${sub}`}>{section.content}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
