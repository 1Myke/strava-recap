import Papa from 'papaparse'

const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')
function value(row, aliases) {
  const key = Object.keys(row).find((candidate) => aliases.includes(norm(candidate)))
  return key ? row[key] : undefined
}

export function parseActivitiesCsv(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: ({ data, errors }) => {
      if (errors.length && !data.length) return reject(new Error(errors[0].message))
      const activities = data.map((row) => {
        const rawDate = value(row, ['activitydate', 'startdate', 'date'])
        const distanceText = value(row, ['distance'])
        const rawDistance = typeof distanceText === 'string' ? parseFloat(distanceText.replace(/,/g, '')) || 0 : Number(distanceText) || 0
        const distanceUnit = typeof distanceText === 'string' ? distanceText.toLowerCase() : ''
        // Strava's archive CSV uses kilometres for metric exports; explicit miles are also supported.
        const distance = rawDistance * (distanceUnit.includes('mi') ? 1609.344 : distanceUnit.includes('km') ? 1000 : 1000)
        const movingRaw = value(row, ['movingtime', 'movingtimehms']) || 0
        let moving_time = Number(movingRaw) || 0
        if (typeof movingRaw === 'string' && movingRaw.includes(':')) moving_time = movingRaw.split(':').reduce((total, part) => total * 60 + (Number(part) || 0), 0)
        const type = value(row, ['activitytype', 'sporttype', 'type']) || 'Other'
        return { name: value(row, ['activityname', 'name']) || 'Activity', type, sport_type: type, start_date_local: rawDate ? new Date(rawDate).toISOString() : '', distance, moving_time, total_elevation_gain: Number(String(value(row, ['elevationgain', 'totalelevationgain']) || '0').replace(/,/g, '')) || 0 }
      }).filter((a) => a.start_date_local && Number.isFinite(new Date(a.start_date_local).getTime()))
      if (!activities.length) return reject(new Error('No valid activity rows found. Make sure this is your Strava activities.csv export.'))
      resolve(activities)
    }, error: reject })
  })
}
