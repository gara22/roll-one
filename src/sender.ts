import { TEXTS } from './texts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The address the game was opened from, wherever that is. */
function address() {
  const url = new URL(location.href)
  url.search = url.hash = ''
  return url.href
}

/** Sends the picture through the phone's share menu, or helps the player to do it where there is none. */
export class Sender {
  private readonly screen = find<HTMLDialogElement>('sending')
  private readonly picture = find<HTMLImageElement>('picture')
  private readonly hint = find('hint')
  private readonly retry = find<HTMLButtonElement>('retry')
  private readonly download = find<HTMLButtonElement>('download')
  private readonly copy = find<HTMLButtonElement>('copy')
  private readonly byTouch: boolean
  private file: File | null = null

  get isOpen() {
    return this.screen.open
  }

  constructor(byTouch: boolean) {
    this.byTouch = byTouch
    this.retry.textContent = TEXTS.send
    this.download.textContent = TEXTS.download
    this.copy.textContent = TEXTS.copy
    const close = find<HTMLButtonElement>('close')
    close.textContent = TEXTS.closePicture
    find('message').textContent = `${TEXTS.message} ${address()}`
    this.picture.alt = TEXTS.picture

    this.retry.addEventListener('click', () => {
      const { file } = this
      this.screen.close()
      if (file) void this.send(file)
    })
    this.download.addEventListener('click', () => Object.assign(document.createElement('a'), { href: this.picture.src, download: this.file!.name }).click())
    this.copy.addEventListener('click', () => void this.copyPicture())
    close.addEventListener('click', () => this.screen.close())
    this.screen.addEventListener('click', (event) => {
      // Next to the slip of paper.
      if (event.target === this.screen) this.screen.close()
    })
    this.screen.addEventListener('close', () => {
      URL.revokeObjectURL(this.picture.src)
      this.picture.removeAttribute('src')
      this.file = null
    })
    // The game must not light up on F, and must not block the menu that saves a picture.
    for (const type of ['keydown', 'contextmenu']) this.screen.addEventListener(type, (event) => event.stopPropagation())
  }

  /**
   * Call this straight from a tap, or browsers refuse to open the share menu. `late` says that the tap
   * was a while ago, so that a refusal is worth another one.
   */
  async send(file: File, late = false) {
    const data: ShareData = { files: [file], text: TEXTS.message, url: address() }
    if (!navigator.canShare?.(data)) return this.show(file, false)
    try {
      await navigator.share(data)
    } catch (problem) {
      const { name } = problem as DOMException
      // The player changed their mind, or tapped twice and the menu is already open.
      if (name === 'AbortError' || name === 'InvalidStateError') return
      this.show(file, late && name === 'NotAllowedError')
    }
  }

  /** Shows the picture itself, to be saved or copied. */
  private show(file: File, canRetry: boolean) {
    if (this.screen.open) return
    this.file = file
    this.picture.src = URL.createObjectURL(file)
    this.retry.hidden = !canRetry
    this.download.hidden = this.byTouch
    this.copy.hidden = this.byTouch || !navigator.clipboard?.write || !('ClipboardItem' in window)
    this.hint.textContent = canRetry ? TEXTS.tapAgain : this.byTouch ? TEXTS.holdPicture : TEXTS.sendYourself
    this.screen.showModal()
  }

  private async copyPicture() {
    const { file } = this
    if (!file) return
    let done = true
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
    } catch {
      done = false
    }
    if (file === this.file) this.hint.textContent = done ? TEXTS.copied : TEXTS.notCopied
  }
}
