// ===== WORLD: Ashesi campus (from the official Dec-2021 campus map), Berekuso, the hill road, and Accra =====
// World units are pixels. Campus coordinates are taken from the official map image and scaled x3.
const W = {
  width: 6000, height: 9000, seaY: 8560,
  roads: [], buildings: [], areas: [], places: [], trees: [], decor: [], zones: [], traffic: [], walkPaths: [],
  grid: null, cell: 200,
};
const CX = (ix) => 2200 + ix * 3;
const CY = (iy) => 200 + (iy - 150) * 3;
const cp = (pts) => pts.map(([x, y]) => [CX(x), CY(y)]);

function addRoad(pts, w, type, name, opts = {}) {
  const r = Object.assign({ pts, w, type, name }, opts);
  W.roads.push(r);
  return r;
}
function addBuilding(o) {
  o.wallH = o.wallH || 30;
  o.id = o.id || 'b' + W.buildings.length;
  W.buildings.push(o);
  return o;
}
// campus building from map image coords
function cb(code, name, ix, iy, iw, ih, style, extra = {}) {
  return addBuilding(Object.assign({ code, name, x: CX(ix), y: CY(iy), w: iw * 3, h: ih * 3, style }, extra));
}
function addArea(o) { W.areas.push(o); return o; }
function addPlace(o) {
  o.r = o.r || 60;
  W.places.push(o);
  return o;
}
function doorOf(b) { return { x: b.x + b.w / 2, y: b.y + b.h + 14 }; }
function placeAtBuilding(b, id, type, extra = {}) {
  const d = doorOf(b);
  return addPlace(Object.assign({ id, name: b.name, code: b.code, x: d.x, y: d.y, type, b }, extra));
}

// ---------------------------------------------------------------- ZONES (location banners)
W.zones = [
  { name: 'Ashesi University', sub: 'Berekuso Campus', x: 3500, y: 1400, r: 1500 },
  { name: 'Berekuso', sub: 'Akuapem South, Eastern Region', x: 1050, y: 1800, r: 1000 },
  { name: 'Berekuso Hills', sub: 'Foothills of the Akuapem Ridge', x: 1250, y: 3000, r: 800 },
  { name: 'Kwabenya', sub: 'Greater Accra', x: 1500, y: 3950, r: 500 },
  { name: 'Atomic Junction', sub: 'Greater Accra', x: 1850, y: 4300, r: 380 },
  { name: 'Madina', sub: 'La Nkwantanang-Madina', x: 3650, y: 4350, r: 650 },
  { name: 'Legon', sub: 'University of Ghana area', x: 2900, y: 4950, r: 450 },
  { name: 'Tetteh Quarshie', sub: 'Accra Mall & Interchange', x: 3300, y: 5650, r: 650 },
  { name: 'Airport City', sub: 'Business District', x: 4800, y: 6300, r: 600 },
  { name: 'Kwame Nkrumah Circle', sub: 'Accra Central', x: 1600, y: 6400, r: 550 },
  { name: 'Makola', sub: 'Accra Central', x: 1500, y: 7650, r: 500 },
  { name: 'Jamestown', sub: 'Old Accra', x: 500, y: 8200, r: 500 },
  { name: 'Victoriaborg', sub: 'Independence Square', x: 2500, y: 8150, r: 500 },
  { name: 'Osu', sub: 'Oxford Street', x: 3800, y: 7800, r: 550 },
  { name: 'Labadi', sub: 'La Pleasure Beach', x: 5000, y: 8350, r: 650 },
  { name: 'Accra', sub: 'Greater Accra Region', x: 3000, y: 6500, r: 2600 },
  { name: 'Ridge', sub: 'Accra', x: 3000, y: 7100, r: 500 },
];

// ---------------------------------------------------------------- GROUND AREAS
// campus lawn (light manicured green like the official map)
addArea({ kind: 'campusLawn', poly: cp([[10, 170], [920, 170], [920, 1010], [10, 1010]]) });
addArea({ kind: 'berekuso', poly: [[300, 1200], [1750, 1150], [1900, 1650], [1800, 2450], [400, 2500], [250, 1900]] });
addArea({ kind: 'urban', poly: [[0, 3650], [6000, 3650], [6000, 8460], [0, 8460]] });
addArea({ kind: 'beach', poly: [[0, 8440], [6000, 8440], [6000, 8600], [0, 8600]] });
// farms around Berekuso
[[350, 1250, 300, 180], [380, 2200, 260, 200], [1600, 2250, 240, 160], [1700, 1250, 180, 220], [1880, 1900, 220, 260]].forEach(
  ([x, y, w, h], i) => addArea({ kind: 'farm', crop: i % 2 ? 'cassava' : 'maize', x, y, w, h, name: i === 0 ? 'Maize farm' : null }));

// campus outdoor spaces (from the official map)
addArea({ kind: 'arboretum', code: 'O5', name: 'Thacher Arboretum', poly: cp([[175, 600], [250, 590], [262, 640], [230, 690], [215, 735], [175, 720], [165, 650]]) });
addArea({ kind: 'courtyard', code: 'O1', name: 'Archer Cornfield Courtyard', x: CX(258), y: CY(662), w: 52 * 3, h: 68 * 3 });
addArea({ kind: 'courtyard', code: 'O3', name: 'Collins Courtyard', x: CX(345), y: CY(683), w: 30 * 3, h: 22 * 3 });
addArea({ kind: 'plaza', code: 'O2', name: 'Founders Plaza', x: CX(262), y: CY(764), w: 72 * 3, h: 24 * 3 });
addArea({ kind: 'parking', name: 'Car Park', x: CX(300), y: CY(803), w: 62 * 3, h: 34 * 3 });
addArea({ kind: 'hostelLawn', name: 'Hostel Lawn', x: CX(578), y: CY(803), w: 212 * 3, h: 68 * 3 });
addArea({ kind: 'hostelYard', x: CX(376), y: CY(786), w: 152 * 3, h: 116 * 3 });
['H3', 'H4', 'H7', 'H8'].forEach(() => {});
addArea({ kind: 'track', name: 'Sports Field', cx: CX(530), cy: CY(258), rx: 105 * 3, ry: 62 * 3 });
addArea({ kind: 'court', name: 'Basketball / Volleyball Court', code: 'S3', x: CX(468), y: CY(818), w: 42 * 3, h: 26 * 3 });
addArea({ kind: 'court', name: 'Basketball / Volleyball Court', code: 'S3', x: CX(728), y: CY(812), w: 42 * 3, h: 26 * 3 });
addArea({ kind: 'garden', x: CX(296), y: CY(584), w: 70 * 3, h: 24 * 3 });
// terraced dry-stone walls stepping down the hillside (a signature of the campus landscape)
addArea({ kind: 'terrace', x: CX(580), y: CY(796), w: 208 * 3, h: 20, tiers: 1 });
addArea({ kind: 'terrace', x: CX(440), y: CY(357), w: 170 * 3, h: 48, tiers: 3 });
addArea({ kind: 'terrace', x: CX(290), y: CY(535), w: 95 * 3, h: 36, tiers: 2 });
addArea({ kind: 'terrace', x: CX(230), y: CY(486), w: 60 * 3, h: 36, tiers: 2 });

// ---------------------------------------------------------------- CAMPUS ROADS
const CAMPUS_ROADS = [
  { pts: [[0, 601], [40, 603], [150, 640]], w: 14, name: 'Campus Entrance Road' },
  { pts: [[150, 640], [200, 605], [250, 578], [275, 525], [300, 470], [330, 395], [365, 330], [436, 262]], w: 14, name: 'Sports Centre Road' },
  { pts: [[250, 578], [300, 610], [345, 628], [400, 650], [430, 676], [480, 690], [750, 683]], w: 14, name: 'Academic Road' },
  { pts: [[430, 720], [712, 722]], w: 10, name: 'Hostel Road' },
  { pts: [[620, 690], [620, 720]], w: 9 },
  { pts: [[480, 690], [470, 720]], w: 9 },
  { pts: [[150, 640], [178, 700], [192, 770], [215, 830], [260, 880], [320, 912], [420, 932], [570, 945], [880, 935]], w: 14, name: 'Ring Road South' },
  { pts: [[500, 735], [572, 760], [572, 945]], w: 12, name: 'Porters Lodge Road' },
  { pts: [[192, 790], [300, 815], [362, 820]], w: 10, name: 'Car Park Road' },
];
CAMPUS_ROADS.forEach((r) => addRoad(cp(r.pts), r.w * 3, 'campus', r.name));
// footpaths
[
  [[325, 776], [380, 782], [430, 760], [470, 735], [500, 735]],
  [[298, 668], [320, 690], [343, 700]],
  [[410, 735], [430, 720]],
  [[437, 808], [465, 808], [530, 800]],
  [[572, 800], [580, 800]],
  [[300, 760], [300, 740]],
  [[620, 800], [620, 870]], [[740, 800], [740, 870]],
].forEach((p) => addRoad(cp(p), 22, 'path'));

// ---------------------------------------------------------------- ASHESI BUILDINGS (codes as on the official map)
const B = {};
B.A1 = cb('A1', 'Radichel Hall', 210, 672, 50, 90, 'ashesi', { wallH: 40, accent: '#7a1f2b', desc: 'Radichel Hall houses classrooms and lecture rooms (such as Radichel Hall 209) alongside the administrative offices: the Registry, Finance and Student Life.' });
cb('A1', 'Radichel Hall', 260, 727, 40, 35, 'ashesi', { wallH: 40, nolabel: true, accent: '#7a1f2b' });
B.A2 = cb('A2', 'Warren Library', 255, 628, 43, 38, 'ashesi', { wallH: 42, accent: '#3b5b7a', desc: 'The Warren Library is the main campus library for study and research: books, journals, quiet study rooms and group spaces.' });
B.A3 = cb('A3', 'Apt Hall', 320, 645, 55, 38, 'ashesi', { wallH: 36, accent: '#7a1f2b', desc: 'Apt Hall is an academic hall with classrooms and teaching spaces.' });
B.A4 = cb('A4', 'Jackson Hall', 310, 712, 45, 50, 'ashesi', { wallH: 36, accent: '#7a1f2b', desc: 'Jackson Hall is used for classes during the day and campus activities in the evenings: club meetings, talks and events.' });
B.A5 = cb('A5', 'Databank Foundation Hall', 365, 700, 42, 33, 'ashesi', { wallH: 34, accent: '#2f6f4f', desc: 'Databank Foundation Hall is an academic hall with classrooms and learning spaces.' });
B.A6 = cb('A6', 'Ashesi Bookshop', 397, 683, 22, 15, 'ashesi', { wallH: 26, accent: '#c8902a', desc: 'Textbooks, stationery and Ashesi merchandise.' });
B.A7 = cb('A7', 'King Engineering Building', 285, 552, 100, 30, 'ashesi', { wallH: 44, accent: '#44546a', desc: 'The King Engineering Building is dedicated to engineering courses, with classrooms and technical learning spaces for electrical, computer and mechanical engineering.' });
cb('A7', 'King Engineering Building', 370, 582, 32, 44, 'ashesi', { wallH: 44, nolabel: true, accent: '#44546a' });
B.A8 = cb('A8', 'Nutor Hall', 428, 622, 48, 42, 'ashesi', { wallH: 38, accent: '#7a1f2b', desc: 'Nutor Hall is an academic hall that supports classes and instruction.' });
B.A9 = cb('A9', 'Fabrication Lab (Fab Lab)', 240, 425, 46, 50, 'ashesi', { wallH: 34, accent: '#d35400', desc: 'The Fabrication Lab is a hands-on space with 3D printers and laser cutters for practical coursework and projects.' });
B.A10 = cb('A10', 'Engineering Workshop', 300, 312, 50, 32, 'ashesi', { wallH: 30, accent: '#44546a', desc: 'The Engineering Workshop is a hands-on space with tools and machines for practical engineering coursework and projects.' });
// STEM Building: Ashesi's newest academic block, right behind the King Engineering Building. Two storeys of
// classrooms in four wings around an open central courtyard; the entrance is the gap in the south wing.
const STEM_DESC = "The STEM Building is Ashesi's newest academic building: two storeys of classrooms for science, technology, engineering and maths, built as a square around an open central courtyard, right behind the King Engineering Building.";
B.A11 = cb('A11', 'STEM Building', 335, 430, 90, 20, 'ashesi', { wallH: 40, accent: '#44546a', desc: STEM_DESC });
cb('A11', 'STEM Building', 335, 450, 20, 50, 'ashesi', { wallH: 40, nolabel: true, accent: '#44546a' });
cb('A11', 'STEM Building', 405, 450, 20, 50, 'ashesi', { wallH: 40, nolabel: true, accent: '#44546a' });
cb('A11', 'STEM Building', 335, 500, 35, 20, 'ashesi', { wallH: 40, nolabel: true, accent: '#44546a' });
cb('A11', 'STEM Building', 390, 500, 35, 20, 'ashesi', { wallH: 40, nolabel: true, accent: '#44546a' });
addArea({ kind: 'courtyard', code: 'A11', name: 'STEM Courtyard', x: CX(355), y: CY(450), w: 50 * 3, h: 50 * 3 });
addRoad(cp([[276, 526], [380, 526], [380, 512]]), 22, 'path');
B.R1 = cb('R1', 'The Hive', 492, 603, 92, 70, 'ashesi', { wallH: 40, accent: '#e8932c', desc: 'The Hive Banquet Hall hosts meetings, fireside chats, talks and events, and church services on Sunday mornings (such as KCF).' });
// the two campus cafeterias, privately run, side by side next to the Hive
B.R4 = cb('R4', 'Akorno', 594, 630, 36, 36, 'ashesi', { wallH: 30, accent: '#c0392b', desc: 'Akorno is one of the two campus cafeterias: local Ghanaian dishes like jollof, waakye and banku.' });
B.R5 = cb('R5', 'Hallmark Café', 636, 630, 36, 36, 'ashesi', { wallH: 30, accent: '#2c3e50', desc: 'Hallmark Café is one of the two campus cafeterias: continental dishes, crepes, salads and a grill.' });
B.R2 = cb('R2', 'The Grill', 447, 698, 20, 14, 'ashesi', { wallH: 24, accent: '#e8932c', desc: 'Grilled chicken, shawarma and late-night hangouts.' });
B.R3 = cb('R3', 'Bliss Lounge', 440, 789, 20, 18, 'ashesi', { wallH: 24, accent: '#e8932c', desc: 'Snacks, coffee, games and chill.' });
B.S1 = cb('S1', 'Natembea Health Centre', 272, 362, 48, 50, 'ashesi', { wallH: 32, accent: '#1f6fb5', desc: 'Campus clinic: nurses, check-ups and counselling.' });
B.S2 = cb('S2', 'Sports Centre', 455, 325, 80, 28, 'ashesi', { wallH: 38, accent: '#1f6fb5', desc: 'Gym, changing rooms and the sports field.' });
B.S4 = cb('S4', 'Isolation Wards', 855, 900, 30, 18, 'ashesi', { wallH: 26, accent: '#1f6fb5', desc: 'Isolation wards managed by the health centre.' });
B.C1 = cb('C1', 'Entrepreneurship, Innovation & Service Centre', 335, 268, 45, 32, 'ashesi', { wallH: 32, accent: '#8bbf2c', desc: 'Where student ventures get mentored, funded and launched.' });
B.F1 = cb('F1', 'Leonard House', 55, 655, 37, 22, 'staff', { wallH: 28, desc: 'Faculty & staff housing.' });
cb(null, 'Staff House', 93, 703, 31, 19, 'staff', { wallH: 26, nolabel: true });
cb(null, 'Staff House', 133, 714, 33, 26, 'staff', { wallH: 26, nolabel: true });
cb(null, 'Staff House', 115, 756, 35, 20, 'staff', { wallH: 26, nolabel: true });
B.U1 = cb('U1', 'Water Treatment Plant', 43, 557, 39, 25, 'utility', { wallH: 26, desc: 'Rainwater from campus roofs is harvested and treated here for drinking.' });
B.U2 = cb('U2', 'Biodigester & Waste Treatment Plant', 588, 983, 38, 24, 'utility', { wallH: 26, desc: 'Sewage becomes biogas for the kitchen; treated water feeds the gardens.' });
cb(null, 'Maintenance', 448, 968, 38, 24, 'utility', { wallH: 24, nolabel: true });
B.O4 = cb('04', "Porters' Lodge", 533, 783, 28, 26, 'lodge', { wallH: 26, desc: 'The porters manage the student residences: keys, rooms and problems.' });

// residence halls: Sutherland, Amu, Oteng Korankye II, Sisulu are paired blocks; Mathaai, 2C, Tawiah, 2D are courtyard clusters
const HALL_COLORS = { H1: '#c0392b', H2: '#2980b9', H3: '#27ae60', H4: '#8e44ad', H5: '#d35400', H6: '#16a085', H7: '#c79a12', H8: '#2c3e7a' };
function pairHall(code, name, ix, iy) {
  const a = cb(code, name, ix, iy, 25, 30, 'hostel', { wallH: 34, accent: HALL_COLORS[code], desc: 'Student residence hall.' });
  cb(code, name, ix + 29, iy, 25, 30, 'hostel', { wallH: 34, accent: HALL_COLORS[code], nolabel: true });
  a.w2 = 54 * 3;
  return a;
}
function clusterHall(code, name, ix, iy) {
  addArea({ kind: 'hostelCourt', x: CX(ix - 3), y: CY(iy - 3), w: 94 * 3, h: 64 * 3 });
  cb(code, name, ix, iy, 30, 22, 'hostel', { wallH: 32, accent: HALL_COLORS[code], nolabel: true });
  cb(code, name, ix + 56, iy, 30, 22, 'hostel', { wallH: 32, accent: HALL_COLORS[code], nolabel: true });
  const c = cb(code, name, ix + 14, iy + 36, 58, 22, 'hostel', { wallH: 32, accent: HALL_COLORS[code], desc: 'Student residence hall built around a shared courtyard.' });
  return c;
}
B.H1 = pairHall('H1', 'Sutherland Hall', 380, 793);
B.H2 = pairHall('H2', 'Amu Hall', 465, 776);
B.H5 = pairHall('H5', 'Oteng Korankye II Hall', 385, 858);
B.H6 = pairHall('H6', 'Sisulu Hall', 472, 864);
// Students Car Park, in front of Sisulu Hall (freshers are dropped off here on move-in day)
addArea({ kind: 'parking', code: 'P1', name: 'Students Car Park', x: CX(462), y: CY(900), w: 76 * 3, h: 26 * 3 });
B.H3 = clusterHall('H3', 'Mathaai Hall', 584, 738);
B.H4 = clusterHall('H4', 'Hall 2C', 702, 733);
B.H7 = clusterHall('H7', 'Tawiah Hall', 588, 870);
B.H8 = clusterHall('H8', 'Hall 2D', 710, 868);

// gate / checkpoint
B.gate = addBuilding({ code: null, name: 'Main University Checkpoint', x: CX(6), y: CY(612), w: 30, h: 42, style: 'booth', wallH: 22, desc: 'Security checkpoint at the campus entrance.' });
W.decor.push({ kind: 'gateArch', x: CX(18), y: CY(601), text: 'ASHESI UNIVERSITY' });
W.decor.push({ kind: 'fountain', x: CX(330), y: CY(596) });
W.decor.push({ kind: 'sign', x: CX(268), y: CY(770), text: 'FOUNDERS PLAZA' });
W.decor.push({ kind: 'flagpoles', x: CX(300), y: CY(778) });

// campus places
const P = {};
P.gate = addPlace({ id: 'gate', name: 'Main University Checkpoint', x: CX(14), y: CY(640), type: 'gate' });
P.ashStop = addPlace({ id: 'st_ashesi', name: 'Ashesi Gate Trotro & Taxi Stop', x: CX(-30), y: CY(588), type: 'station', station: 'ashesi' });
P.radichel = placeAtBuilding(B.A1, 'A1', 'class');
P.library = placeAtBuilding(B.A2, 'A2', 'library');
P.apt = placeAtBuilding(B.A3, 'A3', 'class');
P.jackson = placeAtBuilding(B.A4, 'A4', 'class');
P.databank = placeAtBuilding(B.A5, 'A5', 'class');
P.bookshop = placeAtBuilding(B.A6, 'A6', 'bookshop');
P.king = placeAtBuilding(W.buildings.find((b) => b.code === 'A7' && b.nolabel), 'A7', 'class', { name: 'King Engineering Building' });
P.nutor = placeAtBuilding(B.A8, 'A8', 'class');
P.fablab = placeAtBuilding(B.A9, 'A9', 'fablab');
P.workshop = placeAtBuilding(B.A10, 'A10', 'workshop');
P.stem = addPlace({ id: 'A11', name: 'STEM Building', code: 'A11', x: CX(380), y: CY(520) + 14, type: 'class', b: B.A11 });
P.hive = placeAtBuilding(B.R1, 'R1', 'events');
P.akorno = placeAtBuilding(B.R4, 'R4', 'food', { menu: 'akorno' });
P.hallmark = placeAtBuilding(B.R5, 'R5', 'food', { menu: 'hallmark' });
P.grill = placeAtBuilding(B.R2, 'R2', 'food', { menu: 'grill' });
P.bliss = placeAtBuilding(B.R3, 'R3', 'food', { menu: 'bliss' });
P.natembea = placeAtBuilding(B.S1, 'S1', 'health');
P.sports = placeAtBuilding(B.S2, 'S2', 'sports');
P.isolation = placeAtBuilding(B.S4, 'S4', 'info');
P.eisc = placeAtBuilding(B.C1, 'C1', 'eisc');
P.leonard = placeAtBuilding(B.F1, 'F1', 'info');
P.water = placeAtBuilding(B.U1, 'U1', 'info');
P.bio = placeAtBuilding(B.U2, 'U2', 'info');
P.porters = placeAtBuilding(B.O4, '04', 'porters');
['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8'].forEach((h) => {
  const b = B[h];
  const p = placeAtBuilding(b, h, 'hall');
  if (b.w2) p.x = b.x + b.w2 / 2;
  P[h] = p;
});
P.courtyard = addPlace({ id: 'O1', code: 'O1', name: 'Archer Cornfield Courtyard', x: CX(284), y: CY(700), type: 'hangout', r: 70 });
P.plaza = addPlace({ id: 'O2', code: 'O2', name: 'Founders Plaza', x: CX(298), y: CY(776), type: 'hangout', r: 80 });
P.collins = addPlace({ id: 'O3', code: 'O3', name: 'Collins Courtyard', x: CX(360), y: CY(694), type: 'hangout', r: 40 });
P.arboretum = addPlace({ id: 'O5', code: 'O5', name: 'Thacher Arboretum', x: CX(205), y: CY(650), type: 'relax', r: 90 });
P.field = addPlace({ id: 'field', name: 'Sports Field', x: CX(530), y: CY(258), type: 'field', r: 160 });
P.court1 = addPlace({ id: 'S3a', code: 'S3', name: 'Basketball / Volleyball Courts', x: CX(489), y: CY(831), type: 'court', r: 60 });
P.court2 = addPlace({ id: 'S3b', code: 'S3', name: 'Basketball / Volleyball Courts', x: CX(748), y: CY(825), type: 'court', r: 60 });

// ---------------------------------------------------------------- BEREKUSO VILLAGE
const ENTRY = [CX(0), CY(601)];
addRoad([ENTRY, [1950, 1560], [1500, 1650], [1100, 1790], [700, 1880], [350, 1900]], 70, 'asphalt', 'Berekuso Road', { traffic: true });
addRoad([[1100, 1790], [1060, 2300], [1350, 2700], [1150, 3100], [1320, 3500], [1500, 3900]], 70, 'asphalt', 'Kwabenya–Berekuso Road', { traffic: true });
[
  [[820, 1350], [860, 1800], [900, 2350]],
  [[1360, 1300], [1330, 1700], [1300, 2250]],
  [[560, 2180], [1060, 2160], [1650, 2120]],
  [[520, 1480], [1360, 1460], [1700, 1450]],
  [[1330, 1950], [1750, 1980]],
].forEach((p) => addRoad(p, 44, 'dirt'));

const V = {};
V.palace = addBuilding({ name: "Chief's Palace", x: 600, y: 1380, w: 200, h: 140, style: 'palace', wallH: 36, desc: 'Seat of the Berekuso chief and elders.' });
V.church = addBuilding({ name: 'Berekuso Methodist Church', x: 1180, y: 1330, w: 130, h: 110, style: 'church', wallH: 46 });
V.school = addBuilding({ name: 'Berekuso Basic School', x: 520, y: 1990, w: 230, h: 90, style: 'school', wallH: 32 });
V.chopbar = addBuilding({ name: 'Psalm 23 Chop Bar', x: 1180, y: 1880, w: 120, h: 70, style: 'village', wallH: 28, wall: '#e9d9a8', sign: 'PSALM 23 CHOP BAR', signColor: '#b03a2e' });
V.store = addBuilding({ name: "God's Time Provision Store", x: 1400, y: 1680, w: 100, h: 60, style: 'village', wallH: 26, wall: '#bcd6e0', sign: "GOD'S TIME PROVISIONS", signColor: '#1f5f8b' });
V.chps = addBuilding({ name: 'Berekuso CHPS Compound', x: 1450, y: 2000, w: 120, h: 80, style: 'village', wallH: 28, wall: '#f2f2f2', sign: 'CHPS', signColor: '#2e8b57' });
V.hostel = addBuilding({ name: 'Hilltop Student Hostel', x: 1600, y: 1500, w: 160, h: 90, style: 'city', wallH: 46, wall: '#e8dcc2', desc: 'A private hostel where some Ashesi students live off-campus.' });
addArea({ kind: 'market', name: 'Berekuso Market', x: 900, y: 1880, w: 150, h: 120 });
addArea({ kind: 'yard', name: 'Durbar Grounds', x: 900, y: 1550, w: 220, h: 160 });
addArea({ kind: 'yard', name: 'School Park', x: 520, y: 2100, w: 230, h: 110 });
addArea({ kind: 'lorry', name: 'Berekuso Lorry Station', x: 1120, y: 1640, w: 150, h: 100 });

addPlace({ id: 'palace', name: "Chief's Palace", x: V.palace.x + 100, y: V.palace.y + 154, type: 'palace' });
addPlace({ id: 'church', name: 'Berekuso Methodist Church', x: V.church.x + 65, y: V.church.y + 124, type: 'church' });
addPlace({ id: 'school', name: 'Berekuso Basic School', x: V.school.x + 115, y: V.school.y + 104, type: 'school' });
addPlace({ id: 'chopbar', name: 'Psalm 23 Chop Bar', x: V.chopbar.x + 60, y: V.chopbar.y + 84, type: 'food', menu: 'chopbar' });
addPlace({ id: 'store', name: "God's Time Provision Store", x: V.store.x + 50, y: V.store.y + 74, type: 'food', menu: 'store' });
addPlace({ id: 'chps', name: 'Berekuso CHPS Compound', x: V.chps.x + 60, y: V.chps.y + 94, type: 'health' });
addPlace({ id: 'bmarket', name: 'Berekuso Market', x: 975, y: 1940, type: 'food', menu: 'bmarket', r: 80 });
addPlace({ id: 'durbar', name: 'Durbar Grounds', x: 1010, y: 1630, type: 'info', r: 90 });
addPlace({ id: 'st_berekuso', name: 'Berekuso Lorry Station', x: 1195, y: 1690, type: 'station', station: 'berekuso', r: 80 });
addPlace({ id: 'hhostel', name: 'Hilltop Student Hostel', x: V.hostel.x + 80, y: V.hostel.y + 104, type: 'info' });

// ---------------------------------------------------------------- ACCRA ROADS
const AR = [
  { n: 'Kwabenya–Atomic Road', p: [[1500, 3900], [1850, 4280]] },
  { n: 'Madina–Atomic Road', p: [[1850, 4280], [2700, 4300], [3600, 4300], [4800, 4300], [5900, 4250]] },
  { n: 'Legon Road', p: [[1850, 4280], [1950, 5000], [2300, 5600]] },
  { n: 'Madina–Mall Road', p: [[3600, 4300], [3550, 5000], [3600, 5600]] },
  { n: 'Spintex / Motorway', p: [[2300, 5600], [3600, 5600], [4700, 5700], [5900, 5700]] },
  { n: 'Liberation Road', p: [[4700, 5700], [4750, 6300], [4700, 7000], [3800, 7400]] },
  { n: 'Graphic Road', p: [[2300, 5600], [1900, 6000], [1600, 6250]] },
  { n: 'Ring Road', p: [[1600, 6550], [2700, 6900], [3800, 7400], [5000, 7500], [5900, 7550]] },
  { n: 'Kwame Nkrumah Ave', p: [[1600, 6550], [1600, 7000], [1520, 7600], [1500, 8330]] },
  { n: 'Kaneshie Road', p: [[1450, 6400], [800, 6600], [100, 6800]] },
  { n: 'Oxford Street', p: [[3800, 7400], [3800, 7800], [3800, 8330]] },
  { n: 'High Street', p: [[100, 8330], [1500, 8330], [2600, 8320], [3800, 8330], [5000, 8340], [5900, 8330]] },
  { n: 'Castle Road', p: [[2700, 6900], [2650, 7600], [2600, 8320]] },
  { n: 'Achimota Road', p: [[1600, 6250], [1300, 5200], [1500, 3900]] },
  { n: 'Labadi Road', p: [[5000, 7500], [5000, 8340]] },
];
AR.forEach((r) => addRoad(r.p, 80, 'asphalt', r.n, { traffic: true, main: true }));
// Kwame Nkrumah Circle interchange
const CIRCLE = { x: 1600, y: 6400, r: 150 };
addRoad(Array.from({ length: 25 }, (_, i) => [CIRCLE.x + Math.cos((i / 24) * Math.PI * 2) * CIRCLE.r, CIRCLE.y + Math.sin((i / 24) * Math.PI * 2) * CIRCLE.r]), 80, 'asphalt', 'Kwame Nkrumah Circle', { traffic: true, main: true, loop: true });
// minor city streets (grid)
for (let y = 4000; y < 8300; y += 520) addRoad([[60, y + 160], [5940, y + 160]], 46, 'street');
for (let x = 450; x < 6000; x += 760) addRoad([[x, 3760], [x, 8320]], 46, 'street');

// ---------------------------------------------------------------- ACCRA LANDMARKS
const L = {};
function lm(o) { const b = addBuilding(o); return b; }
L.kwabenyaSt = addArea({ kind: 'lorry', name: 'Kwabenya Station', x: 1560, y: 3820, w: 170, h: 110 });
addPlace({ id: 'st_kwabenya', name: 'Kwabenya Trotro Station', x: 1640, y: 3880, type: 'station', station: 'kwabenya', r: 80 });
addArea({ kind: 'market', name: 'Madina Market', x: 3420, y: 4380, w: 380, h: 260 });
addArea({ kind: 'lorry', name: 'Madina Station', x: 3820, y: 4380, w: 200, h: 140 });
addPlace({ id: 'madina', name: 'Madina Market', x: 3610, y: 4510, type: 'food', menu: 'madina', r: 110 });
addPlace({ id: 'st_madina', name: 'Madina Trotro Station', x: 3920, y: 4450, type: 'station', station: 'madina', r: 80 });
addArea({ kind: 'uni', name: 'University of Ghana, Legon', x: 2450, y: 4450, w: 850, h: 650 });
L.balme = lm({ name: 'University of Ghana (Balme Library)', x: 2750, y: 4620, w: 240, h: 130, style: 'legon', wallH: 46 });
addPlace({ id: 'legon', name: 'University of Ghana, Legon', x: 2870, y: 4770, type: 'legon' });
L.mall = lm({ name: 'Accra Mall', x: 3350, y: 5700, w: 420, h: 230, style: 'mall', wallH: 50, sign: 'ACCRA MALL' });
addArea({ kind: 'parking', name: 'Mall Parking', x: 3350, y: 5960, w: 420, h: 120 });
addPlace({ id: 'mall', name: 'Accra Mall', x: 3560, y: 5950, type: 'mall' });
addPlace({ id: 'st_mall', name: 'Tetteh Quarshie Trotro Stop', x: 2420, y: 5660, type: 'station', station: 'mall', r: 80 });
L.office1 = lm({ name: 'Airport City: TechHub Africa', x: 4820, y: 6060, w: 210, h: 160, style: 'glass', wallH: 90, sign: 'TECHHUB AFRICA' });
lm({ name: 'Airport City Tower', x: 5100, y: 6250, w: 180, h: 150, style: 'glass', wallH: 110, nolabel: true });
lm({ name: 'Airport City Offices', x: 4820, y: 6350, w: 200, h: 120, style: 'glass', wallH: 70, nolabel: true });
addPlace({ id: 'office', name: 'TechHub Africa (Airport City)', x: 4925, y: 6236, type: 'office' });
addArea({ kind: 'lorry', name: 'Circle Station', x: 1800, y: 6180, w: 260, h: 150 });
addPlace({ id: 'st_circle', name: 'Kwame Nkrumah Circle Station', x: 1930, y: 6260, type: 'station', station: 'circle', r: 90 });
addArea({ kind: 'market', name: 'Makola Market', x: 1050, y: 7480, w: 400, h: 330 });
addPlace({ id: 'makola', name: 'Makola Market', x: 1250, y: 7650, type: 'food', menu: 'makola', r: 130 });
addPlace({ id: 'st_makola', name: 'Makola Trotro Station', x: 1640, y: 7700, type: 'station', station: 'makola', r: 70 });
L.theatre = lm({ name: 'National Theatre', x: 2050, y: 7250, w: 260, h: 170, style: 'theatre', wallH: 48 });
addPlace({ id: 'theatre', name: 'National Theatre', x: 2180, y: 7434, type: 'theatre' });
addArea({ kind: 'square', name: 'Independence Square', x: 2350, y: 7850, w: 600, h: 420 });
W.decor.push({ kind: 'blackstar', x: 2650, y: 7930 });
lm({ name: 'Black Star Gate (left pillar)', x: 2560, y: 7905, w: 40, h: 34, style: 'pillar', wallH: 70, nolabel: true });
lm({ name: 'Black Star Gate (right pillar)', x: 2700, y: 7905, w: 40, h: 34, style: 'pillar', wallH: 70, nolabel: true });
addPlace({ id: 'square', name: 'Independence Square & Black Star Gate', x: 2650, y: 8000, type: 'square', r: 120 });
L.nkrumah = lm({ name: 'Kwame Nkrumah Memorial Park', x: 1900, y: 7950, w: 170, h: 120, style: 'memorial', wallH: 50 });
addArea({ kind: 'park', name: 'Memorial Park Gardens', x: 1820, y: 7880, w: 330, h: 330 });
addPlace({ id: 'nkrumah', name: 'Kwame Nkrumah Memorial Park', x: 1985, y: 8090, type: 'nkrumah' });
L.lighthouse = lm({ name: 'Jamestown Lighthouse', x: 470, y: 8150, w: 50, h: 50, style: 'lighthouse', wallH: 120 });
addPlace({ id: 'lighthouse', name: 'Jamestown Lighthouse', x: 495, y: 8214, type: 'lighthouse' });
addArea({ kind: 'oxford', name: 'Oxford Street', x: 3700, y: 7420, w: 200, h: 900 });
addPlace({ id: 'osu', name: 'Osu Oxford Street', x: 3900, y: 7850, type: 'osu', r: 110 });
addPlace({ id: 'st_osu', name: 'Osu Trotro Stop', x: 3880, y: 7480, type: 'station', station: 'osu', r: 70 });
addArea({ kind: 'beachclub', name: 'Labadi Beach', x: 4600, y: 8440, w: 900, h: 120 });
addPlace({ id: 'labadi', name: 'Labadi Beach', x: 5000, y: 8490, type: 'beach', r: 160 });
addPlace({ id: 'st_labadi', name: 'Labadi Trotro Stop', x: 5080, y: 8270, type: 'station', station: 'labadi', r: 70 });
// Osu shops
const OSU_SHOPS = ['Chop Masters Restaurant', 'Kelewele Joint', 'Afro Threads Boutique', 'Blessed Hands Salon', 'Osu Night Market', 'Frozen Yogurt Spot', 'Phone Repairs', 'Coconut Grove Café'];
OSU_SHOPS.forEach((n, i) => {
  const left = i % 2 === 0;
  lm({ name: n, x: left ? 3600 : 3920, y: 7470 + Math.floor(i / 2) * 200, w: 160, h: 120, style: 'city', wallH: 40 + (i % 3) * 14, sign: n.toUpperCase(), nolabel: true, shop: true });
});

// ---------------------------------------------------------------- STATIONS (trotro network)
W.stations = {
  ashesi: { name: 'Ashesi Gate', place: 'st_ashesi' },
  berekuso: { name: 'Berekuso', place: 'st_berekuso' },
  kwabenya: { name: 'Kwabenya', place: 'st_kwabenya' },
  madina: { name: 'Madina', place: 'st_madina' },
  mall: { name: 'Tetteh Quarshie (Accra Mall)', place: 'st_mall' },
  circle: { name: 'Kwame Nkrumah Circle', place: 'st_circle' },
  makola: { name: 'Makola', place: 'st_makola' },
  osu: { name: 'Osu', place: 'st_osu' },
  labadi: { name: 'Labadi', place: 'st_labadi' },
};

// ---------------------------------------------------------------- PROCEDURAL FILL
const R = U.rng(20261207);
function roadClear(x, y, m) {
  for (const r of W.roads) {
    const half = r.w / 2 + m;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      if (x < Math.min(a[0], b[0]) - half || x > Math.max(a[0], b[0]) + half || y < Math.min(a[1], b[1]) - half || y > Math.max(a[1], b[1]) + half) continue;
      if (U.segDist(x, y, a[0], a[1], b[0], b[1]) < half) return false;
    }
  }
  return true;
}
// spatial grid so placement checks only look at nearby buildings and places (the world
// generator calls rectClear thousands of times; scanning every building made startup slow
// on phones). The grid catches up lazily as the generator adds buildings and places.
const GRID = 256;
function makeGridIndex(boxOf) {
  return { arr: null, n: 0, cells: new Map(), boxOf,
    sync(arr) {
      if (arr !== this.arr || arr.length < this.n) { this.arr = arr; this.n = 0; this.cells.clear(); }
      for (; this.n < arr.length; this.n++) {
        const o = arr[this.n], bx = this.boxOf(o);
        for (let gx = Math.floor(bx.x / GRID); gx <= Math.floor((bx.x + bx.w) / GRID); gx++)
          for (let gy = Math.floor(bx.y / GRID); gy <= Math.floor((bx.y + bx.h) / GRID); gy++) {
            const k = gx * 100003 + gy; let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(o);
          }
      }
    },
    near(x, y, w, h, fn) {
      for (let gx = Math.floor(x / GRID); gx <= Math.floor((x + w) / GRID); gx++)
        for (let gy = Math.floor(y / GRID); gy <= Math.floor((y + h) / GRID); gy++) {
          const c = this.cells.get(gx * 100003 + gy); if (c) for (const o of c) if (fn(o)) return true;
        }
      return false;
    } };
}
const BLD_INDEX = makeGridIndex((b) => b), PLACE_INDEX = makeGridIndex((p) => ({ x: p.x, y: p.y, w: 0, h: 0 }));
function rectClear(rc, m) {
  BLD_INDEX.sync(W.buildings);
  if (BLD_INDEX.near(rc.x - m, rc.y - m, rc.w + 2 * m, rc.h + 2 * m, (b) => U.rectHit(rc, { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }))) return false;
  for (const a of W.areas) {
    if (a.kind === 'urban' || a.kind === 'berekuso' || a.kind === 'campusLawn' || a.kind === 'beach' || a.kind === 'farm') continue;
    if (a.poly) { if (U.pointInPoly(rc.x + rc.w / 2, rc.y + rc.h / 2, a.poly)) return false; continue; }
    if (a.kind === 'track') { if (U.inRect(rc.x + rc.w / 2, rc.y + rc.h / 2, { x: a.cx - a.rx, y: a.cy - a.ry, w: a.rx * 2, h: a.ry * 2 }, m)) return false; continue; }
    if (U.rectHit(rc, { x: a.x - m, y: a.y - m, w: a.w + 2 * m, h: a.h + 2 * m })) return false;
  }
  PLACE_INDEX.sync(W.places);
  if (PLACE_INDEX.near(rc.x - 30, rc.y - 30, rc.w + 60, rc.h + 60, (p) => U.inRect(p.x, p.y, rc, 30))) return false;
  return true;
}
function rectRoadClear(rc, m) {
  const pts = [[rc.x, rc.y], [rc.x + rc.w, rc.y], [rc.x, rc.y + rc.h], [rc.x + rc.w, rc.y + rc.h], [rc.x + rc.w / 2, rc.y + rc.h / 2], [rc.x + rc.w / 2, rc.y], [rc.x + rc.w / 2, rc.y + rc.h], [rc.x, rc.y + rc.h / 2], [rc.x + rc.w, rc.y + rc.h / 2]];
  return pts.every(([x, y]) => roadClear(x, y, m));
}
const CAMPUS_RECT = { x: CX(0), y: CY(160), w: 920 * 3, h: 860 * 3 };

// Berekuso compound houses
const VILLAGE_WALLS = ['#e8dcc0', '#c9d8e0', '#e6c8c0', '#d9b38c', '#f0e6c8', '#cfe0c3', '#d8a47f'];
for (let i = 0; i < 260; i++) {
  const w = 60 + R() * 60, h = 50 + R() * 40;
  const x = 320 + R() * 1500, y = 1220 + R() * 1250;
  const rc = { x, y, w, h };
  const inV = U.pointInPoly(x + w / 2, y + h / 2, W.areas[1].poly);
  if (!inV) continue;
  if (!rectRoadClear(rc, 18) || !rectClear(rc, 22)) continue;
  addBuilding({ name: 'House', x, y, w, h, style: 'village', wallH: 22 + R() * 6, wall: U.pick(R, VILLAGE_WALLS), nolabel: true, filler: true, rust: R() });
}
// Accra city blocks
const CITY_WALLS = ['#d8d2c4', '#e0c9a6', '#b9c4c9', '#e8e1d1', '#c97b5a', '#d9c7a0', '#a9b8a0', '#e6d5b8', '#cdb4a0', '#f1ece0'];
const SHOP_NAMES = ['No Weapon Fashion', 'God Is Able Spare Parts', 'Blessed Hands Salon', 'Psalm 91 Electricals', 'Hope Pharmacy', 'Adom Mobile Money', 'Sweet Mother Chop Bar', 'Nyame Bekyere Ent.', 'Faith Hardware', 'Grace Cold Store', 'Unity Barbering', 'Golden Tailors', 'Abundant Life Provisions', 'City Phones', 'Mama Esi Waakye', 'Clean Touch Laundry', 'Jesus Wept Fashion', 'Onyame Ye Electricals', 'Fresh Bakery', 'Kumasi Kitchen'];
const EXCLUDE = [
  { x: CIRCLE.x - 260, y: CIRCLE.y - 260, w: 520, h: 520 },
  { x: 4580, y: 8380, w: 1100, h: 300 },
];
for (let gy = 3740; gy < 8380; gy += 130) {
  for (let gx = 40; gx < 5960; gx += 140) {
    if (R() < 0.18) continue;
    const w = 70 + R() * 55, h = 60 + R() * 45;
    const x = gx + R() * (140 - w), y = gy + R() * (130 - h);
    const rc = { x, y, w, h };
    if (EXCLUDE.some((e) => U.rectHit(rc, e))) continue;
    if (!rectRoadClear(rc, 14) || !rectClear(rc, 16)) continue;
    const shop = R() < 0.45;
    addBuilding({ name: shop ? U.pick(R, SHOP_NAMES) : 'Building', x, y, w, h, style: 'city', wallH: 26 + R() * (R() < 0.15 ? 70 : 30), wall: U.pick(R, CITY_WALLS), nolabel: true, filler: true, shop, sign: shop ? null : undefined, tank: R() < 0.5, tankColor: R() < 0.6 ? '#1b1b1b' : '#2b5fa8' });
  }
}
// make filler shop signs
W.buildings.forEach((b) => { if (b.filler && b.shop && !b.sign) b.sign = b.name.toUpperCase(); });

// Trees
const TREE_TYPES = ['mango', 'neem', 'palm', 'acacia', 'baobab'];
for (let i = 0; i < 9000; i++) {
  const x = R() * W.width, y = R() * (W.seaY - 140);
  let type, keep = 1;
  const inCampus = U.inRect(x, y, CAMPUS_RECT);
  const inUrban = y > 3650;
  const inVillage = U.pointInPoly(x, y, W.areas[1].poly);
  if (inUrban) keep = 0.08; else if (inCampus) keep = 0.35; else if (inVillage) keep = 0.35; else keep = 0.75;
  if (R() > keep) continue;
  if (!roadClear(x, y, 22)) continue;
  if (!rectClear({ x: x - 14, y: y - 8, w: 28, h: 16 }, 6)) continue;
  type = inUrban ? (R() < 0.5 ? 'palm' : 'neem') : inVillage ? U.pick(R, ['mango', 'palm', 'mango', 'neem', 'baobab']) : inCampus ? U.pick(R, ['neem', 'acacia', 'mango', 'palm']) : U.pick(R, TREE_TYPES);
  W.trees.push({ x, y, type, s: 0.8 + R() * 0.6 });
}
// beach palms
for (let x = 60; x < 5940; x += 90 + R() * 120) W.trees.push({ x, y: 8452 + R() * 30, type: 'palm', s: 1 + R() * 0.4 });
// arboretum trees
const arb = W.areas.find((a) => a.code === 'O5');
for (let i = 0; i < 60; i++) {
  const x = CX(165) + R() * 300, y = CY(590) + R() * 440;
  if (U.pointInPoly(x, y, arb.poly)) W.trees.push({ x, y, type: U.pick(R, ['neem', 'mango', 'acacia']), s: 0.7 + R() * 0.4 });
}

// ---------------------------------------------------------------- COLLISION GRID
function buildGrid() {
  const cols = Math.ceil(W.width / W.cell), rows = Math.ceil(W.height / W.cell);
  W.grid = Array.from({ length: cols * rows }, () => []);
  W.cols = cols; W.rows = rows;
  W.buildings.forEach((b) => {
    const x0 = Math.floor(b.x / W.cell), x1 = Math.floor((b.x + b.w) / W.cell);
    const y0 = Math.floor(b.y / W.cell), y1 = Math.floor((b.y + b.h) / W.cell);
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) W.grid[gy * cols + gx].push(b);
  });
}
buildGrid();
W.solidAt = function (rc) {
  if (rc.x < 0 || rc.y < 0 || rc.x + rc.w > W.width || rc.y + rc.h > W.seaY) return true;
  const x0 = Math.floor(rc.x / W.cell), x1 = Math.floor((rc.x + rc.w) / W.cell);
  const y0 = Math.floor(rc.y / W.cell), y1 = Math.floor((rc.y + rc.h) / W.cell);
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
    const cell = W.grid[gy * W.cols + gx];
    if (!cell) continue;
    for (const b of cell) if (U.rectHit(rc, b)) return b;
  }
  return null;
};
W.buildingsIn = function (vx, vy, vw, vh) {
  const out = new Set();
  const x0 = Math.max(0, Math.floor(vx / W.cell)), x1 = Math.min(W.cols - 1, Math.floor((vx + vw) / W.cell));
  const y0 = Math.max(0, Math.floor(vy / W.cell)), y1 = Math.min(W.rows - 1, Math.floor((vy + vh) / W.cell));
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) for (const b of W.grid[gy * W.cols + gx]) out.add(b);
  return out;
};
// tree grid for culling
W.treeGrid = {};
W.trees.forEach((t) => {
  const k = Math.floor(t.x / 400) + ',' + Math.floor(t.y / 400);
  (W.treeGrid[k] = W.treeGrid[k] || []).push(t);
});
W.treesIn = function (vx, vy, vw, vh) {
  const out = [];
  for (let gy = Math.floor(vy / 400); gy <= Math.floor((vy + vh) / 400); gy++)
    for (let gx = Math.floor(vx / 400); gx <= Math.floor((vx + vw) / 400); gx++) {
      const c = W.treeGrid[gx + ',' + gy];
      if (c) for (const t of c) out.push(t);
    }
  return out;
};
W.placeById = (id) => W.places.find((p) => p.id === id);
W.zoneAt = function (x, y) {
  if (U.inRect(x, y, CAMPUS_RECT)) return W.zones[0];
  let best = null, bd = 1e9;
  for (const z of W.zones) {
    const d = U.dist(x, y, z.x, z.y) / z.r;
    if (d < 1 && d < bd) { bd = d; best = z; }
  }
  return best || { name: 'Greater Accra', sub: '' };
};
W.CAMPUS_RECT = CAMPUS_RECT;
W.B = B; W.P = P; W.CIRCLE = CIRCLE;

// Legend of Ashesi buildings (matches the official campus map)
W.LEGEND = [
  ['Academic & Administrative', '#f6d7b0', [['A1', 'Radichel Hall'], ['A2', 'Warren Library'], ['A3', 'Apt Hall'], ['A4', 'Jackson Hall'], ['A5', 'Databank Foundation Hall'], ['A6', 'Ashesi Bookshop'], ['A7', 'King Engineering Building'], ['A8', 'Nutor Hall'], ['A9', 'Fabrication Lab (Fab Lab)'], ['A10', 'Engineering Workshop'], ['A11', 'STEM Building']]],
  ['Dining & events', '#f3a63b', [['R4', 'Akorno (cafeteria)'], ['R5', 'Hallmark Café (cafeteria)'], ['R1', 'The Hive (banquet hall)'], ['R2', 'The Grill'], ['R3', 'Bliss Lounge']]],
  ['Health & Sports', '#1f6fb5', [['S1', 'Natembea Health Centre'], ['S2', 'Sports Centre'], ['S3', 'Basketball / Volleyball Courts'], ['S4', 'Isolation Wards']]],
  ['Courtyards, Plazas & Lobbies', '#12a39a', [['O1', 'Archer Cornfield Courtyard'], ['O2', 'Founders Plaza'], ['O3', 'Collins Courtyard'], ['04', "Porters' Lodge (Student Dorms)"], ['O5', 'Thacher Arboretum']]],
  ['Student Residential Halls', '#7b4a2e', [['H1', 'Sutherland Hall'], ['H2', 'Amu Hall'], ['H3', 'Mathaai Hall'], ['H4', 'Hall 2C'], ['H5', 'Oteng Korankye II Hall'], ['H6', 'Sisulu Hall'], ['H7', 'Tawiah Hall'], ['H8', 'Hall 2D']]],
  ['Centres & Institutions', '#a8cf3a', [['C1', 'Entrepreneurship, Innovation & Service Centre']]],
  ['Faculty & Staff Housing', '#e8572e', [['F1', 'Leonard House']]],
  ['Utilities', '#6b2d8f', [['U1', 'Water Treatment Plant'], ['U2', 'Biodigester & Waste Treatment Plant']]],
];
W.codeToPlace = function (code) {
  const map = { S3: 'S3a' };
  return W.places.find((p) => p.id === (map[code] || code)) || W.places.find((p) => p.code === code);
};
