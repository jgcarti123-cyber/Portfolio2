// Groups GitHub's daily contributions into the weeks the home page draws as dunes. Pure, so it can be tested.

export type DayCount = { date: string; count: number };
export type Week = { from: string; to: string; count: number };
export type WeekYear = {
  weeks: Week[];
  total: number;
  /** "since April", or "in the last year" once there is more history than a year. */
  since: string;
  /** Month names, each over the first week that reaches into it. */
  months: { label: string; week: number }[];
};

const MOST = 53;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  day(iso).toLocaleDateString("en-US", { timeZone: "UTC", ...options });

/** Weeks run Sunday to Saturday as on GitHub, from the first contribution on. Days must be in order. */
export function toWeekYear(days: DayCount[]): WeekYear | null {
  const first = days.findIndex((d) => d.count > 0);
  if (first < 0) return null;
  const all: Week[] = [];
  for (const d of days.slice(first)) {
    if (!all.length || day(d.date).getUTCDay() === 0) all.push({ from: d.date, to: d.date, count: 0 });
    const week = all[all.length - 1];
    week.to = d.date;
    week.count += d.count;
  }
  const weeks = all.slice(-MOST);
  const months: WeekYear["months"] = [];
  weeks.forEach((w, i) => {
    const label = format(w.to, { month: "short" });
    if (months[months.length - 1]?.label !== label) months.push({ label, week: i });
  });
  return {
    weeks,
    total: weeks.reduce((n, w) => n + w.count, 0),
    since: all.length > MOST ? "in the last year" : `since ${format(weeks[0].from, { month: "long" })}`,
    months,
  };
}

/** "Aug 9 to 15", or "Aug 30 to Sep 5" across two months. */
export function weekText({ from, to }: Week) {
  const start = format(from, { month: "short", day: "numeric" });
  if (from === to) return start;
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${start} to ${format(to, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" })}`;
}
