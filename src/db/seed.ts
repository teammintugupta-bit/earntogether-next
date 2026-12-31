import { db } from "./index";
import { offers } from "./schema";

const OFFERS = [
  { id: "shopkart", name: "ShopKart", category: "Online Shopping", color: "#d1692f", initials: "SK", description: "General e-commerce — fashion, electronics, home.", pointsPerConversion: 40, payoutLabel: "₹20 per signup" },
  { id: "securelife", name: "SecureLife Insurance", category: "Insurance", color: "#2f7d5e", initials: "SL", description: "Term & health insurance plans for families.", pointsPerConversion: 150, payoutLabel: "₹75 per policy lead" },
  { id: "wealthgrow", name: "WealthGrow", category: "Investing & Savings", color: "#2e5aa8", initials: "WG", description: "Mutual funds and recurring deposit app.", pointsPerConversion: 100, payoutLabel: "₹50 per activated account" },
  { id: "skillup", name: "SkillUp Academy", category: "Online Courses", color: "#8a3fa0", initials: "SA", description: "Skill courses in tailoring, computers, spoken English.", pointsPerConversion: 60, payoutLabel: "₹30 per enrolment" },
  { id: "quickpay", name: "QuickPay Card", category: "Credit Card", color: "#b2222d", initials: "QP", description: "No-fee credit card for first-time users.", pointsPerConversion: 200, payoutLabel: "₹100 per approved card" },
  { id: "freshmart", name: "FreshMart Grocery", category: "Grocery Delivery", color: "#c98a12", initials: "FM", description: "Daily grocery delivery subscription.", pointsPerConversion: 30, payoutLabel: "₹15 per first order" },
];

async function main() {
  for (const offer of OFFERS) {
    await db
      .insert(offers)
      .values(offer)
      .onDuplicateKeyUpdate({ set: offer });
  }
  console.log(`Seeded ${OFFERS.length} offers.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
