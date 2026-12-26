import { loading } from './ui/loading.js'

const splash = loading('Loading Hollywick', true)
try {
  const { startVillage } = await import('./main.js')
  await startVillage(splash)
  await splash.finish()
} catch (error) {
  splash.close()
  console.error(error)
  const box = document.querySelector('#error')
  box.hidden = false
  box.textContent = String(error).includes('WebGL')
    ? 'Hollywick needs WebGL 2. Enable graphics acceleration or try another browser.'
    : 'Could not load the village. Reload Hollywick to try again.'
}
