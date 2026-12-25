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

/** Reads Korean text on the device. The reader itself is served with the app, so nothing is sent anywhere. */
export async function readScreenshots(images: File[], onProgress: (share: number) => void): Promise<string> {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const absolute = (url: string) => new URL(url, location.href).href
  let done = 0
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
        if (m.status === 'recognizing text') onProgress((done + m.progress) / images.length)
      },
    }).then(resolve, reject)
  })
  try {
    // One column of mixed sizes: it read app-style layouts best.
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN })
    const texts: string[] = []
    for (const image of images) {
      texts.push((await worker.recognize(image)).data.text)
      done++
    }
    return tidy(texts.join('\n'))
  } finally {
    await worker.terminate()
  }
}
