import { parseISO, isWithinInterval } from 'date-fns'
import { getWeekRange, getMonthRange, getLast4Weeks, getLast6Months } from './dateHelpers'

// ─── Core Filters ────────────────────────────────────────────────
export const filterByDateRange = (expenses, start, end) =>
  expenses.filter(e => {
    try {
      return isWithinInterval(parseISO(e.date), { start, end })
    } catch { return false }
  })

export const filterByCategory = (expenses, category) =>
  expenses.filter(e => e.category?.toLowerCase() === category.toLowerCase())

export const sumExpenses = (expenses) =>
  expenses.reduce((sum, e) => sum + (parseFloat(e.price) || 0), 0)

// ─── Period Totals ────────────────────────────────────────────────
export const getWeeklySpending = (expenses) => {
  const { start, end } = getWeekRange()
  return sumExpenses(filterByDateRange(expenses, start, end))
}

export const getMonthlySpending = (expenses) => {
  const { start, end } = getMonthRange()
  return sumExpenses(filterByDateRange(expenses, start, end))
}

export const getAverageWeeklySpending = (expenses, weeks = 4) => {
  const weekRanges = getLast4Weeks().slice(0, weeks)
  const totals = weekRanges.map(w => sumExpenses(filterByDateRange(expenses, w.start, w.end)))
  return totals.reduce((a, b) => a + b, 0) / weeks
}

export const getAverageMonthlySpending = (expenses, months = 3) => {
  const monthRanges = getLast6Months().slice(-months)
  const totals = monthRanges.map(m => sumExpenses(filterByDateRange(expenses, m.start, m.end)))
  return totals.reduce((a, b) => a + b, 0) / months
}

// ─── Grocery ─────────────────────────────────────────────────────
export const getGrocerySpending = (expenses) => {
  const grocery = filterByCategory(expenses, 'grocery')
  return {
    weekly: getWeeklySpending(grocery),
    monthly: getMonthlySpending(grocery),
    total: sumExpenses(grocery),
    percentage: sumExpenses(expenses) > 0 ? (sumExpenses(grocery) / sumExpenses(expenses)) * 100 : 0
  }
}

export const getGroceryItemHistory = (expenses) => {
  const grocery = filterByCategory(expenses, 'grocery')
  const itemMap = {}
  grocery.forEach(e => {
    const key = e.item.toLowerCase().trim()
    if (!itemMap[key]) itemMap[key] = { name: e.item, prices: [], dates: [] }
    itemMap[key].prices.push(parseFloat(e.price))
    itemMap[key].dates.push(e.date)
  })
  return Object.values(itemMap)
    .filter(i => i.prices.length > 0)
    .map(i => ({
      name: i.name,
      lastPrice: i.prices[i.prices.length - 1],
      avgPrice: i.prices.reduce((a, b) => a + b, 0) / i.prices.length,
      minPrice: Math.min(...i.prices),
      maxPrice: Math.max(...i.prices),
      count: i.prices.length,
      lastDate: i.dates[i.dates.length - 1]
    }))
    .sort((a, b) => b.count - a.count)
}

// ─── Protein ─────────────────────────────────────────────────────
export const calcProteinItem = (item) => {
  const { purchaseCost, servings, proteinPerServing, usagePerDay } = item
  const cost = parseFloat(purchaseCost) || 0
  const srv = parseFloat(servings) || 1
  const protein = parseFloat(proteinPerServing) || 0
  const usage = parseFloat(usagePerDay) || 1

  const costPerServing = cost / srv
  const dailyCost = costPerServing * usage
  const dailyProtein = protein * usage
  const costPerGram = dailyProtein > 0 ? dailyCost / dailyProtein : 0
  const daysRemaining = srv / usage
  const remainingServings = srv

  return {
    costPerServing,
    dailyCost,
    dailyProtein,
    costPerGram,
    daysRemaining,
    remainingServings,
    weeklyCost: dailyCost * 7,
    monthlyCost: dailyCost * 30
  }
}

export const getTotalProteinStats = (proteinItems) => {
  const stats = proteinItems.map(calcProteinItem)
  return {
    totalDailyCost: stats.reduce((a, b) => a + b.dailyCost, 0),
    totalDailyProtein: stats.reduce((a, b) => a + b.dailyProtein, 0),
    totalWeeklyCost: stats.reduce((a, b) => a + b.weeklyCost, 0),
    totalMonthlyCost: stats.reduce((a, b) => a + b.monthlyCost, 0),
  }
}

// ─── Chart Data ───────────────────────────────────────────────────
export const getWeeklyChartData = (expenses) => {
  return getLast4Weeks().map(w => ({
    label: w.label,
    total: sumExpenses(filterByDateRange(expenses, w.start, w.end)),
    grocery: sumExpenses(filterByDateRange(filterByCategory(expenses, 'grocery'), w.start, w.end)),
    protein: sumExpenses(filterByDateRange(filterByCategory(expenses, 'protein'), w.start, w.end)),
  }))
}

export const getMonthlyChartData = (expenses) => {
  return getLast6Months().map(m => ({
    label: m.label,
    total: sumExpenses(filterByDateRange(expenses, m.start, m.end)),
    grocery: sumExpenses(filterByDateRange(filterByCategory(expenses, 'grocery'), m.start, m.end)),
    protein: sumExpenses(filterByDateRange(filterByCategory(expenses, 'protein'), m.start, m.end)),
  }))
}

export const getCategoryBreakdown = (expenses) => {
  const categoryMap = {}
  expenses.forEach(e => {
    const cat = e.category || 'other'
    if (!categoryMap[cat]) categoryMap[cat] = 0
    categoryMap[cat] += parseFloat(e.price) || 0
  })
  return Object.entries(categoryMap).map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

// ─── Alerts ───────────────────────────────────────────────────────
export const getSpendingAlerts = (expenses) => {
  const alerts = []
  const weeklySpend = getWeeklySpending(expenses)
  const avgWeekly = getAverageWeeklySpending(expenses)
  const monthlySpend = getMonthlySpending(expenses)
  const avgMonthly = getAverageMonthlySpending(expenses)
  const grocery = getGrocerySpending(expenses)

  if (avgWeekly > 0 && weeklySpend > avgWeekly * 1.2) {
    alerts.push({
      type: 'warning',
      message: `Weekly spend is ${Math.round(((weeklySpend / avgWeekly) - 1) * 100)}% above average`,
      detail: `$${weeklySpend.toFixed(2)} vs avg $${avgWeekly.toFixed(2)}`
    })
  }
  if (avgMonthly > 0 && monthlySpend > avgMonthly * 1.15) {
    alerts.push({
      type: 'warning',
      message: 'Monthly spending above average',
      detail: `$${monthlySpend.toFixed(2)} vs avg $${avgMonthly.toFixed(2)}`
    })
  }
  if (grocery.percentage > 40) {
    alerts.push({
      type: 'info',
      message: 'Grocery spending is elevated',
      detail: `${grocery.percentage.toFixed(0)}% of total spend`
    })
  }
  return alerts
}
