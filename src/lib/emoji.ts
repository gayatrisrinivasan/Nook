// A curated set for a money app, rather than the full Unicode list: every entry
// here is something people actually tag spending with. Keywords are what the
// search box matches on, so they include the words people reach for first
// ("uber" for the taxi, "netflix" for the TV).
export type EmojiGroup = { name: string; emojis: [emoji: string, keywords: string][] };

export const EMOJI_GROUPS: EmojiGroup[] = [
  {
    name: "Food & drink",
    emojis: [
      ["🍔", "burger fast food"], ["🍕", "pizza"], ["🍟", "fries chips"], ["🌮", "taco mexican"],
      ["🍜", "noodles ramen soup"], ["🍛", "curry rice meal"], ["🍱", "bento lunch"], ["🥗", "salad healthy"],
      ["🍞", "bread bakery"], ["🥐", "croissant bakery"], ["🍳", "eggs breakfast"], ["🧀", "cheese dairy"],
      ["🍎", "fruit apple"], ["🥦", "vegetables greens"], ["🛒", "groceries supermarket shopping"],
      ["☕", "coffee cafe chai tea"], ["🍵", "tea chai green"], ["🧃", "juice drink"], ["🥤", "soda drink cup"],
      ["🍺", "beer pub drinks"], ["🍷", "wine drinks"], ["🍰", "cake dessert"], ["🍦", "icecream dessert"],
      ["🍫", "chocolate sweets"], ["🍿", "popcorn snacks cinema"], ["🥡", "takeaway delivery swiggy zomato"],
    ],
  },
  {
    name: "Transport",
    emojis: [
      ["🚕", "taxi cab uber ola"], ["🚗", "car drive"], ["🚌", "bus"], ["🚆", "train rail"],
      ["🚇", "metro subway underground"], ["🛺", "auto rickshaw tuktuk"], ["🏍️", "motorbike scooter"],
      ["🚲", "bicycle cycle"], ["🛴", "scooter kick"], ["✈️", "flight plane travel"], ["🚢", "ferry boat ship"],
      ["⛽", "fuel petrol gas diesel"], ["🅿️", "parking"], ["🛣️", "toll highway road"], ["🔋", "charging ev electric"],
    ],
  },
  {
    name: "Home & bills",
    emojis: [
      ["🏠", "home house rent"], ["🏢", "apartment flat office"], ["🔑", "keys deposit rent"],
      ["🧾", "bill receipt invoice"], ["💡", "electricity power light"], ["🚿", "water shower"],
      ["🔥", "gas heating"], ["📶", "internet broadband wifi data"], ["📱", "phone mobile recharge"],
      ["📺", "tv cable netflix streaming"], ["🧹", "cleaning help maid"], ["🧺", "laundry washing"],
      ["🛠️", "repairs maintenance"], ["🪴", "plants garden home"], ["🛋️", "furniture sofa home"],
    ],
  },
  {
    name: "Shopping",
    emojis: [
      ["🛍️", "shopping retail"], ["👕", "clothes shirt apparel"], ["👗", "dress clothes"],
      ["👟", "shoes sneakers trainers"], ["👜", "bag handbag"], ["⌚", "watch accessories"],
      ["💄", "makeup cosmetics beauty"], ["🧴", "skincare toiletries"], ["💻", "laptop computer electronics"],
      ["🎧", "headphones audio electronics"], ["📷", "camera photography"], ["🎮", "games console gaming"],
      ["📚", "books reading"], ["🪑", "furniture chair"], ["🎁", "gift present"],
    ],
  },
  {
    name: "Fun & going out",
    emojis: [
      ["🎬", "movies cinema film"], ["🎵", "music spotify songs"], ["🎤", "concert karaoke gig"],
      ["🎟️", "tickets events"], ["🎨", "art hobby craft"], ["🎲", "games board hobby"],
      ["⚽", "football sports"], ["🏏", "cricket sports"], ["🏀", "basketball sports"],
      ["🏋️", "gym fitness workout"], ["🧘", "yoga wellness meditation"], ["🏊", "swimming pool sports"],
      ["🥳", "party celebration birthday"], ["🍻", "drinks night out friends"], ["🎳", "bowling arcade fun"],
    ],
  },
  {
    name: "Health",
    emojis: [
      ["💊", "medicine meds pharmacy tablets"], ["🩺", "doctor checkup clinic"], ["🏥", "hospital treatment"],
      ["🦷", "dentist teeth dental"], ["👓", "glasses optician eyes"], ["🧪", "lab tests diagnostics"],
      ["💉", "vaccine injection shot"], ["🩹", "firstaid bandage"], ["🧠", "therapy mental counselling"],
      ["🤰", "maternity pregnancy"], ["🩼", "physio recovery"],
    ],
  },
  {
    name: "Work & money",
    emojis: [
      ["💼", "salary work job briefcase"], ["🧑‍💻", "freelance coding client"], ["🏦", "bank savings deposit"],
      ["💰", "money income cash"], ["💵", "cash notes money"], ["🪙", "coins change savings"],
      ["📈", "investment growth returns"], ["🧮", "accounting tax filing"], ["🧑‍🏫", "tuition class teaching"],
      ["🎓", "education fees college school"], ["🖨️", "printing stationery office"], ["📮", "post courier shipping"],
      ["🤝", "consulting services contract"], ["🏷️", "other misc tag"], ["✨", "other extra misc"],
    ],
  },
  {
    name: "Travel",
    emojis: [
      ["🧳", "luggage trip travel"], ["🏨", "hotel stay accommodation"], ["🏖️", "beach holiday vacation"],
      ["⛰️", "mountains trek hiking"], ["🗺️", "tour sightseeing map"], ["🛂", "visa passport immigration"],
      ["🏕️", "camping outdoors"], ["🎒", "backpack trip"], ["🌍", "abroad international travel"],
    ],
  },
  {
    name: "People & pets",
    emojis: [
      ["👨‍👩‍👧", "family household kids"], ["👶", "baby childcare"], ["🧒", "kids children school"],
      ["🐶", "dog pet"], ["🐱", "cat pet"], ["🐾", "pet vet animal"], ["💇", "haircut salon grooming"],
      ["💅", "nails salon beauty"], ["🎂", "birthday celebration"], ["💐", "flowers gift occasion"],
      ["❤️", "charity donation giving"], ["🙏", "temple donation religious"],
    ],
  },
  {
    name: "Symbols",
    emojis: [
      ["⭐", "favourite star important"], ["🔴", "red"], ["🟠", "orange"], ["🟡", "yellow"], ["🟢", "green"],
      ["🔵", "blue"], ["🟣", "purple"], ["⚫", "black"], ["⚪", "white"], ["🔺", "up increase"],
      ["🔻", "down decrease"], ["♻️", "recycle sustainable"], ["🔒", "locked fixed"], ["📦", "misc other package"],
    ],
  },
];

const ALL = EMOJI_GROUPS.flatMap((g) => g.emojis.map(([e, k]) => ({ emoji: e, keywords: `${k} ${g.name}`.toLowerCase() })));

/** Substring match across keywords and category name. Empty query → no results. */
export function searchEmoji(query: string, limit = 60) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  return ALL.filter((e) => terms.every((t) => e.keywords.includes(t)))
    .slice(0, limit)
    .map((e) => e.emoji);
}

// Matches exactly one emoji, including multi-codepoint ones like 🧑‍💻 and 👨‍👩‍👧.
export function isSingleEmoji(s: string) {
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)];
  return graphemes.length === 1 && /\p{Extended_Pictographic}/u.test(s);
}

/** Anything pictographic — used to keep emoji out of fields that have their own picker. */
export const containsEmoji = (s: string) => /\p{Extended_Pictographic}/u.test(s);

/**
 * Strips emoji (and the joiners they leave behind) from free text. Leading space
 * goes too, so pasting "🍔 Food" lands as "Food" — but trailing space stays, or
 * you could never type the space in "Rent & bills".
 */
export const stripEmoji = (s: string) =>
  s
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]/gu, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "");
