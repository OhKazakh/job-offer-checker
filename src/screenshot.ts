import type { Worker } from 'tesseract.js'
import workerUrl from 'tesseract.js/dist/worker.min.js?url'
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import koreanUrl from '@tesseract.js-data/kor/4.0.0_best_int/kor.traineddata.gz?url'

/** Repairs the misreadings that keep coming back in Korean screenshots. */
export function tidy(text: string): string {
  return text
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n[\s]*/g, '\n')
    // "12.500원" and "12 500원" are 12,500원.
    .replace(/(?<![\d.,])(\d{1,3})[. ](\d{3})(?=\s*원)/g, '$1,$2')
    // "11100 ~ 15:00": the colon was read as a 1.
    .replace(/(?<!\d)([012]\d)1([0-5]0)(?=\s*[~-]\s*\d{1,2}:\d{2})/g, '$1:$2')
    .trim()
}

// The reader merges the two 1s of "11,500원" into "1,500원".
const LOST_ONE = /(시급\s*[:：]?\s*약?\s*₩?\s*)1 ?[.,]+ ?(\d{3})(?!\d)/g

// No single width catches every font size; these four together missed 1 of 18 test wages.
const WIDTHS = [1.6, 1.5, 1.8, 1.4]

/** Puts the lost 1 back only when a second read of the stretched image shows it. */
export function restoreWage(text: string, stretched: string): string {
  return text.replace(LOST_ONE, (whole, before: string, end: string) =>
    new RegExp(`(?<!\\d)11[.,]?${end}(?!\\d)`).test(stretched) ? `${before}11,${end}` : whole)
}

/** Wider digits keep "11" apart. Null when the browser cannot draw an image this large. */
async function stretch(image: File, width: number): Promise<Blob | null> {
  const bitmap = await createImageBitmap(image)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * width
  canvas.height = bitmap.height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve) => canvas.toBlob(resolve))
}

/** Reads Korean text on the device. The reader itself is served with the app, so nothing is sent anywhere. */
export async function readScreenshots(images: File[], onProgress: (share: number) => void): Promise<string> {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const absolute = (url: string) => new URL(url, location.href).href
  let done = 0
  let rereading = false
  // Without errorHandler a failed download never settles, so the student would wait forever.
  const worker = await new Promise<Worker>((resolve, reject) => {
    createWorker('kor', OEM.LSTM_ONLY, {
      workerPath: absolute(workerUrl),
      corePath: absolute(coreUrl),
      // The library appends "/kor.traineddata.gz"; the "?" keeps our hashed file name intact.
      langPath: `${absolute(koreanUrl)}?`,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: reject,
      logger: (m) => {
        if (m.status === 'recognizing text' && !rereading) onProgress((done + m.progress) / images.length)
      },
    }).then(resolve, reject)
  })
  try {
    // One column of mixed sizes: it read app-style layouts best.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN })
    const texts: string[] = []
    for (const image of images) {
      let { text } = (await worker.recognize(image)).data
      if (text.search(LOST_ONE) >= 0) {
        rereading = true
        try {
          for (const width of WIDTHS) {
            if (text.search(LOST_ONE) < 0) break
            const wide = await stretch(image, width)
            if (wide) text = restoreWage(text, (await worker.recognize(wide)).data.text)
          }
        } catch {
          // The first read still stands; the wage is left for the student to fill in.
        }
        rereading = false
      }
      texts.push(text)
      done++
    }
    return tidy(texts.join('\n'))
  } finally {
    await worker.terminate()
  }
}
