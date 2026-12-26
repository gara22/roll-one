const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ctx = canvas.getContext('2d')!

/** Draws the placeholder. Sizes are in CSS pixels. */
function draw(width: number, height: number) {
  ctx.fillStyle = '#5a1d14'
  ctx.fillRect(0, 0, width, height)

  const size = Math.min(width / 5.5, height / 3, 140)
  ctx.translate(width / 2, height / 2)
  ctx.rotate(-0.07)
  ctx.font = `900 ${size}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = size / 5
  ctx.strokeStyle = '#2b0f0a'
  ctx.fillStyle = '#ffcf4a'
  ctx.strokeText(import.meta.env.VITE_GAME_NAME, 0, 0)
  ctx.fillText(import.meta.env.VITE_GAME_NAME, 0, 0)
}

/** Matches the canvas to its size on screen and the screen's sharpness, then redraws. */
function fit() {
  const { clientWidth: width, clientHeight: height } = canvas
  const ratio = window.devicePixelRatio
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  draw(width, height)
}

window.addEventListener('resize', fit)
fit()
