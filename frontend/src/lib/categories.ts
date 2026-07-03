// Preset palette for the category color picker — warm tones that match the design.
export const CATEGORY_PALETTE = [
  "rgb(239,156,102)",
  "rgb(252,220,148)",
  "rgb(120,171,168)",
  "rgb(200,207,160)",
  "rgb(224,122,95)",
  "rgb(230,168,174)",
  "rgb(178,164,200)",
  "rgb(150,180,140)",
];

export const DEFAULT_CATEGORY_COLOR = CATEGORY_PALETTE[0];

// A category's card fill is its color at 50% alpha. Handles rgb(r,g,b) and #rrggbb.
export function fillFromColor(color: string): string {
  const rgb = color.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, 0.5)`;
  const hex = color.match(/^#([0-9a-fA-F]{6})$/);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0.5)`;
  }
  return color;
}
