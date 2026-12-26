// Shared by the layout worker, the People shelf and the porcelain figures.
// Name, coat, scarf, complexion, hat, accessory, scale.
const rose = 0xffbd91, umber = 0xab6445, honey = 0xdc9367
const cream = 0xffedc6, red = 0xc52a2c, green = 0x0b533d, plum = 0x76365d,
  blue = 0x2968b5, teal = 0x236578, gold = 0xe7a538, ink = 0x213344, white = 0xf7fbff

function dress(name, coat, scarf, face, hat, prop, scale = 1) {
  return { name, coat, scarf, face, hat, prop, scale }
}
export const residents = {
  doctor: dress('Doctor', white, teal, umber, 'mirror', 'medical'),
  mayor: dress('Mayor', ink, red, rose, 'top', 'chain', 1.06),
  baker: dress('Baker', cream, red, honey, 'toque', 'loaf'),
  orphanBear: dress('Orphan with Bear', teal, gold, rose, 'cap', 'bear', .74),
  orphanScarf: dress('Orphan in Scarf', plum, cream, umber, 'bonnet', 'patch', .68),
  nurse: dress('Nurse', 0x56849a, white, honey, 'nurse', 'apron'),
  teacher: dress('Teacher', plum, gold, umber, 'bonnet', 'book'),
  pupil: dress('Schoolchild', blue, red, honey, 'cap', 'book', .78),
  keeper: dress('Caretaker', green, cream, honey, 'bonnet', 'basket'),
  butcher: dress('Butcher', red, ink, rose, 'cap', 'apron'),
  innkeeper: dress('Innkeeper', 0x63212d, gold, umber, 'cap', 'mug'),
  alchemist: dress('Alchemist', 0x684493, gold, rose, 'point', 'flask'),
  clerk: dress('Town Clerk', green, gold, honey, 'top', 'book'),
  townGuard: dress('Town Guard', red, ink, umber, 'shako', 'belt'),
  postman: dress('Postman', blue, gold, rose, 'uniform', 'letters'),
  fireman: dress('Firefighter', ink, red, honey, 'helmet', 'belt'),
  conductor: dress('Stationmaster', ink, gold, umber, 'uniform', 'watch'),
  constable: dress('Constable', 0x253963, gold, rose, 'bobby', 'belt'),
  smith: dress('Blacksmith', 0x384760, red, umber, 'cap', 'leather', 1.07),
  miller: dress('Miller', 0xc58c67, cream, honey, 'cap', 'sack'),
  farmer: dress('Farmer', green, gold, rose, 'brim', 'basket'),
  fisher: dress('Fisherman', gold, teal, honey, 'brim', 'fish'),
  merchant: dress('Market Trader', teal, cream, rose, 'bonnet', 'basket'),
  florist: dress('Florist', 0x168369, plum, umber, 'brim', 'flowers'),
  reader: dress('Librarian', 0x63212d, cream, rose, 'bonnet', 'book'),
  clockmaker: dress('Clockmaker', teal, gold, honey, 'top', 'watch'),
  sweep: dress('Chimney Sweep', 0x384760, red, rose, 'top', 'brush'),
  elf: dress('Toymaker Elf', green, red, umber, 'point', 'gift', .84),
  traveler: dress('Traveller', 0x3959a7, cream, honey, 'brim', 'case'),
  shopper: dress('Shopper', red, cream, umber, 'bonnet', 'gift'),
  musician: dress('Choirmaster', plum, cream, honey, 'top', 'score'),
  vicar: dress('Vicar', ink, white, rose, 'brim', 'book'),
}

// Keep saved building indices independent of the cast. The order within
// each group gives the principal resident first choice of a dry spot.
const casts = new Map()
function cast(buildings, ...people) {
  for (const name of buildings.split('|')) casts.set(name, people)
}
cast('Doctor’s Office|Hospital', 'doctor', 'nurse')
cast('Mayor’s House|Town Hall', 'mayor', 'clerk')
cast('Bakery|Bread Maker', 'baker', 'shopper')
cast('Orphanage', 'orphanBear', 'orphanScarf', 'keeper')
cast('School|Schoolhouse', 'teacher', 'pupil', 'yellow')
cast('Butcher', 'butcher', 'merchant')
cast('Holly Tavern|Brewery', 'innkeeper', 'farmer')
cast('Lantern Inn|Alpine Inn|Grand Hotel|Ski Lodge', 'innkeeper', 'traveler')
cast('Alchemist’s|Observatory', 'alchemist', 'reader')
cast('Apothecary', 'alchemist', 'doctor')
cast('Tax Collector|Royal Bank', 'clerk', 'constable')
cast('Guildhall|Museum', 'clerk', 'reader')
cast('Gatehouse|North Gatehouse|Castle|Ice Palace', 'townGuard', 'townGuard')
cast('Police House', 'constable', 'townGuard')
cast('Fire Hall', 'fireman', 'fireman')
cast('Station', 'conductor', 'traveler')
cast('Post Office', 'postman', 'clerk')
cast('Forge|Bell Foundry|Glassworks|Wheelwright|Cooperage', 'smith', 'merchant')
cast('Windmill|Watermill', 'miller', 'farmer')
cast('Farmhouse|Barn|Creamery', 'farmer', 'merchant')
cast('Lighthouse|Fishmonger', 'fisher', 'merchant')
cast('Florist', 'florist', 'shopper')
cast('Market', 'merchant', 'farmer')
cast('Bookshop|City Library', 'reader', 'pupil')
cast('Clock Tower|Clockmaker|Jeweller', 'clockmaker', 'clerk')
cast('Chimney Sweep', 'sweep', 'traveler')
cast('Toy Shop|Doll Shop|Gift Shop', 'elf', 'yellow')
cast('Workshop|Santa’s Inn', 'santa', 'elf')
cast('Candy Shop|Chocolatier|Gingerbread', 'baker', 'yellow')
cast('Tea Room|Coffee House', 'baker', 'innkeeper')
cast('Tailor|Hat Shop|Cobbler|Pottery|Candle Shop', 'green', 'shopper')
cast('Music Hall|Opera House|Old Theatre', 'musician', 'red')
cast('Carol Hall', 'musician', 'choir')
cast('Chapel|Cathedral|Star Chapel', 'vicar', 'red')
cast('Skate Hire|Snow Globe', 'blue', 'yellow')
cast('Manor|Holly Manor|Rose Villa', 'keeper', 'shopper')
cast('Coach House|Log Cabin|Chalet', 'traveler', 'sweep')
cast('Pine House|Hearth Cottage|Ivy House|Birch Cottage', 'keeper', 'pupil')
cast('Cottage|Wren Cottage|Holly Cottage|Bluebell|Elm Terrace', 'shopper', 'yellow')
export const residentsFor = name => casts.get(name) ?? ['green', 'yellow']
