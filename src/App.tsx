import { createContext, use, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { markAd } from './marks'
import { employerMessage, fill } from './message'
import { isOnlyLink, readAd, type Reading } from './readAd'
import { checkHours, checkJob, checkPay, freeWeekends, monthlyPay, type Course, type HolidayPay, type Job, type Offer, type Source, type Status, type Student, type Verdict } from './rules'
import { ru } from './ru'
import { scamSigns } from './scam'
import { readScreenshots } from './screenshot'
import { en, PERMIT_URL, pickLanguage, SAMPLE_AD, SOURCES, type Language } from './text'

const texts = { en, ru }
const TextContext = createContext(en)

const todayInSeoul = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })

const won = (n: number) => `₩${n.toLocaleString('en-US')}`

function Sources({ of }: { of: Source[] }) {
  const t = use(TextContext)
  return (
    <details>
      <summary>{t.sources}</summary>
      <ul className="links">
        {of.map((s) => <li key={s}><a href={SOURCES[s]} target="_blank" rel="noreferrer">{t.sourceNames[s]}</a></li>)}
      </ul>
    </details>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

function Pills({ id, label, options, value, error, onChange }: {
  id: string; label: string; options: [string, string][]; value: string; error?: string; onChange: (v: string) => void
}) {
  return (
    <fieldset className="pills" aria-describedby={error && `${id}-error`}>
      <legend>{label}</legend>
      <div>
        {options.map(([key, name], i) => (
          <label key={key}>
            <input type="radio" id={i ? undefined : id} name={id} value={key} checked={value === key} onChange={() => onChange(key)} />
            <span>{name}</span>
          </label>
        ))}
      </div>
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </fieldset>
  )
}

/** A number you can type or drag. The mark shows where the rule starts to bite. */
function Ruler({ id, label, value, max, from = 0, to, step, mark, bad, sign, onChange }: {
  id: string; label: string; value: number | null; max: number; from?: number; to: number; step: number
  mark?: { at: number; label: string }; bad: 'above' | 'below'; sign?: string; onChange: (v: number | null) => void
}) {
  const t = use(TextContext)
  const share = (n: number) => Math.min(1, Math.max(0, (n - from) / (to - from)))
  const wrong = value !== null && mark && (bad === 'above' ? value > mark.at : value < mark.at)
  return (
    <div className={wrong ? 'ruler wrong' : 'ruler'}>
      <div className="amount">
        <label htmlFor={id}>{label}</label>
        <span className="number">
          {sign}
          <input
            id={id} type="number" inputMode="decimal" min={0} max={max} step="any" value={value ?? ''} placeholder="?"
            aria-describedby={value === null ? `${id}-none` : undefined}
            onChange={(e) => {
              const n = e.target.valueAsNumber
              onChange(n >= 0 && n <= max ? n : null)
            }}
          />
        </span>
      </div>
      <div className={`track ${bad}`} style={{ '--at': share(value ?? from), '--mark': mark && share(mark.at) } as CSSProperties}>
        <span className="ticks" />
        {mark && <><span className="zone" /><span className="mark"><b className={share(mark.at) > 0.5 ? 'left' : ''}>{mark.label}</b></span></>}
        {value !== null && <span className="needle" />}
        <input
          type="range" aria-label={label} min={from} max={to} step={step} value={value ?? from}
          aria-valuetext={value === null ? t.notFound : `${sign ?? ''}${value.toLocaleString('en-US')}`}
          onChange={(e) => onChange(e.target.valueAsNumber)}
        />
      </div>
      {value === null && <p className="note" id={`${id}-none`}>{t.notFound}</p>}
    </div>
  )
}

function Count({ to }: { to: number }) {
  const [shown, setShown] = useState(0)
  const now = useRef(0)
  useEffect(() => {
    const start = performance.now()
    const from = now.current
    const still = document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const tick = (time: number) => {
      const share = still ? 1 : Math.min(1, Math.max(0, (time - start) / 600))
      now.current = Math.round(from + (to - from) * (1 - (1 - share) ** 3))
      setShown(now.current)
      if (share < 1) frame = requestAnimationFrame(tick)
    }
    if (still) tick(start)
    else frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <><span aria-hidden="true">{won(shown)}</span><span className="hidden">{won(to)}</span></>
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

  // Only fills the form in, so people read the ad before they see the answer.
  const fillSample = () => {
    changeAd(SAMPLE_AD)
    setCourse(course || 'bachelor12')
    setKorean(korean || '3')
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
        <div>
          <label className="title" htmlFor="ad">{t.ad}</label>
          <textarea id="ad" lang="ko" rows={7} value={ad} onChange={(e) => changeAd(e.target.value)}
            aria-invalid={Boolean(errors.ad) || linkOnly} aria-describedby={errors.ad ? 'ad-error' : linkOnly ? 'ad-link' : undefined} />
          {errors.ad && <p className="error" id="ad-error">{errors.ad}</p>}
          <p className="error" id="ad-link" role="status">{linkOnly && t.errorLink}</p>
          <div className="actions">
            <button type="button" className="plain" onClick={() => picker.current?.click()}>{t.shot}</button>
            <button type="button" className="link" onClick={fillSample}>{t.sample}</button>
            <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => {
              readShot([...e.target.files ?? []])
              e.target.value = ''
            }} />
          </div>
          <p className={shot === 'failed' || shot === 'empty' ? 'error' : 'note'} role="status">
            {typeof shot === 'number' ? t.shotStatus.reading : shot ? t.shotStatus[shot] : ad === SAMPLE_AD && !reading && t.sampleFilled}
          </p>
          {typeof shot === 'number' && <progress value={shot} aria-label={t.shotStatus.reading} />}
        </div>

        <div>
          <Pills id="course" label={t.course} options={Object.entries(t.courses)} value={course} error={errors.course}
            onChange={(v) => setCourse(v as Course)} />
          <Pills id="korean" label={t.korean} options={t.koreanLevels.map((name, i) => [String(i + 1), name])} value={korean}
            error={errors.korean} onChange={setKorean} />
          <details>
            <summary>{t.sejong}</summary>
            <p>{t.sejongNote}</p>
          </details>
          {course === 'language'
            ? <Check label={t.sixMonths} checked={sixMonths} onChange={setSixMonths} />
            : <Check label={t.englishTrack} checked={englishTrack} onChange={setEnglishTrack} />}
          <Check label={t.bonus} checked={bonus} onChange={setBonus} />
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
          <p className="message" lang="ko">{message.korean}</p>
          <div className="actions">
            <button type="button" onClick={() => copying(message.korean)}>{t.copy}</button>
            <p role="status">{copy?.text === message.korean && (copy.ok ? t.copied : t.copyFailed)}</p>
          </div>
          <details>
            <summary>{t.messageMeans}</summary>
            <ul className="means">
              {message.questions.map((q) => <li key={q.key}>{fill(t.questions[q.key], q.vars)}</li>)}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}

function NextSteps({ student, factory }: { student: Student; factory: boolean }) {
  const t = use(TextContext)
  const steps = ['contract', 'form', 'documents', 'apply'] as const
  const [done, setDone] = useState<string[]>([])
  return (
    <section aria-labelledby="next">
      <h2 id="next">{t.next}</h2>
      <p>{t.permit}</p>
      <progress value={done.length} max={steps.length} aria-label={t.next} />
      <p className="note" role="status">{fill(t.done, { done: done.length, all: steps.length })}</p>
      <ol className="steps">
        {steps.map((step) => (
          <li key={step}>
            <Check label={t.steps[step]} checked={done.includes(step)}
              onChange={(on) => setDone(on ? [...done, step] : done.filter((d) => d !== step))} />
            {step === 'documents' && (
              <details>
                <summary>{t.list}</summary>
                <ul>{[...t.documents, ...(factory ? [t.documentFactory] : [])].map((d) => <li key={d}>{d}</li>)}</ul>
              </details>
            )}
          </li>
        ))}
      </ol>
      <details>
        <summary>{t.more}</summary>
        <p>{t.permitTerms[student.course === 'language' ? 'language' : 'degree']} {t.steps.change}</p>
        <ul className="links">
          <li><a href={PERMIT_URL} target="_blank" rel="noreferrer">{t.permitLink}</a></li>
          <li><a href={SOURCES.manual} target="_blank" rel="noreferrer">{t.sourceNames.manual}</a></li>
        </ul>
      </details>
    </section>
  )
}

function Block({ at, verdict, children }: { at: 'job' | 'hours' | 'pay'; verdict: Verdict; children: ReactNode }) {
  const t = use(TextContext)
  return (
    <section id={`at-${at}`} className={`block ${verdict.status}`} aria-labelledby={`${at}-title`}>
      <h2 id={`${at}-title`}>{t.cards[at]} <span className="status">{t.status[verdict.status]}</span></h2>
      <p className="answer">{fill(t.verdicts[verdict.key], verdict.vars)}</p>
      {children}
      <Sources of={verdict.sources} />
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
  const places = ['job', 'hours', 'pay'] as const
  const pay = scam || verdicts.job.status === 'no' ? null : monthlyPay(offer)

  const { limit } = verdicts.hours.vars
  const free = freeWeekends(student)
  const left = (other: number | null) => {
    if (!limit) return undefined
    const at = Math.max(0, limit - (free ? 0 : other ?? 0))
    return { at, label: fill(t.max, { n: at }) }
  }
  const lowest = verdicts.pay.vars.needed ?? verdicts.pay.vars.min

  return (
    <div className="results">
      <section className={`panel ${overall}`} aria-labelledby="overall">
        <h2 id="overall" ref={heading} tabIndex={-1}><span key={headline}>{t.overall[headline]}</span></h2>
        {pay && (
          <>
            <p className="figure"><Count to={pay.offered} /></p>
            <p>{t.money}</p>
            {pay.offered < pay.legal && <p className="gap">{fill(t.short, { gap: pay.legal - pay.offered })}</p>}
          </>
        )}
        {signs.map((s) => <p key={s.verdict.key} className="sign">{fill(t.verdicts[s.verdict.key], s.verdict.vars)}</p>)}
        {scam && <p>{t.messageScam}</p>}
        {signs.length > 0 && <p>{t.scamReport}</p>}
        <p className="hidden" role="status">{t.overall[headline]}</p>
      </section>
      {signs.length > 0 && <Sources of={[...new Set(signs.flatMap((s) => s.verdict.sources))]} />}

      {!scam && (
        <nav aria-label={t.sections}>
          {places.map((k) => (
            <a key={k} href={`#at-${k}`} className={verdicts[k].status}>{t.cards[k]} <span className="status">{t.status[verdicts[k].status]}</span></a>
          ))}
        </nav>
      )}

      <div className="split">
        <div className="paper" lang="ko">
          {markAd(ad, reading.found, signs.map((s) => s.quote)).map(({ text, at }, i) => {
            const style = { '--i': i } as CSSProperties
            if (!at) return text
            if (at === 'scam') return <mark key={i} className="no" style={style}>{text}</mark>
            return scam ? text : <a key={i} href={`#at-${at}`} className={verdicts[at].status} style={style}>{text}</a>
          })}
        </div>

        {!scam && (
          <div>
            {!Object.keys(reading.found).length && <p>{t.nothingRead}</p>}
            <Block at="job" verdict={verdicts.job}>
              <label htmlFor="job">{t.job}</label>
              <select id="job" value={offer.job ?? ''} onChange={(e) => set({ job: (e.target.value || null) as Job | null })}>
                <option value="">{t.unknown}</option>
                {Object.entries(t.jobs).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
              </select>
              {reading.jobOptions.length > 0 && <p className="note">{t.several}</p>}
              <Check label={t.agency} checked={offer.agency} onChange={(agency) => set({ agency })} />
            </Block>

            <Block at="hours" verdict={verdicts.hours}>
              <Ruler id="weekday" label={t.weekdayHours} value={offer.weekdayHours} max={120} to={50} step={1} bad="above"
                mark={left(offer.weekendHours)} onChange={(weekdayHours) => set({ weekdayHours })} />
              <Ruler id="weekend" label={t.weekendHours} value={offer.weekendHours} max={48} to={24} step={1} bad="above"
                mark={free ? undefined : left(offer.weekdayHours)} onChange={(weekendHours) => set({ weekendHours })} />
              {reading.daysUnknown && <p className="note">{t.daysUnknown}</p>}
            </Block>

            <Block at="pay" verdict={verdicts.pay}>
              <Ruler id="wage" label={t.wage} value={offer.wage} max={1000000} from={8000} to={16000} step={50} bad="below" sign="₩"
                mark={{ at: lowest, label: fill(t.min, { n: lowest }) }} onChange={(wage) => set({ wage })} />
              <Pills id="holiday" label={t.holidayPay} options={[...Object.entries(t.holidayPays), ['', t.unknown]]} value={offer.holidayPay ?? ''}
                onChange={(v) => set({ holidayPay: (v || null) as HolidayPay | null })} />
              {pay && (
                <dl className="bars">
                  {([['offered', t.moneyOffered], ['legal', t.moneyLegal]] as const).map(([k, name]) => (
                    <div key={k} className={k} style={{ '--share': pay[k] / Math.max(pay.offered, pay.legal) } as CSSProperties}>
                      <dt>{name}</dt><dd>{won(pay[k])}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <details>
                <summary>{t.more}</summary>
                <Check label={t.probation} checked={offer.probation} onChange={(probation) => set({ probation })} />
                <label htmlFor="start">{t.startDate}</label>
                <input id="start" type="date" value={offer.startDate} required onChange={(e) => set({ startDate: e.target.value || todayInSeoul() })} />
                <p className="note">{t.moneyNote}</p>
              </details>
            </Block>
          </div>
        )}
      </div>

      {!scam && (
        <div className="after">
          <Message student={student} verdicts={verdicts} />
          {verdicts.job.status !== 'no' && <NextSteps student={student} factory={offer.job === 'factory'} />}
        </div>
      )}
      {!signs.length && <p className="note">{t.scamNone}</p>}
    </div>
  )
}
