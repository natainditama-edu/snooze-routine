export function formatClockTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatRemainingMilliseconds(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  return formatDurationSeconds(totalSec);
}

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseTimeMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const hours = Number(hStr);
  const minutes = Number(mStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 23 * 60;
  return hours * 60 + minutes;
}

export function isWithinBedtime(nowMinutes: number, bedtimeStart: string, bedtimeEnd: string): boolean {
  const start = parseTimeMinutes(bedtimeStart);
  const end = parseTimeMinutes(bedtimeEnd);
  if (start === end) return true;
  if (start < end) {
    return nowMinutes >= start && nowMinutes < end;
  }
  return nowMinutes >= start || nowMinutes < end;
}

export function getMinutesUntilBedtime(nowMinutes: number, bedtimeStart: string): number {
  const start = parseTimeMinutes(bedtimeStart);
  if (nowMinutes <= start) {
    return start - nowMinutes;
  }
  return 24 * 60 - nowMinutes + start;
}
