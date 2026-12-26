import { fonts } from './fonts.js'

const cream = '#fff5dc',
  gold = '#fbd492',
  pine = '#103e35',
  red = '#a11f31',
  ink = '#152e49',
  ice = '#cce9fa'
const year = String(new Date().getFullYear())
const sign = 'With love from our family'
const line = (text, font, y, size, color = cream, width = 414, height = size, x = 250) => ({
  text,
  font: fonts[font],
  x,
  y,
  size,
  width,
  height,
  color,
})
const frame = (x, y, w, h = w, angle = 0, round = false) => ({ x, y, w, h, angle, round })
const round = (x, y, d) => frame(x, y, d, d, 0, true)
const design = (name, art, y, lines, photos = [], zoom = 1) => ({
  name,
  width: 500,
  height: 700,
  art,
  lines,
  photos,
  view: { x: 250, y, zoom },
})

const wide = (name, art, x, y, zoom, lines, photos = []) => ({
  name,
  art,
  width: 700,
  height: 500,
  lines,
  photos,
  view: { x, y, zoom },
})
const caption = (text, font, x, y, size, width, color = cream, height = size) =>
  line(text, font, y, size, color, width, height, x)

// Coordinates are in hundredths of an inch. Field order stays the same across
// designs so a personal message can follow a change of stationery.
export const designs = [
  design('Midnight Star', 'star', 421, [
    line('Merry Christmas', 0, 118, 70),
    line('WISHING YOU PEACE & JOY', 9, 179, 17, gold),
    line(sign, 7, 626, 25),
  ]),
  design('Holly & Pine', 'holly', 396, [
    line('Happy Holidays', 2, 99, 54, red, 368),
    line('From our home to yours', 7, 149, 26, pine, 370),
    line(sign, 4, 628, 37, red, 322),
  ]),
  design(
    'Snow Globe',
    'globe',
    363,
    [
      line('Let it snow!', 1, 60, 54, cream, 345),
      line('A little winter magic for you', 7, 580, 26, ink),
      line(sign, 16, 633, 41, red),
    ],
    [],
    0.84,
  ),
  design('Velvet Ribbon', 'velvet', 382, [
    line('Season’s Greetings', 4, 579, 54),
    line('TIDINGS OF COMFORT AND JOY', 9, 92, 18, gold),
    line(sign, 7, 649, 23),
  ]),
  design('Cathedral Window', 'arch', 391, [
    line('Peace on Earth', 3, 564, 43, gold),
    line('GOODWILL TO ALL', 9, 611, 16),
    line(sign, 15, 652, 33),
  ]),
  design('Peppermint Post', 'stripe', 410, [
    line('Merry & Bright', 6, 110, 61, red, 392),
    line('Sending Christmas cheer', 17, 169, 28, pine),
    line(sign, 12, 622, 23, pine, 350),
  ]),
  design('Polar Night', 'flake', 416, [
    line('Winter Wishes', 25, 108, 52, cream, 373),
    line('May your days be bright', 8, 172, 22, ice),
    line(sign, 18, 617, 35, cream, 353),
  ]),
  design(
    'Christmas Post',
    'post',
    350,
    [
      line('Greetings from Hollywick', 10, 89, 34, red, 375),
      line('Wishing you a wonderful Christmas', 23, 568, 31, ink),
      line(sign, 23, 626, 35, ink),
    ],
    [],
    0.93,
  ),
  design('Candlelight', 'candles', 427, [
    line('Silent Night', 27, 115, 87, gold, 350),
    line('ALL IS CALM, ALL IS BRIGHT', 9, 193, 16),
    line(sign, 7, 625, 24, cream, 306),
  ]),
  design('Fir Forest', 'forest', 369, [
    line('O Christmas Tree', 13, 567, 46),
    line('May your home be full of song', 7, 610, 23, gold),
    line(sign, 17, 651, 30),
  ]),
  design('Gilded Deco', 'deco', 418, [
    line('Happy New Year', 5, 118, 47, gold, 405),
    line(String(Number(year) + 1), 9, 183, 32),
    line(sign, 7, 626, 25, gold),
  ]),
  design('Nordic Knit', 'knit', 400, [
    line('God Jul', 29, 130, 54, red),
    line('Merry Christmas to you', 7, 182, 24, pine),
    line(sign, 8, 579, 25, red),
  ]),
  design('Festival Lights', 'lights', 439, [
    line('Joy to the World', 20, 148, 52),
    line('AND A HAPPY NEW YEAR', 9, 213, 16, gold),
    line(sign, 17, 635, 32),
  ]),
  design('Old Town', 'old', 388, [
    line('Happy Christmas', 11, 105, 54, pine, 382),
    line('The very best of the season', 7, 160, 24, red),
    line(sign, 16, 635, 38, gold),
  ]),
  design(
    'Keepsake Bauble',
    'bauble',
    475,
    [
      line('Merry Christmas', 0, 591, 63),
      line('Our favorite memories of ' + year, 7, 296, 23),
      line(sign, 9, 650, 19, gold),
    ],
    [round(250, 162, 194)],
  ),
  design(
    'Family Album',
    'album',
    445,
    [
      line('Home for Christmas', 2, 581, 46, red, 362),
      line('Together is our favorite place', 7, 625, 21, pine),
      line(sign, 17, 660, 25, pine, 330),
    ],
    [frame(250, 153, 308, 192, -0.055)],
  ),
  design(
    'Winter Wreath',
    'wreath',
    475,
    [
      line('Joy & Peace', 4, 590, 73),
      line('WISHING YOU A HAPPY HOLIDAY', 9, 307, 15, gold),
      line(sign, 7, 652, 24),
    ],
    [round(250, 148, 189)],
  ),
  design(
    'Double Delight',
    'pair',
    465,
    [
      line('Twice the cheer', 6, 80, 49),
      line('Merry Christmas & Happy New Year', 7, 588, 24, red),
      line(sign, 15, 643, 45, pine, 338),
    ],
    [frame(145, 218, 166, 155, -0.093), frame(355, 218, 166, 155, 0.093)],
  ),
  design(
    'Golden Lockets',
    'lockets',
    462,
    [
      line('Season’s Greetings', 16, 596, 58, gold),
      line('A little love from all of us', 8, 281, 21),
      line(sign, 9, 649, 19, cream, 341),
    ],
    [round(145, 137, 160), round(355, 137, 160)],
  ),
  design(
    'Holiday Filmstrip',
    'film',
    300,
    [
      line('What a year!', 21, 90, 61),
      line('Happy holidays from our family', 7, 603, 24, cream),
      line(sign, 23, 650, 34, gold),
    ],
    [frame(145, 479, 179, 119), frame(355, 479, 179, 119)],
    0.89,
  ),
  wide('Christmas Eve', 'eve', 350, 313, 0.92, [
    caption('Merry Christmas', 0, 350, 69, 76, 444),
    caption('PEACE, JOY & A LITTLE MAGIC', 9, 350, 127, 17, 420, gold),
    caption(sign, 7, 350, 451, 25, 425),
  ]),
  wide('Snowy Summit', 'summit', 350, 271, 0.86, [
    caption('Winter Wonderland', 2, 350, 63, 49, 530),
    caption('Warmest wishes for the season', 7, 350, 419, 24, 420, pine),
    caption(sign, 17, 350, 460, 27, 405, ink),
  ]),
  wide('Mistletoe Mail', 'mail', 202, 280, 0.61, [
    caption('Sending love', 16, 539, 194, 50, 244, red),
    caption('From our home to yours', 8, 539, 254, 20, 238, ink),
    caption(sign, 23, 539, 339, 29, 242, pine),
  ]),
  wide('Silver Bells', 'bells', 350, 305, 0.87, [
    caption('Ring in the season', 4, 350, 74, 62, 426),
    caption('Wishing you a joyful Christmas', 7, 350, 123, 21, 405, gold),
    caption(sign, 9, 350, 453, 19, 452),
  ]),
  wide('Christmas Express', 'express', 350, 274, 0.81, [
    caption('All aboard!', 10, 350, 64, 45, 477, gold),
    caption('NEXT STOP  •  CHRISTMAS', 9, 350, 108, 17, 395),
    caption(sign, 7, 350, 461, 24, 395),
  ]),
  wide('Winter Robin', 'robin', 290, 257, 0.94, [
    caption('Season’s Greetings', 27, 307, 66, 62, 486),
    caption('Good cheer to you and yours', 7, 276, 414, 26, 425, pine),
    caption(sign, 4, 276, 457, 32, 426, red),
  ]),
  wide('Gingerbread Lane', 'ginger', 350, 303, 0.83, [
    caption('Sweet tidings', 6, 350, 70, 56, 449),
    caption('May your Christmas be delicious', 7, 350, 119, 23, 410),
    caption(sign, 17, 350, 446, 26, 412),
  ]),
  wide('Evergreen Bend', 'bend', 463, 301, 0.83, [
    caption('Noël', 5, 132, 169, 75, 202, gold),
    caption('A season of peace', 9, 132, 234, 19, 205),
    caption(sign, 15, 132, 324, 31, 212),
  ]),
  wide('First Night', 'fireworks', 350, 318, 0.86, [
    caption('Happy New Year', 3, 350, 83, 43, 368, gold),
    caption(String(Number(year) + 1), 5, 350, 142, 40, 235),
    caption(sign, 8, 350, 449, 22, 433),
  ]),
  wide('Poinsettia Parade', 'petals', 350, 252, 0.86, [
    caption('Joy to the World', 29, 350, 410, 44, 399, red),
    caption('MERRY CHRISTMAS', 9, 350, 53, 21, 394, gold),
    caption(sign, 7, 350, 460, 22, 390, pine),
  ]),
  wide('Frosted Glass', 'glass', 350, 281, 0.88, [
    caption('Let it snow', 25, 350, 62, 43, 413, ice),
    caption('The happiest of holidays', 7, 190, 449, 23, 260),
    caption(sign, 17, 508, 449, 25, 262),
  ]),
  wide('Paper Stars', 'fold', 350, 295, 0.87, [
    caption('Bright wishes', 21, 350, 71, 59, 365),
    caption('FOR THE YEAR AHEAD', 9, 350, 129, 16, 333, gold),
    caption(sign, 7, 350, 454, 24, 429),
  ]),
  wide('Lamplight', 'lamps', 350, 268, 0.83, [
    caption('All is bright', 0, 350, 405, 67, 412, gold),
    caption('A VERY MERRY CHRISTMAS', 9, 350, 54, 18, 410),
    caption(sign, 7, 350, 461, 22, 380),
  ]),
  wide('Holiday Pennants', 'flags', 350, 294, 0.91, [
    caption('Happy Holidays', 1, 350, 96, 58, 419),
    caption('A little joy from us', 7, 184, 449, 24, 282, red),
    caption(sign, 23, 511, 449, 28, 274, pine),
  ]),
  wide(
    'Family Snowfall',
    'cameo',
    459,
    290,
    0.76,
    [
      caption('Our first Christmas', 4, 466, 79, 47, 360),
      caption('So much to celebrate', 7, 466, 124, 23, 342, gold),
      caption(sign, 8, 350, 451, 22, 485),
    ],
    [round(151, 222, 214)],
  ),
  wide(
    'Parcel Post',
    'parcel',
    225,
    286,
    0.73,
    [
      caption('Wrapped in love', 2, 233, 71, 46, 371),
      caption('Merry Christmas to you', 7, 233, 119, 23, 366, gold),
      caption(sign, 17, 233, 445, 28, 370),
    ],
    [frame(569, 258, 174, 231, 0.065)],
  ),
  wide(
    'By the Fireside',
    'mantel',
    445,
    284,
    0.72,
    [
      caption('Home for the holidays', 16, 452, 79, 53, 386),
      caption('Together is the best gift', 8, 450, 422, 21, 370),
      caption(sign, 7, 451, 459, 23, 366, gold),
    ],
    [frame(133, 247, 163, 287)],
  ),
  wide(
    'Twinkle Twins',
    'twins',
    350,
    304,
    0.76,
    [
      caption('Merry & Bright', 6, 350, 79, 48, 342),
      caption('Christmas ' + year, 9, 350, 128, 18, 277, gold),
      caption(sign, 17, 350, 451, 30, 397),
    ],
    [round(110, 202, 139), round(590, 202, 139)],
  ),
  wide(
    'Memory Book',
    'book',
    224,
    281,
    0.73,
    [
      caption('A year to remember', 0, 226, 78, 49, 364),
      caption('Thankful for every moment', 7, 228, 128, 22, 352),
      caption(sign, 9, 228, 443, 19, 351, gold),
    ],
    [frame(565, 137, 169, 136, -0.077), frame(570, 352, 169, 136, 0.069)],
  ),
  wide(
    'Snow Day',
    'daytrip',
    350,
    236,
    0.78,
    [
      caption('Snow much fun!', 20, 350, 63, 47, 469),
      caption('Happy holidays', 12, 350, 394, 28, 225, pine),
      caption(sign, 23, 350, 444, 26, 204, red),
    ],
    [frame(121, 374, 151, 122, -0.091), frame(579, 374, 151, 122, 0.091)],
  ),
]
