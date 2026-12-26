import { loading, busy } from './loading.js'

// Prepare a real image and a native download link before the user's save
// gesture. A long press on the image also works in embedded mobile browsers.
export async function takePhoto(capture, makeCard, icon, say) {
  if (busy() || document.querySelector('#village-photo')) return
  const job = loading('Taking a village photo')
  let url, dialog
  try {
    await job.step(15)
    const canvas = capture()
    await job.step(47)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw Error('No image data')
    job.update(79)
    url = URL.createObjectURL(blob)
    dialog = document.createElement('dialog')
    dialog.id = 'village-photo'
    dialog.setAttribute('aria-labelledby', 'photo-title')
    dialog.innerHTML = `
      <div class="photo-title"><h2 id="photo-title">Village photo</h2>
        <button aria-label="Close photo">${icon('X')}</button></div>
      <img alt="Your village as seen from the current camera" />
      <div class="photo-controls">
        <button class="to-card">${icon('Card')} Make a card</button>
        <button class="send-photo" hidden>Share</button>
        <a download="Hollywick.png">${icon('Download')} Save PNG</a>
      </div>
      <div class="photo-help" role="status"></div>`
    const img = dialog.querySelector('img')
    img.src = url
    await img.decode()
    const help = dialog.querySelector('.photo-help')
    help.textContent = canvas.width + ' × ' + canvas.height + ' px'
    const link = dialog.querySelector('a')
    link.href = url
    link.onclick = () => {
      help.textContent = 'Check Downloads for Hollywick.png. You can also press and hold the photo to save it.'
    }
    dialog.querySelector('.photo-title button').onclick = () => dialog.close()
    dialog.querySelector('.to-card').onclick = () => {
      dialog.close()
      makeCard()
    }
    const share = dialog.querySelector('.send-photo')
    if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
      const files = [new File([blob], 'Hollywick.png', { type: 'image/png' })]
      if (navigator.canShare({ files })) {
        share.hidden = false
        share.onclick = async () => {
          try {
            await navigator.share({ files })
          } catch (error) {
            if (error.name !== 'AbortError') help.textContent = 'Could not share this photo. Try Save PNG.'
          }
        }
      }
    }
    dialog.onclose = () => {
      dialog.remove()
      // Leave time for the browser to start a download after an immediate close.
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
    await job.finish()
    document.body.append(dialog)
    dialog.showModal()
  } catch (error) {
    job.close()
    dialog?.remove()
    if (url) URL.revokeObjectURL(url)
    console.error(error)
    say('Could not capture the village. Please try again.')
  }
}
