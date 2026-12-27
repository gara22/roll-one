import { INK } from './ink'

const ORANGE = '#e6a044'
const VEIN = '#b9742a'
const RIBBON = '#b5202c'
const FOLD = '#7f141d'
const CREAM = '#fffaf0'

/**
 * The front of a Primus packet around the middle of `width` by `height`: a big 1 on two tobacco
 * leaves, and a ribbon with the name.
 */
export function drawPrimusFront(ctx: CanvasRenderingContext2D, width: number, height: number, name: string, small: string) {
  ctx.save()
  // From here on the packet is 100 wide and `h` high.
  ctx.scale(width / 100, width / 100)
  const h = (height * 100) / width
  ctx.lineCap = ctx.lineJoin = 'round'
  const stroke = (colour: string, thick: number, draw: () => void) => {
    ctx.beginPath()
    draw()
    ctx.strokeStyle = colour
    ctx.lineWidth = thick
    ctx.stroke()
  }
  const fill = (colour: string, points: [number, number][], outline = 1.1) => {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = colour
    ctx.fill()
    if (!outline) return
    ctx.strokeStyle = INK
    ctx.lineWidth = outline
    ctx.stroke()
  }

  stroke('#e2d5bd', 0.6, () => {
    for (let y = -h / 2 + 5; y < h / 2 - 3; y += 4) {
      ctx.moveTo(-46, y)
      ctx.lineTo(46, y)
    }
  })
  stroke('#e9b765', 2, () => {
    for (const x of [-44, -40.5, 40.5, 44]) {
      ctx.moveTo(x, -h / 2 + 2.5)
      ctx.lineTo(x, h / 2 - 2.5)
    }
  })

  const middle = -h * 0.08
  const tall = h * 0.36
  ctx.beginPath()
  ctx.ellipse(0, middle, 32, tall, 0, 0, Math.PI * 2)
  ctx.fillStyle = ORANGE
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.1
  ctx.stroke()
  // A leaf to each side, with its veins.
  stroke(VEIN, 0.9, () => {
    for (const way of [-1, 1]) {
      ctx.moveTo(way * 6, middle)
      ctx.lineTo(way * 28, middle - 1)
      for (const x of [12, 17, 22])
        for (const side of [-1, 1]) {
          ctx.moveTo(way * x, middle - 0.5)
          ctx.lineTo(way * (x + 4), middle + side * tall * (0.95 - x / 32))
        }
    }
  })

  const top = -h * 0.45
  const foot = h * 0.2
  fill(CREAM, [[-3.5, foot], [-3.5, top + h * 0.17], [-8.5, top + h * 0.19], [-8.5, top + h * 0.11], [-1.5, top], [4, top], [4, foot]])

  // Seen from the side there is no room for the small print, and the ribbon takes its place.
  const isFlat = h < 30
  const upper = h * (isFlat ? 0.04 : 0.08)
  const lower = h * (isFlat ? 0.42 : 0.3)
  const drop = h * 0.055
  for (const way of [-1, 1])
    fill(FOLD, [[way * 27, upper + drop], [way * 38, upper + drop], [way * 34.5, (upper + lower) / 2 + drop], [way * 38, lower + drop], [way * 27, lower + drop]])
  fill(RIBBON, [[-31, upper], [31, upper], [31, lower], [-31, lower]])

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const write = (text: string, y: number, size: number, most: number, colour: string) => {
    ctx.font = `${size}px "Titan One", system-ui, sans-serif`
    ctx.fillStyle = colour
    ctx.fillText(text, 0, y, most)
  }
  write(name, (upper + lower) / 2 + 0.5, (lower - upper) * 0.92, 54, CREAM)
  if (!isFlat) write(small, h * 0.4, h * 0.12, 52, '#8c1c24')
  ctx.restore()
}
