import type { Source, Status, Verdict } from './rules'

export type ScamSign = { quote: string; verdict: Verdict }

// Signs named by the labor ministry and the government's page on accounts used for fraud.
// shortcut: fixed Korean phrases, so a reworded ad gets through; the screen says finding none proves nothing
const SIGNS: [string, Status, Source, RegExp][] = [
  ['scamCash', 'no', 'fraudAccounts', /현금[을를]?\s*(?:수거|수금|회수|전달|인출)|수거책|인출책|인출(?:하여|해서|해|\s*후)\s*전달|환전\s*업무/],
  ['scamAccount', 'no', 'fraudAccounts', /(?:통장|계좌|체크\s*카드)[을를]?\s*(?:대여|양도|임대|빌려|보내|비밀번호)/],
  ['scamMoney', 'no', 'jobScams', /(?:보증금|예치금|선입금|가입비|등록비|교육비)[을를]?\s*(?:[\d,]+\s*만?\s*원?[을를]?\s*)?(?:먼저\s*)?(?:입금|납부|송금|필요|내셔야|내야)/],
  ['scamId', 'no', 'fraudAccounts', /신분증\s*(?:사본|사진)?[을를]?\s*(?:[가-힣]+으?로\s*)?(?:보내|전송|촬영)/],
  ['scamHighPay', 'ask', 'jobScams', /고수익|고액\s*(?:알바|아르바이트|일당)/],
]

export const scamSigns = (ad: string): ScamSign[] => {
  const text = ad.normalize('NFKC')
  return SIGNS.flatMap(([key, status, source, words]) => {
    const quote = text.match(words)?.[0]
    return quote ? [{ quote, verdict: { status, key, vars: {}, sources: [source] } }] : []
  })
}
