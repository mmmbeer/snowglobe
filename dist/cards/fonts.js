export const fonts = [
  'Great Vibes',
  'Mountains of Christmas',
  'Berkshire Swash',
  'Cinzel Decorative',
  'Parisienne',
  'Bodoni Moda',
  'Lobster Two',
  'Cormorant Garamond',
  'Playfair Display',
  'Marcellus',
  'Rye',
  'UnifrakturMaguntia',
  'DM Serif Display',
  'Fredericka the Great',
  'Cookie',
  'Allura',
  'Alex Brush',
  'Dancing Script',
  'Sacramento',
  'Tangerine',
  'Pacifico',
  'Satisfy',
  'Kalam',
  'Caveat',
  'Amatic SC',
  'Snowburst One',
  'Mystery Quest',
  'Fleur De Leah',
  'Bungee Shade',
  'Yeseva One',
]

// Only fetch fonts when the card editor opens. Reuse faces across visits.
const faces = new Map()
export function loadFont(name) {
  if (!faces.has(name)) {
    const id = name.toLowerCase().replaceAll(' ', '-')
    const url = new URL('./fonts/' + id + '.woff2', import.meta.url)
    const face = new FontFace(name, 'url("' + url.href + '")')
    faces.set(
      name,
      face
        .load()
        .then(() => document.fonts.add(face))
        .catch((error) => {
          faces.delete(name)
          throw error
        }),
    )
  }
  return faces.get(name)
}
