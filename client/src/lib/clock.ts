// Fixed "current moment" for the prototype so prep timing, pacing, and the
// markdown engine all demo against a consistent clock: today at 4:00 PM.
// Store hours run 7:00 AM – 8:00 PM.
export const NOW = (() => {
  const d = new Date();
  d.setHours(16, 0, 0, 0);
  return d;
})();

export const STORE_OPEN_HOUR = 7;
export const STORE_CLOSE_HOUR = 20; // 8:00 PM

export function nowHourDecimal(): number {
  return NOW.getHours() + NOW.getMinutes() / 60;
}

// Build a Date for today at a given decimal hour (e.g. 10.75 → 10:45 AM).
export function todayAt(decimalHour: number): Date {
  const d = new Date(NOW);
  const h = Math.floor(decimalHour);
  const m = Math.round((decimalHour - h) * 60);
  d.setHours(h, m, 0, 0);
  return d;
}

export function fmtClock(decimalHour: number): string {
  const h24 = Math.floor(decimalHour);
  const m = Math.round((decimalHour - h24) * 60);
  const am = h24 < 12;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')} ${am ? 'AM' : 'PM'}`;
}

export function fmtClockShort(decimalHour: number): string {
  const h24 = Math.floor(decimalHour);
  const m = Math.round((decimalHour - h24) * 60);
  const am = h24 < 12;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return m === 0 ? `${h}${am ? 'a' : 'p'}` : `${h}:${String(m).padStart(2, '0')}${am ? 'a' : 'p'}`;
}

export function fmtDuration(hours: number): string {
  if (hours < 0) return '0 min';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}
