let worker: Worker | null | undefined

/** Starts the worker on first use. Null where it cannot work. */
function start() {
  try {
    const started = new Worker(new URL('./png.worker.ts', import.meta.url), { type: 'module' })
    started.addEventListener('error', () => (worker = null))
    return started
  } catch {
    return null
  }
}

/**
 * Turns a canvas into a PNG file. A worker does it, because browsers either hold up the game for this
 * or put it off for as long as the game keeps them busy. Without one, it is done the usual way.
 */
export async function toPng(canvas: HTMLCanvasElement) {
  const blob = await inWorker(canvas).catch(() => null)
  return blob ?? new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
}

async function inWorker(canvas: HTMLCanvasElement) {
  if (worker === undefined) worker = start()
  if (!worker) return null
  const busy = worker
  const picture = await createImageBitmap(canvas)
  const { port1, port2 } = new MessageChannel()
  return new Promise<Blob | null>((resolve) => {
    const answer = (blob: Blob | null) => {
      busy.removeEventListener('error', fail)
      port1.close()
      resolve(blob)
    }
    const fail = () => answer(null)
    busy.addEventListener('error', fail)
    port1.onmessage = ({ data }: MessageEvent<Blob | null>) => answer(data)
    busy.postMessage({ picture, port: port2 }, [picture, port2])
  })
}
