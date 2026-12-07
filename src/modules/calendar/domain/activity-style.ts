export const CALENDAR_KINDS = ["personal", "work"] as const;
export type CalendarKind = (typeof CALENDAR_KINDS)[number];

export const ACTIVITY_ICONS = [
  "boxing-glove",
  "dumbbell",
  "bike",
  "footprints",
  "volleyball",
  "mountain",
  "heart-pulse",
  "salad",
  "pill",
  "stethoscope",
  "bed",
  "bath",
  "sparkles",
  "scissors",
  "shirt",
  "book-open",
  "graduation-cap",
  "languages",
  "pen-line",
  "brain",
  "lightbulb",
  "briefcase-business",
  "laptop",
  "presentation",
  "file-text",
  "mail",
  "phone",
  "users",
  "calendar-check",
  "code",
  "target",
  "house",
  "brush-cleaning",
  "shopping-cart",
  "cooking-pot",
  "utensils",
  "wrench",
  "sprout",
  "paw-print",
  "baby",
  "credit-card",
  "wallet",
  "piggy-bank",
  "receipt",
  "party-popper",
  "gift",
  "cake",
  "headphones",
  "film",
  "gamepad-2",
  "plane",
  "car",
  "coffee",
  "camera",
  "palette",
  "heart",
  "church",
  "trophy",
  "zap",
  "star",
] as const;
export type ActivityIcon = (typeof ACTIVITY_ICONS)[number];

export const ACTIVITY_COLORS = [
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "sky",
  "blue",
  "violet",
  "pink",
  "slate",
] as const;
export type ActivityColor = (typeof ACTIVITY_COLORS)[number];

const ICONS: ReadonlySet<string> = new Set(ACTIVITY_ICONS);
const COLORS: ReadonlySet<string> = new Set(ACTIVITY_COLORS);

export function isActivityIcon(value: string): value is ActivityIcon {
  return ICONS.has(value);
}

export function isActivityColor(value: string): value is ActivityColor {
  return COLORS.has(value);
}
