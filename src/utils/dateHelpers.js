import {
  startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  isWithinInterval, format, parseISO, subWeeks, subMonths,
  eachDayOfInterval, eachWeekOfInterval, getDay, getHours,
  isToday, isYesterday, differenceInDays, addDays
} from 'date-fns'

export const TODAY = () => new Date()

export const getWeekRange = (date = new Date()) => ({
  start: startOfWeek(date, { weekStartsOn: 1 }),
  end: endOfWeek(date, { weekStartsOn: 1 })
})

export const getMonthRange = (date = new Date()) => ({
  start: startOfMonth(date),
  end: endOfMonth(date)
})

export const isInCurrentWeek = (dateStr) => {
  const { start, end } = getWeekRange()
  return isWithinInterval(parseISO(dateStr), { start, end })
}

export const isInCurrentMonth = (dateStr) => {
  const { start, end } = getMonthRange()
  return isWithinInterval(parseISO(dateStr), { start, end })
}

export const isInWeek = (dateStr, weekOffset = 0) => {
  const refDate = subWeeks(new Date(), weekOffset)
  const { start, end } = getWeekRange(refDate)
  return isWithinInterval(parseISO(dateStr), { start, end })
}

export const isInMonth = (dateStr, monthOffset = 0) => {
  const refDate = subMonths(new Date(), monthOffset)
  const { start, end } = getMonthRange(refDate)
  return isWithinInterval(parseISO(dateStr), { start, end })
}

export const formatDate = (dateStr) => {
  const date = parseISO(dateStr)
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  if (differenceInDays(new Date(), date) < 7) return format(date, 'EEEE')
  return format(date, 'MMM d')
}

export const formatDateTime = (dateStr) => format(parseISO(dateStr), 'MMM d, h:mm a')

export const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '$0.00'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(amount)
}

export const getDayOfWeek = (dateStr) => getDay(parseISO(dateStr))

export const getHourOfDay = (dateStr) => getHours(parseISO(dateStr))

export const getLast7Days = () => {
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), i <= 6 ? (6 - i) : i)
    days.push(format(addDays(new Date(), -i), 'yyyy-MM-dd'))
  }
  return days
}

export const getLast4Weeks = () => {
  const weeks = []
  for (let i = 3; i >= 0; i--) {
    const refDate = subWeeks(new Date(), i)
    weeks.push({
      label: i === 0 ? 'This Week' : `${i}w ago`,
      start: startOfWeek(refDate, { weekStartsOn: 1 }),
      end: endOfWeek(refDate, { weekStartsOn: 1 })
    })
  }
  return weeks
}

export const getLast6Months = () => {
  const months = []
  for (let i = 5; i >= 0; i--) {
    const refDate = subMonths(new Date(), i)
    months.push({
      label: format(refDate, 'MMM'),
      start: startOfMonth(refDate),
      end: endOfMonth(refDate)
    })
  }
  return months
}

export const toDateString = (date = new Date()) => format(date, 'yyyy-MM-dd')
export const toISOString = (date = new Date()) => date.toISOString()
