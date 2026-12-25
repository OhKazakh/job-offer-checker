# Job Offer Checker

Paste a Korean part-time job ad, or a screenshot of one, and see whether a D-2 or D-4 student can take it: the job type, the weekly hours and the pay. It also warns about common scam signs, compares a month's pay with the legal minimum and lists the work permit steps. Every answer links to its official source. It also writes a Korean message asking the employer about anything the ad leaves open.

Try it: https://ohkazakh.github.io/job-offer-checker/

- English and Russian. No login.
- The ad is checked in your browser and is not sent anywhere. Screenshots are read there too, with [Tesseract.js](https://github.com/naptha/tesseract.js).
- If the ad does not say something, the app tells you to ask. It does not guess.

This is a guide, not legal advice. To be sure, call 1345, the immigration helpline.

## Run it

```bash
npm install
npm run dev
npm test
```

Rules are in `src/rules.ts`, the scam signs in `src/scam.ts`, the ad reader in `src/readAd.ts`, the screenshot reader in `src/screenshot.ts`, the marked-up ad in `src/marks.ts`, the Korean message in `src/message.ts`. Sources and progress are in `PLAN.md`.
