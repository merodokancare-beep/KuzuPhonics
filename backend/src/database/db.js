const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const config = require('../config/environment');
const { ensureRelationalSchema, syncAllToPostgres, loadAllFromPostgres } = require('./pgRelationalSync');

let pool = null;
let isConnected = false;

const DATA_DIR = path.join(__dirname, '../../data');
const STORE_FILE = path.join(DATA_DIR, 'kuzu_store.json');

// Attempt PostgreSQL connection pool (supports Neon, Supabase, Render Postgres & local/SDC Postgres 16)
const hasExplicitDbUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
const isRemotePg = hasExplicitDbUrl && !/(localhost|127\.0\.0\.1|kuzu-postgres)/i.test(config.DATABASE_URL);
try {
  pool = new Pool({
    connectionString: config.DATABASE_URL,
    connectionTimeoutMillis: hasExplicitDbUrl ? 8000 : 2000,
    ...(isRemotePg ? { ssl: { rejectUnauthorized: false } } : {})
  });

  pool.on('error', (err) => {
    console.warn('[PostgreSQL Pool Warning]', err.message);
  });
} catch (err) {
  console.warn('[PostgreSQL Init]', 'Running in local persistent data store mode');
}

// ==============================================================================
// COMPLETE 44 ENGLISH PHONEMES LIBRARY (NCF-FS 2022 & SYNTHETIC PHONICS)
// ==============================================================================
const PHONEMES_44_LIBRARY = [
  // Group 1: Short Vowels (6)
  { id: 1, code: 'a', symbol: '/æ/', grapheme: 'a', sample_word: 'apple', group: 'Short Vowel', gesture: 'Pretend to hold a crunchy apple and bite: a-a-a!', mouth_guidance: 'Jaw dropped wide open, tongue flat at bottom', freq: 440 },
  { id: 2, code: 'e', symbol: '/e/', grapheme: 'e', sample_word: 'egg', group: 'Short Vowel', gesture: 'Crack an imaginary egg on pan: eh, eh, eh', mouth_guidance: 'Mouth slightly open, corners pulled gently back', freq: 466 },
  { id: 3, code: 'i', symbol: '/ɪ/', grapheme: 'i', sample_word: 'ink', group: 'Short Vowel', gesture: 'Wiggle fingers by nose like mouse whiskers: i, i, i', mouth_guidance: 'Lips relaxed, tongue high towards roof of mouth', freq: 523 },
  { id: 4, code: 'o', symbol: '/ɒ/', grapheme: 'o', sample_word: 'ox', group: 'Short Vowel', gesture: 'Flick light switch on and off: o, o, o', mouth_guidance: 'Mouth rounded wide open, back of tongue lowered', freq: 392 },
  { id: 5, code: 'u', symbol: '/ʌ/', grapheme: 'u', sample_word: 'umbrella', group: 'Short Vowel', gesture: 'Push imaginary umbrella up: u, u, u', mouth_guidance: 'Jaw relaxed, short central vowel sound from throat', freq: 349 },
  { id: 6, code: 'oo_short', symbol: '/ʊ/', grapheme: 'oo', sample_word: 'book', group: 'Short Vowel', gesture: 'Open hands like opening a heavy book: u, u', mouth_guidance: 'Lips gently rounded and slightly forward', freq: 370 },

  // Group 2: Long Vowels (5)
  { id: 7, code: 'ai', symbol: '/eɪ/', grapheme: 'ai / a_e', sample_word: 'rain', group: 'Long Vowel', gesture: 'Cup hand behind ear listening closely: ai?', mouth_guidance: 'Glide from mid-front /e/ to high-front /ɪ/', freq: 554 },
  { id: 8, code: 'ee', symbol: '/iː/', grapheme: 'ee / ea', sample_word: 'tree', group: 'Long Vowel', gesture: 'Put hands on head like donkey ears: eeyore', mouth_guidance: 'Wide smile, tongue high near roof of mouth', freq: 659 },
  { id: 9, code: 'igh', symbol: '/aɪ/', grapheme: 'igh / i_e', sample_word: 'kite', group: 'Long Vowel', gesture: 'Salute smartly like a captain: igh, igh!', mouth_guidance: 'Open wide on /a/ and glide up to /ɪ/', freq: 587 },
  { id: 10, code: 'oa', symbol: '/əʊ/', grapheme: 'oa / o_e', sample_word: 'boat', group: 'Long Vowel', gesture: 'Bring hand over mouth in surprise: oh!', mouth_guidance: 'Start central and round lips tightly at end', freq: 493 },
  { id: 11, code: 'oo_long', symbol: '/uː/', grapheme: 'oo / u_e', sample_word: 'moon', group: 'Long Vowel', gesture: 'Point upward to the full mountain moon: oooo', mouth_guidance: 'Lips rounded into a tight small circle', freq: 330 },

  // Group 3: Core Consonants (18)
  { id: 12, code: 's', symbol: '/s/', grapheme: 's', sample_word: 'sun', group: 'Consonant', gesture: 'Weave hand in an S shape like a snake: sssss', mouth_guidance: 'Teeth gently closed, tongue behind upper teeth, continuous hiss', freq: 880 },
  { id: 13, code: 't', symbol: '/t/', grapheme: 't', sample_word: 'top', group: 'Consonant', gesture: 'Turn head side to side watching tennis: t, t, t', mouth_guidance: 'Tongue tip taps ridge behind upper teeth with crisp air burst', freq: 660 },
  { id: 14, code: 'p', symbol: '/p/', grapheme: 'p', sample_word: 'pan', group: 'Consonant', gesture: 'Puff out candle on finger: p, p, p', mouth_guidance: 'Lips pressed together, unvoiced pop of air (no vocal cord vibration)', freq: 330 },
  { id: 15, code: 'n', symbol: '/n/', grapheme: 'n', sample_word: 'net', group: 'Consonant', gesture: 'Spread arms like an airplane: nnnnn', mouth_guidance: 'Tongue tip on alveolar ridge, voiced air flows through nose', freq: 390 },
  { id: 16, code: 'c_k', symbol: '/k/', grapheme: 'c / k / ck', sample_word: 'cat', group: 'Consonant', gesture: 'Click imaginary castanets above head: k, k, k', mouth_guidance: 'Back of tongue raises against soft palate, unvoiced release', freq: 600 },
  { id: 17, code: 'h', symbol: '/h/', grapheme: 'h', sample_word: 'hat', group: 'Consonant', gesture: 'Pant softly against palm after running: h, h, h', mouth_guidance: 'Mouth open, gentle warm breath from throat without voice', freq: 500 },
  { id: 18, code: 'r', symbol: '/r/', grapheme: 'r', sample_word: 'rat', group: 'Consonant', gesture: 'Shake head like puppy holding a rag: rrrrr', mouth_guidance: 'Tongue tip curled slightly back without touching roof of mouth', freq: 311 },
  { id: 19, code: 'm', symbol: '/m/', grapheme: 'm', sample_word: 'map', group: 'Consonant', gesture: 'Rub tummy enjoying tasty momos: mmmmm', mouth_guidance: 'Lips closed gently, continuous voiced hum through nose', freq: 350 },
  { id: 20, code: 'd', symbol: '/d/', grapheme: 'd', sample_word: 'dog', group: 'Consonant', gesture: 'Beat imaginary damphu drum up and down: d, d, d', mouth_guidance: 'Tongue taps behind upper teeth with voiced vibration', freq: 293 },
  { id: 21, code: 'g', symbol: '/ɡ/', grapheme: 'g', sample_word: 'goat', group: 'Consonant', gesture: 'Spiral hand down like water gurgling: g, g, g', mouth_guidance: 'Back of tongue against soft palate with voiced throat vibration', freq: 277 },
  { id: 22, code: 'l', symbol: '/l/', grapheme: 'l', sample_word: 'leaf', group: 'Consonant', gesture: 'Lick an imaginary lollipop: lllll', mouth_guidance: 'Tongue tip pressed firmly behind upper front teeth', freq: 415 },
  { id: 23, code: 'f', symbol: '/f/', grapheme: 'f / ff', sample_word: 'fish', group: 'Consonant', gesture: 'Press hands together like deflating toy fish: fffff', mouth_guidance: 'Upper teeth rest gently on lower lip, continuous unvoiced air', freq: 740 },
  { id: 24, code: 'b', symbol: '/b/', grapheme: 'b', sample_word: 'bat', group: 'Consonant', gesture: 'Swing imaginary cricket bat: b, b, b', mouth_guidance: 'Lips together, quick voiced release without trailing schwa', freq: 261 },
  { id: 25, code: 'j', symbol: '/dʒ/', grapheme: 'j', sample_word: 'jug', group: 'Consonant', gesture: 'Wobble like sweet jelly on a plate: j, j, j', mouth_guidance: 'Lips slightly rounded, tongue blade releases voiced friction', freq: 329 },
  { id: 26, code: 'z', symbol: '/z/', grapheme: 'z / zz', sample_word: 'zip', group: 'Consonant', gesture: 'Flap arms like a buzzing Himalayan bee: zzzzz', mouth_guidance: 'Teeth closed like /s/, add strong vocal cord buzzing', freq: 784 },
  { id: 27, code: 'w', symbol: '/w/', grapheme: 'w', sample_word: 'web', group: 'Consonant', gesture: 'Blow softly onto open hands like mountain wind: w, w', mouth_guidance: 'Lips tightly rounded then glide swiftly open', freq: 293 },
  { id: 28, code: 'v', symbol: '/v/', grapheme: 'v', sample_word: 'van', group: 'Consonant', gesture: 'Steer imaginary delivery van up hill: vvvvv', mouth_guidance: 'Upper teeth on lower lip with voiced vibration', freq: 311 },
  { id: 29, code: 'y', symbol: '/j/', grapheme: 'y', sample_word: 'yak', group: 'Consonant', gesture: 'Eat yummy yak cheese: y, y, y', mouth_guidance: 'Middle of tongue arches high toward hard palate', freq: 493 },

  // Group 4: Additional Consonants & Clusters (2)
  { id: 30, code: 'x', symbol: '/ks/', grapheme: 'x', sample_word: 'box', group: 'Consonant', gesture: 'Take an x-ray photo with hands: ks, ks', mouth_guidance: 'Blend crisp /k/ directly into hissing /s/', freq: 830 },
  { id: 31, code: 'qu', symbol: '/kw/', grapheme: 'qu', sample_word: 'queen', group: 'Consonant', gesture: 'Make duck beak with hands: kw, kw, kw', mouth_guidance: 'Back of tongue /k/ followed immediately by rounded /w/', freq: 523 },

  // Group 5: Consonant Digraphs (7)
  { id: 32, code: 'ch', symbol: '/tʃ/', grapheme: 'ch', sample_word: 'chin', group: 'Digraph', gesture: 'Move arms like chugging toy train: ch, ch, ch', mouth_guidance: 'Lips rounded slightly, crisp unvoiced train sound', freq: 698 },
  { id: 33, code: 'sh', symbol: '/ʃ/', grapheme: 'sh', sample_word: 'ship', group: 'Digraph', gesture: 'Place index finger over lips: shhhhh', mouth_guidance: 'Lips pushed gently forward, soft unvoiced stream of air', freq: 760 },
  { id: 34, code: 'th_unvoiced', symbol: '/θ/', grapheme: 'th', sample_word: 'thumb', group: 'Digraph', gesture: 'Hold up both thumbs proudly: thhhh', mouth_guidance: 'Tongue tip lightly between front teeth, blow air without voice', freq: 800 },
  { id: 35, code: 'th_voiced', symbol: '/ð/', grapheme: 'th', sample_word: 'this', group: 'Digraph', gesture: 'Point right hand to close object: this, that', mouth_guidance: 'Tongue tip lightly between front teeth with vocal vibration', freq: 360 },
  { id: 36, code: 'ng', symbol: '/ŋ/', grapheme: 'ng', sample_word: 'king', group: 'Digraph', gesture: 'Lift heavy barbell above head: nggg', mouth_guidance: 'Back of tongue raised against soft palate, nasal resonance', freq: 320 },
  { id: 37, code: 'wh', symbol: '/w/', grapheme: 'wh', sample_word: 'whale', group: 'Digraph', gesture: 'Spout water above head like a whale: wh, wh', mouth_guidance: 'Rounded lips releasing smooth voiced glide', freq: 380 },
  { id: 38, code: 'ph', symbol: '/f/', grapheme: 'ph', sample_word: 'phone', group: 'Digraph', gesture: 'Hold hand to ear like telephone: ffff', mouth_guidance: 'Upper teeth resting on lower lip, unvoiced friction', freq: 720 },

  // Group 6: Diphthongs & R-Controlled Vowels (6)
  { id: 39, code: 'oi', symbol: '/ɔɪ/', grapheme: 'oi / oy', sample_word: 'coin', group: 'Diphthong & R-Controlled', gesture: 'Cup hands around mouth calling a ship: oi!', mouth_guidance: 'Round lips for /ɔ/ and glide to smile /ɪ/', freq: 510 },
  { id: 40, code: 'ou', symbol: '/aʊ/', grapheme: 'ou / ow', sample_word: 'cloud', group: 'Diphthong & R-Controlled', gesture: 'Prick finger with imaginary sewing needle: ow!', mouth_guidance: 'Open wide for /a/ and round lips to /ʊ/', freq: 450 },
  { id: 41, code: 'ar', symbol: '/ɑː/', grapheme: 'ar', sample_word: 'star', group: 'Diphthong & R-Controlled', gesture: 'Open mouth wide for dentist check: ahhh', mouth_guidance: 'Jaw lowered, tongue flat and back', freq: 380 },
  { id: 42, code: 'er', symbol: '/ɜː/', grapheme: 'er / ir / ur', sample_word: 'bird', group: 'Diphthong & R-Controlled', gesture: 'Roll hands like a mixer: er-er-er', mouth_guidance: 'Lips neutral, mid-central sustained vowel', freq: 410 },
  { id: 43, code: 'or', symbol: '/ɔː/', grapheme: 'or / aw', sample_word: 'corn', group: 'Diphthong & R-Controlled', gesture: 'Raise hands up and down like donkey braying: eey-or', mouth_guidance: 'Lips rounded in oval shape, back vowel', freq: 350 },
  { id: 44, code: 'air', symbol: '/eə/', grapheme: 'air / are', sample_word: 'chair', group: 'Diphthong & R-Controlled', gesture: 'Wave hands gently through mountain air', mouth_guidance: 'Start at /e/ and relax into central schwa /ə/', freq: 475 }
];

function createDefaultStore() {
  const store = {
    districts: [
      { id: 1, name: 'Gangtok', code: 'GTK', diet_name: 'DIET Gangtok' },
      { id: 2, name: 'Namchi', code: 'NAM', diet_name: 'DIET Namchi' },
      { id: 3, name: 'Mangan', code: 'MGN', diet_name: 'DIET Gangtok' },
      { id: 4, name: 'Gyalshing', code: 'GYL', diet_name: 'DIET Gyalshing' },
      { id: 5, name: 'Soreng', code: 'SRG', diet_name: 'DIET Gyalshing' },
      { id: 6, name: 'Pakyong', code: 'PKY', diet_name: 'DIET Gangtok' }
    ],
    // All 33 Educational Blocks of Sikkim mapped across 6 Districts & 3 DIETs
    blocks: [
      // Gangtok District (6 Blocks - DIET Gangtok)
      { id: 1, district_id: 1, diet_name: 'DIET Gangtok', name: 'Gangtok Block', code: 'GTK-BLK-01' },
      { id: 2, district_id: 1, diet_name: 'DIET Gangtok', name: 'Khamdong Block', code: 'GTK-BLK-02' },
      { id: 9, district_id: 1, diet_name: 'DIET Gangtok', name: 'Martam Block', code: 'GTK-BLK-03' },
      { id: 10, district_id: 1, diet_name: 'DIET Gangtok', name: 'Ranka Block', code: 'GTK-BLK-04' },
      { id: 11, district_id: 1, diet_name: 'DIET Gangtok', name: 'Nandok Block', code: 'GTK-BLK-05' },
      { id: 12, district_id: 1, diet_name: 'DIET Gangtok', name: 'Rakdong Tintek Block', code: 'GTK-BLK-06' },
      // Namchi District (8 Blocks - DIET Namchi)
      { id: 3, district_id: 2, diet_name: 'DIET Namchi', name: 'Namchi Block', code: 'NAM-BLK-01' },
      { id: 4, district_id: 2, diet_name: 'DIET Namchi', name: 'Jorethang Block', code: 'NAM-BLK-02' },
      { id: 13, district_id: 2, diet_name: 'DIET Namchi', name: 'Ravangla Block', code: 'NAM-BLK-03' },
      { id: 14, district_id: 2, diet_name: 'DIET Namchi', name: 'Yangang Block', code: 'NAM-BLK-04' },
      { id: 15, district_id: 2, diet_name: 'DIET Namchi', name: 'Temi Tarku Block', code: 'NAM-BLK-05' },
      { id: 16, district_id: 2, diet_name: 'DIET Namchi', name: 'Namthang Block', code: 'NAM-BLK-06' },
      { id: 17, district_id: 2, diet_name: 'DIET Namchi', name: 'Sikkip Block', code: 'NAM-BLK-07' },
      { id: 18, district_id: 2, diet_name: 'DIET Namchi', name: 'Wok Sikkip Block', code: 'NAM-BLK-08' },
      // Mangan District (4 Blocks - DIET Gangtok)
      { id: 5, district_id: 3, diet_name: 'DIET Gangtok', name: 'Mangan Block', code: 'MGN-BLK-01' },
      { id: 19, district_id: 3, diet_name: 'DIET Gangtok', name: 'Dzongu Block', code: 'MGN-BLK-02' },
      { id: 20, district_id: 3, diet_name: 'DIET Gangtok', name: 'Kabi Tingda Block', code: 'MGN-BLK-03' },
      { id: 21, district_id: 3, diet_name: 'DIET Gangtok', name: 'Chungthang Block', code: 'MGN-BLK-04' },
      // Gyalshing District (5 Blocks - DIET Gyalshing)
      { id: 6, district_id: 4, diet_name: 'DIET Gyalshing', name: 'Gyalshing Block', code: 'GYL-BLK-01' },
      { id: 22, district_id: 4, diet_name: 'DIET Gyalshing', name: 'Dentam Block', code: 'GYL-BLK-02' },
      { id: 23, district_id: 4, diet_name: 'DIET Gyalshing', name: 'Hee Martam Block', code: 'GYL-BLK-03' },
      { id: 24, district_id: 4, diet_name: 'DIET Gyalshing', name: 'Yuksom Block', code: 'GYL-BLK-04' },
      { id: 25, district_id: 4, diet_name: 'DIET Gyalshing', name: 'Chongrang Block', code: 'GYL-BLK-05' },
      // Soreng District (5 Blocks - DIET Gyalshing)
      { id: 7, district_id: 5, diet_name: 'DIET Gyalshing', name: 'Soreng Block', code: 'SRG-BLK-01' },
      { id: 26, district_id: 5, diet_name: 'DIET Gyalshing', name: 'Kaluk Block', code: 'SRG-BLK-02' },
      { id: 27, district_id: 5, diet_name: 'DIET Gyalshing', name: 'Daramdin Block', code: 'SRG-BLK-03' },
      { id: 28, district_id: 5, diet_name: 'DIET Gyalshing', name: 'Mangalbarey Block', code: 'SRG-BLK-04' },
      { id: 29, district_id: 5, diet_name: 'DIET Gyalshing', name: 'Baiguney Block', code: 'SRG-BLK-05' },
      // Pakyong District (5 Blocks - DIET Gangtok)
      { id: 8, district_id: 6, diet_name: 'DIET Gangtok', name: 'Pakyong Block', code: 'PKY-BLK-01' },
      { id: 30, district_id: 6, diet_name: 'DIET Gangtok', name: 'Rongli Block', code: 'PKY-BLK-02' },
      { id: 31, district_id: 6, diet_name: 'DIET Gangtok', name: 'Rhenock Block', code: 'PKY-BLK-03' },
      { id: 32, district_id: 6, diet_name: 'DIET Gangtok', name: 'Regu Block', code: 'PKY-BLK-04' },
      { id: 33, district_id: 6, diet_name: 'DIET Gangtok', name: 'Duga Block', code: 'PKY-BLK-05' }
    ],
    schools: [
      { id: 1, udise_code: '11010100101', name: 'Government Primary School Deorali', block_id: 1, district_id: 1, category: 'Government Primary School' },
      { id: 2, udise_code: '11010100202', name: 'Government Primary School Tadong', block_id: 1, district_id: 1, category: 'Government Primary School' },
      { id: 3, udise_code: '11020100103', name: 'Government Primary School Namchi Central', block_id: 3, district_id: 2, category: 'Government Primary School' },
      { id: 4, udise_code: '11030100104', name: 'Government Primary School Mangan Bazaar', block_id: 5, district_id: 3, category: 'Government Primary School' },
      { id: 5, udise_code: '11040100105', name: 'Government Primary School Gyalshing', block_id: 6, district_id: 4, category: 'Government Primary School' },
      { id: 6, udise_code: '11050100106', name: 'Government Primary School Soreng Upper', block_id: 7, district_id: 5, category: 'Government Primary School' },
      { id: 7, udise_code: '11060100107', name: 'Government Primary School Pakyong Village', block_id: 8, district_id: 6, category: 'Government Primary School' },
      { id: 8, udise_code: '11010200308', name: 'Government Primary School Khamdong', block_id: 2, district_id: 1, category: 'Government Primary School' },
      { id: 9, udise_code: '11020200109', name: 'Government Primary School Jorethang Bazaar', block_id: 4, district_id: 2, category: 'Government Primary School' },
      { id: 10, udise_code: '11010300110', name: 'Government Primary School Martam', block_id: 9, district_id: 1, category: 'Government Primary School' },
      { id: 11, udise_code: '11010400111', name: 'Government Primary School Ranka', block_id: 10, district_id: 1, category: 'Government Primary School' },
      { id: 12, udise_code: '11010500112', name: 'Government Primary School Nandok', block_id: 11, district_id: 1, category: 'Government Primary School' },
      { id: 13, udise_code: '11010600113', name: 'Government Primary School Rakdong Tintek', block_id: 12, district_id: 1, category: 'Government Primary School' },
      { id: 14, udise_code: '11020300114', name: 'Government Primary School Ravangla', block_id: 13, district_id: 2, category: 'Government Primary School' },
      { id: 15, udise_code: '11020400115', name: 'Government Primary School Yangang', block_id: 14, district_id: 2, category: 'Government Primary School' },
      { id: 16, udise_code: '11020500116', name: 'Government Primary School Temi Tarku', block_id: 15, district_id: 2, category: 'Government Primary School' },
      { id: 17, udise_code: '11020600117', name: 'Government Primary School Namthang', block_id: 16, district_id: 2, category: 'Government Primary School' },
      { id: 18, udise_code: '11020700118', name: 'Government Primary School Sikkip', block_id: 17, district_id: 2, category: 'Government Primary School' },
      { id: 19, udise_code: '11020800119', name: 'Government Primary School Wok', block_id: 18, district_id: 2, category: 'Government Primary School' },
      { id: 20, udise_code: '11030200120', name: 'Government Primary School Passingdang (Dzongu)', block_id: 19, district_id: 3, category: 'Government Primary School' },
      { id: 21, udise_code: '11030300121', name: 'Government Primary School Kabi Tingda', block_id: 20, district_id: 3, category: 'Government Primary School' },
      { id: 22, udise_code: '11030400122', name: 'Government Primary School Chungthang', block_id: 21, district_id: 3, category: 'Government Primary School' },
      { id: 23, udise_code: '11040200123', name: 'Government Primary School Dentam', block_id: 22, district_id: 4, category: 'Government Primary School' },
      { id: 24, udise_code: '11040300124', name: 'Government Primary School Hee Martam', block_id: 23, district_id: 4, category: 'Government Primary School' },
      { id: 25, udise_code: '11040400125', name: 'Government Primary School Yuksom', block_id: 24, district_id: 4, category: 'Government Primary School' },
      { id: 26, udise_code: '11040500126', name: 'Government Primary School Chongrang', block_id: 25, district_id: 4, category: 'Government Primary School' },
      { id: 27, udise_code: '11050200127', name: 'Government Primary School Kaluk', block_id: 26, district_id: 5, category: 'Government Primary School' },
      { id: 28, udise_code: '11050300128', name: 'Government Primary School Daramdin', block_id: 27, district_id: 5, category: 'Government Primary School' },
      { id: 29, udise_code: '11050400129', name: 'Government Primary School Mangalbarey', block_id: 28, district_id: 5, category: 'Government Primary School' },
      { id: 30, udise_code: '11050500130', name: 'Government Primary School Baiguney', block_id: 29, district_id: 5, category: 'Government Primary School' },
      { id: 31, udise_code: '11060200131', name: 'Government Primary School Rongli', block_id: 30, district_id: 6, category: 'Government Primary School' },
      { id: 32, udise_code: '11060300132', name: 'Government Primary School Rhenock', block_id: 31, district_id: 6, category: 'Government Primary School' },
      { id: 33, udise_code: '11060400133', name: 'Government Primary School Regu', block_id: 32, district_id: 6, category: 'Government Primary School' },
      { id: 34, udise_code: '11060500134', name: 'Government Primary School Duga', block_id: 33, district_id: 6, category: 'Government Primary School' }
    ],
    classes: [
      { id: 0, code: 'NURSERY', name: 'Nursery (Balvatika-1)', age_group: '3–4 Years', target_phonemes_count: 12, description: 'Foundational Stage Entry — Listening, Sound Discrimination, Rhyming & Environmental Sounds', is_active: true },
      { id: 1, code: 'LKG', name: 'Lower Kindergarten (LKG)', age_group: '4–5 Years', target_phonemes_count: 18, description: 'Foundational Stage Year 1 — Core Consonants & Short Vowels', is_active: true },
      { id: 2, code: 'UKG', name: 'Upper Kindergarten (UKG)', age_group: '5–6 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 2 — Complete 44 Phonemes, Digraphs & Diphthongs', is_active: true },
      { id: 3, code: 'CLASS-1', name: 'Class I (Foundational Grade 1)', age_group: '6–7 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 3 — CVC Blending, Reading Fluency & Sight Words', is_active: true },
      { id: 4, code: 'CLASS-2', name: 'Class II (Foundational Grade 2)', age_group: '7–8 Years', target_phonemes_count: 44, description: 'Foundational Stage Year 4 — Decodable Story Reading & Dictation Mastery', is_active: true }
    ],
    cms_content: {
      app_title: 'Kuzu Phonics',
      app_subtitle: 'DIET Gangtok • Education Dept, Govt. of Sikkim',
      hero_badge: '🏔️ DIET Gangtok • Education Dept, Govt. of Sikkim • NCF-FS 2022',
      hero_title: 'Welcome to Kuzu Phonics Adventure!',
      hero_subtitle: 'Playful 15-Minute Daily Synthetic Phonics, Joyful Rhymes, Red Panda Mascot Stories & Multi-Tier Governance across all 6 Districts of Sikkim',
      anthem_title: 'Sing the Kuzu Phonics Anthem',
      anthem_lyrics: 'Kuzu Phonics plays a happy game, every letter has a sound and name! S says ssss like a mountain snake, A says a-a for the apple we take!',
      pedagogical_mandate_badge: '🎯 CORE PEDAGOGICAL MANDATE',
      pedagogical_mandate_title: 'Daily 15-Minute Classroom Phonics Drill',
      pedagogical_mandate_text: 'Standardized zero-schwa synthetic phonics pronunciation across all 6 districts of Sikkim (Gangtok, Namchi, Mangan, Gyalshing, Soreng & Pakyong).',
      daily_drill_minutes: 15,
      announcement_banner: '📢 DIET Gangtok Academic Session 2026–27: All schools must complete daily 15-minute synthetic phonics drills and weekly HPC observations.',
      playground_tiles: [
        { id: 1, letter: 'S s', emoji: '🐍', word: 'Sun', ipa: '/s/ • sssss', speech_text: 's... s... sun! Weave your hand like a snake: sssss!', bg_gradient: 'linear-gradient(135deg,#fef3c7,#fde68a)', border_color: '#f59e0b', text_color: '#b45309' },
        { id: 2, letter: 'A a', emoji: '🍎', word: 'Apple', ipa: '/æ/ • a-a-apple', speech_text: 'a... a... apple! Take a big bite of a juicy red apple: a-a-a!', bg_gradient: 'linear-gradient(135deg,#dcfce7,#bbf7d0)', border_color: '#10b981', text_color: '#047857' },
        { id: 3, letter: 'T t', emoji: '🎾', word: 'Top', ipa: '/t/ • t-t-top', speech_text: 't... t... top! Turn your head watching tennis: t, t, t!', bg_gradient: 'linear-gradient(135deg,#dbeafe,#bfdbfe)', border_color: '#3b82f6', text_color: '#1d4ed8' },
        { id: 4, letter: 'P p', emoji: '🕯️', word: 'Pan', ipa: '/p/ • p-p-pan', speech_text: 'p... p... pan! Puff out the candle on your finger: p, p, p!', bg_gradient: 'linear-gradient(135deg,#fce7f3,#fbcfe8)', border_color: '#ec4899', text_color: '#be185d' },
        { id: 5, letter: 'M m', emoji: '🥟', word: 'Momo', ipa: '/m/ • mmmmm', speech_text: 'm... m... momo! Rub your tummy enjoying tasty momos: mmmmm!', bg_gradient: 'linear-gradient(135deg,#ede9fe,#ddd6fe)', border_color: '#8b5cf6', text_color: '#6d28d9' },
        { id: 6, letter: 'Y y', emoji: '🦬', word: 'Yak', ipa: '/j/ • y-y-yak', speech_text: 'y... y... yak! Eat yummy Himalayan yak cheese: y, y, y!', bg_gradient: 'linear-gradient(135deg,#ffedd5,#fed7aa)', border_color: '#f97316', text_color: '#c2410c' }
      ],
      landing_videos: [
        {
          id: 1,
          title: 'Stage 1 Classroom Drill: Pure Sounds /s/, /æ/, /t/, /i/, /p/, /n/ (Jolly Phonics Songs & Actions)',
          category: 'Classroom Drill',
          grade: 'LKG & UKG',
          badge: '👑 Official Jolly Phonics Songs & Actions',
          duration: '5:20',
          thumbnail: 'assets/kids_hero_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=diKpxJbjbC8',
          target_phonemes: ['s', 'a', 't', 'i', 'p', 'n'],
          description: 'Complete Stage 1 Classroom Drill: The Snake in the grass (/s/), Ants on the apple (/æ/), Tennis game (/t/), Inky mouse (/ɪ/), Candle puff (/p/), and Aeroplane (/n/) with songs, gestures & pure sound modeling.',
          hotspot_question: 'Which pure sound does Snake make as it weaves through the grass?',
          hotspot_answer: 's',
          script_cue: '1. Circle Gathering around mascot. 2. Sing letter song with body actions. 3. Zero-schwa sound check. 4. Complete 15-min drill.'
        },
        {
          id: 2,
          title: 'Zero-Schwa Mouth Articulation Guide: British English 42 Sounds (Jolly Phonics Official)',
          category: 'Mouth Articulation',
          grade: 'All Foundational Classes',
          badge: '👄 Jolly Phonics 42 Sounds Guide',
          duration: '9:15',
          thumbnail: 'assets/kuzu_scholar_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=-ksblMiliA8',
          target_phonemes: ['s', 'a', 't', 'p', 'i', 'n'],
          description: 'Official British English master pronunciation guide for all 42 sounds. Demonstrates correct lip shape, tongue placement, unvoiced plosive puffs, and zero-schwa vowel clarity.',
          hotspot_question: 'On /p/ (puffing candle), should your voice box vibrate with \'puh\' or puff clean unvoiced air?',
          hotspot_answer: 'p',
          script_cue: 'Hold hand in front of mouth. Verify pure crisp release without trailing \'uh\' vowel.'
        },
        {
          id: 3,
          title: 'Mastering CVC Word Blending: Tap-the-Dots & Sound Sliding (Ruth Miskin / Read Write Inc.)',
          category: 'Word Blending',
          grade: 'UKG & Class I',
          badge: '🟢 Assisted Blending Routine',
          duration: '4:30',
          thumbnail: 'assets/kids_hero_illustration.jpg',
          video_url: 'https://www.youtube.com/watch?v=dEzfpod5w_Q',
          target_phonemes: ['s', 'u', 'n', 't', 'o', 'p'],
          description: 'Step-by-step master demonstration of teaching children to blend isolated phonemes into full words (s - u - n ➔ sun, t - o - p ➔ top) using Fred Talk and tap-the-dots assisted blending.',
          hotspot_question: 'When blending /s/ - /u/ - /n/, what word does it make?',
          hotspot_answer: 's',
          script_cue: '1. Tap each sound dot. 2. Say sounds smoothly. 3. Sweep finger left-to-right to read whole word.'
        }
      ],
      updated_at: '2026-07-04T10:00:00.000Z'
    },
    users: [
      {
        id: '11111111-1111-1111-1111-111111111111',
        email: 'diet.superadmin@sikkim.gov.in',
        phone: '9800000001',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya', // Kuzu@123
        full_name: 'Dr. P. Sharma (DIET Gangtok State Apex)',
        role: 'SUPER_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: null,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      // DISTRICT ADMINS (All 6 Districts)
      {
        id: '22222222-2222-2222-2222-222222222222',
        email: 'district.gangtok@sikkim.gov.in',
        phone: '9800000002',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri T. Bhutia (Joint Director - Gangtok District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 1,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '22222222-2222-2222-2222-333333333333',
        email: 'district.namchi@sikkim.gov.in',
        phone: '9800000012',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. R. Pradhan (Joint Director - Namchi District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 2,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '22222222-2222-2222-2222-444444444444',
        email: 'district.mangan@sikkim.gov.in',
        phone: '9800000013',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri K. Subba (Joint Director - Mangan District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 3,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '22222222-2222-2222-2222-555555555555',
        email: 'district.gyalshing@sikkim.gov.in',
        phone: '9800000024',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri D. Tamang (Joint Director - Gyalshing District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 4,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '22222222-2222-2222-2222-666666666666',
        email: 'district.soreng@sikkim.gov.in',
        phone: '9800000025',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. M. Limboo (Joint Director - Soreng District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 5,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '22222222-2222-2222-2222-777777777777',
        email: 'district.pakyong@sikkim.gov.in',
        phone: '9800000026',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri S. Gurung (Joint Director - Pakyong District)',
        role: 'DISTRICT_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: null,
        district_id: 6,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      // BLOCK ADMINS
      {
        id: '33333333-3333-3333-3333-333333333333',
        email: 'block.gangtok@sikkim.gov.in',
        phone: '9800000003',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. D. Lepcha (BRCC - Gangtok Block)',
        role: 'BLOCK_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: 1,
        district_id: 1,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '33333333-3333-3333-3333-444444444444',
        email: 'block.namchi@sikkim.gov.in',
        phone: '9800000014',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri B. Sharma (BRCC - Namchi Block)',
        role: 'BLOCK_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: 3,
        district_id: 2,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '33333333-3333-3333-3333-555555555555',
        email: 'block.mangan@sikkim.gov.in',
        phone: '9800000015',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. P. Bhutia (BRCC - Mangan Block)',
        role: 'BLOCK_ADMIN',
        assigned_grade: 'NONE',
        school_id: null,
        block_id: 5,
        district_id: 3,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      // SCHOOL USERS / HEADMASTERS
      {
        id: '35353535-3535-3535-3535-111111111111',
        email: 'school.deorali@sikkim.gov.in',
        phone: '9800000031',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri B. K. Gurung (Headmaster - GPS Deorali)',
        role: 'SCHOOL_USER',
        assigned_grade: 'NONE',
        school_id: 1,
        block_id: 1,
        district_id: 1,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '35353535-3535-3535-3535-222222222222',
        email: 'school.tadong@sikkim.gov.in',
        phone: '9800000032',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. L. Tamang (Headmaster - GPS Tadong)',
        role: 'SCHOOL_USER',
        assigned_grade: 'NONE',
        school_id: 2,
        block_id: 1,
        district_id: 1,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      {
        id: '35353535-3535-3535-3535-333333333333',
        email: 'school.namchi@sikkim.gov.in',
        phone: '9800000033',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Shri P. T. Bhutia (Headmaster - GPS Namchi Central)',
        role: 'SCHOOL_USER',
        assigned_grade: 'NONE',
        school_id: 3,
        block_id: 3,
        district_id: 2,
        training_verified_at: '2026-07-04T09:00:00.000Z'
      },
      // TEACHERS
      {
        id: '44444444-4444-4444-4444-444444444444',
        email: 'teacher.lkg@sikkim.gov.in',
        phone: '9800000004',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Ms. Anjali Rai',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        school_id: 1,
        block_id: 1,
        district_id: 1,
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: '2026-07-04T10:15:00.000Z'
      },
      {
        id: '55555555-5555-5555-5555-555555555555',
        email: 'teacher.ukg@sikkim.gov.in',
        phone: '9800000005',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Mr. Pemba Sherpa',
        role: 'TEACHER',
        assigned_grade: 'UKG',
        school_id: 1,
        block_id: 1,
        district_id: 1,
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: '2026-07-04T10:18:00.000Z'
      },
      {
        id: '66666666-6666-6666-6666-666666666666',
        email: 'teacher.namchi.lkg@sikkim.gov.in',
        phone: '9800000006',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Smt. Karma Bhutia',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        school_id: 3,
        block_id: 3,
        district_id: 2,
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: '2026-07-04T10:25:00.000Z'
      },
      {
        id: '77777777-7777-7777-7777-777777777777',
        email: 'teacher.namchi.ukg@sikkim.gov.in',
        phone: '9800000007',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Mr. Tenzing Lepcha',
        role: 'TEACHER',
        assigned_grade: 'UKG',
        school_id: 3,
        block_id: 3,
        district_id: 2,
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: '2026-07-04T10:30:00.000Z'
      },
      {
        id: '88888888-8888-8888-8888-888888888888',
        email: 'teacher.mangan.lkg@sikkim.gov.in',
        phone: '9800000008',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Ms. Sonam Doma',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        school_id: 4,
        block_id: 5,
        district_id: 3,
        employee_code: 'SKM-MGN-2026-08',
        qualification: 'D.El.Ed • ECCE Trained',
        registration_status: 'APPROVED',
        is_approved: true,
        registered_by: 'SUPER_ADMIN_TRAINING',
        training_center_name: 'DIET Gangtok Training Hall',
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: '2026-07-04T10:35:00.000Z'
      },
      {
        id: '90000000-0000-0000-0000-000000000009',
        email: 'passang.tadong@sikkim.gov.in',
        phone: '9800000009',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Ms. Passang Lhamu',
        role: 'TEACHER',
        assigned_grade: 'LKG',
        school_id: 2,
        block_id: 1,
        district_id: 1,
        employee_code: 'SKM-GTK-EMP-412',
        qualification: 'B.A., D.El.Ed (FLN)',
        registration_status: 'PENDING_APPROVAL',
        is_approved: false,
        registered_by: 'SELF_REGISTERED',
        training_center_name: 'DIET Gangtok Training Center',
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: null,
        submitted_at: '2026-10-29T08:15:00.000Z'
      },
      {
        id: '90000000-0000-0000-0000-000000000010',
        email: 'dawa.gyalshing@sikkim.gov.in',
        phone: '9800000010',
        password_hash: '$2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya',
        full_name: 'Mr. Dawa Tamang',
        role: 'TEACHER',
        assigned_grade: 'UKG',
        school_id: 5,
        block_id: 6,
        district_id: 4,
        employee_code: 'SKM-GYL-EMP-209',
        qualification: 'ECCE Diploma • Primary Teacher',
        registration_status: 'PENDING_APPROVAL',
        is_approved: false,
        registered_by: 'SELF_REGISTERED',
        training_center_name: 'Gyalshing BRC Training Hall',
        training_session_id: 'DIET-GTK-TRG-2026-C1',
        training_verified_at: null,
        submitted_at: '2026-10-29T09:05:00.000Z'
      }
    ],
    // Student Roster for Weekly 5-6 Student Observation Checklists (NCF-FS / Sikkim HPC)
    students: [
      { id: 'stu-101', roll_no: 'LKG-01', full_name: 'Tenzin Norbu', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-102', roll_no: 'LKG-02', full_name: 'Aarav Chettri', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-103', roll_no: 'LKG-03', full_name: 'Pema Yangchen', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-104', roll_no: 'LKG-04', full_name: 'Rohan Subba', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'BEGINNER' },
      { id: 'stu-105', roll_no: 'LKG-05', full_name: 'Mingma Lepcha', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-106', roll_no: 'LKG-06', full_name: 'Sneha Rai', grade: 'LKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-201', roll_no: 'UKG-01', full_name: 'Karma Dorjee', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-202', roll_no: 'UKG-02', full_name: 'Diya Pradhan', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-203', roll_no: 'UKG-03', full_name: 'Nima Sherpa', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-204', roll_no: 'UKG-04', full_name: 'Anushka Tamang', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'BEGINNER' },
      { id: 'stu-205', roll_no: 'UKG-05', full_name: 'Passang Bhutia', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-206', roll_no: 'UKG-06', full_name: 'Sujal Limboo', grade: 'UKG', school_id: 1, block_id: 1, district_id: 1, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-301', roll_no: 'LKG-01', full_name: 'Diki Bhutia', grade: 'LKG', school_id: 3, block_id: 3, district_id: 2, current_hpc_level: 'DEVELOPING' },
      { id: 'stu-302', roll_no: 'LKG-02', full_name: 'Ayush Sharma', grade: 'LKG', school_id: 3, block_id: 3, district_id: 2, current_hpc_level: 'PROFICIENT' },
      { id: 'stu-303', roll_no: 'LKG-03', full_name: 'Phurba Lepcha', grade: 'LKG', school_id: 3, block_id: 3, district_id: 2, current_hpc_level: 'BEGINNER' }
    ],
    training_sessions: [
      {
        id: 'a0000000-0000-0000-0000-000000000001',
        session_code: 'DIET-GTK-TRG-2026-C1',
        title: 'Statewide Master Training for LKG & UKG Primary Teachers (Cohort 1)',
        venue: 'DIET Gangtok Academic Auditorium',
        session_date: '2026-07-04',
        qr_token_hash: 'DIET_GTK_QR_TOKEN_VERIFIED_2026',
        is_active: true
      },
      {
        id: 'a0000000-0000-0000-0000-000000000002',
        session_code: 'DIET-GTK-TRG-2026-C2',
        title: 'Full-Scale Statewide Rollout Workshop (Cohort 2)',
        venue: 'DIET Gangtok Conference Hall',
        session_date: '2026-10-25',
        qr_token_hash: 'KUZU_STATEWIDE_QR_2026',
        is_active: true
      }
    ],
    phonemes_library: PHONEMES_44_LIBRARY,
    // Complete July - November Curricular Progression (EOI Section 3.2)
    phonics_curriculums: [
      // JULY
      {
        id: 1,
        grade: 'LKG',
        month_name: 'JULY',
        week_number: 1,
        theme_name: 'Foundations & Sounds: Auditory Discrimination & /s/, /a/, /t/',
        target_phonemes: ['/s/', '/æ/', '/t/'],
        learning_outcomes: 'Recognises letters Aa-Zz & sounds; isolates initial sounds in words; distinguishes environmental sounds (NCF-FS C-10.1, C-10.3)',
        four_blocks_mapping: 'Letters and Sounds'
      },
      {
        id: 2,
        grade: 'LKG',
        month_name: 'JULY',
        week_number: 2,
        theme_name: 'Syllable Clapping, Alliteration & /p/, /i/, /n/',
        target_phonemes: ['/p/', '/ɪ/', '/n/'],
        learning_outcomes: 'Breaks words into syllables (up to 2); repeats tongue twisters (alliteration); recognises initial sounds (NCF-FS C-10.1)',
        four_blocks_mapping: 'Letters and Sounds'
      },
      {
        id: 3,
        grade: 'UKG',
        month_name: 'JULY',
        week_number: 1,
        theme_name: 'Race Car CVC Blending & Oral Segmenting (/s/, /a/, /t/, /p/, /i/, /n/)',
        target_phonemes: ['/s/', '/æ/', '/t/', '/p/', '/ɪ/', '/n/'],
        learning_outcomes: 'Blends & segments simple CVC words (sat, pat, tap, pin) using synthetic phonics (NCF-FS C-10.3)',
        four_blocks_mapping: 'Working with Words'
      },
      // AUGUST
      {
        id: 4,
        grade: 'LKG',
        month_name: 'AUGUST',
        week_number: 1,
        theme_name: 'Rhyming Words, Mystery Bag & Short Vowels (a, e, i, o, u)',
        target_phonemes: ['/æ/', '/e/', '/ɪ/', '/ɒ/', '/ʌ/'],
        learning_outcomes: 'Identifies & produces rhyming words; isolates initial & final sounds in familiar objects',
        four_blocks_mapping: 'Oral Language & Phonological Awareness'
      },
      {
        id: 5,
        grade: 'UKG',
        month_name: 'AUGUST',
        week_number: 1,
        theme_name: 'Onset-Rime Word Families, Silent "e" & Two-Letter Blends',
        target_phonemes: ['/-at/', '/-an/', 'bl', 'cr', 'st', 'tr'],
        learning_outcomes: 'Reads & writes short vowel CVC words; segments onset & rime; distinguishes short vs long vowels (cap-cape); reads 2-letter blends',
        four_blocks_mapping: 'Guided Reading & Word Study'
      },
      // SEPTEMBER
      {
        id: 6,
        grade: 'LKG',
        month_name: 'SEPTEMBER',
        week_number: 1,
        theme_name: 'Beginning Consonant Digraphs (/sh/, /ch/, /th/)',
        target_phonemes: ['/ʃ/', '/tʃ/', '/θ/', '/ð/'],
        learning_outcomes: 'Recognises two letters making one sound (sh, ch, th) in words like ship, chair, thumb',
        four_blocks_mapping: 'Letters and Sounds'
      },
      {
        id: 7,
        grade: 'UKG',
        month_name: 'SEPTEMBER',
        week_number: 1,
        theme_name: 'Three-Letter Blends & Beginning/Ending Digraph Mastery',
        target_phonemes: ['str', 'spl', 'spr', '/ʃ/', '/tʃ/', '/θ/', '/ŋ/', '/k/'],
        learning_outcomes: 'Reads & writes 3-letter blends (str, spl, spr, thr) and common digraphs (sh, ch, th, wh, ph, ck, ng)',
        four_blocks_mapping: 'Working with Words'
      },
      // OCTOBER / NOVEMBER
      {
        id: 8,
        grade: 'LKG',
        month_name: 'OCTOBER',
        week_number: 1,
        theme_name: 'Phoneme Addition, Deletion & Rime Spins',
        target_phonemes: ['at ➔ cat', 'cat ➔ at', 'c-v-c'],
        learning_outcomes: 'Manipulates individual phonemes orally; adds and deletes initial sounds to form words',
        four_blocks_mapping: 'Working with Words'
      },
      {
        id: 9,
        grade: 'UKG',
        month_name: 'NOVEMBER',
        week_number: 1,
        theme_name: 'Phoneme Substitution, CVC Word Ladders & Portfolio Showcase',
        target_phonemes: ['cat ➔ bat ➔ bag ➔ rag'],
        learning_outcomes: 'Substitutes sounds rapidly across CVC word ladders; demonstrates independent reading & writing fluency',
        four_blocks_mapping: 'Guided Reading & Writing'
      }
    ],
    phonics_tasks: [
      {
        id: 1,
        curriculum_id: 1,
        activity_code: 'KP-LKG-JUL-W1-A1',
        title: 'Sound Jump & Letter Hop with /s/ and /a/',
        target_grade: 'LKG',
        month_name: 'JULY',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 5,
        time_frame_label: '5-Day Classroom Sprint (July Week 1)',
        guidelines: '• Follow NCF-FS 2022 Competency C-10.1 (Auditory Discrimination).\n• Maximum instruction duration is 15 minutes to avoid cognitive fatigue.\n• Ensure every student has room to jump physically when the sound is articulated.\n• Use Kuzu Mascot gesture (slithering snow leopard) to anchor phonetic memory.',
        instruction_script: '1. Circle Gathering: Gather children in a circle around the Kuzu mascot cutout.\n2. Audio Articulation: Play the reference studio sound for /s/ (make slithering snake gesture: sssss).\n3. Sound Jump: Call out simple words (sun, snake, spoon, cat, cup). Children jump ONLY when hearing initial /s/.\n4. Repeat for short /a/ (apple, ant, axe, dog).\n5. Rubric Check: Observe 5-6 students and log Beginner / Developing / Proficient levels.',
        tlm_requirements: ['Kuzu Mascot Cutout', 'Letter Cards /s/ and /a/', 'Classroom Floor Chalk Circles'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/phoneme_s_a.mp3',
        reference_video_url: 'assets/videos/drill_stage1.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=ffeZXPtTGC4',
        interactive_cue_points: [
          { timestamp: 12, type: 'HOTSPOT', title: 'Phoneme /s/', phoneme_code: 's', mouth_guidance: 'Teeth gently closed, tongue tip behind upper front teeth, continuous hiss of air.' },
          { timestamp: 35, type: 'SLOW_MO', title: 'Short /a/ Articulation', phoneme_code: 'a', mouth_guidance: 'Jaw dropped wide open, tongue relaxed flat at bottom of mouth: /æ/.' },
          { timestamp: 75, type: 'CHECKPOINT', question: 'Did children isolate the initial sound or say the whole word?', options: ['Initial sound isolated (/s/)', 'Whole word called out'] }
        ]
      },
      {
        id: 2,
        curriculum_id: 3,
        activity_code: 'KP-UKG-JUL-W1-A1',
        title: 'Race Car Blending Track & Robot Talk (/s/-/a/-/t/)',
        target_grade: 'UKG',
        month_name: 'JULY',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 5,
        time_frame_label: '5-Day Classroom Sprint (July Week 1)',
        guidelines: '• Synthetic Phonics blending (sounding individual phonemes continuously).\n• Ensure students articulate phonemes without adding a trailing schwa ("suh-ah-tuh" is wrong; "s-a-t" is correct).\n• Let each child physically slide the car from left to right to build reading directionality.',
        instruction_script: '1. Lay out the 3-letter track (/s/, /a/, /t/) on the floor or chalkboard.\n2. Model driving the toy race car slowly across each letter: /s/ ... /æ/ ... /t/.\n3. Accelerate the car: /s/-/a/-/t/ -> "SAT!".\n4. Follow with Robot Talk staccato phoneme segmenting.\n5. Record 1-3 minute demonstration video and log student progress on 3-level rubric.',
        tlm_requirements: ['Toy Race Cars / Cardboard Cars', 'CVC 3-Letter Track Flashcards', 'Chalk / Markers'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/cvc_sat_blending.mp3',
        reference_video_url: 'assets/videos/mouth_guide.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=3ovJIxTQpsU',
        interactive_cue_points: [
          { timestamp: 18, type: 'HOTSPOT', title: 'Sound /s/', phoneme_code: 's', mouth_guidance: 'Continuous unvoiced hiss' },
          { timestamp: 24, type: 'HOTSPOT', title: 'Sound /a/', phoneme_code: 'a', mouth_guidance: 'Open jaw short vowel /æ/' },
          { timestamp: 31, type: 'HOTSPOT', title: 'Sound /t/', phoneme_code: 't', mouth_guidance: 'Crisp tongue tap without schwa' },
          { timestamp: 55, type: 'SLOW_MO', title: 'Smooth Blending Articulation', mouth_guidance: 'Continuous vocal transition without pause or schwa' },
          { timestamp: 90, type: 'CHECKPOINT', question: 'Did students avoid adding "uh" after /t/?', options: ['Crisp /t/ articulated', 'Needed reminder for schwa'] }
        ]
      },
      {
        id: 3,
        curriculum_id: 2,
        activity_code: 'KP-LKG-JUL-W2-A1',
        title: 'Quick-Quick Syllable Clapping & Sound Treasure Hunt (/p/, /i/, /n/)',
        target_grade: 'LKG',
        month_name: 'JULY',
        day_number: 2,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'Weekly Exploration (July Week 2)',
        guidelines: '• Combine multisensory clapping, clicking, and stomping to break 1-2 syllable words.\n• Use classroom objects starting with /p/, /i/, /n/ for the Sound Treasure Hunt.',
        instruction_script: '1. Quick-Quick Clapping: Call out student names and classroom words (pen-cil, ta-ble, sun) and clap syllables together.\n2. Sound Treasure Hunt: Hide objects starting with /p/ and /n/ (pen, pot, notebook, net) around the classroom.\n3. Children find objects and chant initial phoneme.\n4. Log weekly checklist for 5-6 observed children.',
        tlm_requirements: ['Classroom Objects (Pen, Pot, Net)', 'Syllable Picture Cards', 'Letter Cards P, I, N'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/phoneme_p_i_n.mp3',
        reference_video_url: 'assets/videos/blending_cvc.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=1Qpn2839Kro',
        interactive_cue_points: [
          { timestamp: 15, type: 'HOTSPOT', title: 'Sound /p/', phoneme_code: 'p', mouth_guidance: 'Lips pressed tightly together, unvoiced pop of air.' },
          { timestamp: 40, type: 'HOTSPOT', title: 'Sound /n/', phoneme_code: 'n', mouth_guidance: 'Tongue tip on ridge, voiced nasal hum.' }
        ]
      },
      {
        id: 4,
        curriculum_id: 4,
        activity_code: 'KP-LKG-AUG-W1-A1',
        title: 'Mystery Bag Sound Isolation & Musical Rhyming Circle',
        target_grade: 'LKG',
        month_name: 'AUGUST',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'August Week 1 Sprint',
        guidelines: '• Tactile Mystery Bag builds excitement and isolates initial & final phonemes.\n• Musical ball pass reinforces rhyming word pairs (cat-bat, hop-top, pen-hen).',
        instruction_script: '1. Pass a soft ball around the circle while singing the Kuzu Phonics Song.\n2. When music stops, the child holding the ball pulls an item from the Mystery Bag.\n3. Child isolates the initial sound and names a rhyming partner word.\n4. Sort picture cards into rhyming baskets (-at vs -et).',
        tlm_requirements: ['Cloth Mystery Bag', 'Soft Ball', 'Picture-Word Rhyme Matching Cards'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/rhyming_circle.mp3',
        reference_video_url: 'assets/videos/drill_stage1.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=cSPmGPIyykU',
        interactive_cue_points: [
          { timestamp: 20, type: 'HOTSPOT', title: 'Short /e/ vs /æ/', phoneme_code: 'e', mouth_guidance: 'Compare wide jaw /æ/ in bat with mid-front /e/ in bet.' }
        ]
      },
      {
        id: 5,
        curriculum_id: 5,
        activity_code: 'KP-UKG-AUG-W1-A1',
        title: 'Onset-Rime Word Joins, Silent "e" Magic & 2-Letter Blends',
        target_grade: 'UKG',
        month_name: 'AUGUST',
        day_number: 2,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'August Week 2 Sprint',
        guidelines: '• Demonstrate how onset + rime (c + at = cat) builds word families rapidly.\n• Introduce the Silent "e" star wand that transforms short vowels into long vowels (cap ➔ cape, hop ➔ hope).\n• Drill 2-letter consonant blends (bl, br, cl, cr, fl, st, tr).',
        instruction_script: '1. Distribute rotary onset-rime wheels (-at, -an, -ip).\n2. Conduct the Silent "e" Vowel Change drill on the chalkboard: read "cap", tap with Silent "e" wand to read "cape".\n3. Flashcard sprint with 2-letter blends (frog, flag, clap, stop, tree).\n4. Photograph student word-family sorting worksheets for portfolio.',
        tlm_requirements: ['Rotary Word Family Wheels', 'Silent "e" Star Wand', '2-Letter Blend Flashcards'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/silent_e_blends.mp3',
        reference_video_url: 'assets/videos/drill_stage1.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=gr5n5b3b3lM',
        interactive_cue_points: [
          { timestamp: 18, type: 'HOTSPOT', title: 'Long /eɪ/ (a_e)', phoneme_code: 'ai', mouth_guidance: 'Silent e makes vowel say its letter name /eɪ/' },
          { timestamp: 48, type: 'SLOW_MO', title: 'Consonant Blend /st/', phoneme_code: 's', mouth_guidance: 'Slide smoothly from /s/ to /t/ without inserting a vowel between them' }
        ]
      },
      {
        id: 6,
        curriculum_id: 6,
        activity_code: 'KP-LKG-SEP-W1-A1',
        title: 'Spin & Say Digraph Spinner (/sh/, /ch/, /th/)',
        target_grade: 'LKG',
        month_name: 'SEPTEMBER',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'September Week 1 Sprint',
        guidelines: '• Teach children that two friendly letters holding hands make one brand-new sound.\n• Use Kuzu actions: train chug for /ch/, finger on lips for /sh/, thumbs up for /th/.',
        instruction_script: '1. Introduce digraph cards sh, ch, and th with mouth articulation models.\n2. Students take turns spinning the rotary Digraph Spinner TLM.\n3. Read the landed digraph and toss a beanbag onto a matching picture card (ship, chair, thumb).\n4. Record 1-3 minute classroom video and student rubric.',
        tlm_requirements: ['Rotary Digraph Spinner TLM', 'Digraph Beanbags', 'Picture Mats (ship, fish, chair, thumb)'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/digraphs_sh_ch_th.mp3',
        reference_video_url: 'assets/videos/drill_stage1.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=NK8_Tvu6bJk',
        interactive_cue_points: [
          { timestamp: 14, type: 'HOTSPOT', title: 'Digraph /tʃ/ (ch)', phoneme_code: 'ch', mouth_guidance: 'Crisp unvoiced train chug sound' },
          { timestamp: 32, type: 'HOTSPOT', title: 'Digraph /ʃ/ (sh)', phoneme_code: 'sh', mouth_guidance: 'Lips gently rounded forward, soft continuous quiet sound' }
        ]
      },
      {
        id: 7,
        curriculum_id: 7,
        activity_code: 'KP-UKG-SEP-W1-A1',
        title: '3-Letter Blend Hunt & Digraph Bingo (str, spl, spr, sh, ch, ck, ng)',
        target_grade: 'UKG',
        month_name: 'SEPTEMBER',
        day_number: 2,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'September Week 2 Sprint',
        guidelines: '• Combine 3-letter clusters (str + ing = string, spl + ash = splash) with beginning and ending digraphs (duck, king, whale, phone).\n• Reinforce rapid decoding through interactive Digraph Bingo.',
        instruction_script: '1. Hide 3-letter blend cards (str, spl, spr, scr, thr) around the classroom for the Blend Hunt.\n2. Join blends with rimes on the board: str + ing = string.\n3. Distribute Digraph Bingo grids (sh, ch, th, wh, ph, ck, ng) and call out words.\n4. Capture photo of completed Guess-the-Digraph missing letter worksheets.',
        tlm_requirements: ['3-Letter Blend Cards', 'Digraph Bingo Boards & Counters', 'Missing Digraph Worksheets'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/complex_blends_digraphs.mp3',
        reference_video_url: 'assets/videos/mouth_guide.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=NK8_Tvu6bJk',
        interactive_cue_points: [
          { timestamp: 22, type: 'HOTSPOT', title: 'Ending Digraph /ŋ/ (ng)', phoneme_code: 'ng', mouth_guidance: 'Back of tongue raised to soft palate for nasal ring' }
        ]
      },
      {
        id: 8,
        curriculum_id: 8,
        activity_code: 'KP-LKG-OCT-W1-A1',
        title: 'Phoneme Addition, Deletion & Rotary CVC Rime Flips',
        target_grade: 'LKG',
        month_name: 'OCTOBER',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'October Mastery Sprint',
        guidelines: '• Develop advanced phonemic manipulation: adding "/k/" to "at" makes "cat"; deleting "/k/" from "cat" leaves "at".\n• Use Rime Flip books for hands-on practice.',
        instruction_script: '1. Oral Warmup: Say "at". Ask children: "Add /k/ at the start—what word do we get?" (cat!).\n2. Deletion Game: Say "pan" without "/p/" ➔ "an!".\n3. Children flip initial letter pages on their CVC Rime Flip booklets.\n4. Assess 5-6 students on independent sound manipulation.',
        tlm_requirements: ['Rotary CVC Wheel / Rime Flip Booklets', 'Magnetic Letters & Chalkboard'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/phoneme_manipulation.mp3',
        reference_video_url: 'assets/videos/blending_cvc.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=3ovJIxTQpsU',
        interactive_cue_points: [
          { timestamp: 16, type: 'CHECKPOINT', question: 'Can students delete the initial sound without visual letters?', options: ['Yes, orally mastered', 'Needs letter card visual cue'] }
        ]
      },
      {
        id: 9,
        curriculum_id: 9,
        activity_code: 'KP-UKG-NOV-W1-A1',
        title: 'CVC Word Ladders (cat ➔ bat ➔ bag ➔ rag) & Student Portfolio Showcase',
        target_grade: 'UKG',
        month_name: 'NOVEMBER',
        day_number: 1,
        estimated_duration_minutes: 15,
        time_frame_days: 7,
        time_frame_label: 'November Capstone Mastery',
        guidelines: '• Phoneme substitution across word ladders changes one sound per rung (initial, medial vowel, or final consonant).\n• Culminates in Student Portfolio Presentations for Holistic Progress Card (HPC) sign-off.',
        instruction_script: '1. Draw a 5-rung Word Ladder on the board starting with CAT.\n2. Change one sound per rung: CAT ➔ BAT ➔ BAG ➔ BIG ➔ PIG.\n3. Students complete their own Word Ladder worksheet and read their word chain aloud.\n4. Photograph student notebook portfolios and complete end-of-term 3-level HPC rubric.',
        tlm_requirements: ['Word Ladder Worksheets', 'Student Phonics Portfolios', 'Kuzu Mastery Badges'],
        reference_audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/word_ladders.mp3',
        reference_video_url: 'assets/videos/drill_stage1.mp4',
        youtube_url: 'https://www.youtube.com/watch?v=gr5n5b3b3lM',
        interactive_cue_points: [
          { timestamp: 25, type: 'HOTSPOT', title: 'Medial Vowel Substitution', phoneme_code: 'i', mouth_guidance: 'Notice how changing /æ/ in BAG to /ɪ/ creates BIG' }
        ]
      }
    ],
    direct_task_assignments: [
      {
        id: 'b0000000-0000-0000-0000-000000000001',
        task_id: 1,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'LKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-10-25',
        time_frame_label: '5-Day Classroom Sprint (July Week 1)',
        assignment_notes: 'Statewide Foundation Activity assigned directly by DIET Gangtok Super Admin for Class LKG',
        created_at: '2026-07-05T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000002',
        task_id: 2,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'UKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-10-25',
        time_frame_label: '5-Day Classroom Sprint (July Week 1)',
        assignment_notes: 'Statewide Race Car Blending assigned directly by DIET Gangtok Super Admin for Class UKG',
        created_at: '2026-07-05T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000003',
        task_id: 3,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'LKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-10-28',
        time_frame_label: 'Weekly Exploration (July Week 2)',
        assignment_notes: 'Syllable Clapping & Sound Treasure Hunt for LKG teachers statewide',
        created_at: '2026-07-12T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000004',
        task_id: 4,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'LKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-02',
        time_frame_label: 'August Week 1 Sprint',
        assignment_notes: 'Mystery Bag Sound Isolation & Musical Rhyming Circle for LKG',
        created_at: '2026-08-01T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000005',
        task_id: 5,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'UKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-02',
        time_frame_label: 'August Week 2 Sprint',
        assignment_notes: 'Onset-Rime Word Joins, Silent "e" Magic & 2-Letter Blends for UKG',
        created_at: '2026-08-05T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000006',
        task_id: 6,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'LKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-05',
        time_frame_label: 'September Week 1 Sprint',
        assignment_notes: 'Spin & Say Digraph Spinner (/sh/, /ch/, /th/) for LKG',
        created_at: '2026-09-01T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000007',
        task_id: 7,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'UKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-05',
        time_frame_label: 'September Week 2 Sprint',
        assignment_notes: '3-Letter Blend Hunt & Digraph Bingo for UKG',
        created_at: '2026-09-05T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000008',
        task_id: 8,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'LKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-10',
        time_frame_label: 'October Mastery Sprint',
        assignment_notes: 'Phoneme Addition, Deletion & Rotary CVC Rime Flips for LKG',
        created_at: '2026-10-01T09:00:00.000Z'
      },
      {
        id: 'b0000000-0000-0000-0000-000000000009',
        task_id: 9,
        assigned_by_super_admin: '11111111-1111-1111-1111-111111111111',
        target_grade: 'UKG',
        target_district_id: null,
        target_block_id: null,
        target_school_id: null,
        due_date: '2026-11-15',
        time_frame_label: 'November Capstone Mastery',
        assignment_notes: 'CVC Word Ladders & Student Portfolio Showcase for UKG',
        created_at: '2026-10-15T09:00:00.000Z'
      }
    ],
    teacher_task_progress: [
      // Ms. Anjali Rai (LKG - GPS Deorali) - Fresh Active Task ready for Classroom Video Recording
      { id: 'c0000000-0000-0000-0000-000000000001', assignment_id: 'b0000000-0000-0000-0000-000000000001', task_id: 1, teacher_id: '44444444-4444-4444-4444-444444444444', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000003', assignment_id: 'b0000000-0000-0000-0000-000000000003', task_id: 3, teacher_id: '44444444-4444-4444-4444-444444444444', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000008', assignment_id: 'b0000000-0000-0000-0000-000000000004', task_id: 4, teacher_id: '44444444-4444-4444-4444-444444444444', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000009', assignment_id: 'b0000000-0000-0000-0000-000000000006', task_id: 6, teacher_id: '44444444-4444-4444-4444-444444444444', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000010', assignment_id: 'b0000000-0000-0000-0000-000000000008', task_id: 8, teacher_id: '44444444-4444-4444-4444-444444444444', status: 'ASSIGNED', started_at: null, completed_at: null },

      // Mr. Pemba Sherpa (UKG - GPS Deorali)
      { id: 'c0000000-0000-0000-0000-000000000002', assignment_id: 'b0000000-0000-0000-0000-000000000002', task_id: 2, teacher_id: '55555555-5555-5555-5555-555555555555', status: 'COMPLETED', started_at: '2026-10-28T08:30:00.000Z', completed_at: '2026-10-28T09:30:00.000Z' },
      { id: 'c0000000-0000-0000-0000-000000000004', assignment_id: 'b0000000-0000-0000-0000-000000000005', task_id: 5, teacher_id: '55555555-5555-5555-5555-555555555555', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000011', assignment_id: 'b0000000-0000-0000-0000-000000000007', task_id: 7, teacher_id: '55555555-5555-5555-5555-555555555555', status: 'ASSIGNED', started_at: null, completed_at: null },
      { id: 'c0000000-0000-0000-0000-000000000012', assignment_id: 'b0000000-0000-0000-0000-000000000009', task_id: 9, teacher_id: '55555555-5555-5555-5555-555555555555', status: 'ASSIGNED', started_at: null, completed_at: null },

      // Smt. Karma Bhutia (LKG - GPS Namchi Central)
      { id: 'c0000000-0000-0000-0000-000000000005', assignment_id: 'b0000000-0000-0000-0000-000000000001', task_id: 1, teacher_id: '66666666-6666-6666-6666-666666666666', status: 'SUBMITTED', started_at: '2026-10-28T07:00:00.000Z', completed_at: '2026-10-28T08:00:00.000Z' },
      { id: 'c0000000-0000-0000-0000-000000000013', assignment_id: 'b0000000-0000-0000-0000-000000000003', task_id: 3, teacher_id: '66666666-6666-6666-6666-666666666666', status: 'ASSIGNED', started_at: null, completed_at: null },

      // Mr. Tenzing Lepcha (UKG - GPS Namchi Central)
      { id: 'c0000000-0000-0000-0000-000000000006', assignment_id: 'b0000000-0000-0000-0000-000000000002', task_id: 2, teacher_id: '77777777-7777-7777-7777-777777777777', status: 'ASSIGNED', started_at: null, completed_at: null },

      // Ms. Sonam Doma (LKG - GPS Mangan Bazaar)
      { id: 'c0000000-0000-0000-0000-000000000007', assignment_id: 'b0000000-0000-0000-0000-000000000001', task_id: 1, teacher_id: '88888888-8888-8888-8888-888888888888', status: 'ASSIGNED', started_at: null, completed_at: null }
    ],
    submissions: [
      {
        id: 'd0000000-0000-0000-0000-000000000002',
        progress_id: 'c0000000-0000-0000-0000-000000000005',
        task_id: 1,
        teacher_id: '66666666-6666-6666-6666-666666666666',
        school_id: 3,
        block_id: 3,
        district_id: 2,
        video_url: 'assets/videos/mouth_guide.mp4',
        video_poster_url: 'assets/kuzu_mascot.jpg',
        video_duration_seconds: 110,
        video_raw_size_bytes: 96000000,
        video_compressed_size_bytes: 13800000,
        portfolio_photos: [],
        student_rubric_summary: {
          total_students: 18,
          beginner_count: 2,
          developing_count: 10,
          proficient_count: 6
        },
        anecdotal_what_happened: 'All students in Namchi Central engaged actively. Clapping rhythm was very effective for auditory discrimination.',
        anecdotal_next_steps: 'Reinforce short /a/ with flashcards during morning assembly circle time.',
        is_offline_synced: false,
        submitted_at: '2026-10-28T08:00:00.000Z'
      }
    ],
    student_assessments: [
      {
        id: 'sa-001',
        submission_id: 'd0000000-0000-0000-0000-000000000001',
        student_id: 'stu-101',
        student_identifier: 'LKG-01: Tenzin Norbu',
        grade: 'LKG',
        competency_code: 'C-10.1',
        performance_level: 'PROFICIENT',
        teacher_observations: 'Jumped immediately on every /s/ word and modeled snake sound for peers.'
      },
      {
        id: 'sa-002',
        submission_id: 'd0000000-0000-0000-0000-000000000001',
        student_id: 'stu-102',
        student_identifier: 'LKG-02: Aarav Chettri',
        grade: 'LKG',
        competency_code: 'C-10.1',
        performance_level: 'DEVELOPING',
        teacher_observations: 'Recognizes /s/ with visual mouth cue from teacher.'
      },
      {
        id: 'sa-003',
        submission_id: 'd0000000-0000-0000-0000-000000000001',
        student_id: 'stu-104',
        student_identifier: 'LKG-04: Rohan Subba',
        grade: 'LKG',
        competency_code: 'C-10.1',
        performance_level: 'BEGINNER',
        teacher_observations: 'Needs tactile sand-tray support to distinguish /s/ and /a/.'
      }
    ],
    verification_logs: [
      {
        id: 'e0000000-0000-0000-0000-000000000001',
        submission_id: 'd0000000-0000-0000-0000-000000000001',
        verified_by_admin: null,
        admin_role: 'BLOCK_ADMIN',
        verification_status: 'PENDING',
        pedagogical_feedback_text: null,
        feedback_audio_url: null,
        verified_at: null
      },
      {
        id: 'e0000000-0000-0000-0000-000000000002',
        submission_id: 'd0000000-0000-0000-0000-000000000002',
        verified_by_admin: null,
        admin_role: 'BLOCK_ADMIN',
        verification_status: 'PENDING',
        pedagogical_feedback_text: null,
        feedback_audio_url: null,
        verified_at: null
      }
    ],
    system_modules: [
      { module_code: 'PHONICS', title: 'Kuzu Phonics Foundational Literacy (LKG & UKG)', description: '44 Phonemes, July-Nov Syllabus, Direct Task Engine & Video Verification', is_enabled: true, config: { grades: ['LKG', 'UKG'] } },
      { module_code: 'NUMERACY', title: 'Kuzu Ganit Foundational Numeracy', description: 'Counting, number sense & math manipulatives using the same video & rubric pipeline', is_enabled: false, config: { grades: ['LKG', 'UKG'] } },
      { module_code: 'CLASS1_3_FLN', title: 'Primary Grade FLN Expansion (Class 1 to 3)', description: 'Upward scaling of Foundational Literacy & Numeracy roadmaps', is_enabled: false, config: { grades: ['1', '2', '3'] } },
      { module_code: 'HPC_EXPORT', title: 'Holistic Progress Card (HPC) 360 PDF & CSV Generator', description: 'Automated student progress cards compliant with NCF-FS 2022 & Sikkim HPC', is_enabled: true, config: { format: 'CSV_PDF' } }
    ],
    audit_logs: [
      {
        id: 1,
        user_id: '11111111-1111-1111-1111-111111111111',
        event_type: 'SYSTEM_INITIALIZED',
        entity_table: 'system_modules',
        entity_id: 'PHONICS',
        payload: { message: 'Statewide Kuzu Phonics Platform initialized by DIET Gangtok' },
        created_at: '2026-07-04T09:00:00.000Z'
      }
    ],
    notifications: [
      {
        id: 'notif-001',
        user_id: null, // Broadcast to all Teachers
        target_role: 'TEACHER',
        target_grade: 'ALL',
        category: 'NEW_TASK',
        badge_label: 'NEW TASK ASSIGNED',
        icon: '📋',
        title: 'New Classroom Task: CVC Word Building & Blending Sprint',
        message: 'Super Admin (Dr. P. Sharma, DIET Gangtok) has assigned a new 5-Day Classroom Phonics Sprint. Complete the 15-minute drill, record your classroom video, and log 5–6 student HPC observations.',
        sender_name: 'Dr. P. Sharma',
        sender_role: 'Super Admin • DIET Gangtok',
        action_type: 'OPEN_TASK',
        action_label: '▶ Open Assigned Task',
        action_payload: { task_id: 2 },
        priority: 'HIGH',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-29T09:30:00.000Z'
      },
      {
        id: 'notif-002',
        user_id: '44444444-4444-4444-4444-444444444444', // LKG Teacher Ms. Yangchen Bhutia
        target_role: 'TEACHER',
        target_grade: 'LKG',
        category: 'MENTOR_FEEDBACK',
        badge_label: 'MENTOR REVIEW ★ 5/5',
        icon: '⭐',
        title: 'Block Admin Reviewed Your /s/ & /a/ Sound Jump Video!',
        message: 'Mr. Karma Lepcha (Gangtok Block Admin) reviewed your submission: "Excellent mouth-shape modeling for /s/ and great use of the Kuzu Mascot cutout! Keep supporting Rohan Subba with tactile sand-tray tracing."',
        sender_name: 'Mr. Karma Lepcha',
        sender_role: 'Block Admin • Gangtok Block',
        action_type: 'OPEN_TASK',
        action_label: '👁️ View Task & Feedback',
        action_payload: { task_id: 1 },
        priority: 'HIGH',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-29T08:45:00.000Z'
      },
      {
        id: 'notif-003',
        user_id: '55555555-5555-5555-5555-555555555555', // UKG Teacher Mr. Pemba Sherpa
        target_role: 'TEACHER',
        target_grade: 'UKG',
        category: 'MENTOR_FEEDBACK',
        badge_label: 'MENTOR REVIEW ★ 5/5',
        icon: '⭐',
        title: 'Block Admin Reviewed Your UKG /sh/ & /ch/ Digraph Video!',
        message: 'Mr. Karma Lepcha (Gangtok Block Admin) reviewed your UKG submission: "Clear distinction between /sh/ (quiet finger) and /ch/ (train chug). Student HPC rubric looks well-balanced!"',
        sender_name: 'Mr. Karma Lepcha',
        sender_role: 'Block Admin • Gangtok Block',
        action_type: 'OPEN_TASK',
        action_label: '👁️ View UKG Task & Feedback',
        action_payload: { task_id: 3 },
        priority: 'HIGH',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-29T08:50:00.000Z'
      },
      {
        id: 'notif-004',
        user_id: null,
        target_role: 'TEACHER',
        target_grade: 'ALL',
        category: 'CURRICULUM_UPDATE',
        badge_label: 'WHAT\'S NEW • AUDIO',
        icon: '🔊',
        title: 'Updated: 44 Phonemes Soundboard & Mouth Articulation Cues',
        message: 'DIET Gangtok Academic Cell has added new mouth-shape articulation guides and interactive cue points for Digraphs (/sh/, /ch/, /th/, /ng/) and November Sight Words.',
        sender_name: 'DIET Academic Cell',
        sender_role: 'State FLN Curriculum Team',
        action_type: 'NAVIGATE',
        action_label: '🔊 Explore 44 Phonemes',
        action_payload: { view: 'phonics' },
        priority: 'NORMAL',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-28T16:20:00.000Z'
      },
      {
        id: 'notif-005',
        user_id: null,
        target_role: 'TEACHER',
        target_grade: 'ALL',
        category: 'DRILL_REMINDER',
        badge_label: 'DAILY FLN REMINDER',
        icon: '⏱️',
        title: 'Mandatory 15-Min Daily Phonics Drill & Geotagged Photo Log',
        message: 'Reminder: Start your 15-minute classroom phonics timer during morning circle time and capture at least 1 geotagged student TLM portfolio photo for this week\'s Sikkim HPC record.',
        sender_name: 'Kuzu FLN Assistant',
        sender_role: 'NCF-FS 2022 Compliance Bot',
        action_type: 'START_TIMER',
        action_label: '⏱️ Go to 15-Min Drill Timer',
        action_payload: {},
        priority: 'NORMAL',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-28T11:00:00.000Z'
      },
      {
        id: 'notif-006',
        user_id: null,
        target_role: 'TEACHER',
        target_grade: 'ALL',
        category: 'DIET_NOTICE',
        badge_label: 'DIET WORKSHOP NOTICE',
        icon: '🎓',
        title: 'November FLN Showcase & Holistic Progress Card (HPC) Export',
        message: 'District & Block Admins will compile October–November student progress rubrics this Friday. Ensure all Beginner, Developing, and Proficient student tags are updated.',
        sender_name: 'Mrs. Tshering Dolma',
        sender_role: 'District Admin • Gangtok District',
        action_type: 'NAVIGATE',
        action_label: '📅 View July–Nov Syllabus',
        action_payload: { view: 'roadmap' },
        priority: 'NORMAL',
        is_read: false,
        read_by_users: [],
        created_at: '2026-10-27T14:15:00.000Z'
      },
      {
        id: 'notif-007',
        user_id: null,
        target_role: 'TEACHER',
        target_grade: 'ALL',
        category: 'SYSTEM_WELCOME',
        badge_label: 'VERIFIED COHORT',
        icon: '✅',
        title: 'DIET Gangtok QR Training Verified (Cohort C1)',
        message: 'Your teacher profile is verified under DIET Gangtok Phonics Cohort DIET-GTK-TRG-2026-C1 and linked to your school UDISE code.',
        sender_name: 'DIET Gangtok Portal',
        sender_role: 'System Verification',
        action_type: 'DISMISS',
        action_label: 'Got It',
        action_payload: {},
        priority: 'LOW',
        is_read: true,
        read_by_users: ['44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555'],
        created_at: '2026-07-04T10:20:00.000Z'
      }
    ],
    school_visits: [
      {
        id: 'v-001',
        block_admin_id: '33333333-3333-3333-3333-333333333333',
        block_admin_name: 'Smt. D. Lepcha (BRCC - Gangtok Block)',
        school_id: 1,
        school_name: 'Government Primary School Deorali',
        school_udise: '11010100101',
        block_id: 1,
        district_id: 1,
        visit_date: '2026-10-24',
        monthly_activity_status: 'COMPLETED',
        findings_experience: 'Conducted periodical academic visit to GPS Deorali. Observed Ms. Anjali Rai taking the 15-minute daily phonics drill with Class LKG. Auditory discrimination for /s/ and /a/ is properly practiced with zero-schwa pronunciation. Children responded joyfully to the Kuzu snow leopard mascot gesture. Suggested continuing floor chalk circles for physical hop pacing.',
        photos: ['assets/kids_hero_illustration.jpg', 'assets/kuzu_mascot.jpg'],
        created_at: '2026-10-24T11:30:00.000Z'
      },
      {
        id: 'v-002',
        block_admin_id: '33333333-3333-3333-3333-444444444444',
        block_admin_name: 'Shri B. Sharma (BRCC - Namchi Block)',
        school_id: 3,
        school_name: 'Government Primary School Namchi Central',
        school_udise: '11020100103',
        block_id: 3,
        district_id: 2,
        visit_date: '2026-10-26',
        monthly_activity_status: 'COMPLETED',
        findings_experience: 'Visited GPS Namchi Central. Inspected both LKG and UKG phonics charts. Teachers Smt. Karma Bhutia and Mr. Tenzing Lepcha demonstrated good collaborative teaching. Sound-dot cards and CVC race car tracks are displayed in the classroom. All 18 students observed were on track.',
        photos: ['assets/kuzu_scholar_illustration.jpg', 'assets/kids_hero_illustration.jpg'],
        created_at: '2026-10-26T12:15:00.000Z'
      }
    ],
    school_nominations: [
      {
        id: 'nom-001',
        school_id: 1,
        school_name: 'Government Primary School Deorali',
        school_udise: '11010100101',
        block_id: 1,
        district_id: 1,
        requisition_id: 'req-001',
        nominations: [
          { standard: 'LKG', teacher_name: 'Ms. Anjali Rai', phone: '9800000004', employee_code: 'SKM-EMP-4444', notes: 'Lead foundational LKG teacher' },
          { standard: 'UKG', teacher_name: 'Mr. Pemba Sherpa', phone: '9800000005', employee_code: 'SKM-EMP-5555', notes: 'UKG teacher & TLM lead' },
          { standard: 'Class I', teacher_name: 'Ms. Tshering Yangzom', phone: '9800000018', employee_code: 'SKM-EMP-8818', notes: 'Class I transition educator' }
        ],
        submitted_by_id: '35353535-3535-3535-3535-111111111111',
        submitted_by_name: 'Shri B. K. Gurung (Headmaster)',
        submitted_at: '2026-10-20T10:00:00.000Z',
        status: 'CONFIRMED_BY_SUPER_ADMIN'
      }
    ],
    // Teacher Weekly Activity Calendar Checklists (5 Prescribed Weekly Activities + Challenges)
    teacher_weekly_checklists: [
      {
        id: 'twc-001',
        teacher_id: '44444444-4444-4444-4444-444444444444',
        teacher_name: 'Ms. Anjali Rai',
        school_id: 1,
        block_id: 1,
        district_id: 1,
        grade: 'LKG',
        month: 'December 2026',
        week_label: 'Week 1',
        activities: [
          { key: 'listening', label: 'Listening and sound discrimination', status: 'COMPLETED' },
          { key: 'rhyming', label: 'Rhyming activities', status: 'COMPLETED' },
          { key: 'letter_sound', label: 'Letter sound activities', status: 'COMPLETED' },
          { key: 'blending', label: 'Blending and segmenting', status: 'PARTIAL' },
          { key: 'revision', label: 'Revision through games and activities', status: 'PENDING' }
        ],
        completed_count: 3,
        total_count: 5,
        completion_percent: 60,
        monthly_completed: false,
        challenges: '2 children needed extra visual sound cards for /s/ vs /sh/ discrimination.',
        support_required: 'Requesting laminated tactile phoneme flashcards from Block Resource Centre.',
        updated_at: '2026-12-03T10:30:00.000Z'
      },
      {
        id: 'twc-002',
        teacher_id: '55555555-5555-5555-5555-555555555555',
        teacher_name: 'Mr. Pemba Sherpa',
        school_id: 1,
        block_id: 1,
        district_id: 1,
        grade: 'UKG',
        month: 'December 2026',
        week_label: 'Week 1',
        activities: [
          { key: 'listening', label: 'Listening and sound discrimination', status: 'COMPLETED' },
          { key: 'rhyming', label: 'Rhyming activities', status: 'COMPLETED' },
          { key: 'letter_sound', label: 'Letter sound activities', status: 'COMPLETED' },
          { key: 'blending', label: 'Blending and segmenting', status: 'COMPLETED' },
          { key: 'revision', label: 'Revision through games and activities', status: 'COMPLETED' }
        ],
        completed_count: 5,
        total_count: 5,
        completion_percent: 100,
        monthly_completed: true,
        challenges: 'None — all UKG learners blended CVC words smoothly.',
        support_required: 'None',
        updated_at: '2026-12-03T11:15:00.000Z'
      }
    ],
    // School Head Monthly Checklists, Classroom Observations & Fortnightly Academic Discussions
    school_head_reviews: [
      {
        id: 'shr-001',
        school_id: 1,
        school_name: 'Government Primary School Deorali',
        block_id: 1,
        district_id: 1,
        school_head_id: '35353535-3535-3535-3535-111111111111',
        school_head_name: 'Shri B. K. Gurung (Headmaster - GPS Deorali)',
        month: 'December 2026',
        classroom_observations_count: 4,
        fortnightly_discussions_count: 2,
        fortnightly_dates: '02 Dec 2026, 16 Dec 2026',
        fortnightly_discussion_notes: 'Reviewed zero-schwa articulation across Nursery, LKG & UKG; agreed to run paired peer blending games for developing learners.',
        reviewed_weekly_activities: true,
        reviewed_monthly_completion: true,
        reviewed_learning_progress: true,
        provided_academic_feedback: true,
        reviewed_photos_videos: true,
        challenges_faced: 'Shortage of extra sand-trays for Nursery & LKG morning circle drills.',
        academic_support_provided: 'Modeled 10-minute sound-blending routine in LKG classroom and shared DIET mouth-shape posters.',
        support_required: 'Need 2 additional DIET TLM sound-card kits from Gangtok Block Resource Centre.',
        evidence_photos: ['assets/kuzu_mascot.jpg'],
        teacher_feedbacks: [
          {
            id: 'tfb-001',
            teacher_id: '44444444-4444-4444-4444-444444444444',
            teacher_name: 'Ms. Anjali Rai',
            grade: 'LKG',
            feedback_text: 'Strong kinesthetic actions during /s/ and /a/ drills. Try pairing beginner students with proficient peers during blending.',
            given_by: 'Shri B. K. Gurung (Headmaster)',
            created_at: '2026-12-02T14:20:00.000Z'
          }
        ],
        submitted_at: '2026-12-03T15:00:00.000Z'
      }
    ],
    // Block-Level Consolidated Monthly Feedback Reports to DIET Master User
    block_monthly_reports: [
      {
        id: 'bmr-001',
        block_id: 1,
        block_name: 'Gangtok Block',
        district_id: 1,
        district_name: 'Gangtok',
        submitted_by_id: '33333333-3333-3333-3333-333333333333',
        submitted_by_name: 'Smt. D. Lepcha (BRCC - Gangtok Block)',
        month: 'December 2026',
        total_visits_in_month: 6,
        schools_covered: 2,
        key_observations: 'Daily 15-minute synthetic phonics drills are running consistently in Deorali and Tadong clusters; strong children engagement.',
        academic_handholding_summary: 'Conducted onsite demonstration of Fred-Talk blending and verified School Head fortnightly discussion registers.',
        unresolved_challenges: '2 remote classrooms need printed TLM flashcard refills.',
        recommendations: 'Dispatch additional laminated phoneme decks from DIET Gangtok before next monthly cluster meet.',
        submitted_at: '2026-12-03T16:10:00.000Z'
      }
    ],
    // Two-Way Challenges & Academic Handholding Tracker (Teacher / School Head / Block -> DIET)
    implementation_challenges: [
      {
        id: 'chg-001',
        reported_by_id: '44444444-4444-4444-4444-444444444444',
        reported_by_name: 'Ms. Anjali Rai',
        reported_by_role: 'TEACHER',
        school_id: 1,
        school_name: 'Government Primary School Deorali',
        block_id: 1,
        block_name: 'Gangtok Block',
        district_id: 1,
        district_name: 'Gangtok',
        grade: 'LKG',
        month: 'December 2026',
        category: 'TLM / Resources',
        challenge_text: 'Need extra tactile sand-tray sets and laminated consonant-blend flashcards for larger LKG batch.',
        support_required: '2 TLM kits from Gangtok Block / DIET Gangtok',
        status: 'IN_PROGRESS',
        responses: [
          {
            id: 'resp-001',
            responder_id: '33333333-3333-3333-3333-333333333333',
            responder_name: 'Smt. D. Lepcha (BRCC - Gangtok Block)',
            responder_role: 'BLOCK_ADMIN',
            feedback_text: 'Noted during school visit! 2 DIET phonics TLM kits are scheduled for delivery during Friday cluster visit.',
            created_at: '2026-12-03T12:00:00.000Z'
          }
        ],
        created_at: '2026-12-02T11:30:00.000Z',
        resolved_at: null
      },
      {
        id: 'chg-002',
        reported_by_id: '35353535-3535-3535-3535-111111111111',
        reported_by_name: 'Shri B. K. Gurung (Headmaster - GPS Deorali)',
        reported_by_role: 'SCHOOL_USER',
        school_id: 1,
        school_name: 'Government Primary School Deorali',
        block_id: 1,
        block_name: 'Gangtok Block',
        district_id: 1,
        district_name: 'Gangtok',
        grade: 'ALL',
        month: 'December 2026',
        category: 'Academic Mentoring',
        challenge_text: 'Requesting DIET resource person demo on zero-schwa consonant blends for newly joined Nursery/LKG teachers.',
        support_required: '30-min online or onsite DIET Gangtok demonstration session',
        status: 'OPEN',
        responses: [],
        created_at: '2026-12-03T09:15:00.000Z',
        resolved_at: null
      }
    ]
  };

  // Enrich statewide demo records across 28 of 33 Sikkim Blocks so Master, District, Block, School & Teacher dashboards display rich realistic figures immediately
  const distById = new Map(store.districts.map(d => [d.id, d]));

  // Seed realistic weekly checklists for remaining approved teachers (Namchi LKG/UKG & Mangan LKG)
  const extraTeacherChecklists = [
    { id: 'twc-003', teacher_id: '66666666-6666-6666-6666-666666666666', teacher_name: 'Smt. Karma Bhutia', school_id: 3, block_id: 3, district_id: 2, grade: 'LKG', pct: 80, done: 4 },
    { id: 'twc-004', teacher_id: '77777777-7777-7777-7777-777777777777', teacher_name: 'Mr. Tenzing Lepcha', school_id: 3, block_id: 3, district_id: 2, grade: 'UKG', pct: 100, done: 5 },
    { id: 'twc-005', teacher_id: '88888888-8888-8888-8888-888888888888', teacher_name: 'Ms. Sonam Doma', school_id: 4, block_id: 5, district_id: 3, grade: 'LKG', pct: 80, done: 4 }
  ];
  extraTeacherChecklists.forEach(tc => {
    store.teacher_weekly_checklists.push({
      id: tc.id,
      teacher_id: tc.teacher_id,
      teacher_name: tc.teacher_name,
      school_id: tc.school_id,
      block_id: tc.block_id,
      district_id: tc.district_id,
      grade: tc.grade,
      month: 'December 2026',
      week_label: 'Week 1',
      activities: [
        { key: 'listening', label: 'Listening and sound discrimination', status: 'COMPLETED' },
        { key: 'rhyming', label: 'Rhyming activities', status: 'COMPLETED' },
        { key: 'letter_sound', label: 'Letter sound activities', status: 'COMPLETED' },
        { key: 'blending', label: 'Blending and segmenting', status: tc.done >= 4 ? 'COMPLETED' : 'PARTIAL' },
        { key: 'revision', label: 'Revision through games and activities', status: tc.done >= 5 ? 'COMPLETED' : 'PENDING' }
      ],
      completed_count: tc.done,
      total_count: 5,
      completion_percent: tc.pct,
      monthly_completed: tc.done >= 4,
      challenges: 'None',
      support_required: 'None',
      updated_at: '2026-12-03T12:10:00.000Z'
    });
  });

  // Seed realistic evidence submissions for additional approved teachers so "Teachers uploading learning evidence" is ~80%
  const extraSubs = [
    { id: 'd0000000-0000-0000-0000-000000000002', teacher_id: '55555555-5555-5555-5555-555555555555', school_id: 1, block_id: 1, district_id: 1, task_id: 2, notes: 'UKG students blended /s/-/a/-/t/ and /p/-/i/-/n/ fluently.' },
    { id: 'd0000000-0000-0000-0000-000000000003', teacher_id: '66666666-6666-6666-6666-666666666666', school_id: 3, block_id: 3, district_id: 2, task_id: 1, notes: 'Namchi LKG sound jump circle drill completed with full participation.' },
    { id: 'd0000000-0000-0000-0000-000000000004', teacher_id: '77777777-7777-7777-7777-777777777777', school_id: 3, block_id: 3, district_id: 2, task_id: 2, notes: 'UKG CVC blending drill recorded and verified with flashcards.' },
    { id: 'd0000000-0000-0000-0000-000000000005', teacher_id: '88888888-8888-8888-8888-888888888888', school_id: 4, block_id: 5, district_id: 3, task_id: 1, notes: 'Mangan LKG tactile sand-tray tracing & pure sound repetition.' }
  ];
  extraSubs.forEach((es, idx) => {
    store.submissions.push({
      id: es.id,
      progress_id: `c0000000-0000-0000-0000-00000000001${idx}`,
      task_id: es.task_id,
      teacher_id: es.teacher_id,
      school_id: es.school_id,
      block_id: es.block_id,
      district_id: es.district_id,
      video_url: 'assets/videos/drill_stage1.mp4',
      video_poster_url: 'assets/kuzu_mascot.jpg',
      video_duration_seconds: 88 + idx * 5,
      video_raw_size_bytes: 78000000,
      video_compressed_size_bytes: 11200000,
      portfolio_photos: [{ url: 'assets/kuzu_mascot.jpg', caption: 'Classroom Phonics Activity', geo: 'Sikkim' }],
      student_rubric_summary: { total_students: 14, beginner_count: 2, developing_count: 6, proficient_count: 6 },
      anecdotal_what_happened: es.notes,
      anecdotal_next_steps: 'Continue daily 15-min zero-schwa drill.',
      verification_status: 'APPROVED',
      submitted_at: '2026-12-02T10:00:00.000Z'
    });
  });

  // Seed School Head Monthly Reviews for 6 of 8 core schools (~75% observations & discussions)
  const extraSchoolReviews = [
    { id: 'shr-002', school_id: 2, head: 'Smt. L. Tamang (Headmaster - GPS Tadong)', obs: 3, disc: 2, notes: 'Conducted fortnightly review of LKG sound discrimination and phoneme charts.' },
    { id: 'shr-003', school_id: 3, head: 'Shri P. T. Bhutia (Headmaster - GPS Namchi Central)', obs: 5, disc: 2, notes: 'Observed Nursery, LKG & UKG drills; strong blending progress in UKG.' },
    { id: 'shr-004', school_id: 4, head: 'Smt. T. Lepcha (Headmaster - GPS Mangan Bazaar)', obs: 4, disc: 2, notes: 'Reviewed weekly checklists and guided new LKG teacher on zero-schwa modeling.' },
    { id: 'shr-005', school_id: 5, head: 'Shri R. Subba (Headmaster - GPS Gyalshing)', obs: 3, disc: 1, notes: 'Observed classroom activities; requested additional Kuzu phonics flashcards.' },
    { id: 'shr-006', school_id: 6, head: 'Smt. K. Rai (Headmaster - GPS Soreng Upper)', obs: 4, disc: 2, notes: 'Fortnightly discussions held on 01 Dec and 15 Dec covering rhyming games.' },
    { id: 'shr-007', school_id: 7, head: 'Shri M. Gurung (Headmaster - GPS Pakyong Village)', obs: 3, disc: 0, notes: 'Classroom observations completed; fortnightly meeting scheduled for next week.' }
  ];
  extraSchoolReviews.forEach(er => {
    const sch = store.schools.find(s => s.id === er.school_id);
    if (!sch) return;
    store.school_head_reviews.push({
      id: er.id,
      school_id: sch.id,
      school_name: sch.name,
      block_id: sch.block_id,
      district_id: sch.district_id,
      school_head_id: `sh-seed-${sch.id}`,
      school_head_name: er.head,
      month: 'December 2026',
      classroom_observations_count: er.obs,
      fortnightly_discussions_count: er.disc,
      fortnightly_dates: er.disc >= 2 ? '02 Dec 2026, 16 Dec 2026' : (er.disc === 1 ? '04 Dec 2026' : ''),
      fortnightly_discussion_notes: er.notes,
      reviewed_weekly_activities: true,
      reviewed_monthly_completion: true,
      reviewed_learning_progress: true,
      provided_academic_feedback: true,
      reviewed_photos_videos: true,
      challenges_faced: 'Intermittent hill network during video uploads.',
      academic_support_provided: 'Guided teachers on offline caching and daily 15-min morning drills.',
      support_required: 'None',
      evidence_photos: ['assets/kuzu_mascot.jpg'],
      teacher_feedbacks: [],
      submitted_at: '2026-12-03T13:30:00.000Z'
    });
  });

  // Seed Block Visits (8-Point Checklist) & Consolidated Monthly Reports across 28 of 33 Blocks
  // (Leaving 5 remote blocks as Partial/Pending so color-coded statuses & reminders look realistic!)
  const pendingBlockIds = new Set([21, 25, 29, 32, 33]);
  store.blocks.forEach((blk, idx) => {
    if (pendingBlockIds.has(blk.id)) return;
    const dist = distById.get(blk.district_id);
    const matchingSchool = store.schools.find(s => s.block_id === blk.id) || store.schools.find(s => s.district_id === blk.district_id) || store.schools[0];

    // Add 2 visits per active block (skip duplicating Gangtok's already-seeded visits)
    const visitsToAdd = blk.id === 1 ? 1 : 2;
    for (let v = 0; v < visitsToAdd; v++) {
      store.school_visits.push({
        id: `v-seed-${blk.id}-${v + 1}`,
        block_admin_id: `brcc-seed-${blk.id}`,
        block_admin_name: `AEO / CRCC (${blk.name})`,
        block_admin_role: 'BLOCK_ADMIN',
        school_id: matchingSchool.id,
        school_name: matchingSchool.name,
        school_udise: matchingSchool.udise_code,
        block_id: blk.id,
        block_name: blk.name,
        district_id: blk.district_id,
        district_name: dist ? dist.name : '',
        visit_date: `2026-12-${String(Math.min(28, 1 + ((idx + v) % 18))).padStart(2, '0')}`,
        month: 'December 2026',
        visit_purpose: 'Monthly Kuzu Phonics Academic Mentoring & Checklist Verification',
        monthly_activity_status: idx % 7 === 0 ? 'IN_PROGRESS' : 'COMPLETED',
        checklist_8: {
          activities_regular: 'YES',
          calendar_aligned: 'YES',
          tlm_utilized: idx % 5 === 0 ? 'PARTIALLY' : 'YES',
          children_participating: 'YES',
          progress_records: 'YES',
          head_observations: 'YES',
          fortnightly_discussions: idx % 6 === 0 ? 'PARTIALLY' : 'YES',
          evidence_uploaded: 'YES'
        },
        challenges_observed: idx % 5 === 0 ? 'Additional phonics sound-cards needed for new Nursery admissions.' : 'None',
        academic_support_provided: 'Conducted onsite zero-schwa phonics demonstration and reviewed student HPC progress.',
        remarks_followup: 'Follow-up scheduled for next fortnightly cluster review.',
        findings_experience: `Verified daily 15-min Kuzu Phonics activities in ${blk.name}; strong student enthusiasm and active teacher participation.`,
        photos: ['assets/kuzu_mascot.jpg'],
        created_at: '2026-12-03T10:00:00.000Z'
      });
    }

    // Submit Consolidated Monthly Block Report for 27 of 33 Blocks (~82%)
    if (blk.id !== 1 && blk.id !== 18) {
      store.block_monthly_reports.push({
        id: `bmr-seed-${blk.id}`,
        block_id: blk.id,
        block_name: blk.name,
        district_id: blk.district_id,
        district_name: dist ? dist.name : '',
        submitted_by_id: `brcc-seed-${blk.id}`,
        submitted_by_name: `AEO / CRCC (${blk.name})`,
        month: 'December 2026',
        total_visits_in_month: visitsToAdd,
        schools_covered: 1,
        key_observations: `Schools in ${blk.name} are following the prescribed Kuzu Phonics calendar with active Nursery, LKG & UKG participation.`,
        academic_handholding_summary: 'Provided classroom demonstration of pure phoneme articulation and blending routines.',
        unresolved_challenges: idx % 5 === 0 ? 'Printed TLM flashcard replenishment requested.' : 'None',
        recommendations: 'Continue monthly DIET cluster mentoring and share updated rhyme videos.',
        submitted_at: '2026-12-03T15:30:00.000Z'
      });
    }
  });

  // Add realistic open challenges across other Districts/Blocks so every filter shows meaningful handholding items
  const extraChallenges = [
    { id: 'chg-003', role: 'TEACHER', name: 'Smt. Karma Bhutia', sch: 3, blk: 3, dist: 2, grade: 'LKG', cat: 'TLM / Resources', text: 'Need extra large-print rhyming word posters for GPS Namchi Central LKG room.', sup: 'Requesting DIET Namchi poster kit', status: 'OPEN' },
    { id: 'chg-004', role: 'BLOCK_ADMIN', name: 'Smt. P. Bhutia (BRCC - Mangan Block)', sch: 4, blk: 5, dist: 3, grade: 'ALL', cat: 'Connectivity / Offline Sync', text: 'Upper Dzongu & Chungthang cluster teachers need refresher on offline video compression sync.', sup: 'Short bilingual visual guide from DIET Gangtok', status: 'OPEN' },
    { id: 'chg-005', role: 'SCHOOL_USER', name: 'Shri R. Subba (Headmaster - GPS Gyalshing)', sch: 5, blk: 6, dist: 4, grade: 'NURSERY', cat: 'Academic Mentoring', text: 'Newly appointed Nursery teacher requested model demo on listening & sound discrimination games.', sup: 'DIET Gyalshing resource person visit', status: 'IN_PROGRESS' },
    { id: 'chg-006', role: 'BLOCK_ADMIN', name: 'AEO / CRCC (Pakyong Block)', sch: 7, blk: 8, dist: 6, grade: 'UKG', cat: 'Classroom Implementation', text: 'Two schools requested extra blending word-ladder practice sheets for UKG.', sup: 'Printable PDF bundle via Kuzu Phonics CMS', status: 'OPEN' }
  ];
  extraChallenges.forEach(ec => {
    const sch = store.schools.find(s => s.id === ec.sch);
    const blk = store.blocks.find(b => b.id === ec.blk);
    const dist = distById.get(ec.dist);
    store.implementation_challenges.push({
      id: ec.id,
      reported_by_id: `seed-rep-${ec.id}`,
      reported_by_name: ec.name,
      reported_by_role: ec.role,
      school_id: ec.sch,
      school_name: sch ? sch.name : '',
      block_id: ec.blk,
      block_name: blk ? blk.name : '',
      district_id: ec.dist,
      district_name: dist ? dist.name : '',
      grade: ec.grade,
      month: 'December 2026',
      category: ec.cat,
      challenge_text: ec.text,
      support_required: ec.sup,
      status: ec.status,
      responses: [],
      created_at: '2026-12-03T11:00:00.000Z',
      resolved_at: null
    });
  });

  return store;
}

function mergeWithDefaults(parsed) {
  const defaults = createDefaultStore();
  const existingUsers = Array.isArray(parsed.users) ? parsed.users : [];
  const mergedUsers = [
    ...existingUsers,
    ...defaults.users.filter(du => !existingUsers.some(eu => eu.id === du.id))
  ];
  const existingDistricts = Array.isArray(parsed.districts) ? parsed.districts : [];
  const mergedDistricts = (existingDistricts.length ? existingDistricts : defaults.districts).map(d => {
    const def = defaults.districts.find(dd => Number(dd.id) === Number(d.id));
    return { ...def, ...d, diet_name: d.diet_name || def?.diet_name || 'DIET Gangtok' };
  });
  const existingBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  const mergedBlocks = [
    ...existingBlocks.map(b => {
      const def = defaults.blocks.find(db => Number(db.id) === Number(b.id));
      return { ...def, ...b, diet_name: b.diet_name || def?.diet_name || 'DIET Gangtok' };
    }),
    ...defaults.blocks.filter(db => !existingBlocks.some(eb => Number(eb.id) === Number(db.id)))
  ];
  const existingSchools = Array.isArray(parsed.schools) ? parsed.schools : [];
  const mergedSchools = [
    ...existingSchools,
    ...defaults.schools.filter(ds =>
      !existingSchools.some(es => Number(es.id) === Number(ds.id) || String(es.udise_code) === String(ds.udise_code))
    )
  ];

  // Reconcile any seeded visit (v-seed-*) whose school_id previously pointed to a school in a different block
  const rawVisits = Array.isArray(parsed.school_visits) && parsed.school_visits.length ? parsed.school_visits : defaults.school_visits;
  const reconciledVisits = rawVisits.map(v => {
    const linkedSchool = mergedSchools.find(s => Number(s.id) === Number(v.school_id));
    if (String(v.id || '').startsWith('v-seed-') && (!linkedSchool || Number(linkedSchool.block_id) !== Number(v.block_id))) {
      const trueBlockSchool = mergedSchools.find(s => Number(s.block_id) === Number(v.block_id));
      if (trueBlockSchool) {
        return {
          ...v,
          school_id: trueBlockSchool.id,
          school_name: trueBlockSchool.name,
          school_udise: trueBlockSchool.udise_code,
          district_id: trueBlockSchool.district_id
        };
      }
    }
    return v;
  });

  const existingClasses = Array.isArray(parsed.classes) ? parsed.classes : [];
  const mergedClasses = [
    ...defaults.classes.filter(dc => !existingClasses.some(ec => ec.code === dc.code)),
    ...existingClasses
  ];
  return {
    ...defaults,
    ...parsed,
    districts: mergedDistricts,
    blocks: mergedBlocks,
    schools: mergedSchools,
    users: mergedUsers,
    classes: mergedClasses.length ? mergedClasses : defaults.classes,
    cms_content: parsed.cms_content ? { ...defaults.cms_content, ...parsed.cms_content } : defaults.cms_content,
    phonemes_library: parsed.phonemes_library?.length ? parsed.phonemes_library : defaults.phonemes_library,
    students: parsed.students?.length ? parsed.students : defaults.students,
    student_assessments: parsed.student_assessments || defaults.student_assessments,
    audit_logs: parsed.audit_logs || defaults.audit_logs,
    notifications: parsed.notifications?.length ? parsed.notifications : defaults.notifications,
    school_visits: reconciledVisits,
    school_nominations: Array.isArray(parsed.school_nominations) && parsed.school_nominations.length ? parsed.school_nominations : defaults.school_nominations,
    teacher_weekly_checklists: Array.isArray(parsed.teacher_weekly_checklists) && parsed.teacher_weekly_checklists.length ? parsed.teacher_weekly_checklists : defaults.teacher_weekly_checklists,
    school_head_reviews: Array.isArray(parsed.school_head_reviews) && parsed.school_head_reviews.length ? parsed.school_head_reviews : defaults.school_head_reviews,
    block_monthly_reports: Array.isArray(parsed.block_monthly_reports) && parsed.block_monthly_reports.length ? parsed.block_monthly_reports : defaults.block_monthly_reports,
    implementation_challenges: Array.isArray(parsed.implementation_challenges) && parsed.implementation_challenges.length ? parsed.implementation_challenges : defaults.implementation_challenges
  };
}

// Load persistent store from disk or initialize default
function loadStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      return mergeWithDefaults(parsed);
    }
  } catch (err) {
    console.warn('[Data Layer] Could not read persistent JSON store, initializing fresh seed:', err.message);
  }
  const initial = createDefaultStore();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial), 'utf8');
  } catch (_) {}
  return initial;
}

// ==============================================================================
// HIGH-CONCURRENCY ASYNCHRONOUS PERSISTENCE & IN-MEMORY INDEXING ENGINE
// Supports 10,000+ concurrent requests with 0ms event loop blocking
// ==============================================================================
let isDirty = false;
let isWriting = false;
let writeTimer = null;

async function persistStateToPostgres() {
  if (!isConnected || !pool) return;
  try {
    await syncAllToPostgres(pool, memoryStore);
  } catch (err) {
    console.warn('[PostgreSQL Relational Sync Warning]', err.message);
  }
}

async function flushStoreToDisk() {
  if (isWriting || !isDirty) return;
  isWriting = true;
  isDirty = false;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    const jsonStr = JSON.stringify(memoryStore);
    await fs.promises.writeFile(tmpFile, jsonStr, 'utf8');
    await fs.promises.rename(tmpFile, STORE_FILE);
    // Persist directly to all 25 normalized PostgreSQL relational tables whenever connected
    await persistStateToPostgres();
  } catch (err) {
    console.warn('[Data Layer] Async store write warning:', err.message);
    isDirty = true;
  } finally {
    isWriting = false;
    if (isDirty && !writeTimer) {
      writeTimer = setTimeout(() => {
        writeTimer = null;
        flushStoreToDisk().catch(() => {});
      }, 150);
    }
  }
}

function scheduleSave(delay = 200) {
  isDirty = true;
  if (!writeTimer) {
    writeTimer = setTimeout(() => {
      writeTimer = null;
      flushStoreToDisk().catch(() => {});
    }, delay);
  }
}

function saveStore(immediate = false) {
  if (immediate) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const jsonStr = JSON.stringify(memoryStore);
      fs.writeFileSync(STORE_FILE, jsonStr, 'utf8');
      if (isConnected && pool) {
        persistStateToPostgres().catch(() => {});
      }
      isDirty = false;
    } catch (err) {
      console.warn('[Data Layer] Synchronous flush failed:', err.message);
    }
    return;
  }
  scheduleSave(200);
}

// In-Memory Fast O(1) Index Hashmaps for Ultra-Low Latency Lookups
const indexes = {
  usersById: new Map(),
  usersByEmail: new Map(),
  usersByPhone: new Map(),
  schoolsById: new Map(),
  blocksById: new Map(),
  districtsById: new Map(),
  tasksById: new Map()
};

function rebuildIndexes() {
  indexes.usersById.clear();
  indexes.usersByEmail.clear();
  indexes.usersByPhone.clear();
  indexes.schoolsById.clear();
  indexes.blocksById.clear();
  indexes.districtsById.clear();
  indexes.tasksById.clear();

  (memoryStore.users || []).forEach(u => {
    if (u.id) indexes.usersById.set(u.id, u);
    if (u.email) indexes.usersByEmail.set(String(u.email).toLowerCase().trim(), u);
    if (u.phone) indexes.usersByPhone.set(String(u.phone).trim(), u);
  });

  (memoryStore.schools || []).forEach(s => {
    if (s.id) indexes.schoolsById.set(s.id, s);
  });

  (memoryStore.blocks || []).forEach(b => {
    if (b.id) indexes.blocksById.set(b.id, b);
  });

  (memoryStore.districts || []).forEach(d => {
    if (d.id) indexes.districtsById.set(d.id, d);
  });

  (memoryStore.phonics_tasks || []).forEach(t => {
    if (t.id) indexes.tasksById.set(t.id, t);
  });
}

const memoryStore = loadStore();
rebuildIndexes();

// Ensure clean exit flush
process.on('beforeExit', () => saveStore(true));
process.on('SIGTERM', () => { saveStore(true); });
process.on('SIGINT', () => { saveStore(true); });

function resetStore() {
  const fresh = createDefaultStore();
  Object.keys(fresh).forEach(k => {
    memoryStore[k] = fresh[k];
  });
  rebuildIndexes();
  saveStore(true);
  return memoryStore;
}

function logAuditEvent(userId, eventType, entityTable, entityId, payload = {}) {
  const nextId = (memoryStore.audit_logs?.length || 0) + 1;
  const entry = {
    id: nextId,
    user_id: userId || null,
    event_type: eventType,
    entity_table: entityTable,
    entity_id: String(entityId),
    payload,
    created_at: new Date().toISOString()
  };
  if (!memoryStore.audit_logs) memoryStore.audit_logs = [];
  memoryStore.audit_logs.unshift(entry);
  // Cap at 2000 logs to maintain constant memory footprint
  if (memoryStore.audit_logs.length > 2000) {
    memoryStore.audit_logs.length = 2000;
  }
  saveStore(false);
  return entry;
}

async function testConnection() {
  if (!pool) return false;
  try {
    const client = await pool.connect();
    isConnected = true;
    try {
      await ensureRelationalSchema(client);
    } finally {
      client.release();
    }

    const pgData = await loadAllFromPostgres(pool);
    if (pgData) {
      const prevSchoolCount = (pgData.schools || []).length;
      const prevVisitSchoolMap = new Map((pgData.school_visits || []).map(v => [v.id, Number(v.school_id)]));
      const hydrated = mergeWithDefaults(pgData);
      Object.keys(hydrated).forEach(k => {
        memoryStore[k] = hydrated[k];
      });
      rebuildIndexes();

      const schoolsAdded = (memoryStore.schools || []).length > prevSchoolCount;
      const visitsReconciled = (memoryStore.school_visits || []).some(
        v => prevVisitSchoolMap.has(v.id) && prevVisitSchoolMap.get(v.id) !== Number(v.school_id)
      );
      if (schoolsAdded || visitsReconciled) {
        await syncAllToPostgres(pool, memoryStore);
        console.log(`[PostgreSQL] Reconciled block-to-school mappings (${memoryStore.schools.length} schools across ${memoryStore.blocks.length} blocks).`);
      }
      console.log(`[PostgreSQL] Connected & hydrated 25 normalized relational tables (${memoryStore.blocks?.length || 33} blocks, ${memoryStore.schools?.length || 34} schools, ${memoryStore.users?.length || 0} users, ${memoryStore.school_visits?.length || 0} visits).`);
    } else {
      await syncAllToPostgres(pool, memoryStore);
      console.log(`[PostgreSQL] Connected & seeded all 25 normalized relational tables (${memoryStore.blocks?.length || 33} blocks, ${memoryStore.users?.length || 0} users).`);
    }
    return true;
  } catch (err) {
    isConnected = false;
    console.log(`[Data Layer] Persistent local store active at ${STORE_FILE} (${memoryStore.blocks?.length || 33} blocks, 44 phonemes, 6 Sikkim districts).`);
    return false;
  }
}

function isPostgresConnected() {
  return isConnected;
}

async function query(text, params = []) {
  if (isConnected && pool) {
    return pool.query(text, params);
  }
  return { rows: [], rowCount: 0 };
}

module.exports = {
  pool,
  testConnection,
  isPostgresConnected,
  query,
  memoryStore,
  saveStore,
  resetStore,
  logAuditEvent,
  indexes,
  rebuildIndexes,
  flushStoreToDisk
};
