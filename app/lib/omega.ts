// A manual calendar date, interpreted as the start of that date in EVE time (UTC).
export function validOmegaDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '2000-01-01' && value <= '9999-12-31' &&
    Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
export function omegaStatus(date: string | null, now = Date.now()) {
  if (!date || !validOmegaDate(date)) return {tone: 'unknown', label: 'Nicht eingetragen'};
  const days = Math.ceil((Date.parse(`${date}T00:00:00Z`) - now) / 86_400_000);
  if (days <= 0) return {tone: 'expired', label: 'Eingetragenes Datum abgelaufen'};
  return {tone: days <= 7 ? 'urgent' : days <= 30 ? 'warning' : 'active', label: `Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}`};
}
