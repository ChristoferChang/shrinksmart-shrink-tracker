export function money(n: number, opts: { cents?: boolean } = {}): string {
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : 0,
  });
}

export function signedMoney(n: number): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${money(Math.abs(n))}`;
}

export function num(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function pct(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits)}%`;
}

export function signedPct(n: number, digits = 0): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${(Math.abs(n) * 100).toFixed(digits)}%`;
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function weekday(d: Date): string {
  return WEEKDAY[d.getDay()];
}

export function shortDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function hourLabel(h: number): string {
  const am = h < 12;
  const base = h % 12 === 0 ? 12 : h % 12;
  return `${base}${am ? 'a' : 'p'}`;
}

export function hourLabelLong(h: number): string {
  const am = h < 12;
  const base = h % 12 === 0 ? 12 : h % 12;
  return `${base}:00 ${am ? 'AM' : 'PM'}`;
}
