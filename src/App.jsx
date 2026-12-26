import { useMemo, useRef, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowRight, Bike, Check, ChevronDown, CircleHelp, Clock3, FileUp, Footprints, Flame, Heart, LockKeyhole, Mountain, ShieldCheck, Share2, Sparkles, Trophy, Upload, X } from 'lucide-react'
import { toBlob, toPng } from 'html-to-image'
import JSZip from 'jszip'
import { calculateRecap, getMostRecentYear } from './utils/recapStats'
import { parseActivitiesCsv } from './utils/csv'
const fmt = (n, digits = 0) => new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(n || 0)
const demoData = () => {
  const sports = ['Run', 'Ride', 'Run', 'Hike', 'Run', 'Ride', 'Swim', 'Run']
  const names = ['Morning miles', 'River loop', 'Easy shakeout', 'Ridge trail', 'Tempo day', 'Weekend spin', 'Pool laps', 'Long run']
  const rows = []
  const start = new Date(new Date().getFullYear(), 0, 3)
  for (let week = 0; week < 45; week++) for (const day of [0, 2, 4, 6].slice(0, week % 5 === 0 ? 2 : 3)) {
    const date = new Date(start); date.setDate(start.getDate() + week * 7 + day)
    if (date.getFullYear() !== start.getFullYear()) continue
    const i = (week + day) % sports.length
    rows.push({ name: names[i], type: sports[i], sport_type: sports[i], start_date_local: new Date(date.setHours(6 + i % 4 * 3, 10)).toISOString(), distance: (sports[i] === 'Ride' ? 24 : sports[i] === 'Swim' ? 1.8 : sports[i] === 'Hike' ? 9 : 6 + (week % 7) * 1.15) * 1000, moving_time: 2700 + i * 440, total_elevation_gain: sports[i] === 'Hike' ? 520 : 70 + i * 24 })
  }
  return rows
}

function App() {
  const [activities, setActivities] = useState([])
  const [athlete, setAthlete] = useState(null)
  const [year, setYear] = useState(new Date().getFullYear())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dragging, setDragging] = useState(false)
  const [demo, setDemo] = useState(false)
  const [view, setView] = useState('overview')
  const [selectedFile, setSelectedFile] = useState('')
  const fileRef = useRef(null)

  const recap = useMemo(() => calculateRecap(activities, year), [activities, year])
  const years = useMemo(() => [...new Set(activities.map((a) => new Date(a.start_date_local || a.start_date).getFullYear()).filter(Number.isFinite))].sort((a, b) => b - a), [activities])

  async function loadCsv(file) {
    if (!file) return
    setBusy(true); setError(''); setNotice(''); setSelectedFile(file.name)
    try { const data = await parseActivitiesCsv(file); setActivities(data); setAthlete({ name: 'Your year' }); setYear(getMostRecentYear(data)); setDemo(false); setView('overview'); setNotice(`${data.length} activities imported from ${file.name}`) }
    catch (e) { setError(e.message); setSelectedFile('') }
    finally { setBusy(false) }
  }
  function showDemo() { const data = demoData(); setActivities(data); setAthlete({ name: 'Alex Morgan' }); setYear(getMostRecentYear(data)); setDemo(true); setError(''); setNotice('Demo recap is ready — explore your year in motion'); setView('overview') }
  const nav = (label, icon, key) => <button onClick={() => setView(key)} className={`side-link ${view === key ? 'side-link-active' : ''}`}>{icon}<span>{label}</span></button>

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#top"><span className="brand-mark"><Activity size={20} strokeWidth={2.8}/></span><span>STRAVA<span className="brand-light"> RECAP</span></span></a>
      <div className="side-label">YOUR RECAP</div>
      {nav('Overview', <Activity size={17}/>, 'overview')}{nav('Consistency', <Flame size={17}/>, 'consistency')}{nav('Monthly', <Clock3 size={17}/>, 'monthly')}{nav('Records', <Trophy size={17}/>, 'records')}{nav('Share Pack', <Share2 size={17}/>, 'share')}
      <div className="sidebar-spacer" />
      <div className="side-note"><div className="side-note-icon"><LockKeyhole size={15}/></div><div><b>Your data stays yours</b><span>Processed locally in your browser.</span></div></div>
      <div className="side-footer">MADE FOR THE MILES <Heart size={12} fill="currentColor"/></div>
    </aside>

    <main id="top" className="main-area">
      <header className="topbar"><div className="breadcrumb">YOUR YEAR IN MOTION <span>/</span> <b>{activities.length ? year : 'RECAP MAKER'}</b></div><div className="topbar-right"><span className="private-pill"><ShieldCheck size={14}/> PRIVATE BY DESIGN</span><button className="demo-top" onClick={showDemo}><Sparkles size={15}/> Try demo</button></div></header>
      <div className="content-wrap">
        {!activities.length ? <>
          <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR MILES, MADE A STORY</div><h1>A year worth<br/><em>remembering.</em></h1><p>Turn every early start, big climb, and “just one more mile” into a recap that feels like you.</p><div className="hero-actions"><button className="button-primary" onClick={() => fileRef.current?.click()}><FileUp size={17}/> Upload your CSV <ArrowRight size={16}/></button><button className="button-quiet" onClick={showDemo}><Sparkles size={16}/> Explore demo</button></div><div className="privacy-line"><LockKeyhole size={14}/> Your data never leaves this browser.</div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-circle"><div className="hero-runner"><Footprints size={63} strokeWidth={1.3}/></div><div className="hero-big-number">365</div><div className="hero-small-label">DAYS OF SHOWING UP</div></div><div className="float-tag tag-distance"><span className="tag-icon orange"><Footprints size={15}/></span><span><b>Every mile</b><small>counts</small></span><span className="tag-spark">↗</span></div><div className="float-tag tag-climb"><span className="tag-icon purple"><Mountain size={15}/></span><span><b>Chase the climb</b><small>find your high point</small></span></div><div className="art-caption">YOUR YEAR. YOUR PACE.</div></div></section>
          <section className="input-section"><div className="section-head"><div><div className="eyebrow muted-eyebrow">PICK YOUR STARTING LINE</div><h2>Bring your year to life.</h2></div><span className="section-aside">Two easy ways in <ArrowDownToLine size={15}/></span></div><div className="input-grid">
            <article className={`input-card upload-card ${dragging ? 'drag-active' : ''}`} onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); loadCsv(e.dataTransfer.files[0]) }}><div className="card-top"><div className="card-icon upload-icon"><FileUp size={20}/></div><span className="free-pill">NO API NEEDED</span></div><h3>Drop in a CSV</h3><p>Already have your Strava export? Your activities.csv is all we need.</p><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => loadCsv(e.target.files?.[0])}/><button className="button-card" onClick={() => fileRef.current?.click()}>{busy ? 'Importing…' : selectedFile || 'Choose a CSV file'} <Upload size={15}/></button><div className="card-foot">Drag and drop, or click to browse <CircleHelp size={13}/></div></article>
          </div></section>
        </> : <Dashboard recap={recap} activities={activities} athlete={athlete} year={year} years={years} setYear={setYear} view={view} demo={demo} showDemo={showDemo} setError={setError}/>}
        {(error || notice) && <div className={`toast ${error ? 'toast-error' : ''}`}><span>{error || notice}</span><button onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss"><X size={15}/></button></div>}
        <footer className="page-footer"><span>MAKE EVERY YEAR COUNT.</span><span>YOUR DATA IS YOURS <span className="footer-sep">·</span> MADE WITH <Heart size={11} fill="currentColor"/></span></footer>
      </div>
    </main>
  </div>
}

function Dashboard({ recap, activities, athlete, year, years, setYear, view, demo, showDemo, setError }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const cardRefs = useRef([])
  const daysInYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365
  const activeDates = useMemo(() => new Set(activities.filter((a) => new Date(a.start_date_local || a.start_date || a.date).getFullYear() === year).map((a) => { const d = new Date(a.start_date_local || a.start_date || a.date); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })), [activities, year])
  const chartMax = Math.max(...recap.monthly.map((m) => m.distance), 1)
  const averageDistance = recap.activityCount ? recap.distanceKm / recap.activityCount : 0
  const dateLabel = recap.biggestElevationDay.date ? new Date(`${recap.biggestElevationDay.date}T12:00:00`).toLocaleDateString('en', { month: 'long', day: 'numeric' }) : '—'
  const title = { overview: 'Look what you did.', consistency: 'Showed up for yourself.', monthly: 'Every month, in motion.', records: 'Peak moments.', share: 'Your year. Your story.' }[view]
  const headline = { overview: 'YOUR YEAR, ON THE BOARD', consistency: 'CONSISTENCY LOOKS GOOD ON YOU', monthly: 'THE RHYTHM OF YOUR YEAR', records: 'PERSONAL BESTS, EARNED', share: 'FIVE FRAMES. ONE BIG YEAR.' }[view]

  async function downloadCard(index) {
    const node = cardRefs.current[index]
    if (!node) return
    try {
      const dataUrl = await toPng(node, { pixelRatio: 3, cacheBust: true, backgroundColor: '#0f1115', width: 360, height: 640 })
      const link = document.createElement('a')
      link.download = `strava-recap-${year}-story-${index + 1}.png`
      link.href = dataUrl
      link.click()
    } catch { setError('Could not export the image. Please try again.') }
  }
  async function downloadAll() {
    setExporting(true)
    try {
      const zip = new JSZip()
      for (let i = 0; i < storyCards.length; i += 1) {
        const node = cardRefs.current[i]
        if (!node) throw new Error('A story card is not ready to export.')
        const png = await toBlob(node, { pixelRatio: 3, cacheBust: true, backgroundColor: '#0f1115', width: 360, height: 640 })
        if (!png) throw new Error('PNG rendering failed.')
        zip.file(`strava-recap-${year}-story-${i + 1}.png`, png)
      }
      const archive = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } })
      const url = URL.createObjectURL(archive)
      const link = document.createElement('a')
      link.download = `strava-recap-${year}-stories.zip`
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError('Could not create the ZIP archive. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const dashboardHeader = <section className="dash-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> {headline}</div><h1>{title}</h1><p className="dash-sub">Every session, summit, and spontaneous detour. All yours.</p></div><div className="dash-actions"><div className="year-select-wrap"><button className="year-select" onClick={() => setMenuOpen(!menuOpen)}>{year}<ChevronDown size={16}/></button>{menuOpen && <div className="year-menu">{years.map((y) => <button key={y} onClick={() => { setYear(y); setMenuOpen(false) }}>{y} {y === year && <Check size={14}/>}</button>)}</div>}</div><button className="button-icon" title="Load demo data" onClick={showDemo}><Sparkles size={16}/></button></div></section>
  const storyCards = [
    { title: 'Year in Motion', subtitle: 'THE BIG SUMMARY', content: <><div className="story-stat-label">TOTAL DISTANCE</div><div className="story-big-number">{fmt(recap.distanceKm, 1)}<small> KM</small></div><div className="story-metric-grid"><StoryMetric label="SESSIONS" value={fmt(recap.activityCount)}/><StoryMetric label="MOVING TIME" value={`${recap.movingHours}h ${recap.movingMinutes}m`}/><StoryMetric label="ELEVATION" value={`${fmt(recap.elevationM)} m`}/></div></> },
    { title: 'How You Moved', subtitle: 'YOUR SPORT BREAKDOWN', content: <><div className="story-top-sport">TOP SPORT <b>{recap.topSport.type.toUpperCase()}</b></div><StorySports sports={recap.sports}/></> },
    { title: 'Month by Month', subtitle: 'THE MONTHLY RHYTHM', content: <><div className="story-month-note">{recap.mostActiveMonth.month} brought your biggest month.</div><StoryMonthlyLineChart monthly={recap.monthly} chartMax={chartMax}/><div className="story-chart-total">{fmt(recap.distanceKm, 1)} KM <small>· {fmt(recap.activityCount)} SESSIONS</small></div></> },
    { title: 'Showed Up', subtitle: 'CONSISTENCY & STREAK', content: <><div className="story-streak-number">{recap.longestStreak}<small> DAYS IN A ROW</small></div><div className="story-days-progress"><div><b>{recap.activeDays}</b><span>ACTIVE DAYS / {daysInYear}</span></div><div className="story-progress-track"><i style={{ width: `${Math.min(100, recap.activeDays / daysInYear * 100)}%` }}/></div><strong>{Math.round(recap.activeDays / daysInYear * 100)}%</strong></div><div className="story-favorite"><span>YOUR FAVORITE TIME</span><b>{recap.favoriteTime}</b></div></> },
    { title: 'Peak Moments', subtitle: 'YOUR TOP RECORDS', content: <><div className="story-record"><span>LONGEST ACTIVITY</span><b>{fmt((recap.longestActivity?.distance || 0) / 1000, 1)} <small>KM</small></b><em>{recap.longestActivity?.name || 'No activity yet'}</em></div><div className="story-record"><span>BIGGEST CLIMBING DAY</span><b>{fmt(recap.biggestElevationDay.elevation)} <small>M</small></b><em>{dateLabel}</em></div><div className="story-record story-record-last"><span>AVERAGE DISTANCE</span><b>{fmt(averageDistance, 1)} <small>KM / SESSION</small></b></div></> },
    { title: 'Triathlete Stats', subtitle: 'SWIM · BIKE · RUN', content: <StoryTriathlonStats data={recap.triathlon}/> },
  ]

  return <>
    {dashboardHeader}
    <div className="athlete-line">{athlete?.avatar && <img src={athlete.avatar} alt=""/>}<span>RECAP FOR <b>{athlete?.name || 'ATHLETE'}</b></span>{demo && <span className="demo-badge">DEMO DATA</span>}</div>
    {view === 'overview' && <section className="view-content overview-view"><div className="stats-grid"><Stat icon={<Footprints size={17}/>} label="DISTANCE COVERED" value={fmt(recap.distanceKm, 1)} unit="km" accent="orange"/><Stat icon={<Activity size={17}/>} label="SESSIONS SHOWED UP" value={fmt(recap.activityCount)} unit="activities" accent="blue"/><Stat icon={<Mountain size={17}/>} label="ELEVATION EARNED" value={fmt(recap.elevationM)} unit="m" accent="purple"/><Stat icon={<Clock3 size={17}/>} label="TIME ON THE MOVE" value={`${recap.movingHours}h ${recap.movingMinutes}m`} unit="total" accent="mint"/></div><div className="overview-grid"><MonthlyChart recap={recap} chartMax={chartMax}/><ConsistencySummary recap={recap} year={year} daysInYear={daysInYear}/><RecordsSummary recap={recap} dateLabel={dateLabel}/><SportsBreakdown sports={recap.sports.slice(0, 5)}/></div></section>}
    {view === 'consistency' && <section className="view-content consistency-view"><div className="consistency-feature"><div className="consistency-feature-copy"><div className="eyebrow muted-eyebrow">ONE DAY AT A TIME</div><h2>Small steps add up.</h2><p>Your activity calendar, with every day you got out there marked in orange.</p><div className="consistency-numbers"><div><strong>{recap.longestStreak}</strong><span>DAY LONGEST STREAK</span></div><div className="consistency-divider"/><div><strong>{recap.activeDays}</strong><span>ACTIVE DAYS IN {year}</span></div></div></div><div className="heatmap-wrap"><div className="heatmap-labels"><span>LESS</span><span>MORE</span></div><ActivityHeatmap year={year} activeDates={activeDates}/></div></div><div className="consistency-lower"><div className="dash-panel consistency-favorite"><div className="consistency-illustration"><Clock3 size={19}/></div><div className="eyebrow muted-eyebrow">YOUR FAVORITE TIME TO MOVE</div><h3>{recap.favoriteTime}</h3><p>The time of day you headed out most often.</p></div><div className="dash-panel consistency-summary"><div className="eyebrow muted-eyebrow">YOUR YEAR, IN NUMBERS</div><h3>{Math.round(recap.activeDays / daysInYear * 100)}% of days active</h3><div className="wide-progress"><i style={{ width: `${Math.min(100, recap.activeDays / daysInYear * 100)}%` }}/></div><p>{recap.activeDays} of {daysInYear} days · {recap.activityCount} sessions</p></div></div></section>}
    {view === 'monthly' && <section className="view-content monthly-view"><MonthlyChart recap={recap} chartMax={chartMax} large/><div className="monthly-table-wrap"><div className="panel-heading"><div><div className="eyebrow muted-eyebrow">THE FULL PICTURE</div><h3>Month by month.</h3></div><span className="table-unit">{year} · DISTANCE IN KM</span></div><div className="monthly-table"><div className="monthly-table-row monthly-table-head"><span>MONTH</span><span>ACTIVITIES</span><span>DISTANCE</span><span>ELEVATION</span></div>{recap.monthly.map((month, i) => { const monthActivities = activities.filter((a) => { const d = new Date(a.start_date_local || a.start_date || a.date); return d.getFullYear() === year && d.getMonth() === i }); const climb = monthActivities.reduce((sum, a) => sum + (Number(a.total_elevation_gain ?? a.elevation_gain) || 0), 0); return <div className={`monthly-table-row ${month.month === recap.mostActiveMonth.month && month.activities ? 'monthly-row-peak' : ''}`} key={month.month}><span>{month.month} {month.month === recap.mostActiveMonth.month && month.activities > 0 && <em>TOP MONTH</em>}</span><span>{fmt(month.activities)}</span><span>{fmt(month.distance, 1)} km</span><span>{fmt(climb)} m</span></div> })}</div></div></section>}
    {view === 'records' && <section className="view-content records-view"><div className="records-grid records-feature-grid"><RecordCard icon={<Footprints size={17}/>} eyebrow="THE BIG ONE" value={`${fmt((recap.longestActivity?.distance || 0) / 1000, 1)} km`} detail={recap.longestActivity?.name || 'Longest single activity'} accent="orange"/><RecordCard icon={<Mountain size={17}/>} eyebrow="UP, UP, UP" value={`${fmt(recap.biggestElevationDay.elevation)} m`} detail={`${dateLabel} · biggest climbing day`} accent="purple"/><RecordCard icon={<Activity size={17}/>} eyebrow="MOST ACTIVE MONTH" value={recap.mostActiveMonth.month} detail={`${recap.mostActiveMonth.activities} sessions · ${fmt(recap.mostActiveMonth.distance, 1)} km`} accent="mint"/><RecordCard icon={<Bike size={17}/>} eyebrow="AVERAGE SESSION" value={`${fmt(averageDistance, 1)} km`} detail={`${fmt(recap.activityCount)} total activities`} accent="blue"/></div><SportsBreakdown sports={recap.sports} large/></section>}
    {view === 'share' && <section className="view-content share-view"><div className="share-heading"><div><div className="eyebrow muted-eyebrow">SIX FRAMES. READY TO POST.</div><h2>Your year, made shareable.</h2><p>Each card downloads as a crisp 1080 × 1920 PNG, sized for Instagram Stories.</p></div><button className="button-export share-all-button" onClick={downloadAll} disabled={exporting}><ArrowDownToLine size={15}/>{exporting ? 'Packing ZIP…' : 'Download All (6 PNGs)'}</button></div><div className="share-gallery">{storyCards.map((card, index) => <article className="share-preview" key={card.title}><div className="story-card" ref={(node) => { cardRefs.current[index] = node }}><StoryCardFrame year={year} athleteName={athlete?.name || 'ATHLETE'} number={index + 1} title={card.title} subtitle={card.subtitle} footer={index === 0 ? recap.topSport.type.toUpperCase() : 'KEEP SHOWING UP'}>{card.content}</StoryCardFrame></div><div className="share-card-caption"><div><span>0{index + 1}</span><b>{card.title}</b></div><button onClick={() => downloadCard(index)}><ArrowDownToLine size={14}/> Download PNG</button></div></article>)}</div></section>}
  </>
}

function MonthlyChart({ recap, chartMax, large = false }) { return <section className={`dash-panel monthly-panel ${large ? 'monthly-panel-large' : ''}`}><div className="panel-heading"><div><div className="eyebrow muted-eyebrow">THE RHYTHM OF YOUR YEAR</div><h3>One month at a time.</h3></div><div className="legend"><i/> DISTANCE <span>KM</span></div></div><div className="bar-chart">{recap.monthly.map((m) => <div className={`bar-col ${m.distance ? 'has-data' : ''} ${m.month === recap.mostActiveMonth.month && m.activities ? 'peak-month' : ''}`} key={m.month} title={`${m.month}: ${fmt(m.distance, 1)} km · ${m.activities} activities`}><span className="bar-value">{m.distance ? fmt(m.distance, 0) : ''}</span><div className="bar-track"><div className="bar-fill" style={{ height: `${m.distance ? Math.max(6, m.distance / chartMax * 100) : 0}%` }}/></div><span className="bar-month">{m.month}</span></div>)}</div><div className="chart-caption"><span><b>{recap.mostActiveMonth.month}</b> was your most active month</span><span>{fmt(recap.monthly.reduce((n, m) => n + m.activities, 0))} activities, start to finish</span></div></section> }
function ConsistencySummary({ recap, year, daysInYear }) { return <section className="dash-panel consistency-panel"><div className="panel-heading"><div><div className="eyebrow muted-eyebrow">CONSISTENCY LOOKS GOOD ON YOU</div><h3>Showed up for yourself.</h3></div><div className="consistency-illustration"><Flame size={19}/></div></div><div className="consistency-numbers"><div><strong>{recap.longestStreak}</strong><span>DAY LONGEST STREAK</span></div><div className="consistency-divider"/><div><strong>{recap.activeDays}</strong><span>ACTIVE DAYS IN {year}</span></div></div><div className="streak-track">{Array.from({ length: 28 }, (_, i) => <span className={i < Math.min(28, recap.activeDays) ? `heat-${i % 4}` : ''} key={i}/>)}</div><div className="streak-foot"><span>YOUR YEAR, IN DAYS</span><span>{Math.round(recap.activeDays / daysInYear * 100)}% OUT THERE</span></div></section> }
function RecordsSummary({ recap, dateLabel }) { return <section className="records-grid overview-records"><RecordCard icon={<Footprints size={17}/>} eyebrow="THE BIG ONE" value={`${fmt((recap.longestActivity?.distance || 0) / 1000, 1)} km`} detail={recap.longestActivity?.name || 'Longest activity'} accent="orange"/><RecordCard icon={<Mountain size={17}/>} eyebrow="UP, UP, UP" value={`${fmt(recap.biggestElevationDay.elevation)} m`} detail={`${dateLabel} · biggest climbing day`} accent="purple"/></section> }
function RecordCard({ icon, eyebrow, value, detail, accent }) { return <article className="record-card"><div className={`record-icon ${accent}`}>{icon}</div><div className="eyebrow muted-eyebrow">{eyebrow}</div><h4>{value}</h4><p>{detail}</p></article> }
function SportsBreakdown({ sports, large = false }) { return <section className={`dash-panel sports-panel ${large ? 'sports-panel-large' : ''}`}><div className="panel-heading"><div><div className="eyebrow muted-eyebrow">A LITTLE BIT OF EVERYTHING</div><h3>Your kind of movement.</h3></div><Bike className="sports-watermark" size={27}/></div><div className="sport-list">{sports.length ? sports.map((sport) => <div className="sport-row" key={sport.type}><span className="sport-dot"/><b>{sport.type}</b><div className="sport-bar"><span style={{ width: `${sport.percentage}%` }}/></div><span className="sport-count">{sport.count} <small>· {sport.percentage}%</small></span></div>) : <p className="empty-sports">Import activities to see your sport breakdown.</p>}</div></section> }
function ActivityHeatmap({ year, activeDates }) { const first = new Date(year, 0, 1); const offset = first.getDay(); const cells = Array.from({ length: Math.ceil((offset + (year % 4 === 0 ? 366 : 365)) / 7) * 7 }, (_, i) => { const date = new Date(year, 0, i - offset + 1); const inYear = date.getFullYear() === year; const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; return { key, inYear, active: activeDates.has(key), date } }); return <div className="heatmap-grid" aria-label={`${activeDates.size} active days in ${year}`}>{cells.map((cell, i) => <span key={i} className={`${cell.inYear ? 'heatmap-day' : 'heatmap-outside'} ${cell.active ? 'heatmap-active' : ''}`} title={cell.inYear ? `${cell.date.toLocaleDateString('en', { month: 'short', day: 'numeric' })}${cell.active ? ' · Active' : ''}` : ''}/>)}</div> }
function StoryMetric({ label, value }) { return <div><span>{label}</span><b>{value}</b></div> }
function StoryTriathlonDiscipline({ title, data, swim = false }) { const hours = Math.floor(data.movingSeconds / 3600); const minutes = Math.floor(data.movingSeconds % 3600 / 60); return <section className={`triathlon-discipline triathlon-${title.toLowerCase()}`}><div className="triathlon-discipline-head"><b>{title}</b><span>{data.sessions} {data.sessions === 1 ? 'SESSION' : 'SESSIONS'}</span></div><div className="triathlon-discipline-stats"><div><span>DISTANCE</span><b>{swim ? `${fmt(data.distanceM)} m` : `${fmt(data.distanceM / 1000, 1)} km`}</b></div><div><span>MOVING TIME</span><b>{hours}h {minutes}m</b></div>{!swim && <div><span>ELEVATION</span><b>{fmt(data.elevationM)} m</b></div>}</div></section> }
function StoryTriathlonStats({ data }) { const half = data.halfIronman; const full = data.fullIronman; return <div className="triathlon-story-stats"><StoryTriathlonDiscipline title="Swim" data={data.swim} swim/><StoryTriathlonDiscipline title="Bike" data={data.bike}/><StoryTriathlonDiscipline title="Run" data={data.run}/><div className="ironman-badge"><b>HALF IRONMAN (70.3): {half.count}{half.count === 0 ? ` · LIMITED BY ${half.limitingDiscipline.toUpperCase()}` : ''}</b><b>FULL IRONMAN (140.6): {full.count}{full.count === 0 ? ` · LIMITED BY ${full.limitingDiscipline.toUpperCase()}` : ''}</b><span>Based on 1.9 / 90 / 21.1 km and 3.8 / 180 / 42.2 km</span></div></div> }
function StorySports({ sports }) { return <div className="story-sports-list">{sports.length ? sports.map((sport, i) => <div className="story-sports-row" key={sport.type}><span className="story-sports-rank">0{i + 1}</span><div className="story-sports-main"><div><b>{sport.type}</b><small>{sport.count} sessions · {sport.percentage}%</small></div><div className="story-sports-track"><i style={{ width: `${sport.percentage}%` }}/></div></div></div>) : <div className="story-empty">No activities to break down yet.</div>}</div> }
function StoryMonthlyLineChart({ monthly, chartMax }) {
  const left = 23, right = 277, top = 26, bottom = 151
  const step = (right - left) / 11
  const peak = monthly.reduce((best, item) => item.distance > best.distance ? item : best, monthly[0])
  const points = monthly.map((month, index) => ({ ...month, x: left + index * step, y: bottom - (month.distance / Math.max(chartMax, 1)) * (bottom - top) }))
  const path = points.map((point) => `${point.x},${point.y}`).join(' ')
  return <div className="story-line-chart-wrap"><svg className="story-line-chart" viewBox="0 0 300 192" role="img" aria-label="Monthly distance line chart in kilometres"><g className="story-month-grid">{points.map((point) => <line key={`grid-${point.month}`} x1={point.x} x2={point.x} y1="17" y2="160" stroke="#d5d5dc" strokeOpacity="0.22" strokeDasharray="4 4"/> )}</g><polyline points={path} fill="none" stroke="#FC4C02" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>{points.map((point) => { const isPeak = point.month === peak?.month; return <g key={`dot-${point.month}`}>{isPeak && <><circle cx={point.x} cy={point.y} r="9" fill="#FC4C02" fillOpacity="0.12"/><text x={point.x} y={Math.max(13, point.y - 14)} textAnchor="middle" className="story-peak-label">{fmt(point.distance, 0)} km</text></>}<circle cx={point.x} cy={point.y} r={isPeak ? 5 : 3.5} fill="#FC4C02" stroke={isPeak ? '#ffb08d' : '#0f1115'} strokeWidth={isPeak ? 1.5 : 1}/><text x={point.x} y="179" textAnchor="middle" className="story-month-label">{point.month.slice(0, 1)}</text></g>})}</svg></div>
}
function StoryCardFrame({ year, athleteName, number, title, subtitle, footer, children }) { return <div className="story-card-inner"><div className="story-logo"><Activity size={15}/> STRAVA <span>RECAP</span><i>{number < 10 ? `0${number}` : number} / {number === 6 ? '06' : '05'}</i></div><div className="story-year">{year} / {subtitle}</div><h2>{title}</h2><div className="story-name">{athleteName}</div><div className="story-rule"/><div className="story-card-content">{children}</div><div className="story-decoration"><div/><div/><div/></div><div className="story-footer">{footer} <Activity size={14}/></div></div> }
function Stat({ icon, label, value, unit, accent }) { return <article className="stat-card"><div className={`stat-icon ${accent}`}>{icon}</div><div className="eyebrow muted-eyebrow">{label}</div><div className="stat-value">{value} <span>{unit}</span></div></article> }

export default App
