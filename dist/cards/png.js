// Browser encoders normally mark a canvas at 96 dpi. Replace any pHYs
// chunk with the metric equivalent of 300 dpi before the first image chunk.
export function printDensity(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const chunk = new Uint8Array(21)
  const info = new DataView(chunk.buffer)
  info.setUint32(0, 9)
  info.setUint32(4, 0x70485973)
  info.setUint32(8, 11811)
  info.setUint32(12, 11811)
  chunk[16] = 1
  let crc = -1
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte
    for (let b = 0; b < 8; b++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  info.setUint32(17, ~crc)
  const parts = [bytes.subarray(0, 33), chunk]
  for (let pos = 33; pos < bytes.length;) {
    const next = pos + 12 + view.getUint32(pos)
    if (view.getUint32(pos + 4) !== 0x70485973) parts.push(bytes.subarray(pos, next))
    pos = next
  }
  return new Blob(parts, { type: 'image/png' })
}
export async function downloadCard(canvas, name) {
  const raw = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!raw) throw Error('Could not encode card')
  const file = printDensity(new Uint8Array(await raw.arrayBuffer()))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download =
    'Hollywick-' + name.replace(/[^a-z]+/gi, '-') + (canvas.width > canvas.height ? '-7x5.png' : '-5x7.png')
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
