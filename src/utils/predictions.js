import { getHours, getDay, parseISO, differenceInDays } from 'date-fns'

const HOUR_LABELS = {
  morning: [6, 7, 8, 9, 10],
  lunch: [11, 12, 13, 14],
  afternoon: [15, 16, 17],
  evening: [18, 19, 20, 21],
}

const getCurrentTimeSlot = () => {
  const h = getHours(new Date())
  if (HOUR_LABELS.morning.includes(h)) return 'morning'
  if (HOUR_LABELS.lunch.includes(h)) return 'lunch'
  if (HOUR_LABELS.afternoon.includes(h)) return 'afternoon'
  if (HOUR_LABELS.evening.includes(h)) return 'evening'
  return null
}

const getCurrentDayOfWeek = () => getDay(new Date()) // 0=Sun, 6=Sat

// Count how many times an item appears within a time slot
const countByTimeSlot = (expenses, item, slot) => {
  return expenses.filter(e => {
    const itemMatch = e.item.toLowerCase() === item.toLowerCase()
    const h = getHours(parseISO(e.date))
    const slotMatch = HOUR_LABELS[slot]?.includes(h)
    return itemMatch && slotMatch
  }).length
}

// Count how many times an item appears on a given day of week
const countByDayOfWeek = (expenses, item, day) => {
  return expenses.filter(e => {
    const itemMatch = e.item.toLowerCase() === item.toLowerCase()
    const d = getDay(parseISO(e.date))
    return itemMatch && d === day
  }).length
}

// Get top N most frequent items
export const getTopItems = (expenses, n = 10) => {
  const freq = {}
  expenses.forEach(e => {
    const key = e.item.toLowerCase().trim()
    if (!freq[key]) freq[key] = { item: e.item, category: e.category, price: e.price, count: 0, lastDate: e.date }
    freq[key].count++
    if (e.date > freq[key].lastDate) {
      freq[key].lastDate = e.date
      freq[key].price = e.price
    }
  })
  return Object.values(freq).sort((a, b) => b.count - a.count).slice(0, n)
}

// Score each item for likelihood of purchase right now
export const getPredictions = (expenses, smartButtons = []) => {
  const timeSlot = getCurrentTimeSlot()
  const dayOfWeek = getCurrentDayOfWeek()
  const topItems = getTopItems(expenses, 15)

  const scored = topItems.map(item => {
    let score = item.count * 2  // base: frequency

    // Time-slot bonus
    if (timeSlot) {
      const slotCount = countByTimeSlot(expenses, item.item, timeSlot)
      score += slotCount * 3
    }

    // Day-of-week bonus
    const dayCount = countByDayOfWeek(expenses, item.item, dayOfWeek)
    score += dayCount * 2

    // Recency bonus (bought in last 3 days)
    const daysSince = differenceInDays(new Date(), parseISO(item.lastDate))
    if (daysSince <= 1) score += 5
    else if (daysSince <= 3) score += 2
    else if (daysSince > 14) score -= 3  // stale

    // Penalty if already a smart button
    const isSmartButton = smartButtons.some(
      b => b.defaultItem.toLowerCase() === item.item.toLowerCase()
    )
    if (isSmartButton) score -= 10

    return { ...item, score, timeSlot, reason: getReason(item, timeSlot, dayCount, daysSince) }
  })

  return scored
    .filter(i => i.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
}

const getReason = (item, timeSlot, dayCount, daysSince) => {
  if (daysSince <= 1) return 'Bought recently'
  if (timeSlot === 'morning' && item.item.toLowerCase().includes('coffee')) return 'Morning habit'
  if (timeSlot === 'lunch') return 'Lunch time'
  if (dayCount >= 2) return 'Weekday pattern'
  if (item.count >= 5) return 'Frequent purchase'
  return 'Based on history'
}

export const getTimeBasedSuggestions = () => {
  const slot = getCurrentTimeSlot()
  const suggestions = {
    morning: [
      { item: 'Coffee', category: 'food', price: 5.5, reason: 'Morning ritual' },
      { item: 'Breakfast', category: 'food', price: 8, reason: 'Morning meal' }
    ],
    lunch: [
      { item: 'Lunch', category: 'food', price: 12, reason: 'Lunch time' },
      { item: 'Coffee', category: 'food', price: 5.5, reason: 'Afternoon pick-me-up' }
    ],
    afternoon: [
      { item: 'Snack', category: 'food', price: 3, reason: 'Afternoon snack' },
    ],
    evening: [
      { item: 'Dinner', category: 'food', price: 15, reason: 'Evening meal' }
    ]
  }
  return slot ? suggestions[slot] || [] : []
}
