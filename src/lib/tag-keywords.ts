// Instant, free, offline tag guesses for common Indian merchants/words.
// Only matches if the user HAS a tag with one of the listed names (case-insensitive).
const RULES: [RegExp, string[]][] = [
  [/\b(swiggy|zomato|domino'?s|pizza|burger|kfc|mcd|mcdonald'?s|restaurant|cafe|coffee|chai|tea|lunch|dinner|breakfast|snacks?|biryani|food|starbucks|dine|dining|eat(ing)? out)\b/i, ["food", "eating out", "dining"]],
  [/\b(blinkit|zepto|bigbasket|instamart|dmart|jiomart|grocer(y|ies)|vegetables?|veggies|milk|fruits?|kirana)\b/i, ["groceries", "grocery"]],
  [/\b(uber|ola|rapido|metro|bus|auto|cab|taxi|petrol|diesel|fuel|train|irctc|parking|toll|fastag)\b/i, ["transport", "travel", "commute", "fuel"]],
  [/\b(rent|landlord|pg|hostel)\b/i, ["rent"]],
  [/\b(electricity|wifi|wi-fi|broadband|internet|recharge|jio|airtel|bsnl|dth|postpaid|prepaid|bills?)\b/i, ["bills", "utilities"]],
  [/\b(amazon|flipkart|myntra|ajio|meesho|nykaa|shopping|clothes|shoes)\b/i, ["shopping"]],
  [/\b(netflix|prime video|hotstar|spotify|movies?|bookmyshow|pvr|inox|concert|games?|steam)\b/i, ["entertainment", "subscriptions"]],
  [/\b(meds?|medicines?|pharmacy|pharmeasy|1mg|apollo|doctor|hospital|clinic|dentist|tablets?|gym)\b/i, ["health", "medical"]],
  [/\b(salary|payroll|stipend)\b/i, ["salary"]],
  [/\b(freelance|client|invoice|gig)\b/i, ["freelance"]],
  [/\b(gift|shagun)\b/i, ["gift", "gifts"]],
];

export function keywordTag(title: string, tags: { id: string; name: string }[]): string | null {
  for (const [re, names] of RULES) {
    if (!re.test(title)) continue;
    const hit = tags.find((t) => names.includes(t.name.toLowerCase()));
    if (hit) return hit.id;
  }
  return null;
}
