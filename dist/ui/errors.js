addEventListener('error', (e) => {
  let box = document.getElementById('error')
  if (e.message) {
    box.hidden = false
    box.textContent = e.message.includes('WebGL')
      ? 'Hollywick needs WebGL 2. Enable graphics acceleration or try another browser.'
      : e.message
  }
})
