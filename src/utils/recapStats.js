const getDate = (activity) => new Date(activity.start_date_local || activity.start_date || activity.date)

export function getMostRecentYear(activities = []) {
  if (!activities.length) return new Date().getFullYear()
  return Math.max(...activities.map((a) => getDate(a).getFullYear()).filter(Number.isFinite))
}

export function calculateRecap(activities = [], year = getMostRecentYear(activities)) {
  const rows = activities.filter((a) => getDate(a).getFullYear() === Number(year))
  const distance = (a) => Number(a.distance) || 0 // Strava API and CSV both use metres.
  const moving = (a) => Number(a.moving_time) || 0 // seconds
  const elevation = (a) => Number(a.total_elevation_gain ?? a.elevation_gain) || 0
  const byType = new Map()
  const monthly = Array.from({ length: 12 }, (_, i) => ({ month: new Date(2000, i, 1).toLocaleString('en', { month: 'short' }), activities: 0, distance: 0 }))
  const dates = new Set()
  let biggestElevationDay = { date: null, elevation: 0 }
  const elevationsByDay = new Map()
  const times = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 }
  const triathlon = {
    swim: { sessions: 0, distanceM: 0, movingSeconds: 0, elevationM: 0 },
    bike: { sessions: 0, distanceM: 0, movingSeconds: 0, elevationM: 0 },
    run: { sessions: 0, distanceM: 0, movingSeconds: 0, elevationM: 0 },
  }
  for (const a of rows) {
    const type = a.sport_type || a.type || 'Other'
    const typeLower = String(type).toLowerCase()
    const discipline = typeLower.includes('swim') ? triathlon.swim
      : (typeLower.includes('ride') || typeLower.includes('bike') || typeLower.includes('cycl')) ? triathlon.bike
        : typeLower.includes('run') ? triathlon.run : null
    if (discipline) {
      discipline.sessions += 1
      discipline.distanceM += distance(a)
      discipline.movingSeconds += moving(a)
      if (discipline !== triathlon.swim) discipline.elevationM += elevation(a)
    }
    const stats = byType.get(type) || { type, count: 0, distance: 0 }
    stats.count += 1; stats.distance += distance(a); byType.set(type, stats)
    const date = getDate(a)
    monthly[date.getMonth()].activities += 1; monthly[date.getMonth()].distance += distance(a) / 1000
    const day = date.toISOString().slice(0, 10); dates.add(day)
    elevationsByDay.set(day, (elevationsByDay.get(day) || 0) + elevation(a))
    const hour = date.getHours()
    times[hour >= 5 && hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 21 ? 'Evening' : 'Night'] += 1
  }
  for (const [date, value] of elevationsByDay) if (value > biggestElevationDay.elevation) biggestElevationDay = { date, elevation: value }
  const sortedDates = [...dates].sort()
  let streak = 0, longestStreak = 0, previous = null
  for (const date of sortedDates) {
    const current = new Date(`${date}T00:00:00Z`)
    const gap = previous ? (current - previous) / 86400000 : Infinity
    streak = gap === 1 ? streak + 1 : 1
    longestStreak = Math.max(longestStreak, streak); previous = current
  }
  const sports = [...byType.values()].sort((a, b) => b.count - a.count).map((s) => ({ ...s, percentage: rows.length ? Math.round(s.count / rows.length * 100) : 0 }))
  const longestActivity = rows.reduce((best, a) => distance(a) > distance(best || {}) ? a : best, null)
  const mostActiveMonth = monthly.reduce((best, m) => m.activities > best.activities ? m : best, monthly[0])
  const favoriteTime = Object.entries(times).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Morning'
  const movingSeconds = rows.reduce((sum, a) => sum + moving(a), 0)
  const triathlonRatios = (swimKm, bikeKm, runKm) => ({ Swim: triathlon.swim.distanceM / (swimKm * 1000), Bike: triathlon.bike.distanceM / (bikeKm * 1000), Run: triathlon.run.distanceM / (runKm * 1000) })
  const halfRatios = triathlonRatios(1.9, 90, 21.1)
  const fullRatios = triathlonRatios(3.8, 180, 42.2)
  const limitingDiscipline = (ratios) => Object.entries(ratios).sort((a, b) => a[1] - b[1])[0]?.[0] || 'Swim'
  triathlon.halfIronman = { count: Math.floor(Math.min(...Object.values(halfRatios))), limitingDiscipline: limitingDiscipline(halfRatios) }
  triathlon.fullIronman = { count: Math.floor(Math.min(...Object.values(fullRatios))), limitingDiscipline: limitingDiscipline(fullRatios) }
  return {
    year: Number(year), activityCount: rows.length, distanceKm: rows.reduce((s, a) => s + distance(a), 0) / 1000,
    movingSeconds, movingHours: Math.floor(movingSeconds / 3600), movingMinutes: Math.floor(movingSeconds % 3600 / 60),
    elevationM: rows.reduce((s, a) => s + elevation(a), 0), sports, topSport: sports[0] || { type: '—', percentage: 0, count: 0 },
    activeDays: dates.size, longestStreak, monthly, mostActiveMonth, longestActivity,
    biggestElevationDay, favoriteTime, triathlon,
  }
}
