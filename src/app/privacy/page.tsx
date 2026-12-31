export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 text-sm leading-relaxed text-[#3a352e]">
      <h1 className="mb-5 text-xl font-bold text-[#231f1a]">Privacy policy</h1>

      <p className="mb-4">
        EarnTogether collects only what it needs to run your referral account: your name, phone
        number, a hashed password (we never store your password in plain text), the referral links
        you create, and a record of clicks, conversions, and points — including your approximate IP
        address, used only to detect spam and fraud on referral links.
      </p>
      <p className="mb-4">
        If you add a UPI ID to receive payouts, it is stored so we can process your redemption
        requests. We do not sell or share your personal data with third parties except the specific
        partner (e.g. ShopKart, SecureLife) whose offer you referred someone to, and only the
        minimum information needed to confirm that referral.
      </p>
      <p className="mb-4">
        You can ask us to delete your account and associated personal data at any time by contacting
        support. Points already earned are forfeited on deletion, as required to keep the ledger
        consistent for other users.
      </p>
      <p>This is a demo/early-stage product; this policy will be expanded as the platform grows.</p>
    </div>
  );
}
