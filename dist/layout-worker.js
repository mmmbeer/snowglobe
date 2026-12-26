import { previewLayout } from './village.js'

// Each gesture sends the saved layout once, then just the piece being moved.
let state
self.onmessage = ({ data }) => {
  if (data.state) state = data.state
  const layout = previewLayout(state, data.piece, true)
  self.postMessage(layout)
}
