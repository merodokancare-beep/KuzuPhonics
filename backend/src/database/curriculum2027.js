// ==============================================================================
// KUZU PHONICS: OFFICIAL 2027 SEASON CURRICULUM & MONTHLY TEACHERS' GUIDES
// Source: DIET Gangtok, Government of Sikkim (March–November 2027)
// Covers: Nursery (9 Months), LKG (9 Months), UKG (March 4-Week Bridge + Apr-Nov)
// All modules remain 100% dynamic & editable via Super Admin CMS & Task Manager
// ==============================================================================

const SEASON_2027_MONTHS = [
  'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER'
];

const SEASON_2027_MONTH_LABELS = [
  'March 2027', 'April 2027', 'May 2027', 'June 2027',
  'July 2027', 'August 2027', 'September 2027', 'October 2027', 'November 2027'
];

const WEEKLY_ROUTINE_DEFAULT = [
  { week: 'Week 1', focus: 'Introduce', detail: 'Introduce the monthly focus through a song, demonstration, or short playful game.' },
  { week: 'Week 2', focus: 'Practice', detail: 'Practice using familiar classroom objects, picture cards, and movement.' },
  { week: 'Week 3', focus: 'Repeat & Reinforce', detail: 'Repeat with playful variations and group sound games.' },
  { week: 'Week 4', focus: 'Revise & Observe', detail: 'Revise key sounds, record simple B/D/P observations, and support children who need extra help.' }
];

const TEACHERS_GUIDE_2027_META = {
  NURSERY: {
    grade: 'NURSERY',
    title: "Kuzu Phonics: Nursery Monthly Teacher's Guide (March–November 2027)",
    academic_session: 'March–November 2027',
    calendar_poster: 'assets/calendars/nursery_calendar_2027.jpg',
    daily_duration: '10–15 minutes daily (start with 5 minutes if needed)',
    purpose: 'A simple, play-based monthly guide for Nursery teachers focused on phonological awareness before formal phonics instruction. Children develop listening skills and learn to recognize, imitate, distinguish, and play with sounds through environmental sound games, rhymes, rhythm, syllable clapping, and beginning-sound activities.',
    role_of_teacher: 'Build a warm, friendly relationship with children and create a safe, supportive, joyful learning environment. Introduce sounds through songs, rhymes, stories, games, and playful interactions without pressure, respecting each child’s pace.',
    how_to_use: [
      'Spend 10–15 minutes daily on joyful sound activities (start with 5 minutes if needed).',
      'Follow one monthly focus and repeat two or three games throughout the month.',
      'Weekly flow: Week 1 Introduce • Week 2 Practice • Week 3 Repeat with variation • Week 4 Revise & Observe.',
      'Revise in April, June, August, and October; invite parents in June (Showcase I) and November (Showcase II).',
      'Record simple observations only — do NOT conduct formal written phonics tests or require blending/spelling in Nursery.'
    ],
    expected_outcomes: [
      'Identifies different familiar & environmental sounds',
      'Differentiates familiar sounds (same vs different, loud vs soft)',
      'Copies simple sound and rhythm patterns',
      'Participates in rhymes and syllable clapping',
      'Recognises letters and basic letter-sound associations'
    ],
    parent_showcases: [
      { title: 'Parent Showcase I (June 2027)', detail: 'Invite parents for a 20–30 minute joyful demonstration: sound guessing, action rhymes, and name claps. Celebrate every child without ranking.' },
      { title: 'Parent Showcase II (November 2027)', detail: 'Invite parents to observe favourite sound games, rhymes, syllable claps, and beginning-sound matching. Share individual growth & home play tips.' }
    ],
    observation_rubric: {
      scale: [
        { code: 'BEGINNER', short: 'B', label: 'Beginner (with support)' },
        { code: 'DEVELOPING', short: 'D', label: 'Developing (occasional support)' },
        { code: 'PROFICIENT', short: 'P', label: 'Proficient (independent)' }
      ],
      skills: [
        { key: 'listens_sounds', label: 'Listens to Sounds' },
        { key: 'sings_rhymes', label: 'Sings Rhymes' },
        { key: 'claps_syllables', label: 'Claps Syllables' },
        { key: 'letter_sound_assoc', label: 'Letter Recognition & Letter-Sound Association' }
      ],
      note: 'Use flexibly during ordinary classroom activities — no formal test required. The goal is to identify the next helpful activity.'
    },
    reflection_prompts: [
      'What worked well in class this week/month?',
      'Which children need more joyful sound practice or support?'
    ]
  },
  LKG: {
    grade: 'LKG',
    title: "Kuzu Phonics: LKG Monthly Teacher's Guide (March–November 2027)",
    academic_session: 'March–November 2027',
    calendar_poster: 'assets/calendars/lkg_calendar_2027.jpg',
    daily_duration: '10–15 minutes daily (multisensory play-based phonics)',
    purpose: 'Builds upon Nursery phonological awareness (listening, rhymes, rhythm, syllable clapping) and gradually progresses towards phonemic awareness, systematic letter-sound relationships, short vowel sounds, oral blending, CVC words, and introductory sight words without premature pressure.',
    role_of_teacher: 'Nurture children’s confidence, curiosity, and enjoyment while strengthening phonological awareness and introducing early phonics systematically through warm, positive reinforcement and meaningful classroom play rather than rote memorisation.',
    how_to_use: [
      'Spend 10–15 minutes daily on joyful, multisensory phonics activities.',
      'Follow one monthly focus and repeat two or three games with small variations.',
      'Weekly flow: Week 1 Introduce • Week 2 Practice • Week 3 Reinforce • Week 4 Revise & Observe.',
      'Revise every two months (April, June, August, October); invite parents in June (Showcase I) and November (Showcase II).',
      'Observe children during play using B / D / P — do NOT introduce formal written phonics exams.'
    ],
    expected_outcomes: [
      'Listening & Environmental Sound Awareness',
      'Rhyming, Rhythm & Beginning/Ending Sound Recognition',
      'Letter-Sound Matching & Short Vowel Sounds (a, e, i, o, u)',
      'Oral Blending, Oral Segmentation & Early CVC Words',
      'Introductory Sight Words & Emerging Fluency'
    ],
    parent_showcases: [
      { title: 'Parent Showcase I (June 2027)', detail: 'Invite parents for rhymes, sound hunts, and a short letter-sound & short-vowel demonstration.' },
      { title: 'Parent Showcase II (November 2027)', detail: 'Playful Phonics Fun Stations showing each child’s progress in sounds, rhymes, and matching without comparing children.' }
    ],
    observation_rubric: {
      scale: [
        { code: 'BEGINNER', short: 'B', label: 'Beginner (with support)' },
        { code: 'DEVELOPING', short: 'D', label: 'Developing (occasional support)' },
        { code: 'PROFICIENT', short: 'P', label: 'Proficient (independent)' }
      ],
      skills: [
        { key: 'listening_rhymes', label: 'Listening & Rhymes' },
        { key: 'initial_sounds', label: 'Initial & Ending Sounds' },
        { key: 'taught_letter_sounds', label: 'Taught Letter Sounds & Vowels' },
        { key: 'blending_readiness', label: 'Oral Blending & CVC Readiness' }
      ],
      note: 'Mark B, D, or P during normal activities. Record date and follow-up support where helpful.'
    },
    reflection_prompts: [
      'Which games engaged children best this month?',
      'Which taught sounds or children need extra revision support?'
    ]
  },
  UKG: {
    grade: 'UKG',
    title: "Kuzu Phonics: UKG Monthly Teacher's Guide (March–November 2027)",
    academic_session: 'March–November 2027',
    calendar_poster: 'assets/calendars/ukg_calendar_2027.jpg',
    daily_duration: '10–15 minutes daily (5–10 min per bridge activity in March)',
    purpose: 'Bridges early phonological awareness with systematic phonics instruction. Begins with a 4-week March Phonics Readiness Bridge (revising Nursery & LKG), then progresses through A–Z sounds, vowels vs consonants, VC/CVC blending, word families (-at, -an, -ap, -in, -og), digraphs (sh, ch, th), consonant blends (bl, cl, fl, st, sp), simple sentences, and basic dictation.',
    role_of_teacher: 'Create a supportive, playful environment using songs, flashcards, blending games, blackboard reading, and simple dictation. Give more time to letter sounds, oral blending, and CVC words — introduce digraphs and blends only once children are comfortable with CVC reading.',
    how_to_use: [
      'Conduct the 4-Week March Phonics Readiness Bridge (revising Nursery & LKG) and complete the 10-Point Readiness Checklist before April.',
      'Spend 10–15 minutes daily on structured, joyful phonics drills and blackboard/flashcard practice.',
      'Weekly flow: Week 1 Introduce • Week 2 Practice • Week 3 Repeat with variation • Week 4 Revise & Observe.',
      'Revise in April, June, August, and October; invite parents in June (Showcase I) and November (Showcase II).',
      'Assess via quick 2-minute oral blending, word reading, missing letters, and simple dictation — avoid pressure-based written exams.'
    ],
    expected_outcomes: [
      'Sound & Rhyme Awareness: Identify environmental sounds, rhymes, syllables & initial/ending sounds',
      'Letter & Vowel Mastery: Recognise A–Z sounds and differentiate vowels (a, e, i, o, u) from consonants',
      'CVC Words & Families: Blend and segment to read/write CVC words and word families (-at, -an, -ap, -in, -og)',
      'Digraphs & Blends: Read words featuring consonant digraphs (sh, ch, th) and blends (bl, cl, fl, st, sp)',
      'Independent Reading: Read simple words, phrases, and short decodable sentences with confidence'
    ],
    parent_showcases: [
      { title: 'Parent Showcase I (June 2027)', detail: 'Invite parents to observe children blending VC & CVC words (at, am, cat, mat, pin, sun) through joyful games.' },
      { title: 'Parent Showcase II (November 2027)', detail: 'Celebrate independent word/sentence reading, digraphs, blends, and overall phonics progress with parents.' }
    ],
    ukg_march_bridge_weeks: [
      {
        week: 'Week 1',
        area: 'Listening and Sound Awareness (Nursery Revision)',
        topics: ['Environmental sounds', 'Sound discrimination', 'Identifying similar & different sounds', 'Listening to stories & rhymes'],
        activities: ['Sound Hunt (birds, bells, footsteps)', 'Guess the Sound (bell, keys, paper)', 'Same or Different sounds', 'Listening to short stories with Q&A', 'Action Rhymes'],
        youtube_url: 'https://www.youtube.com/watch?v=4b__7WpD7Ng',
        youtube_label: 'Environmental Sound Quiz: Listening Game'
      },
      {
        week: 'Week 2',
        area: 'Rhyming and Syllable Awareness (Nursery Revision)',
        topics: ['Rhyming words & pairs', 'Clapping & counting syllables', 'Alliteration'],
        activities: ['Find the Rhyming Pair (cat–bat, sun–fun, ball–tall)', 'Complete the Rhyme', 'Clap the Syllables (apple, banana, butterfly)', 'Name and Clap (Ra-hul, Ma-ri-a)', 'Sound Play Alliteration (Big brown bear, Funny fish)'],
        youtube_url: 'https://www.youtube.com/watch?v=cY7JggN5M-U',
        youtube_label: 'Does it Rhyme? Learn Rhyming Words for Kindergarten'
      },
      {
        week: 'Week 3',
        area: 'Beginning Sound Awareness (LKG Revision)',
        topics: ['Identifying beginning sounds', 'Words starting with the same sound', 'Matching objects with beginning sounds'],
        activities: ['I Spy ("I spy something beginning with /b/")', 'Picture Sorting (sun, sock, star)', "What's the First Sound? (ball /b/, cat /k/)", 'Find Something in classroom', 'Sound Matching with pictures'],
        youtube_url: 'https://www.youtube.com/watch?v=8Tsl8TYNLc0',
        youtube_label: 'Here Come the Sounds | Jack Hartmann'
      },
      {
        week: 'Week 4',
        area: 'Letter and Sound Readiness (LKG Revision)',
        topics: ['Letter recognition & letter-sound association', 'Air/sand letter formation', 'Initial sounds, oral blending & simple oral segmentation'],
        activities: ['Alphabet Card Recognition', 'Match Letter & Sound (B – ball)', 'Air Writing & Sand Tracing', 'Oral Blending (/c/–/a/–/t/ = cat)', 'Break the Word Segmentation (sun = /s/–/u/–/n/)', 'Beginning Sound Picture Revision'],
        youtube_url: 'https://www.youtube.com/watch?v=sGRQTm7708c',
        youtube_label: 'Sound By Sound Blending for Beginning Readers'
      }
    ],
    readiness_checklist_10: [
      'Listens attentively and identifies familiar sounds.',
      'Recognises rhyming words.',
      'Claps and counts syllables in familiar words.',
      'Identifies words beginning with the same sound.',
      'Recognises familiar letters.',
      'Associates previously taught letters with their sounds.',
      'Identifies the beginning sound of familiar words.',
      'Can orally blend simple sounds with support.',
      'Can identify individual sounds in simple spoken words with support.',
      'Can form familiar letters.'
    ],
    observation_rubric: {
      scale: [
        { code: 'BEGINNER', short: 'B / 1', label: '1 – Needs Help / Basic (needs support or clues)' },
        { code: 'DEVELOPING', short: 'D / 2', label: '2 – Getting There / Advancing (answers with hint/time)' },
        { code: 'PROFICIENT', short: 'P / 3', label: '3 – Ready / Proficient (answers independently)' }
      ],
      skills: [
        { key: 'letter_sound_recog', label: '1. Letter Sound Recognition' },
        { key: 'letter_pic_match', label: '2. Letter & Picture Matching' },
        { key: 'oral_blending', label: '3. Oral Blending' },
        { key: 'reading_words', label: '4. Reading Words' },
        { key: 'missing_letters', label: '5. Identifying Missing Letters' },
        { key: 'dictation', label: '6. Dictation' }
      ],
      note: 'Super-simple 2-minute UKG assessment checklist per child. Use flexibly — focus on guiding the next helpful activity.'
    },
    reflection_prompts: [
      'Are children confident with CVC blending before moving to digraphs/blends?',
      'Which students need extra 1-on-1 oral blending or letter-sound practice?'
    ]
  }
};

// ==============================================================================
// 27 OFFICIAL 2027 MONTHLY CURRICULUM MODULES (MARCH–NOVEMBER 2027)
// IDs 1–9: LKG (Mar–Nov 2027) | IDs 10–18: UKG (Mar–Nov 2027) | IDs 19–27: NURSERY (Mar–Nov 2027)
// ==============================================================================
const OFFICIAL_2027_CURRICULUMS = [
  // -------------------- LKG (IDs 1–9) --------------------
  {
    id: 1, grade: 'LKG', month_name: 'MARCH', academic_year: 2027, week_number: 1,
    theme_name: 'Listening & Sound Awareness (Alphabet Phonic Sound Revision)',
    target_phonemes: ['Env. Sounds', 'A–Z Revision'],
    learning_outcomes: 'Listens carefully and responds to familiar sounds; imitates and distinguishes everyday sounds; revises alphabet phonic sounds.',
    four_blocks_mapping: 'Oral Language & Listening Attention',
    skills_focus: 'Listening attention • Environmental sound discrimination • Alphabet sound revision',
    activities: [
      'Sound Walk: Walk around the classroom or school; stop, listen, and name sounds (birds, bell, footsteps).',
      'Guess the Sound: Behind a screen, clap, tap a cup, or shake seeds in a container; children guess and imitate.',
      'Same or Different?: Make two sounds in sequence; children say whether they are the same or different.'
    ],
    tlm: 'Bell, cup, bottle with seeds, local classroom objects',
    youtube_links: [
      { label: 'Environmental Sound Guessing Games (Preschool)', url: 'https://www.youtube.com/watch?v=4b__7WpD7Ng' }
    ],
    observation_focus: 'Observe whether each child attends, identifies, or imitates at least two familiar sounds.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 2, grade: 'LKG', month_name: 'APRIL', academic_year: 2027, week_number: 1,
    theme_name: 'Rhymes, Rhythm, Initial Letter Sound & March Revision',
    target_phonemes: ['Rhymes', 'Initial Sounds'],
    learning_outcomes: 'Joins familiar action rhymes and keeps a simple beat; notices matching end sounds in rhyming words; identifies initial letter sounds.',
    four_blocks_mapping: 'Phonological Awareness & Rhythm',
    skills_focus: 'Rhythm • Oral rhyme awareness • Initial letter sound • Revision of March',
    activities: [
      'Clap the Beat: Sing one familiar action rhyme and clap its beat together.',
      'Rhyme or Not?: Say simple pairs (cat–hat, cat–sun); children show thumbs up for rhymes.',
      'Sound Detective: Repeat March’s sound-guessing game using a new set of objects and identify initial sounds.'
    ],
    tlm: 'Rhymes, picture cards, familiar sound-making objects',
    youtube_links: [
      { label: 'LKG April Official Video: Initial Letter Sound & Rhymes', url: 'https://youtu.be/tCSwaoPGYYg?si=8Y0kNheFCqMl532b' }
    ],
    observation_focus: 'Notice participation in rhymes and recognition of a rhyming pair; revisit March listening skills.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 3, grade: 'LKG', month_name: 'MAY', academic_year: 2027, week_number: 1,
    theme_name: 'Beginning & Ending Sounds in Familiar Words',
    target_phonemes: ['/s/', '/b/', '/m/', '/t/', 'Initial & Final'],
    learning_outcomes: 'Hears and identifies beginning and ending sounds in familiar spoken words; matches objects starting with the same sound.',
    four_blocks_mapping: 'Letters and Sounds (Sound Isolation)',
    skills_focus: 'Initial & ending sound isolation • Oral alliteration',
    activities: [
      'Mystery Bag: Pull out a sun picture, sock, or spoon; say the word slowly and emphasise /s/.',
      'Sound Hunt: Ask children to find a picture or object beginning with a selected sound.',
      'Same First Sound?: Say sun–sock and sun–ball; children decide which pair starts alike.',
      'Sound Basket: Show a letter or say a beginning sound like /b/; children pick matching objects/picture cards.'
    ],
    tlm: 'Mystery bag, classroom objects, picture cards, sound basket',
    youtube_links: [
      { label: 'LKG May Official Video: Beginning & Ending Sounds', url: 'https://youtu.be/JJ_Htqn4PVs?si=ApI7cYLJB34YHBcN' }
    ],
    observation_focus: 'Listen for children identifying initial and ending sounds in familiar words; accept oral responses.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 4, grade: 'LKG', month_name: 'JUNE', academic_year: 2027, week_number: 1,
    theme_name: 'Short Vowel Sounds (a, e, i, o, u), Letter Sounds & Parent Showcase I',
    target_phonemes: ['/æ/', '/e/', '/ɪ/', '/ɒ/', '/ʌ/'],
    learning_outcomes: 'Recognizes and produces short vowel sounds (a, e, i, o, u) and taught letter sounds; connects sounds with pictures/objects; participates in Parent Showcase I.',
    four_blocks_mapping: 'Letters and Sounds (Short Vowels)',
    skills_focus: 'Short vowel sounds (a, e, i, o, u) • Early letter-sound relationships • Revision of May',
    activities: [
      'See–Say–Do: Show a vowel/letter card, say its pure sound and demonstrate an action; children copy.',
      'Sound–Picture Match: Match a taught sound card to a familiar object or picture.',
      'Sound Parade: Revise beginning sounds and short vowels through a joyful group game.',
      'Letter Sound Fishing: Place letter cards on the floor; say a sound and ask children to pick up the matching card.'
    ],
    tlm: 'Vowel & letter flashcards, familiar picture cards, classroom objects',
    youtube_links: [
      { label: 'LKG June Official Video: Short Vowel Sounds (a, e, i, o, u)', url: 'https://youtu.be/NgittPB0NAU?si=4tzXRJdY-iHXkZDs' }
    ],
    observation_focus: 'Revision of May–June. Host Parent Showcase I: invite parents for rhymes, sound hunts, and a short letter-sound demonstration.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase I (June): Celebrate progress with parents through rhymes, sound hunts, and short vowel games.'
  },
  {
    id: 5, grade: 'LKG', month_name: 'JULY', academic_year: 2027, week_number: 1,
    theme_name: 'Phonemic Awareness, Rhyming & Multisensory Letter Formation',
    target_phonemes: ['/s/', '/a/', '/t/', '/p/', '/i/', '/n/'],
    learning_outcomes: 'Recognises and produces taught letter sounds; claps syllables and rhymes; begins forming taught letter shapes using air/sand tactile tracing.',
    four_blocks_mapping: 'Letters and Sounds (Multisensory)',
    skills_focus: 'Phonemic awareness & rhyming • Letter-sound matching • Multisensory letter formation',
    activities: [
      'Find My Letter: Place two or three taught letter cards on the floor; children point to the one matching the spoken sound.',
      'Trace and Say: Trace a taught letter in sand or in the air while saying its pure sound.',
      'Sound Basket: Sort pictures or objects into baskets marked with two familiar taught letters.'
    ],
    tlm: 'Large letter cards, tray of sand, picture cards, sorting baskets',
    youtube_links: [
      { label: 'LKG July Official Video: Letter Recognition & Sound Matching', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Observe letter-sound matching and tactile formation attempts without requiring perfect handwriting.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 6, grade: 'LKG', month_name: 'AUGUST', academic_year: 2027, week_number: 1,
    theme_name: 'Oral Blending (Robot Talk) & Letter-Sound Revision',
    target_phonemes: ['/s/-/u/-/n/', '/c/-/a/-/t/', 'Oral Blending'],
    learning_outcomes: 'Listens to sounds spoken slowly in sequence; attempts to join two or three spoken sounds into a familiar word when ready.',
    four_blocks_mapping: 'Working with Words (Oral Blending)',
    skills_focus: 'Oral blending readiness • Syllable awareness • Revision of taught letter sounds',
    activities: [
      'Robot Talk: Say /s/ /u/ /n/ slowly; children blend orally to say "sun". Start with easy familiar words.',
      'Sound Train: Move counters along a drawn track as the teacher says sounds; join them orally.',
      'Letter–Sound Hop: Revise July letter sounds by hopping onto the matching floor letter card.'
    ],
    tlm: 'Counters, toy train or drawn track, taught letter cards',
    youtube_links: [
      { label: 'LKG August Official Video: Blending & Sound Games', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' },
      { label: 'Clap, Stomp and Chomp – Jack Hartmann (Movement & Syllables)', url: 'https://www.youtube.com/watch?v=vlBc703kYMg' }
    ],
    observation_focus: 'Revision of July–August. Keep oral blending playful and optional for children not yet ready.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 7, grade: 'LKG', month_name: 'SEPTEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'CVC Words, Initial Sounds & Simple Oral Segmentation',
    target_phonemes: ['CVC Words', '/-at/', '/-in/', '/-un/'],
    learning_outcomes: 'Identifies first sounds in familiar words; begins separating simple spoken words into sounds (oral segmentation) and explores simple CVC words.',
    four_blocks_mapping: 'Working with Words (CVC & Segmenting)',
    skills_focus: 'CVC words • Initial sound isolation • Syllable clapping • Emerging oral segmentation',
    activities: [
      'Clap the Name: Clap parts of familiar names (e.g., Ri-na) and everyday words.',
      'First Sound Box: Name a picture and put it into the box matching its beginning sound.',
      'Stretch the Word: Slowly stretch a short CVC word (cat, sun, pin) so children hear each individual sound.'
    ],
    tlm: 'CVC picture cards, two sound boxes, counters, letter cards',
    youtube_links: [
      { label: 'LKG September Official Video: CVC Words', url: 'https://youtu.be/tRnPKKnsKcw?si=Hm3f05G0hwlvG_yg' }
    ],
    observation_focus: 'Note children’s responses to beginning sounds, CVC word play, and syllable clapping; do not require written segmentation.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 8, grade: 'LKG', month_name: 'OCTOBER', academic_year: 2027, week_number: 1,
    theme_name: 'Sight Words (Introductory), Letter Sounds & Word Play Revision',
    target_phonemes: ['Sight Words', 'a, I, the, is, to'],
    learning_outcomes: 'Recalls taught letter sounds and matches them to pictures; recognizes introductory high-frequency sight words; participates in sound bingo & word play.',
    four_blocks_mapping: 'Guided Reading & Word Play',
    skills_focus: 'Introductory sight words • Letter-sound consolidation • Oral word play • September revision',
    activities: [
      'Sound Bingo: Children cover pictures on their board when they hear the matching initial sound.',
      'Match and Move: Children move to the letter/sight-word card matching the spoken cue.',
      'Robot Talk Again: Repeat oral blending with familiar examples for children who are ready.'
    ],
    tlm: 'Picture bingo cards, sight word flashcards, counters, letter cards',
    youtube_links: [
      { label: 'LKG October Official Video: Introductory Sight Words', url: 'https://youtu.be/Sa-w3utbINo' }
    ],
    observation_focus: 'Revision of September–October. Observe which taught letter sounds or sight words need extra practice.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 9, grade: 'LKG', month_name: 'NOVEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'Overall Revision & Parent Showcase II',
    target_phonemes: ['A–Z Consolidation', 'CVC & Rhymes'],
    learning_outcomes: 'Recognises and produces taught letter sounds; demonstrates progress in rhyming, initial sounds, and emerging blending at own pace.',
    four_blocks_mapping: 'Comprehensive Consolidation & Celebration',
    skills_focus: 'Consolidation of listening, rhymes, initial sounds, taught letter sounds & Parent Showcase II',
    activities: [
      'Phonics Fun Stations: Set up three simple stations — sound guessing, rhyme matching, and letter-picture matching.',
      'My Favourite Sound: Each child chooses a taught letter sound and matches it to a picture or object.',
      'Family Sound Game: Children invite parents to join a joyful rhyme or sound-matching game.',
      'Phonics Treasure Hunt: Hide familiar letter & picture cards around the room; children find, sound out, and match.'
    ],
    tlm: 'Reused letter & picture cards, classroom objects, rhymes, counters',
    youtube_links: [
      { label: 'Phonics Revision & Sound Matching Games', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Host Parent Showcase II: celebrate each child’s individual progress using B/D/P observations — no ranking or formal tests.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase II (November): Invite parents to playful Phonics Fun Stations celebrating each child’s growth.'
  },

  // -------------------- UKG (IDs 10–18) --------------------
  {
    id: 10, grade: 'UKG', month_name: 'MARCH', academic_year: 2027, week_number: 1,
    theme_name: '4-Week Phonics Readiness Bridge (Revision of Nursery & LKG)',
    target_phonemes: ['Env. Sounds', 'Rhymes', 'Initial Sounds', 'Oral Blending'],
    learning_outcomes: 'Completes 4-week preparatory revision (W1 Listening, W2 Rhyming/Syllables, W3 Beginning Sounds, W4 Letter/Sound Readiness) and passes the 10-Point UKG Phonics Readiness Checklist.',
    four_blocks_mapping: 'Phonics Readiness Bridge (Nursery + LKG)',
    skills_focus: 'W1 Listening • W2 Rhymes & Syllables • W3 Beginning Sounds • W4 Letter Formation, Oral Blending & Segmenting',
    activities: [
      'Week 1 (Listening): Sound Hunt, Guess the Sound, Same or Different, Short Stories & Action Rhymes.',
      'Week 2 (Rhyming & Syllables): Find the Rhyming Pair (cat–bat), Complete the Rhyme, Clap Syllables (ap-ple), Alliteration.',
      'Week 3 (Beginning Sounds): I Spy (/b/), Picture Sorting (sun, sock, star), What’s the First Sound?, Classroom Sound Matching.',
      'Week 4 (Letter & Sound Readiness): Alphabet Card Recognition, Air/Sand Writing, Oral Blending (/c/-/a/-/t/), Break the Word (/s/-/u/-/n/).'
    ],
    tlm: 'Classroom objects, bell, picture cards, alphabet flashcards, sand tray, rhymes',
    youtube_links: [
      { label: 'Week 1: Environmental Sound Quiz Listening Game', url: 'https://www.youtube.com/watch?v=4b__7WpD7Ng' },
      { label: 'Week 2: Does it Rhyme? Learn Rhyming Words', url: 'https://www.youtube.com/watch?v=cY7JggN5M-U' },
      { label: 'Week 3: Here Come the Sounds | Jack Hartmann', url: 'https://www.youtube.com/watch?v=8Tsl8TYNLc0' },
      { label: 'Week 4: Sound By Sound Blending for Beginning Readers', url: 'https://www.youtube.com/watch?v=sGRQTm7708c' }
    ],
    observation_focus: 'Complete the 10-Point UKG Phonics Readiness Checklist before advancing to systematic UKG phonics in April.',
    weekly_routine: [
      { week: 'Week 1', focus: 'Listening & Sound Awareness', detail: 'Environmental sounds, discrimination, stories & action rhymes.' },
      { week: 'Week 2', focus: 'Rhyming & Syllables', detail: 'Rhyming pairs, syllable clapping, name claps & alliteration.' },
      { week: 'Week 3', focus: 'Beginning Sound Awareness', detail: 'I Spy, picture sorting, identifying first sounds & matching.' },
      { week: 'Week 4', focus: 'Letter & Sound Readiness', detail: 'A–Z cards, air/sand writing, oral blending & segmentation + 10-Point Readiness Check.' }
    ],
    parent_showcase: null
  },
  {
    id: 11, grade: 'UKG', month_name: 'APRIL', academic_year: 2027, week_number: 1,
    theme_name: 'Revision of A–Z Letter Recognition & Sounds, Rhyming & Beginning Sounds',
    target_phonemes: ['A–Z Sounds', 'Rhyming Pairs', 'Initial Sounds'],
    learning_outcomes: 'Recognises all A–Z letters and articulates pure letter sounds; matches letters with picture cards; identifies rhyming pairs and beginning sounds.',
    four_blocks_mapping: 'Letters and Sounds (A–Z Mastery)',
    skills_focus: 'A–Z letter recognition & pure sounds • Rhyming words • Beginning sounds',
    activities: [
      'Match letters with picture cards (A–Apple, B–Ball, S–Sun).',
      'Identify letters and articulate their pure British phonics sounds (zero schwa).',
      'Find rhyming pairs (cat–bat, sun–fun, pin–tin).',
      'Identify classroom objects beginning with a given target sound.'
    ],
    tlm: 'Alphabet & sound cards, picture cards, blackboard & chalk',
    youtube_links: [
      { label: 'Jolly Phonics Songs & Actions (UK)', url: 'https://www.youtube.com/watch?v=CZZuJ2HzVPA' },
      { label: 'Alphablocks – Rhyming Words (UK Playlist)', url: 'https://www.youtube.com/playlist?list=PLSW2D61TnopRabrB6KvxRmACH53mxp4HT' }
    ],
    observation_focus: 'Assess Letter Sound Recognition and Letter-Picture Matching using the 2-minute UKG rubric.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 12, grade: 'UKG', month_name: 'MAY', academic_year: 2027, week_number: 1,
    theme_name: 'Vowels (a, e, i, o, u) vs Consonants & Beginning/Ending Sounds',
    target_phonemes: ['/æ/', '/e/', '/ɪ/', '/ɒ/', '/ʌ/', 'Consonants'],
    learning_outcomes: 'Differentiates the 5 vowels (a, e, i, o, u) from consonants; identifies both beginning and ending sounds of picture words.',
    four_blocks_mapping: 'Letters and Sounds (Vowels & Consonants)',
    skills_focus: 'Vowel vs consonant sorting • Beginning & ending sound identification',
    activities: [
      'Sort letter cards into Vowels (a, e, i, o, u) and Consonants baskets.',
      'Circle the vowels in a mixed group of letters on the blackboard or worksheet.',
      'Identify both the beginning and ending sounds of picture words.',
      'Play the "I Spy" beginning & ending sound game.'
    ],
    tlm: 'Alphabet cards, coloured vowel cards, picture cards, blackboard & chalk',
    youtube_links: [
      { label: 'Jolly Phonics Songs & Actions (UK)', url: 'https://www.youtube.com/watch?v=CZZuJ2HzVPA' }
    ],
    observation_focus: 'Observe accurate differentiation of vowels vs consonants and identification of ending sounds.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 13, grade: 'UKG', month_name: 'JUNE', academic_year: 2027, week_number: 1,
    theme_name: 'Introduction to Blending Sounds: VC & CVC Words + Parent Showcase I',
    target_phonemes: ['at', 'am', 'cat', 'mat', 'pin', 'sun'],
    learning_outcomes: 'Blends individual letter sounds smoothly to read simple VC and CVC words (at, am, cat, mat, pin, sun) using letter cards and blackboard practice.',
    four_blocks_mapping: 'Working with Words (VC & CVC Blending)',
    skills_focus: 'Sound blending • Reading VC & CVC words • Word building',
    activities: [
      'Say sounds separately and blend them smoothly (c–a–t = cat, s–u–n = sun).',
      'Build VC and CVC words using bottle caps or cardboard letter cut-outs.',
      'Match printed CVC word cards with corresponding picture cards.',
      'Read simple VC and CVC words aloud from the blackboard.'
    ],
    tlm: 'Letter cards, bottle-cap letter cut-outs, CVC picture & word cards, blackboard',
    youtube_links: [
      { label: 'Learn to Blend CVC Words | British Teacher Miss Phonics', url: 'https://www.youtube.com/watch?v=m9N-8EL_EX8' },
      { label: 'Alphablocks – The Cat Sat on the Mat & CVC Words', url: 'https://www.youtube.com/watch?v=YmVSs41YeXc' }
    ],
    observation_focus: 'Assess Oral Blending & Word Reading. Host Parent Showcase I demonstrating joyful CVC blending.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase I (June): Invite parents to see children blend & read simple VC/CVC words.'
  },
  {
    id: 14, grade: 'UKG', month_name: 'JULY', academic_year: 2027, week_number: 1,
    theme_name: 'Reading & Writing CVC Words and Word Families (-at, -an, -ap, -in, -og)',
    target_phonemes: ['/-at/', '/-an/', '/-ap/', '/-in/', '/-og/'],
    learning_outcomes: 'Reads and writes CVC words across 5 core word families (-at, -an, -ap, -in, -og); fills missing letters and writes simple CVC words from dictation.',
    four_blocks_mapping: 'Guided Reading & Word Families',
    skills_focus: 'Word families (-at, -an, -ap, -in, -og) • Missing letters • Simple CVC dictation',
    activities: [
      'Complete word families on blackboard & cards (c-at = cat, m-at = mat, p-an = pan).',
      'Fill in missing vowel or consonant letters (c_t, p_n, d_g).',
      'Match word-family cards with pictures.',
      'Write simple CVC words from gentle teacher dictation.'
    ],
    tlm: 'Word family cards, picture cards, blackboard & chalk, simple worksheets',
    youtube_links: [
      { label: 'Alphablocks – Word Families & CVC Blending', url: 'https://www.youtube.com/watch?v=YmVSs41YeXc' }
    ],
    observation_focus: 'Observe Identifying Missing Letters and simple CVC Dictation using the 2-minute UKG checklist.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 15, grade: 'UKG', month_name: 'AUGUST', academic_year: 2027, week_number: 1,
    theme_name: 'Consonant Digraphs (sh, ch, th) — Letter Teams',
    target_phonemes: ['/ʃ/ (sh)', '/tʃ/ (ch)', '/θ/ (th)', '/ð/ (th)'],
    learning_outcomes: 'Identifies two-letter consonant digraphs (sh, ch, th) making one sound; reads aloud simple digraph words such as ship, chair, chat, and thin.',
    four_blocks_mapping: 'Letters and Sounds (Digraphs)',
    skills_focus: 'Consonant digraphs (sh, ch, th) • Digraph picture matching • Reading aloud',
    activities: [
      'Identify digraphs in picture words (ship, chair, thumb, thin).',
      'Match sh, ch, and th digraph cards with picture cards.',
      'Circle words containing sh, ch, and th on the board or activity sheet.',
      'Read simple digraph words aloud together.'
    ],
    tlm: 'Digraph flashcards (sh, ch, th), picture cards, word cards, blackboard',
    youtube_links: [
      { label: 'SH, CH and TH – Letter Teams with Alphablock H', url: 'https://www.youtube.com/watch?v=YjQFOACQdms' }
    ],
    observation_focus: 'Introduce digraphs only once children are comfortable with CVC reading; observe oral reading accuracy.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 16, grade: 'UKG', month_name: 'SEPTEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'Consonant Blends (bl, cl, fl, st, sp)',
    target_phonemes: ['bl', 'cl', 'fl', 'st', 'sp'],
    learning_outcomes: 'Blends and reads words starting with consonant blends (bl, cl, fl, st, sp) such as flag, clap, stop, blue, and spot; completes missing beginning blends.',
    four_blocks_mapping: 'Working with Words (Consonant Blends)',
    skills_focus: '2-letter start blends (bl, cl, fl) • S-blends (st, sp) • Word sorting',
    activities: [
      'Read blend words using picture cards (flag, clap, stop, spot, blue).',
      'Complete missing beginning blends on the blackboard ( __ag = flag, __ap = clap).',
      'Match blend word cards with pictures.',
      'Sort word cards according to their beginning blends.'
    ],
    tlm: 'Blend cards (bl, cl, fl, st, sp), picture cards, sorting trays, blackboard',
    youtube_links: [
      { label: 'Alphablocks – 2 Letter Start Blends (UK)', url: 'https://www.youtube.com/watch?v=IoTuCwD3dcU' }
    ],
    observation_focus: 'Observe smooth blending of two adjacent consonants without inserting extra vowel sounds.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 17, grade: 'UKG', month_name: 'OCTOBER', academic_year: 2027, week_number: 1,
    theme_name: 'Comprehensive Revision & Reading Simple Words and Sentences',
    target_phonemes: ['CVC', 'Digraphs', 'Blends', 'Short Sentences'],
    learning_outcomes: 'Revises letter sounds, vowels, CVC words, digraphs, and blends; reads simple phrases and short decodable sentences with confidence; writes simple words via dictation.',
    four_blocks_mapping: 'Independent Reading & Sentence Fluency',
    skills_focus: 'Full phonics revision • Simple phrases & decodable sentences • Word dictation',
    activities: [
      'Letter-sound matching revision game.',
      'Word-building races using letter & digraph cards.',
      'Picture-word and phrase matching.',
      'Read simple words and short decodable sentences aloud ("The cat sat on a mat", "A ship is big").',
      'Write simple familiar words through gentle dictation.'
    ],
    tlm: 'Letter/digraph/blend cards, sentence strips, picture cards, blackboard & worksheets',
    youtube_links: [
      { label: 'Phonics – Learn to Read | Simple Phrases | Alphablocks', url: 'https://www.youtube.com/watch?v=Tc3NvV_m_WU' },
      { label: 'Learn to Read – Blending Practice | Miss Phonics (Playlist)', url: 'https://www.youtube.com/playlist?list=PLetiKvWftA5sNPPmo9u3B1enqD5eZPXhq' }
    ],
    observation_focus: 'Complete all 6 criteria of the UKG Simple Observation Checklist to ensure basic reading readiness.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 18, grade: 'UKG', month_name: 'NOVEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'Final Revision & Parent Showcase II',
    target_phonemes: ['Full UKG Consolidation', 'Reading Readiness'],
    learning_outcomes: 'Demonstrates confident reading readiness across A–Z sounds, CVC word families, digraphs, blends, and short decodable sentences during Parent Showcase II.',
    four_blocks_mapping: 'Comprehensive Consolidation & Celebration',
    skills_focus: 'Overall UKG revision • Reading showcase • Celebration with parents',
    activities: [
      'Interactive reading corners: CVC word families, digraphs, blends, and short sentence strips.',
      'My Reading Star: Each child reads a favourite short decodable phrase/sentence aloud.',
      'Parent Showcase II: Celebrate children’s independent reading readiness with parents through joyful activities.'
    ],
    tlm: 'All reused flashcards, sentence strips, picture cards, child work samples',
    youtube_links: [
      { label: 'Phonics – Learn to Read | Simple Phrases | Alphablocks', url: 'https://www.youtube.com/watch?v=Tc3NvV_m_WU' }
    ],
    observation_focus: 'Review final 6-skill UKG observation checklist against March readiness; celebrate growth without formal exams.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase II (November): Invite parents to celebrate children’s reading readiness and progress.'
  },

  // -------------------- NURSERY (IDs 19–27) --------------------
  {
    id: 19, grade: 'NURSERY', month_name: 'MARCH', academic_year: 2027, week_number: 1,
    theme_name: 'Listening & Environmental Sound Awareness',
    target_phonemes: ['Listening', 'Env. Sounds', 'Animal Sounds'],
    learning_outcomes: 'Listens attentively to familiar sounds; recognizes or imitates sounds heard at school and home.',
    four_blocks_mapping: 'Phonological Awareness (Listening)',
    skills_focus: 'Listening attention • Environmental & everyday sounds',
    activities: [
      'Listen to the Bell: Ring bell gently in circle ("Listen! Ting ting! What can you hear?"); children take turns.',
      'Guess the Sound: Behind a screen, clap, tap desk, shake seeds in bottle, or ring bell; children guess or imitate.',
      'Animal Sound Circle: Show pictures of dog, cow, or bird; children imitate the sound and match it to the picture.',
      'Music Pause Game: Play cheerful music to dance/clap; freeze completely when the music stops!'
    ],
    tlm: 'Bell, bottle with seeds, animal pictures, everyday classroom objects',
    youtube_links: [
      { label: 'Nursery March Video 1: Listening & Environmental Sounds', url: 'https://www.youtube.com/watch?v=n1m4h79JZso' },
      { label: 'Nursery March Video 2: Environmental Sound Guessing Game', url: 'https://www.youtube.com/watch?v=4b__7WpD7Ng' }
    ],
    observation_focus: 'Observe whether each child listens, responds, and recognizes one or two familiar sounds.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 20, grade: 'NURSERY', month_name: 'APRIL', academic_year: 2027, week_number: 1,
    theme_name: 'Sound Discrimination & Rhythm',
    target_phonemes: ['Same/Different', 'Loud/Soft', 'Beat & Rhythm'],
    learning_outcomes: 'Distinguishes two familiar sounds with support; responds to fast/slow and loud/soft beats.',
    four_blocks_mapping: 'Phonological Awareness (Rhythm & Beat)',
    skills_focus: 'Same and different sounds • Rhythm and beat • Loud/soft contrast • March revision',
    activities: [
      'Same or Different?: Make two sounds (clap-clap or clap-bell); ask whether they are the same or different.',
      'Follow the Beat: Clap or tap slowly and quickly; children copy the pattern.',
      'Sound Treasure Bag: Revisit March objects; children pick the matching object after hearing its sound.',
      'Loud & Soft Play: Say names loudly/softly, loud lion roars vs soft cat meows, loud vs gentle tambourine taps.'
    ],
    tlm: 'Hands, bell, drum or tin, tambourine, mystery treasure bag',
    youtube_links: [
      { label: 'Nursery April Official Video: Sound Discrimination & Rhythm', url: 'https://youtu.be/efiWeJbdbxk?si=QgSd878_O3WgV8vA' }
    ],
    observation_focus: 'Observe imitation of rhythms and recognition of familiar sounds; revisit March listening games.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 21, grade: 'NURSERY', month_name: 'MAY', academic_year: 2027, week_number: 1,
    theme_name: 'Rhymes & Rhyming Awareness',
    target_phonemes: ['Action Rhymes', 'Voice Echo', 'Rhyming Words'],
    learning_outcomes: 'Enjoys and participates in short action rhymes; notices when two familiar spoken words sound alike.',
    four_blocks_mapping: 'Phonological Awareness (Rhyming)',
    skills_focus: 'Rhymes and rhythm • Listening for rhyming word endings',
    activities: [
      'Action Rhyme Time: Teach one familiar short English rhyme with gestures and repeat daily.',
      'Voice Echo Game: Teacher says playful sounds (La-la, moo-moo, Ha-ha) and children echo back.',
      'Pass the Sound Ball: Pass a ball while music plays; when music stops, child holding ball makes an animal/familiar sound.',
      'Wake up Sleeping Lion: One child pretends to sleep like a lion while others make gentle sounds until bell rings.'
    ],
    tlm: 'Familiar rhyme charts, soft ball, bell',
    youtube_links: [
      { label: 'Nursery May Official Video: Rhymes & Rhyming Games', url: 'https://youtu.be/u70hCQyOmf4?si=0XEl5Sd57o7n_F2U' }
    ],
    observation_focus: 'Observe joyful participation and recognition of rhyming pairs; accept non-verbal responses.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 22, grade: 'NURSERY', month_name: 'JUNE', academic_year: 2027, week_number: 1,
    theme_name: 'Rhymes, Syllable Clapping, Alphabet Intro & Parent Showcase I',
    target_phonemes: ['Syllable Claps', 'A–Z Intro'],
    learning_outcomes: 'Joins familiar rhymes and beats; claps word parts in own name with support; begins playful A–Z alphabet familiarity.',
    four_blocks_mapping: 'Phonological Awareness (Syllables & Showcase)',
    skills_focus: 'Rhyming practice • Name syllable clapping • Playful A–Z introduction • May revision',
    activities: [
      'Name Claps: Say each child’s name slowly and clap its syllables together.',
      'Rhyme Basket: Pull picture cues from basket and revisit familiar action rhymes.',
      'Playful Introduction to Alphabets A to Z through song and colourful picture cards.',
      'Parent Showcase I: Invite parents for a 20–30 minute joyful session of sound guessing, rhymes, and name claps.'
    ],
    tlm: 'Name cards, picture cards, simple sound objects, alphabet song chart',
    youtube_links: [
      { label: 'Nursery June Official Video: Rhymes & Syllable Clapping', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Observe oral participation and syllable clapping; share strengths with parents without ranking children.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase I (June): 20–30 min joyful demonstration with parents — sound guessing, rhymes & name claps.'
  },
  {
    id: 23, grade: 'NURSERY', month_name: 'JULY', academic_year: 2027, week_number: 1,
    theme_name: 'Syllable Awareness & Letter-Sound Association (A to G)',
    target_phonemes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    learning_outcomes: 'Recognises letters and letter-sounds A to G; claps syllables along with A–G rhymes.',
    four_blocks_mapping: 'Letters and Sounds (A–G)',
    skills_focus: 'Letter recognition A–G • Letter-sound association • Syllable clapping',
    activities: [
      'Look, Say and Sound (A–G): Show letter flashcards A to G; children identify letter, name it, and produce its sound.',
      'Syllable Game (A–G): Recite rhymes from A to G with corresponding pictures; clap rhythm and repeat letter sound.'
    ],
    tlm: 'Letter flashcards (A–G), picture cards',
    youtube_links: [
      { label: 'Nursery July Official Video: Letter-Sound A to G', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Notice whether children recognise letters A–G and enjoy echoing their sounds.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 24, grade: 'NURSERY', month_name: 'AUGUST', academic_year: 2027, week_number: 1,
    theme_name: 'Syllable Awareness & Letter-Sound Association (H to N)',
    target_phonemes: ['H', 'I', 'J', 'K', 'L', 'M', 'N'],
    learning_outcomes: 'Recognises letters and letter-sounds H to N; revises A–G playfully through syllable and sound games.',
    four_blocks_mapping: 'Letters and Sounds (H–N)',
    skills_focus: 'Letter recognition H–N • Letter-sound association • Regular revision of A–G',
    activities: [
      'Look, Say and Sound (H–N): Show letter flashcards H to N; children identify the letter, name it, and produce its sound.',
      'Syllable Game (H–N): Recite rhymes from H to N with pictures, clapping along and connecting letters to sounds.'
    ],
    tlm: 'Letter flashcards (H–N + A–G review), picture cards',
    youtube_links: [
      { label: 'Nursery August Official Video: Letter-Sound H to N', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Notice recognition of H–N alongside cheerful recall of earlier letters.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 25, grade: 'NURSERY', month_name: 'SEPTEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'Syllable Awareness & Letter-Sound Association (O to T)',
    target_phonemes: ['O', 'P', 'Q', 'R', 'S', 'T'],
    learning_outcomes: 'Recognises letters and letter-sounds O to T; participates in playful word, syllable, and sound games.',
    four_blocks_mapping: 'Letters and Sounds (O–T)',
    skills_focus: 'Letter recognition O–T • Letter-sound association • Syllable & word sound games',
    activities: [
      'Look, Say and Sound (O–T): Show letter flashcards O to T; children identify the letter, name it, and produce its sound.',
      'Syllable Game (O–T): Recite rhymes from O to T with pictures; clap syllables and echo letter sounds.'
    ],
    tlm: 'Letter flashcards (O–T), picture cards',
    youtube_links: [
      { label: 'Nursery September Official Video: Letter-Sound O to T', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Notice recognition of O–T and joyful participation in syllable clapping.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 26, grade: 'NURSERY', month_name: 'OCTOBER', academic_year: 2027, week_number: 1,
    theme_name: 'Syllable Awareness & Letter-Sound Association (U to Z + A–Z Revision)',
    target_phonemes: ['U', 'V', 'W', 'X', 'Y', 'Z', 'A–Z Revision'],
    learning_outcomes: 'Recognises letters and letter-sounds U to Z and revises full A–Z letter-sound associations through joyful syllable and sound games.',
    four_blocks_mapping: 'Letters and Sounds (U–Z & Full Revision)',
    skills_focus: 'Letter recognition U–Z • Full A–Z sound association revision • Syllable games',
    activities: [
      'Look, Say and Sound (U–Z): Show letter flashcards U to Z; children identify each letter, say its name, and produce its sound.',
      'Syllable Game (U–Z & A–Z Review): Recite playful rhymes with pictures, clap syllables, and revise A–Z letter sounds.'
    ],
    tlm: 'Complete A–Z letter flashcards (focus U–Z), picture cards',
    youtube_links: [
      { label: 'Nursery October Official Video: Letter-Sound U to Z & Games', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Observe letter recognition across U–Z and joyful recall of familiar sounds from March–September.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: null
  },
  {
    id: 27, grade: 'NURSERY', month_name: 'NOVEMBER', academic_year: 2027, week_number: 1,
    theme_name: 'Overall Consolidation & Parent Showcase II',
    target_phonemes: ['A–Z Sounds', 'Rhymes', 'Syllables'],
    learning_outcomes: 'Participates confidently in familiar sound games and rhymes; demonstrates progress in listening, syllables, and beginning sounds at own level.',
    four_blocks_mapping: 'Comprehensive Consolidation & Celebration',
    skills_focus: 'Revision of all Nursery phonological awareness skills • Celebration of learning',
    activities: [
      'Favourite Sound Games: Children choose their favourite familiar sound games from March–October.',
      'My Rhyme and Clap: Small groups perform a short English rhyme and clap familiar names or words.',
      'Parent Showcase II: Invite parents to observe sound guessing, rhymes, syllable claps, and beginning-sound matching.'
    ],
    tlm: 'Reused picture cards, objects, rhymes, child work samples if available',
    youtube_links: [
      { label: 'Nursery Consolidation & Sound Games', url: 'https://youtu.be/oBqFarfe1RI?feature=shared' }
    ],
    observation_focus: 'Review final 4-skill Nursery checklist against initial observations; celebrate growth without formal testing.',
    weekly_routine: WEEKLY_ROUTINE_DEFAULT,
    parent_showcase: 'Parent Showcase II (November): Invite parents to celebrate sound games, rhymes & individual growth.'
  }
];

// Build 27 corresponding Classroom Activity Tasks (IDs 1–27, 1:1 with the 27 monthly modules)
// Keeps task_id 1–9 valid for all existing seeded submissions & tests while covering all 3 grades across Mar–Nov 2027!
const OFFICIAL_2027_TASKS = OFFICIAL_2027_CURRICULUMS.map((c) => {
  const gradePrefix = c.grade === 'NURSERY' ? 'NUR' : c.grade;
  const monthCode = c.month_name.slice(0, 3);
  const firstLink = (c.youtube_links && c.youtube_links[0]) ? c.youtube_links[0].url : 'https://youtu.be/oBqFarfe1RI?feature=shared';
  const scriptLines = (c.activities || []).map((a, idx) => `${idx + 1}. ${a}`).join('\n');
  return {
    id: c.id,
    curriculum_id: c.id,
    activity_code: `${gradePrefix}-${monthCode}-2027`,
    title: `${c.month_name.charAt(0) + c.month_name.slice(1).toLowerCase()} 2027: ${c.theme_name}`,
    target_grade: c.grade,
    month_name: c.month_name,
    academic_year: 2027,
    guidelines: `10–15 min daily play-based session (${c.four_blocks_mapping}). TLM: ${c.tlm}. Focus: ${c.skills_focus}`,
    instruction_script: `${scriptLines}\n\nWeekly Routine: W1 Introduce → W2 Practice → W3 Repeat/Reinforce → W4 Revise & Observe.\nObservation: ${c.observation_focus}`,
    student_practice_words: (c.target_phonemes || []).join(', '),
    target_phonemes: (c.target_phonemes || []).join(', '),
    tlm_materials: c.tlm,
    observation_focus: c.observation_focus,
    parent_showcase: c.parent_showcase || null,
    time_frame_label: `${c.month_name.charAt(0) + c.month_name.slice(1).toLowerCase()} 2027 Monthly Plan (10–15 min/day)`,
    reference_video_url: 'assets/videos/drill_stage1.mp4',
    youtube_url: firstLink,
    youtube_links: c.youtube_links || [],
    reference_audio_url: 'assets/audio/phonemes_stage1.mp3',
    due_date: `2027-${String(SEASON_2027_MONTHS.indexOf(c.month_name) + 3).padStart(2, '0')}-25`,
    interactive_cue_points: [
      { time_sec: 15, phoneme: (c.target_phonemes && c.target_phonemes[0]) || 's', label: 'Warm-Up Sound Attention', tip: 'Gather children in a joyful circle for 10–15 min daily oral play.' },
      { time_sec: 45, phoneme: (c.target_phonemes && c.target_phonemes[1]) || 'a', label: 'Guided Classroom Activity', tip: c.activities[0] || 'Conduct play-based activity with local TLM.' },
      { time_sec: 75, phoneme: (c.target_phonemes && c.target_phonemes[2]) || 't', label: 'Playful Observation Check', tip: c.observation_focus }
    ]
  };
});

module.exports = {
  SEASON_2027_MONTHS,
  SEASON_2027_MONTH_LABELS,
  WEEKLY_ROUTINE_DEFAULT,
  TEACHERS_GUIDE_2027_META,
  OFFICIAL_2027_CURRICULUMS,
  OFFICIAL_2027_TASKS
};
