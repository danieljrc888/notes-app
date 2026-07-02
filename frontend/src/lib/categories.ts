export const CATEGORIES = [
  { name: "Random Thoughts", color: "rgb(239,156,102)", fill: "rgba(239,156,102,0.5)" },
  { name: "School", color: "rgb(252,220,148)", fill: "rgba(252,220,148,0.5)" },
  { name: "Personal", color: "rgb(120,171,168)", fill: "rgba(120,171,168,0.5)" },
  { name: "Drama", color: "rgb(200,207,160)", fill: "rgba(200,207,160,0.5)" },
] as const;

export type CategoryName = (typeof CATEGORIES)[number]["name"];

export const DEFAULT_CATEGORY: CategoryName = "Random Thoughts";

export function colorOf(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.color ?? CATEGORIES[0].color;
}

export function fillOf(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.fill ?? CATEGORIES[0].fill;
}
