const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_MS = 86400000;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

// "today" / "yesterday" / "July 16"
export function friendlyDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / DAY_MS);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

// "8:39pm"
export function friendlyTime(iso: string): string {
  const d = new Date(iso);
  const hours = d.getHours();
  const h = hours % 12 === 0 ? 12 : hours % 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}${hours < 12 ? "am" : "pm"}`;
}
