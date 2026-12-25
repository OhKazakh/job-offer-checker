import type { Course, HolidayPay, Job, Source, Status } from './rules'

export const SAMPLE_AD = `[치킨집 홀서빙 알바 모집]
근무요일: 월~금
근무시간: 17:00~22:00
시급: 11,000원 (주휴수당 포함)
식사 제공, 초보 가능`

export const SOURCES: Record<Source, { url: string; name: string }> = {
  manual: {
    name: 'HiKorea stay manual, 4 Dec 2026',
    url: 'https://www.hikorea.go.kr/board/BoardNtcDetailR.pt?BBS_SEQ=1&BBS_GB_CD=BS10&NTCCTT_SEQ=1062&page=1',
  },
  studyInKorea: {
    name: 'Study in Korea, part-time work',
    url: 'https://cdn.studyinkorea.go.kr/mn/life/residenceAndStayInfo.do?tab=part-time-job',
  },
  minimumWage: {
    name: 'Labor ministry, 2027 minimum wage',
    url: 'https://moel.go.kr/news/enews/report/enewsView.do?news_seq=19744',
  },
  wageLaw: { name: 'Minimum Wage Act, Article 5', url: 'https://www.law.go.kr/법령/최저임금법/제5조' },
  hoursLaw: { name: 'Labor Standards Act, Articles 18 and 55', url: 'https://www.law.go.kr/법령/근로기준법/제18조' },
}
export const PERMIT_URL =
  'https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=2853&csmfldClsfSeq=2&itrfldNo=3&itritmNo=6&itrrlNo=1'

export const en = {
  title: 'Is this job OK for my student visa?',
  intro: 'Paste a Korean part-time job ad. See if the job, hours and pay follow the rules for D-2 and D-4 students.',
  you: 'About you',
  course: 'Your course',
  choose: 'Choose…',
  courses: {
    language: 'Korean language course (D-4)',
    associate: "Associate degree (D-2)",
    bachelor12: "Bachelor's, year 1 or 2 (D-2)",
    bachelor34: "Bachelor's, year 3 or 4 (D-2)",
    graduate: "Master's or PhD (D-2)",
  } satisfies Record<Course, string>,
  korean: 'Your Korean level',
  koreanLevels: [
    'No certificate, or TOPIK 1',
    'TOPIK 2, KIIP level 2, or Sejong Beginner 2',
    'TOPIK 3, KIIP level 3, or Sejong Intermediate 1',
    'TOPIK 4, KIIP level 4, or Sejong Intermediate 2',
    'TOPIK 5 or 6, or KIIP level 5',
  ],
  englishTrack: 'I study in English and have IELTS 5.5, TOEFL iBT 71 or similar',
  bonus: 'My university is accredited (인증대학), or I have an A average or TOPIK 5+',
  sixMonths: 'I have been on this visa for 6 months or more',
  ad: 'The job ad',
  adHint: 'Paste the Korean text. It stays on your device.',
  sample: 'Use a made-up example',
  check: 'Check this offer',
  errorCourse: 'Choose your course.',
  errorKorean: 'Choose your Korean level.',
  errorAd: 'Paste a job ad first, or use the example.',
  overall: {
    no: 'Do not accept this offer as written',
    ask: 'Ask before you accept',
    ok: 'No problems found in the job, hours or pay',
  } satisfies Record<Status, string>,
  status: { no: 'Problem', ask: 'Ask first', ok: 'OK' } satisfies Record<Status, string>,
  cards: { job: 'Job type', hours: 'Weekly hours', pay: 'Pay' },
  permit: 'You still need a part-time work permit from immigration before your first shift, even if everything here is OK.',
  permitLink: 'How the permit works',
  read: 'What we read in the ad',
  readHint: 'Fix anything we got wrong. The answers above change right away.',
  nothingRead: 'We could not read any details in this text. Fill them in below.',
  from: 'From the ad:',
  notFound: 'Not in the ad',
  job: 'Kind of job',
  jobs: {
    food: 'Restaurant or café', store: 'Shop or convenience store', office: 'Office assistant',
    factory: 'Factory', warehouse: 'Warehouse or parcel sorting', delivery: 'Delivery or driving',
    construction: 'Construction', nightlife: 'Karaoke, bar with hosts, adult venue',
    sales: 'Insurance, door-to-door sales, workbook tutor', tutoring: 'Private tutoring',
    teaching: 'Teaching or work with children', other: 'Something else',
  } satisfies Record<Job, string>,
  unknown: 'Not sure',
  several: 'The ad mentions more than one kind of job. Choose the one you would do.',
  agency: 'Hired through an agency (파견, 도급)',
  weekdayHours: 'Hours a week, Monday to Friday',
  weekendHours: 'Hours a week, Saturday and Sunday',
  daysUnknown: 'The ad does not name the days, so we counted them all as weekdays.',
  wage: 'Pay per hour (₩)',
  holidayPay: 'Weekly holiday pay (주휴수당)',
  holidayPays: {
    included: 'Included in the hourly pay', separate: 'Paid on top', none: 'Not paid',
  } satisfies Record<HolidayPay, string>,
  probation: 'Lower pay during training (수습)',
  startDate: 'First day of work',
  sources: 'Source:',
  footer: 'This is a guide, not legal advice. Rules can differ for regional pilot visas and thesis-stage students. To be sure, call 1345, the immigration helpline.',

  verdicts: {
    jobOk: 'This kind of work is not on the restricted list for students.',
    jobFactoryOk: 'Factory work is normally restricted, but allowed from Korean level 4. Your employer must also sign an extra form.',
    jobFactoryNo: 'Factory work is only allowed from Korean level 4 (TOPIK 4 or equal).',
    jobAgency: 'Students cannot work through an agency or subcontractor. The business where you work must hire you itself.',
    job_delivery: 'Students cannot do delivery, courier or driver work. You can lose your visa the first time you are caught.',
    job_construction: 'Students cannot work in construction. You can be ordered to leave Korea the first time you are caught.',
    job_nightlife: 'Students cannot work in karaoke rooms or adult entertainment venues. You can lose your visa the first time you are caught.',
    job_sales: 'Students cannot sell insurance, sell door to door, or work as a workbook tutor.',
    job_tutoring: 'Private tutoring is tightly restricted. Call 1345 before you agree.',
    job_teaching: 'Teaching usually needs a different permission. Helper jobs at an English kids café or camp can be allowed. Call 1345 before you agree.',
    job_warehouse: 'The rules do not name warehouse work, but these jobs often go through an agency, which is not allowed. Ask who will sign your contract.',
    jobOther: 'We have no rule for this job. Call 1345 before you agree.',
    jobMissing: 'We cannot tell what the job is. Choose the kind of job below.',
    hoursTooEarly: 'Language students can only start part-time work after 6 months.',
    hoursOver: '{hours} hours a week is over your limit of {limit}. Weekends count too.',
    hoursOverWeekday: '{hours} hours from Monday to Friday is over your limit of {limit}. The limit does not apply in official university vacations.',
    hoursMissing: 'Your limit is {limit} hours a week. The ad does not give clear hours, so ask the employer.',
    hoursOk: '{hours} hours a week is within your limit of {limit}. Weekends count too. Add the hours of any other job.',
    hoursOkWeekday: '{hours} hours from Monday to Friday is within your limit of {limit}. Weekends and official vacations have no limit. Add the hours of any other job.',
    payMissing: 'The ad gives no hourly pay. It must be at least ₩{min}. Ask the employer.',
    payLow: '₩{wage} an hour is below the minimum wage of ₩{min}.',
    payMustRise: '₩{wage} is legal in 2026, but the minimum wage is ₩{min} from January 1, 2027.',
    payProbation: 'The ad mentions training pay. It can only go below ₩{min} in the first 3 months of a contract of 1 year or more, and never for simple manual work. Ask how much you would get.',
    payHoursMissing: '₩{wage} is above the minimum of ₩{min}. From 15 hours a week you are also owed weekly holiday pay, so ask about your hours.',
    payOkShort: '₩{wage} meets the minimum wage of ₩{min}. Under 15 hours a week there is no weekly holiday pay.',
    payOk: '₩{wage} meets the minimum wage of ₩{min}. You should also get about ₩{holiday} holiday pay for each full week.',
    payHolidayIncluded: '₩{wage} covers the minimum wage and weekly holiday pay. Together they need at least ₩{needed} an hour.',
    payHolidayLow: '₩{wage} looks fine, but it includes weekly holiday pay. At {hours} hours a week it must be at least ₩{needed} an hour.',
    payHolidayMissing: 'At {hours} hours a week the employer must pay weekly holiday pay, about ₩{holiday} for each full week.',
    payHolidayAsk: '₩{wage} meets the minimum wage. At {hours} hours a week you are also owed about ₩{holiday} holiday pay for each full week. The ad does not mention it, so ask.',
  } as Record<string, string>,
}
