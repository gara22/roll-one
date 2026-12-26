/** Turns a picture into a PNG file away from the game. Answers on the port that comes with it, with null when it cannot. */
self.addEventListener('message', async ({ data }: MessageEvent<{ picture: ImageBitmap; port: MessagePort }>) => {
  const { picture, port } = data
  let blob: Blob | null = null
  try {
    const sheet = new OffscreenCanvas(picture.width, picture.height)
    sheet.getContext('2d')!.drawImage(picture, 0, 0)
    blob = await sheet.convertToBlob({ type: 'image/png' })
  } catch {
    // Some browsers know only half of this.
  }
  picture.close()
  port.postMessage(blob)
})
