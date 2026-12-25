import type { Student, Verdict } from './rules'

export const QUESTIONS = {
  duties: '구체적으로 어떤 일을 하게 되나요?',
  directContract: '근로계약은 파견이나 도급이 아니라 실제로 일하는 사업장과 직접 맺는 건가요?',
  schedule: '근무 요일과 시간, 그리고 일주일 총 근무시간이 어떻게 되나요? 저는 비자 규정상 학기 중에는 주 {limit}시간까지 일할 수 있습니다.',
  scheduleOnly: '근무 요일과 시간, 그리고 일주일 총 근무시간이 어떻게 되나요?',
  fewerHours: '저는 비자 규정상 학기 중에는 주말을 포함해 주 {limit}시간까지만 일할 수 있습니다. 근무시간을 여기에 맞춰 조정할 수 있을까요?',
  fewerWeekdayHours: '저는 비자 규정상 학기 중 평일에는 주 {limit}시간까지만 일할 수 있습니다. 근무시간을 여기에 맞춰 조정할 수 있을까요?',
  wage: '시급이 얼마인가요?',
  raiseToMinimum: '최저임금은 시간당 {min}원으로 알고 있습니다. 시급을 다시 확인해 주실 수 있나요?',
  raiseIn2027: '2027년 1월 1일부터 최저임금이 시간당 {min}원으로 오르는 것으로 알고 있습니다. 그때 시급도 오르나요?',
  training: '수습 기간이 있다면 기간은 얼마나 되고, 그동안 시급은 얼마인가요?',
  holidayPay: '주휴수당은 시급에 포함되어 있나요, 아니면 별도로 지급되나요?',
  holidayPayOwed: '주 15시간 이상 일하면 주휴수당이 지급되는 것으로 알고 있습니다. 주휴수당을 받을 수 있나요?',
  holidayPayTooLow: '주 {hours}시간 근무에 주휴수당이 포함된 시급이라면 {needed}원 이상이어야 하는 것으로 알고 있습니다. 시급을 다시 확인해 주실 수 있나요?',
  factoryForm: "제조업체에서 일하려면 '외국인유학생 시간제취업 요건 준수 확인서'도 필요합니다. 작성해 주실 수 있나요?",
  permitForm: "일을 시작하기 전에 출입국에서 시간제취업 허가를 받아야 합니다. '외국인유학생 시간제취업 확인서'를 작성해 주실 수 있나요?",
}
export type Question = keyof typeof QUESTIONS

const ASK: Record<string, Question> = {
  jobMissing: 'duties', jobAgency: 'directContract', job_warehouse: 'directContract', jobFactoryOk: 'factoryForm',
  hoursMissing: 'schedule', hoursOver: 'fewerHours', hoursOverWeekday: 'fewerWeekdayHours',
  payMissing: 'wage', payLow: 'raiseToMinimum', payMustRise: 'raiseIn2027', payProbation: 'training',
  payHoursMissing: 'scheduleOnly', payHolidayAsk: 'holidayPay', payHolidayMissing: 'holidayPayOwed', payHolidayLow: 'holidayPayTooLow',
}

/** No answer from the employer can make these allowed. */
const REFUSED = ['job_delivery', 'job_construction', 'job_nightlife', 'job_sales', 'jobFactoryNo', 'hoursTooEarly']

export const fill = (message: string, vars: Record<string, number>) =>
  message.replace(/\{(\w+)\}/g, (_, name) => vars[name].toLocaleString('en-US'))

export function employerMessage(student: Student, verdicts: Record<'job' | 'hours' | 'pay', Verdict>) {
  const all = [verdicts.job, verdicts.hours, verdicts.pay]
  if (all.some((v) => REFUSED.includes(v.key))) return null
  const questions = all.flatMap((v) => (ASK[v.key] ? [{ key: ASK[v.key], vars: v.vars }] : []))
    .filter((q, _, qs) => q.key !== 'scheduleOnly' || !qs.some((other) => other.key === 'schedule'))
  questions.push({ key: 'permitForm', vars: {} })
  const visa = student.course === 'language' ? 'D-4' : 'D-2'
  const korean = [
    `안녕하세요. 아르바이트 공고를 보고 연락드립니다. 저는 ${visa} 비자로 한국에서 공부하는 유학생입니다. 지원하기 전에 확인하고 싶은 것이 있습니다.`,
    questions.map((q, i) => `${questions.length > 1 ? `${i + 1}. ` : ''}${fill(QUESTIONS[q.key], q.vars)}`).join('\n'),
    '답변 부탁드립니다. 감사합니다.',
  ].join('\n\n')
  return { korean, questions }
}
