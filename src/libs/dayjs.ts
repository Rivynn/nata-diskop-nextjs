import dayjs from 'dayjs'
import 'dayjs/locale/id'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'

dayjs.locale('id')
dayjs.extend(customParseFormat)
dayjs.extend(isSameOrAfter)
dayjs.extend(isSameOrBefore)
dayjs.extend(relativeTime)
dayjs.extend(utc)

export type DateInput = string | Date | number | null | undefined

export function parseDate(input: DateInput) {
  if (input === null || input === undefined || input === '') return null
  const parsed = dayjs(input)
  return parsed.isValid() ? parsed : null
}

export function formatDate(input: DateInput, format = 'DD MMM YYYY', fallback = '-'): string {
  const parsed = parseDate(input)
  return parsed ? parsed.format(format) : fallback
}

export function formatDateTime(
  input: DateInput,
  format = 'DD MMM YYYY, HH:mm',
  fallback = '-'
): string {
  const parsed = parseDate(input)
  return parsed ? parsed.format(format) : fallback
}

export function formatRelativeTime(input: DateInput, fallback = '-'): string {
  const parsed = parseDate(input)
  return parsed ? parsed.fromNow() : fallback
}

export function toIsoString(input: DateInput): string | null {
  const parsed = parseDate(input)
  return parsed ? parsed.toISOString() : null
}

export { dayjs }
