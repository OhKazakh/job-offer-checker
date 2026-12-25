# Job-offer checker: plan

Working title. For D-2 and D-4 students in Korea who found a part-time job ad and need to know if they can take it.

## Core feature
Paste a Korean job ad, add visa, year and Korean level, get three answers, each with its source:

1. **Job type:** allowed, not allowed, or ask first.
2. **Hours:** within your weekly limit or over it.
3. **Pay:** at or above minimum wage, and whether weekly holiday pay is due.

How it works: rules in the browser read the ad, then the student sees and can correct what was read before the answer. If something is missing, the answer is "ask the employer", never a guess. It always says a work permit is needed before the first shift.

## Small extras
1. A ready Korean message asking the employer about whatever is missing or wrong.
2. English and Russian.
3. Reading screenshots on the phone (added Dec 25). In 80 test screenshots made from 20 real ads, no detail came out wrong; about 2% were left blank to fill in.
4. Scam warnings, a monthly pay estimate and the permit steps (added Dec 26). No false scam alarms in the same 20 ads.

## Left out
Kazakh, accounts, database, job listings, opening job links (browsers block reading other sites), CV check, AI chat, permit filing, contract review, tax, night and overtime pay, other visas, GradBuddy.

## Build
Vite, React and TypeScript. Static site, no server, so it is free to host and the pasted ad never leaves the phone. Vitest for the rules.

## Rules and sources
| Rule | Source | State |
|---|---|---|
| Weekly hours by course, year and Korean level | [Study in Korea](https://cdn.studyinkorea.go.kr/mn/life/residenceAndStayInfo.do?tab=part-time-job) (government) | Read |
| Permit needed before starting | [Easy Law](https://www.easylaw.go.kr/CSP/csp1/lifeLawDetail/getLifeLawDetail.do?csmfldSeq=2853&csmfldClsfSeq=2&itrfldNo=3&itritmNo=6&itrrlNo=1) (government) | Read |
| Minimum wage 10,320 won in 2026, 10,700 won from Jan 1, 2027 | [Labor ministry](https://moel.go.kr/news/enews/report/enewsView.do?news_seq=19744) | Read |
| Banned job types | [HiKorea manual, Dec 4, 2026](https://www.hikorea.go.kr/board/BoardNtcDetailR.pt?BBS_SEQ=1&BBS_GB_CD=BS10&NTCCTT_SEQ=1062&page=1) | Read |
| Weekly holiday pay at 15+ hours | [Labor Standards Act, Articles 18 and 55](https://www.law.go.kr/법령/근로기준법/제18조) | Read |
| Scam signs: high pay, asking for money | [Labor ministry, Nov 24, 2025](https://www.moel.go.kr/local/daeguseobu/news/hongbo/view.do?bbs_seq=20251101100) | Read |
| Scam signs: moving cash, lending accounts, ID copies | [Government briefing, 2022](https://www.korea.kr/news/policyNewsView.do?newsId=148906430) | Read |
| Permit steps, documents and terms | HiKorea manual, as above | Read |
| Lower training pay | [Minimum Wage Act, Article 5](https://www.law.go.kr/법령/최저임금법/제5조) | Read |

Weekday limits from Study in Korea. "Bonus" means an accredited university, an A average last semester, or TOPIK 5 / KIIP level 5 (HiKorea manual).

| Course | Korean level needed | Not met | Met | Met + bonus | Weekends and vacation if met |
|---|---|---|---|---|---|
| Language (D-4), after 6 months | TOPIK 2 | 10 | 20 | 25 | Same limit |
| Associate | TOPIK 3 | 10 | 25 | 30 | No limit |
| Bachelor, year 1-2 | TOPIK 3 | 10 | 25 | 30 | No limit |
| Bachelor, year 3-4 | TOPIK 4 | 10 | 25 | 30 | No limit |
| Master's, PhD | TOPIK 4 | 15 | 30 | 35 | No limit |

If a rule cannot be confirmed in an official source, the app says "ask 1345" (the immigration hotline).

## Day by day
Done early on Dec 25: rule checks, repo, rules, ad reader, phone screen, Russian and the Korean message (its wording still needs a Korean speaker to read it).

Ad reader on 20 real ads (10 from KOWORK, 10 from Work24; the correct readings were written before the first run):

| | Job type | Hourly pay | Weekly hours | Confident mistakes |
|---|---|---|---|---|
| First run | 14 | 18 | 10 | 7 |
| 10 unseen ads after fixing on the other 10 | 9 of 10 | 10 of 10 | 8 of 10 | 3 |
| All 20 after fixing the last three as well | 18 | 20 | 20 | 0 |

The other two job types are left for the student to choose. Two shop ads (phones, perfume) were first noted as "sales" and corrected to "store", since "sales" here means insurance or door to door; the scores use the corrected notes. These listings are tidier than Albamon or Karrot ads, whose sites do not allow automated reading, so students' own ads in testing are the next check.

| Date | Work | Done when |
|---|---|---|
| Fri Dec 25 | You: join Discord, set division and country on Devpost | Both saved |
| Sat Dec 26 | Check every rule against the official source | Each rule has a link and date |
| Sun Dec 27 | New repo, hours rule with tests | Every row of the table above is tested |
| Mon Dec 28 | Pay and job-type rules with tests | Both sides of each limit are tested, including the Jan 1 wage change |
| Tue Dec 29 | Collect 20 real ads, note the correct reading by hand | Personal details removed, ads kept out of the public repo |
| Wed Dec 30 | Ad reader, part 1: pay and hours | Correct or "not found" on 10 ads |
| Thu Dec 31 | Ad reader, part 2: job type and days | Tried on the other 10 ads, score written down |
| Fri Jan 1 | Phone screen: paste, correct, answer | Works from start to finish |
| Sat Jan 2 | Put it online, sample ad, empty and error states | Opens on your phone with no login |
| Sun Jan 3 | Korean message to the employer | You have read and corrected the Korean |
| Mon Jan 4 | Russian | You have read it |
| Tue Jan 5 | Accessibility and speed | Keyboard and screen reader work, Lighthouse 90+ on mobile |
| Wed Jan 6 | Student tests 1 and 2 | Notes written the same day |
| Thu Jan 7 | Fix the biggest problem found | Before and after recorded |
| Fri Jan 8 | Student tests 3 and 4 | Notes written the same day |
| Sat Jan 9 | Test 5 if possible, fix the next problem | Before and after recorded |
| Sun Jan 10 | Recheck sources, stop adding features | All tests pass |
| Mon Jan 11 | README and Devpost draft | You can explain every part |
| Tue Jan 12 | Screenshots and video script | Division is the first line, product on screen from second 0 |
| Wed Jan 13 | Record the video | 2 to 3 minutes |
| Thu Jan 14 | Score against the five criteria, fix the weakest | Change made |
| Fri Jan 15 | Full check on another phone and in a private window | Every link works |
| Sat Jan 16 | Submit, after your yes | Devpost shows it as submitted |
| Jan 17-18 | Spare | |

Deadline: Tue Jan 19, 7:00 AM Korean time.

**Workshop bonus (3 points each, up to 21):** watch one recording on Dec 27, 29 and 31 and Jan 2, 4 and 10, and send your own takeaway the same day. The last workshop is live on Jan 19 at 1:30 AM. Send its form before 7:00 AM.

## Testing with students
Find 5 by Jan 3 so that at least 3 show up. Mix D-2 and D-4, and Korean levels. About 15 minutes each, on their own phone.

1. Before the app: show an ad. "Could you take this job? How sure are you, 1 to 5?"
2. They check the same ad in the app. Stay quiet and note where they stop.
3. Ask again, with the same 1 to 5. "What would you do next? What did you not trust?"

Use one ad that is fine, one with low pay and one with too many hours. Ask permission before quoting anyone. Store no names, visa numbers or employer names.

| Tester | Visa | Right before | Right after | Sure before/after | Where they got stuck | What changed (commit) |
|---|---|---|---|---|---|---|

Go ahead if most testers get more answers right with the app. If not, fix the answer screen before anything else.
