export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

function splitISO(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m, d];
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = splitISO(iso);
  return toISODate(new Date(y, m - 1, d + days));
}

// "25/12/2026" -> "2026-12-25" (ou null se a data não existir)
export function parseDateBR(text = ''): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const dd = Number(match[1]);
  const mm = Number(match[2]);
  const yyyy = Number(match[3]);
  const date = new Date(yyyy, mm - 1, dd);
  if (date.getFullYear() !== yyyy || date.getMonth() !== mm - 1 || date.getDate() !== dd) {
    return null;
  }
  return toISODate(date);
}

export function formatDateBR(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const [y1, m1, d1] = splitISO(checkIn);
  const [y2, m2, d2] = splitISO(checkOut);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

// "2026-12-25" -> objeto Date (meia-noite no horário local)
export function fromISODate(iso: string): Date {
  const [y, m, d] = splitISO(iso);
  return new Date(y, m - 1, d);
}
