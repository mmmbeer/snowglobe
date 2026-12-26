// Shared by the renderer and the layout worker. Keep this module free of DOM and WebGL dependencies.
import { residents } from './residents.js'
import { additions } from './decor.js'

export const drifts = [
  // half width, half depth, height, peak offset, lobes, curve
  [.53, .30, .19, 0, .1, 0],
  [.83, .26, .22, -.31, .17, .13],
  [.47, .40, .32, .18, .05, -.04],
  [.89, .30, .15, .25, .47, -.11],
  [.67, .36, .24, -.12, .32, .06],
  [1.02, .22, .14, .41, .22, .18],
]

const hearths = new Set([
  'Bakery', 'Log Cabin', 'Alpine Inn', 'Farmhouse', 'Ski Lodge', 'Chalet', 'Pine House',
  'Forge', 'Glassworks', 'Pottery', 'Bell Foundry', 'Santa’s Inn', 'Bread Maker',
  'Holly Tavern', 'Lantern Inn', 'Hearth Cottage', 'Chimney Sweep',
])
const steady = new Set([
  'Town Hall', 'Post Office', 'Clock Tower', 'Fire Hall', 'School', 'Schoolhouse',
  'Lighthouse', 'Station', 'Hospital', 'Museum', 'Observatory', 'Grand Hotel',
  'Opera House', 'Royal Bank', 'City Library', 'Old Theatre', 'Police House',
  'Ice Palace', 'Doctor’s Office', 'Tax Collector',
])
export function defaultLight(name) {
  return hearths.has(name) ? 'fire' : steady.has(name) ? 'steady' : 'candle'
}

// Append only. Village files refer to each casting by its position in plans.
export const winterLane = [
  ['Schoolhouse', 0xbd3931, 0x274454, 2.81, 1.68, 1.96, 'belfry', null, 'slate'],
  ['Orphanage', 0xc57050, 0x375c69, 3.55, 2.67, 2.31, 'hip', null, 'nursery'],
  ['Butcher', 0xffdeb2, 0x9a2930, 2.36, 2.28, 1.84, 'timber', 'BUTCHER', 'cleaver'],
  ['Bread Maker', 0xe3a555, 0x62342c, 2.82, 1.77, 2.11, 'gable', 'BREAD', 'oven'],
  ['Holly Tavern', 0x396756, 0x6a3037, 2.73, 2.31, 2.1, 'timber', null, 'tankard'],
  ['Lantern Inn', 0xfae1ac, 0x8f3235, 3.26, 2.57, 2.32, 'mansard', null, 'lanterns'],
  ['Mayor’s House', 0xa03936, 0x274256, 3.23, 2.51, 2.26, 'hip', null, 'portico'],
  ['Alchemist’s', 0x65558e, 0x305659, 2.15, 2.46, 1.91, 'gable', 'ELIXIRS', 'retort'],
  ['Doctor’s Office', 0xfde4cb, 0x306956, 2.47, 2.25, 1.85, 'hip', null, 'surgery'],
  ['North Gatehouse', 0xae9275, 0x385771, 3.64, 2.32, 1.62, 'arch', null, 'passage'],
  ['Tax Collector', 0xb87642, 0x364758, 2.04, 2.49, 1.79, 'steps', null, 'scales'],
  ['Wren Cottage', 0xe5a247, 0x315344, 1.72, 1.38, 1.45, 'gable', null, 'nest'],
  ['Birch Cottage', 0x6a93bf, 0x423747, 2.31, 1.61, 1.85, 'hip', null, 'bay'],
  ['Hearth Cottage', 0xd6845b, 0x763839, 2.67, 2.24, 2.14, 'timber', null, 'hearth'],
  ['Holly Cottage', 0x427b68, 0x8d2829, 3.45, 2.53, 2.42, 'hip', null, 'twins'],
  ['Clockmaker', 0x346381, 0x703738, 1.95, 2.72, 1.69, 'steps', 'CLOCKS', 'pendulum'],
  ['Chimney Sweep', 0x993b32, 0x393d4b, 2.03, 1.74, 1.91, 'gable', null, 'brushes'],
  ['Wheelwright', 0xc08753, 0x345760, 2.92, 1.67, 2.27, 'logs', null, 'spokes'],
]

// Facade, roof, width, eaves, depth, architecture, shop sign
export const plans = [
  ['Cottage', 0xcd3830, 0x63372d, 2.14, 1.39, 1.82, 'gable'],
  ['Bakery', 0xe99952, 0x93432c, 2.5, 2.16, 1.8, 'shop', 'BAKERY'],
  ['Chapel', 0xffe5ba, 0x305774, 2.15, 2.08, 2.75, 'spire'],
  ['Toy Shop', 0x23867d, 0x9e2625, 2.4, 2.33, 1.87, 'timber', 'TOYS'],
  ['Town Hall', 0xb73930, 0x344352, 2.85, 2.36, 2.1, 'clock'],
  ['Log Cabin', 0x995337, 0x226350, 2.4, 1.32, 1.85, 'logs'],
  ['Bookshop', 0x396496, 0x623537, 1.94, 2.44, 1.7, 'gable', 'BOOKS'],
  ['Windmill', 0xf1cda2, 0x90282b, 2, 2.8, 2, 'mill'],
  ['Post Office', 0xce4f36, 0x206057, 2.65, 1.65, 1.82, 'hip', 'POST'],
  ['Alpine Inn', 0xf7d793, 0xa33128, 2.67, 2.53, 2.05, 'timber', 'INN'],
  ['Clock Tower', 0xb86940, 0x227067, 1.35, 3.42, 1.35, 'tower'],
  ['Tea Room', 0xe99196, 0x9c3242, 2.15, 1.7, 1.8, 'shop', 'TEA'],
  ['Farmhouse', 0xf7cc74, 0x335d69, 2.76, 1.8, 2.2, 'wing'],
  ['Fire Hall', 0xc92f29, 0x453646, 2.94, 2.07, 2.08, 'tower', 'FIRE'],
  ['Florist', 0x6d965e, 0xb04e33, 1.7, 2.46, 1.6, 'shop', 'BLOOMS'],
  ['Manor', 0x92b3c9, 0x2d4867, 3.2, 2.78, 2.3, 'wing'],
  ['Candy Shop', 0xd93c55, 0x743443, 2.14, 2.08, 1.57, 'gable', 'SWEETS'],
  ['School', 0xf2cc79, 0x88392e, 2.51, 1.54, 1.95, 'clock'],
  ['Lighthouse', 0xffebe0, 0xb92827, 1.64, 3.73, 1.64, 'beacon'],
  ['Bluebell', 0x587bbc, 0x324463, 1.9, 1.85, 1.65, 'gable'],
  ['Station', 0xb44832, 0x236053, 3.5, 1.55, 1.75, 'clock', 'RAIL'],
  ['Tailor', 0xad6268, 0x307b70, 1.86, 2.65, 1.6, 'timber', 'TAILOR'],
  ['Ski Lodge', 0x784333, 0x912c24, 3.1, 2.25, 2.21, 'logs'],
  ['Market', 0x697e59, 0x744336, 3.15, 1.6, 2.2, 'shop', 'MARKET'],
  ['Cathedral', 0xc1c8d1, 0x424471, 2.84, 2.57, 3.25, 'spire'],
  ['Coffee House', 0x945335, 0x1b5847, 2.37, 2.69, 1.72, 'hip', 'CAFÉ'],
  ['Barn', 0xba2922, 0x35435e, 2.68, 1.87, 2.7, 'timber'],
  ['Hospital', 0xffedcb, 0xca4630, 3.25, 2.12, 2.45, 'clock', 'CLINIC'],
  ['Workshop', 0x367357, 0x9d2825, 2.71, 1.96, 1.99, 'wing', 'ELVES'],
  ['Museum', 0xda9668, 0x455462, 3.08, 2.72, 2.23, 'hip', 'MUSEUM'],
  ['Chalet', 0xffe6c3, 0x52323b, 2.62, 2.25, 2.05, 'timber'],
  ['Brewery', 0xb07238, 0x2c4a61, 2.64, 2.25, 1.85, 'tower', 'ALES'],
  ['Music Hall', 0x9a425b, 0x363957, 2.78, 2.65, 1.96, 'gable', 'MUSIC'],
  ['Pine House', 0x377f64, 0x872820, 2.08, 1.65, 2.19, 'wing'],
  ['Gift Shop', 0x9e2734, 0x436652, 1.8, 1.64, 1.63, 'shop', 'GIFTS'],
  ['Castle', 0x9ca7bf, 0x32426b, 3.15, 2.33, 2.45, 'castle'],
  ['Observatory', 0x6688a1, 0x28545a, 2.7, 2.04, 2.3, 'dome', null, 'telescope'],
  ['Watermill', 0xb47848, 0x59453a, 2.85, 1.8, 2.3, 'timber', null, 'wheel'],
  ['Grand Hotel', 0xab3f37, 0x394758, 3.55, 2.92, 2.36, 'mansard', 'HOTEL', 'veranda'],
  ['Gingerbread', 0xb16431, 0x873e21, 2.25, 1.54, 1.95, 'gable', null, 'icing'],
  ['Opera House', 0xf4c796, 0x7a3038, 3.25, 2.65, 2.3, 'dome', 'OPERA', 'marquee'],
  ['Guildhall', 0xd09865, 0x315655, 2.42, 2.58, 2.15, 'steps', null, 'crest'],

  ['Apothecary', 0x458575, 0x424c58, 2.15, 2.56, 1.94, 'steps', 'TONICS', 'bottles'],
  ['Cobbler', 0xc26041, 0x553746, 1.98, 2.32, 1.7, 'gable', 'SHOES', 'shoes'],
  ['Hat Shop', 0x9a5862, 0x365150, 2.2, 2.18, 1.8, 'hip', 'HATS', 'hats'],
  ['Jeweller', 0x376689, 0x7b3942, 2.25, 2.4, 1.9, 'mansard', 'JEWELS', 'gem'],
  ['Fishmonger', 0x4d899d, 0x4a4037, 2.49, 1.76, 1.8, 'timber', 'FISH', 'fish'],
  ['Chocolatier', 0x854336, 0x684034, 2.2, 2.33, 1.83, 'steps', 'COCOA', 'truffles'],

  ['Gatehouse', 0xa89882, 0x37485d, 3.42, 2.2, 2.1, 'fort', null, 'gates'],
  ['Royal Bank', 0xf3d9ad, 0x435969, 3.2, 2.45, 2.45, 'hip', 'BANK', 'columns'],
  ['City Library', 0xb7513f, 0x3d5652, 3.08, 2.55, 2.2, 'dome', null, 'book'],
  ['Old Theatre', 0x903635, 0x482d3e, 2.77, 2.71, 2, 'steps', 'THEATRE', 'marquee'],
  ['Police House', 0xc39c76, 0x38526c, 1.95, 3.31, 1.9, 'fort', 'POLICE', 'flag'],
  ['Ice Palace', 0xabcbe2, 0x4679ae, 3.35, 2.55, 2.55, 'dome', null, 'turrets'],

  ['Forge', 0x975138, 0x38384a, 2.63, 1.51, 2.21, 'timber', null, 'anvil'],
  ['Pottery', 0xd8804d, 0x327573, 2.39, 1.82, 2, 'hip', 'POTTERY', 'urns'],
  ['Cooperage', 0xac7a41, 0x4d3a38, 2.76, 1.78, 2.28, 'logs', null, 'casks'],
  ['Candle Shop', 0xffd89a, 0xa73337, 1.98, 2.1, 1.71, 'gable', 'WAX', 'candles'],
  ['Bell Foundry', 0xae533b, 0x406259, 2.72, 2.02, 2.32, 'belfry', null, 'bell'],
  ['Glassworks', 0x729f92, 0x36586e, 2.96, 2.23, 2.13, 'timber', 'GLASS', 'chimneys'],

  ['Rose Villa', 0xe59c90, 0x683f53, 2.8, 2.28, 2.25, 'hip', null, 'oriel'],
  ['Ivy House', 0xd0ab77, 0x206152, 2.29, 2.47, 2.14, 'gable', null, 'ivy'],
  ['Coach House', 0x883d31, 0x344958, 3.2, 2.1, 2.15, 'logs', null, 'coach'],
  ['Creamery', 0xf0e3c1, 0x6c4134, 1.85, 1.67, 1.8, 'belfry', 'DAIRY', 'milk'],
  ['Holly Manor', 0xa33530, 0x274c43, 3.28, 2.63, 2.31, 'mansard', null, 'turrets'],
  ['Elm Terrace', 0x9c623f, 0x344656, 2.92, 2.64, 2.15, 'steps', null, 'oriel'],

  ['Skate Hire', 0x4595ac, 0x8c2c2c, 2.25, 1.68, 1.88, 'logs', 'SKATES', 'skates'],
  ['Carol Hall', 0xe7be8a, 0x34545a, 2.36, 2.19, 2.54, 'belfry', 'CAROLS', 'organ'],
  ['Doll Shop', 0x963347, 0x523855, 2.35, 1.92, 1.87, 'gable', 'DOLLS', 'dolls'],
  ['Star Chapel', 0xccdaea, 0x34456b, 2.34, 2.37, 2.48, 'spire', null, 'stars'],
  ['Santa’s Inn', 0xb83832, 0x1b5849, 3.11, 2.43, 2.22, 'timber', 'NORTH POLE', 'presents'],
  ['Snow Globe', 0x457099, 0x396071, 2.19, 1.73, 1.97, 'dome', 'SNOW', 'snowflake'],
  ...winterLane,
]
export const gatehouse = id => ['passage', 'gates'].includes(plans[+id.slice(1)]?.[8])
export const latestBuildings = new Set(winterLane)
export const items = {},
  groups = {}
function list(group, rows) {
  groups[group] = rows.map(([id, name, r]) => {
    items[id] = { id, name, r, group }
    return id
  })
}
list(
  'Buildings',
  plans.map(([n, c, t, w, h, d, k], i) => [
    'b' + i,
    n,
    Math.max(w, d) * 0.54 + (k === 'wing' || i === 37 ? 0.27 : 0),
  ]),
)
for (const id of groups.Buildings) items[id].lighting = defaultLight(items[id].name)
list('Trees', [
  ['tree', 'Snowy Pine', 0.54],
  ['fir', 'Fir', 0.55],
  ['xmas', 'Christmas Tree', 1.13],
  ['cedar', 'Blue Spruce', 0.65],
  ['sapling', 'Sapling', 0.34],
  ['grove', 'Pine Grove', 1.1],
  ['bare', 'Winter Oak', 0.68],
  ['bush', 'Holly', 0.34],
])
list('Paths', [
  ['path', 'Snow Path', 0.38],
  ['road', 'Village Road', 0.58],
  ['stone', 'Cobblestone', 0.48],
  ['track', 'Footprints', 0.22],
  ['bridge', 'Bridge', 1.22],
  ['fence', 'Fence', 0.72],
])
list('Water', [
  ['pond', 'Ice Pond', 1.92],
  ['pool', 'Small Pond', 1.15],
  ['river', 'Stream', 0.62],
  ['bridge', 'Bridge', 1.22],
])
list('Decor', [
  ...additions,
  ['lamp', 'Street Lamp', 0.21],
  ['snowman', 'Snowman', 0.36],
  ['gifts', 'Presents', 0.42],
  ['bench', 'Bench', 0.57],
  ['sled', 'Sleigh', 0.7],
  ['cane', 'Candy Cane', 0.23],
  ['mail', 'Post Box', 0.26],
  ['arch', 'Archway', 0.89],
  ['fence', 'Fence', 0.72],
  ['drift', 'Snowdrift', 0.52],
])
// Keep the full-size tree in Trees for saved villages and street planning.
groups.Decor.unshift('xmas')
export const decoration = id => id === 'xmas' || items[id]?.group === 'Decor'
export const scalable = id => decoration(id) || items[id]?.group === 'Trees'
export const variations = id => id === 'drift' ? drifts.length :
  items[id]?.group === 'Trees' || id === 'porchTree' ? 4 : 1
export function variantOf(piece) {
  if (Number.isInteger(piece.variant) && piece.variant >= 0) return piece.variant % variations(piece.id)
  if (!piece.auto || variations(piece.id) === 1) return 0
  let hash = 0
  for (const ch of piece.key) hash = (Math.imul(hash,31) + ch.charCodeAt(0)) >>> 0
  return hash % variations(piece.id)
}
list('People', [
  ...Object.entries(residents).map(([id, role]) => [id, role.name, .24 * role.scale]),
  ['red', 'Carol Singer', 0.21],
  ['blue', 'Skater', 0.21],
  ['green', 'Shopkeeper', 0.22],
  ['yellow', 'Child', 0.17],
  ['choir', 'Choir', 0.58],
  ['santa', 'Santa', 0.29],
])
export const brush = (id) => ['path', 'road', 'stone', 'track', 'river'].includes(id)
export const pond = (id) => ['pond', 'pool'].includes(id)
export const building = (id) => /^b\d+$/.test(id)
