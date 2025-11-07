import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import duration from 'dayjs/plugin/duration';

dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(duration);

export function formatDate(date: Date | string | number, format = 'YYYY-MM-DD'): string {
  return dayjs(date).format(format);
}

export function parseDate(dateString: string): Date {
  return dayjs(dateString).toDate();
}

export function getRelativeTime(date: Date | string | number): string {
  return dayjs(date).fromNow();
}

export function addDays(date: Date | string | number, days: number): Date {
  return dayjs(date).add(days, 'day').toDate();
}

export function subtractDays(date: Date | string | number, days: number): Date {
  return dayjs(date).subtract(days, 'day').toDate();
}

export function getDaysBetween(start: Date | string | number, end: Date | string | number): number {
  return dayjs(end).diff(dayjs(start), 'day');
}

export function isAfter(date: Date | string | number, compareWith: Date | string | number): boolean {
  return dayjs(date).isAfter(compareWith);
}

export function isBefore(date: Date | string | number, compareWith: Date | string | number): boolean {
  return dayjs(date).isBefore(compareWith);
}

export function isSameDay(date1: Date | string | number, date2: Date | string | number): boolean {
  return dayjs(date1).isSame(date2, 'day');
}

export function toUTC(date: Date | string | number): Date {
  return dayjs(date).utc().toDate();
}

export function formatDuration(milliseconds: number): string {
  return dayjs.duration(milliseconds).humanize();
}

export function parseUTCDate(dateString: string): Date {
  return dayjs.utc(dateString).toDate();
}

export function toLocalTime(date: Date | string | number, timezone?: string): Date {
  if (timezone) {
    return dayjs(date).tz(timezone).toDate();
  }
  return dayjs.utc(date).local().toDate();
}

export function startOfDay(date: Date | string | number): Date {
  return dayjs(date).startOf('day').toDate();
}

export function endOfDay(date: Date | string | number): Date {
  return dayjs(date).endOf('day').toDate();
}