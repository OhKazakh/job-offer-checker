import { createContext, use, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { employerMessage, fill } from './message'
import { isOnlyLink, readAd, type Reading } from './readAd'
import { checkHours, checkJob, checkPay, monthlyPay, type Course, type HolidayPay, type Job, type Offer, type Source, type Status, type Student, type Verdict } from './rules'
import { ru } from './ru'
import { scamSigns } from './scam'
import { readScreenshots } from './screenshot'
import { en, PERMIT_URL, pickLanguage, SAMPLE_AD, SOURCES, type Language } from './text'

const texts = { en, ru }
const TextContext = createContext(en)

const todayInSeoul = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })

const Icon = ({ status }: { status: Status }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
    <path d={{ ok: 'M5 13l4 4L19 7', no: 'M6 6l12 12M18 6L6 18', ask: 'M12 5v9M12 18v1' }[status]} />
  </svg>
)

function Sources({ of }: { of: Source[] }) {
  const t = use(TextContext)
  return (
    <p className="source">
      {t.sources}{' '}
      {of.map((s, i) => (
        <span key={s}>{i > 0 && ', '}<a href={SOURCES[s]} target="_blank" rel="noreferrer">{t.sourceNames[s]}</a></span>
      ))}
    </p>
  )
}

function Card({ title, verdict, quote }: { title: string; verdict: Verdict; quote?: string }) {
  const t = use(TextContext)
  return (
    <li className={`card ${verdict.status}`}>
      <h3>
        {title}
        <span className="badge"><Icon status={verdict.status} />{t.status[verdict.status]}</span>
      </h3>
      {quote && <p>{t.from} <q lang="ko">{quote}</q></p>}
      <p>{fill(t.verdicts[verdict.key], verdict.vars)}</p>
      <Sources of={verdict.sources} />
    </li>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

function Field({ id, label, note, error, children }: {
  id: string; label: string; note?: ReactNode; error?: string; children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {note && <p className="note" id={`${id}-note`}>{note}</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

function Num({ id, value, max, onChange }: { id: string; value: number | null; max: number; onChange: (v: number | null) => void }) {
  return (
    <input
      id={id} type="number" inputMode="decimal" min={0} max={max} step="any" value={value ?? ''} aria-describedby={`${id}-note`}
      onChange={(e) => {
        const n = e.target.valueAsNumber
        onChange(n >= 0 && n <= max ? n : null)
      }}
    />
  )
}

export function App() {
  const [language, setLanguage] = useState<Language>(() => pickLanguage(navigator.languages))
  const t = texts[language]
  const [course, setCourse] = useState<Course | ''>('')
  const [korean, setKorean] = useState('')
  const [englishTrack, setEnglishTrack] = useState(false)
  const [bonus, setBonus] = useState(false)
  const [sixMonths, setSixMonths] = useState(false)
  const [ad, setAd] = useState('')
  const [tried, setTried] = useState(false)
  const [reading, setReading] = useState<Reading | null>(null)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [shot, setShot] = useState<number | 'done' | 'empty' | 'failed' | null>(null)
  const latestShot = useRef(0)
  const picker = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.documentElement.lang = language
    document.title = t.pageTitle
  }, [language, t])

  useEffect(() => {
    if (!reading) return
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView()
  }, [reading])

  // Typing, checking or picking again drops a screenshot that is still being read.
  const dropShot = () => {
    setShot(null)
    return ++latestShot.current
  }

  const changeAd = (text: string) => {
    dropShot()
    setAd(text)
    setReading(null)
    setOffer(null)
  }

  const readShot = async (images: File[]) => {
    if (!images.length) return
    const id = dropShot()
    const current = () => id === latestShot.current
    setShot(0)
    try {
      const text = await readScreenshots(images, (share) => current() && setShot(share))
      if (!current()) return
      if (text) changeAd(text)
      setShot(text ? 'done' : 'empty')
    } catch {
      if (current()) setShot('failed')
    }
  }

  const linkOnly = isOnlyLink(ad)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (typeof shot === 'number') dropShot()
    setTried(true)
    const missing = !ad.trim() || linkOnly ? 'ad' : !course ? 'course' : !korean ? 'korean' : null
    if (missing) return document.getElementById(missing)?.focus()
    check(ad)
  }

  const showSample = () => {
    changeAd(SAMPLE_AD)
    setCourse(course || 'bachelor12')
    setKorean(korean || '3')
    check(SAMPLE_AD)
  }

  const check = (text: string) => {
    const r = readAd(text)
    setReading(r)
    setOffer({
      job: r.job, agency: r.agency, weekdayHours: r.weekdayHours, weekendHours: r.weekendHours,
      wage: r.wage, holidayPay: r.holidayPay, probation: r.probation, startDate: todayInSeoul(),
    })
  }

  const errors = {
    course: tried && !course ? t.errorCourse : undefined,
    korean: tried && !korean ? t.errorKorean : undefined,
    ad: tried && !ad.trim() ? t.errorAd : undefined,
  }

  return (
    <TextContext value={t}>
    <main>
      <header>
        <div className="languages" role="group" aria-label={t.language}>
          {([['en', 'English'], ['ru', 'Русский']] as const).map(([code, name]) => (
            <button key={code} type="button" className="plain" lang={code} aria-pressed={language === code} onClick={() => setLanguage(code)}>{name}</button>
          ))}
        </div>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>

      <form onSubmit={submit} noValidate>
        <h2><label htmlFor="ad">{t.ad}</label></h2>
        <p className="note" id="ad-hint">{t.adHint}</p>
        <div className="actions">
          <button type="button" className="plain" aria-describedby="shot-note" onClick={() => picker.current?.click()}>{t.shot}</button>
          <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => {
            readShot([...e.target.files ?? []])
            e.target.value = ''
          }} />
        </div>
        <p className="note" id="shot-note">{t.shotNote}</p>
        <p className={shot === 'failed' || shot === 'empty' ? 'error' : 'shot'} role="status">
          {typeof shot === 'number' ? t.shotStatus.reading : shot && t.shotStatus[shot]}
        </p>
        {typeof shot === 'number' && <progress value={shot} aria-label={t.shotStatus.reading} />}
        <textarea id="ad" lang="ko" rows={6} value={ad} onChange={(e) => changeAd(e.target.value)}
          aria-invalid={Boolean(errors.ad) || linkOnly} aria-describedby={errors.ad ? 'ad-hint ad-error' : linkOnly ? 'ad-hint ad-link' : 'ad-hint'} />
        {errors.ad && <p className="error" id="ad-error">{errors.ad}</p>}
        <p className="error" id="ad-link" role="status">{linkOnly && t.errorLink}</p>
        <div className="actions">
          <button type="button" className="plain" onClick={showSample}>{t.sample}</button>
        </div>

        <h2>{t.you}</h2>
        <Field id="course" label={t.course} error={errors.course}>
          <select id="course" value={course} onChange={(e) => setCourse(e.target.value as Course | '')} 
            aria-invalid={Boolean(errors.course)} aria-describedby={errors.course && 'course-error'}>
            <option value="">{t.choose}</option>
            {Object.entries(t.courses).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </Field>
        <Field id="korean" label={t.korean} note={t.koreanNote} error={errors.korean}>
          <select id="korean" value={korean} onChange={(e) => setKorean(e.target.value)}
            aria-invalid={Boolean(errors.korean)} aria-describedby={errors.korean ? 'korean-note korean-error' : 'korean-note'}>
            <option value="">{t.choose}</option>
            {t.koreanLevels.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </Field>
        {course === 'language'
          ? <Check label={t.sixMonths} checked={sixMonths} onChange={setSixMonths} />
          : <Check label={t.englishTrack} checked={englishTrack} onChange={setEnglishTrack} />}
        <Check label={t.bonus} checked={bonus} onChange={setBonus} />

        <div className="actions">
          <button type="submit">{t.check}</button>
        </div>
      </form>

      {reading && offer && course && korean && (
        <Results
          heading={heading} ad={ad} reading={reading} offer={offer} setOffer={setOffer}
          student={{ course, korean: Number(korean), englishTrack, bonus, sixMonths }}
        />
      )}
      <footer>{t.footer}</footer>
    </main>
    </TextContext>
  )
}

function Message({ student, verdicts }: { student: Student; verdicts: Record<'job' | 'hours' | 'pay', Verdict> }) {
  const t = use(TextContext)
  const message = employerMessage(student, verdicts)
  const [copy, setCopy] = useState<{ text: string; ok: boolean } | null>(null)
  const copying = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopy({ text, ok: true })
    } catch {
      setCopy({ text, ok: false })
    }
  }

  return (
    <section aria-labelledby="message">
      <h2 id="message">{t.message}</h2>
      {!message ? <p>{t.messageNone}</p> : (
        <>
          <p className="note">{t.messageHint}</p>
          <p className="message" lang="ko">{message.korean}</p>
          <div className="actions">
            <button type="button" onClick={() => copying(message.korean)}>{t.copy}</button>
            <p role="status">{copy?.text === message.korean && (copy.ok ? t.copied : t.copyFailed)}</p>
          </div>
          <h3>{t.messageMeans}</h3>
          <p>{t.messageStart}</p>
          <ul className="means">
            {message.questions.map((q) => <li key={q.key}>{fill(t.questions[q.key], q.vars)}</li>)}
          </ul>
        </>
      )}
    </section>
  )
}

function Money({ offer }: { offer: Offer }) {
  const t = use(TextContext)
  const pay = monthlyPay(offer)
  if (!pay) return null
  const most = Math.max(pay.offered, pay.legal)
  const row = (label: string, won: number, short: boolean) => (
    <div>
      <dt>{label}</dt>
      <dd><strong>≈ ₩{won.toLocaleString('en-US')}</strong><span className={short ? 'bar short' : 'bar'} style={{ width: `${(won / most) * 100}%` }} /></dd>
    </div>
  )
  return (
    <section aria-labelledby="money">
      <h2 id="money">{t.money}</h2>
      <dl className="money">
        {row(t.moneyOffered, pay.offered, pay.offered < pay.legal)}
        {row(t.moneyLegal, pay.legal, false)}
      </dl>
      {pay.offered < pay.legal && <p className="gap">{fill(t.moneyGap, { gap: pay.legal - pay.offered })}</p>}
      <p className="note">{t.moneyNote}</p>
      <Sources of={['minimumWage', 'hoursLaw']} />
    </section>
  )
}

function NextSteps({ student, factory }: { student: Student; factory: boolean }) {
  const t = use(TextContext)
  return (
    <section aria-labelledby="next">
      <h2 id="next">{t.next}</h2>
      <p>{t.permit}</p>
      <ol className="steps">
        <li>{t.steps.contract}</li>
        <li>{t.steps.form}</li>
        <li>
          {t.steps.documents}
          <ul>{[...t.documents, ...(factory ? [t.documentFactory] : [])].map((d) => <li key={d}>{d}</li>)}</ul>
        </li>
        <li>{t.steps.apply}</li>
      </ol>
      <p>{t.permitTerms[student.course === 'language' ? 'language' : 'degree']} {t.steps.change}</p>
      <Sources of={['manual']} />
      <p className="source"><a href={PERMIT_URL} target="_blank" rel="noreferrer">{t.permitLink}</a></p>
    </section>
  )
}

function Results({ heading, ad, reading, offer, setOffer, student }: {
  heading: React.RefObject<HTMLHeadingElement | null>
  ad: string
  reading: Reading
  offer: Offer
  setOffer: (o: Offer) => void
  student: Student
}) {
  const t = use(TextContext)
  const verdicts = { job: checkJob(student, offer), hours: checkHours(student, offer), pay: checkPay(offer) }
  const signs = scamSigns(ad)
  const scam = signs.some((s) => s.verdict.status === 'no')
  const all = [...Object.values(verdicts), ...signs.map((s) => s.verdict)].map((v) => v.status)
  const overall: Status = all.includes('no') ? 'no' : all.includes('ask') ? 'ask' : 'ok'
  const headline = scam ? 'scam' : overall
  const set = (change: Partial<Offer>) => setOffer({ ...offer, ...change })
  const quote = (key: keyof Reading['found']) =>
    reading.found[key] ? <>{t.from} <q lang="ko">{reading.found[key]}</q></> : t.notFound

  return (
    <>
      <section aria-labelledby="overall">
        <h2 id="overall" ref={heading} tabIndex={-1} className={`overall ${overall}`}>
          <Icon status={overall} />{t.overall[headline]}
        </h2>
        <ul className="cards">
          {signs.map((s) => <Card key={s.verdict.key} title={t.cards.scam} verdict={s.verdict} quote={s.quote} />)}
          {!scam && (['job', 'hours', 'pay'] as const).map((k) => <Card key={k} title={t.cards[k]} verdict={verdicts[k]} />)}
        </ul>
        <p className="note">{signs.length ? t.scamReport : t.scamNone}</p>
        {scam && <p className="note">{t.messageScam}</p>}
        {ad === SAMPLE_AD && <p className="note">{t.sampleNote} {t.courses[student.course]}, {t.koreanLevels[student.korean - 1]}.</p>}
        <p className="hidden" role="status">{t.overall[headline]}</p>
      </section>

      {!scam && <>
      {verdicts.job.status !== 'no' && verdicts.hours.status !== 'no' && <Money offer={offer} />}
      <Message student={student} verdicts={verdicts} />
      {verdicts.job.status !== 'no' && <NextSteps student={student} factory={offer.job === 'factory'} />}

      <section aria-labelledby="read">
        <h2 id="read">{t.read}</h2>
        <p className="note">{Object.keys(reading.found).length ? t.readHint : t.nothingRead}</p>
        <Field id="job" label={t.job} note={<>{quote('job')}{reading.jobOptions.length > 0 && <><br />{t.several}</>}</>}>
          <select id="job" value={offer.job ?? ''} aria-describedby="job-note" onChange={(e) => set({ job: (e.target.value || null) as Job | null })}>
            <option value="">{t.unknown}</option>
            {Object.entries(t.jobs).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </Field>
        <Check label={t.agency} checked={offer.agency} onChange={(agency) => set({ agency })} />
        <Field id="weekday" label={t.weekdayHours} note={<>{quote('hours')}{reading.daysUnknown && <><br />{t.daysUnknown}</>}</>}>
          <Num id="weekday" value={offer.weekdayHours} max={120} onChange={(weekdayHours) => set({ weekdayHours })} />
        </Field>
        <Field id="weekend" label={t.weekendHours} note={quote('hours')}>
          <Num id="weekend" value={offer.weekendHours} max={48} onChange={(weekendHours) => set({ weekendHours })} />
        </Field>
        <Field id="wage" label={t.wage} note={quote('wage')}>
          <Num id="wage" value={offer.wage} max={1000000} onChange={(wage) => set({ wage })} />
        </Field>
        <Field id="holiday" label={t.holidayPay} note={quote('holidayPay')}>
          <select id="holiday" value={offer.holidayPay ?? ''} aria-describedby="holiday-note" onChange={(e) => set({ holidayPay: (e.target.value || null) as HolidayPay | null })}>
            <option value="">{t.unknown}</option>
            {Object.entries(t.holidayPays).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </Field>
        <Check label={t.probation} checked={offer.probation} onChange={(probation) => set({ probation })} />
        <Field id="start" label={t.startDate}>
          <input id="start" type="date" value={offer.startDate} required onChange={(e) => set({ startDate: e.target.value || todayInSeoul() })} />
        </Field>
      </section>
      </>}
    </>
  )
}
