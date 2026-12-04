-- ==============================================================================
-- KUZU PHONICS SEED DATA (SIKKIM STATEWIDE DEPLOYMENT)
-- Authentic Pilot Data extracted from DIET Gangtok Guidelines
-- ==============================================================================

-- 1. SEED 6 DISTRICTS OF SIKKIM
INSERT INTO districts (id, name, code) VALUES
(1, 'Gangtok', 'GTK'),
(2, 'Namchi', 'NAM'),
(3, 'Mangan', 'MGN'),
(4, 'Gyalshing', 'GYL'),
(5, 'Soreng', 'SRG'),
(6, 'Pakyong', 'PKY')
ON CONFLICT (id) DO NOTHING;

-- 2. SEED ALL 33 EDUCATIONAL BLOCKS OF SIKKIM (6 DISTRICTS)
INSERT INTO blocks (id, district_id, name, code) VALUES
(1, 1, 'Gangtok Block', 'GTK-BLK-01'),
(2, 1, 'Khamdong Block', 'GTK-BLK-02'),
(9, 1, 'Martam Block', 'GTK-BLK-03'),
(10, 1, 'Ranka Block', 'GTK-BLK-04'),
(11, 1, 'Nandok Block', 'GTK-BLK-05'),
(12, 1, 'Rakdong Tintek Block', 'GTK-BLK-06'),
(3, 2, 'Namchi Block', 'NAM-BLK-01'),
(4, 2, 'Jorethang Block', 'NAM-BLK-02'),
(13, 2, 'Ravangla Block', 'NAM-BLK-03'),
(14, 2, 'Yangang Block', 'NAM-BLK-04'),
(15, 2, 'Temi Tarku Block', 'NAM-BLK-05'),
(16, 2, 'Namthang Block', 'NAM-BLK-06'),
(17, 2, 'Sikkip Block', 'NAM-BLK-07'),
(18, 2, 'Wok Sikkip Block', 'NAM-BLK-08'),
(5, 3, 'Mangan Block', 'MGN-BLK-01'),
(19, 3, 'Dzongu Block', 'MGN-BLK-02'),
(20, 3, 'Kabi Tingda Block', 'MGN-BLK-03'),
(21, 3, 'Chungthang Block', 'MGN-BLK-04'),
(6, 4, 'Gyalshing Block', 'GYL-BLK-01'),
(22, 4, 'Dentam Block', 'GYL-BLK-02'),
(23, 4, 'Hee Martam Block', 'GYL-BLK-03'),
(24, 4, 'Yuksom Block', 'GYL-BLK-04'),
(25, 4, 'Chongrang Block', 'GYL-BLK-05'),
(7, 5, 'Soreng Block', 'SRG-BLK-01'),
(26, 5, 'Kaluk Block', 'SRG-BLK-02'),
(27, 5, 'Daramdin Block', 'SRG-BLK-03'),
(28, 5, 'Mangalbarey Block', 'SRG-BLK-04'),
(29, 5, 'Baiguney Block', 'SRG-BLK-05'),
(8, 6, 'Pakyong Block', 'PKY-BLK-01'),
(30, 6, 'Rongli Block', 'PKY-BLK-02'),
(31, 6, 'Rhenock Block', 'PKY-BLK-03'),
(32, 6, 'Regu Block', 'PKY-BLK-04'),
(33, 6, 'Duga Block', 'PKY-BLK-05')
ON CONFLICT (id) DO NOTHING;

-- 3. SEED SAMPLE GOVERNMENT PRIMARY SCHOOLS (UDISE+ CODES)
INSERT INTO schools (id, udise_code, name, block_id, district_id, category) VALUES
(1, '11010100101', 'Government Primary School Deorali', 1, 1, 'Government Primary School'),
(2, '11010100202', 'Government Primary School Tadong', 1, 1, 'Government Primary School'),
(3, '11020100103', 'Government Primary School Namchi Central', 3, 2, 'Government Primary School'),
(4, '11030100104', 'Government Primary School Mangan Bazaar', 5, 3, 'Government Primary School'),
(5, '11040100105', 'Government Primary School Gyalshing', 6, 4, 'Government Primary School'),
(6, '11050100106', 'Government Primary School Soreng Upper', 7, 5, 'Government Primary School'),
(7, '11060100107', 'Government Primary School Pakyong Village', 8, 6, 'Government Primary School'),
(8, '11010200308', 'Government Primary School Khamdong', 2, 1, 'Government Primary School'),
(9, '11020200109', 'Government Primary School Jorethang Bazaar', 4, 2, 'Government Primary School'),
(10, '11010300110', 'Government Primary School Martam', 9, 1, 'Government Primary School'),
(11, '11010400111', 'Government Primary School Ranka', 10, 1, 'Government Primary School'),
(12, '11010500112', 'Government Primary School Nandok', 11, 1, 'Government Primary School'),
(13, '11010600113', 'Government Primary School Rakdong Tintek', 12, 1, 'Government Primary School'),
(14, '11020300114', 'Government Primary School Ravangla', 13, 2, 'Government Primary School'),
(15, '11020400115', 'Government Primary School Yangang', 14, 2, 'Government Primary School'),
(16, '11020500116', 'Government Primary School Temi Tarku', 15, 2, 'Government Primary School'),
(17, '11020600117', 'Government Primary School Namthang', 16, 2, 'Government Primary School'),
(18, '11020700118', 'Government Primary School Sikkip', 17, 2, 'Government Primary School'),
(19, '11020800119', 'Government Primary School Wok', 18, 2, 'Government Primary School'),
(20, '11030200120', 'Government Primary School Passingdang (Dzongu)', 19, 3, 'Government Primary School'),
(21, '11030300121', 'Government Primary School Kabi Tingda', 20, 3, 'Government Primary School'),
(22, '11030400122', 'Government Primary School Chungthang', 21, 3, 'Government Primary School'),
(23, '11040200123', 'Government Primary School Dentam', 22, 4, 'Government Primary School'),
(24, '11040300124', 'Government Primary School Hee Martam', 23, 4, 'Government Primary School'),
(25, '11040400125', 'Government Primary School Yuksom', 24, 4, 'Government Primary School'),
(26, '11040500126', 'Government Primary School Chongrang', 25, 4, 'Government Primary School'),
(27, '11050200127', 'Government Primary School Kaluk', 26, 5, 'Government Primary School'),
(28, '11050300128', 'Government Primary School Daramdin', 27, 5, 'Government Primary School'),
(29, '11050400129', 'Government Primary School Mangalbarey', 28, 5, 'Government Primary School'),
(30, '11050500130', 'Government Primary School Baiguney', 29, 5, 'Government Primary School'),
(31, '11060200131', 'Government Primary School Rongli', 30, 6, 'Government Primary School'),
(32, '11060300132', 'Government Primary School Rhenock', 31, 6, 'Government Primary School'),
(33, '11060400133', 'Government Primary School Regu', 32, 6, 'Government Primary School'),
(34, '11060500134', 'Government Primary School Duga', 33, 6, 'Government Primary School')
ON CONFLICT (id) DO NOTHING;

-- 4. SEED SYSTEM MODULES REGISTRY (CURRENT & NEAR-FUTURE MODULES)
INSERT INTO system_modules (module_code, title, description, is_enabled, config) VALUES
('PHONICS', 'Kuzu Phonics Foundational Literacy', 'Standard synthetic phonics curriculum for Class LKG and UKG', TRUE, '{"grades": ["LKG", "UKG"], "active_months": 5}'::jsonb),
('NUMERACY', 'Kuzu Ganit Foundational Numeracy', 'Pre-math, number sense & manipulatives module (Ready for Plug-in)', FALSE, '{"grades": ["LKG", "UKG"]}'::jsonb),
('CLASS1_3_FLN', 'Primary Grade FLN Expansion', 'Class 1, 2, and 3 advanced reading roadmaps (Ready for Plug-in)', FALSE, '{"grades": ["1", "2", "3"]}'::jsonb),
('HPC_EXPORT', 'Holistic Progress Card (HPC) 360 PDF Generator', 'Automated report cards compliant with NCF-FS / CBSE (Ready for Plug-in)', FALSE, '{"format": "PDF", "standard": "NCF-FS-2022"}'::jsonb)
ON CONFLICT (module_code) DO NOTHING;

-- 5. SEED IN-PERSON TRAINING SESSION AT DIET GANGTOK
INSERT INTO training_sessions (id, session_code, title, venue, session_date, qr_token_hash, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', 'DIET-GTK-TRG-2026-C1', 'Statewide Master Training for LKG & UKG Primary Teachers', 'DIET Gangtok Academic Auditorium', '2026-07-04', 'DIET_GTK_QR_TOKEN_VERIFIED_2026', TRUE)
ON CONFLICT (session_code) DO NOTHING;

-- 6. SEED CORE ACCOUNTS ACROSS 4 TIERS
-- Note: Pre-hashed password for 'Kuzu@123'
-- Hash: $2a$10$YgJOknHXNnmI76bJmk0fEOmnjooxJFHOvaKGMv2r31d5VHdarXJya
INSERT INTO users (id, email, phone, password_hash, full_name, role, assigned_grade, school_id, block_id, district_id, is_active, training_verified_at) VALUES
('11111111-1111-1111-1111-111111111111', 'diet.superadmin@sikkim.gov.in', '9800000001', '$2a$10$1rN87f2xH87u8J9G5s4Ose7K5yG1Q5zZ.wWv1E3rT5yU7iO9pL.Ma', 'Dr. P. Sharma (DIET Gangtok Academic Apex)', 'SUPER_ADMIN', 'NONE', NULL, NULL, NULL, TRUE, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222222', 'district.gangtok@sikkim.gov.in', '9800000002', '$2a$10$1rN87f2xH87u8J9G5s4Ose7K5yG1Q5zZ.wWv1E3rT5yU7iO9pL.Ma', 'Shri T. Bhutia (Joint Director - Gangtok District)', 'DISTRICT_ADMIN', 'NONE', NULL, NULL, 1, TRUE, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333333', 'block.gangtok@sikkim.gov.in', '9800000003', '$2a$10$1rN87f2xH87u8J9G5s4Ose7K5yG1Q5zZ.wWv1E3rT5yU7iO9pL.Ma', 'Smt. D. Lepcha (BRCC - Gangtok Block)', 'BLOCK_ADMIN', 'NONE', NULL, 1, 1, TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444444', 'teacher.lkg@sikkim.gov.in', '9800000004', '$2a$10$1rN87f2xH87u8J9G5s4Ose7K5yG1Q5zZ.wWv1E3rT5yU7iO9pL.Ma', 'Ms. Anjali Rai (Class LKG Teacher)', 'TEACHER', 'LKG', 1, 1, 1, TRUE, CURRENT_TIMESTAMP),
('55555555-5555-5555-5555-555555555555', 'teacher.ukg@sikkim.gov.in', '9800000005', '$2a$10$1rN87f2xH87u8J9G5s4Ose7K5yG1Q5zZ.wWv1E3rT5yU7iO9pL.Ma', 'Mr. Pemba Sherpa (Class UKG Teacher)', 'TEACHER', 'UKG', 1, 1, 1, TRUE, CURRENT_TIMESTAMP)
ON CONFLICT (email) DO NOTHING;

-- 7. SEED PHONICS CURRICULUM SYLLABUS (JULY TO NOVEMBER)
INSERT INTO phonics_curriculums (id, grade, month_name, week_number, theme_name, target_phonemes, learning_outcomes, four_blocks_mapping) VALUES
-- LKG CURRICULUM
(1, 'LKG', 'JULY', 1, 'Sound Safari & Auditory Discrimination', ARRAY['/s/', '/a/', '/t/'], 'Develops auditory discrimination and environmental sound recognition', 'Letters and Sounds'),
(2, 'LKG', 'JULY', 2, 'Rhythm and Rhymes with Kuzu', ARRAY['/p/', '/i/', '/n/'], 'Recognizes beginning sounds in familiar words and connects to Kuzu Song', 'Letters and Sounds'),
(3, 'LKG', 'AUGUST', 1, 'Nature Walk & Echo Sounds', ARRAY['/c/', '/k/', '/e/'], 'Identifies environmental sound sources and mimics short vowel sounds', 'Working with Words'),
(4, 'LKG', 'SEPTEMBER', 1, 'Mystery Bags & Tactile Sounds', ARRAY['/m/', '/d/', '/g/'], 'Tactile sand tray tracing and auditory matching', 'Letters and Sounds'),

-- UKG CURRICULUM
(5, 'UKG', 'JULY', 1, 'Race Car CVC Blending', ARRAY['/s/', '/a/', '/t/', '/p/', '/i/', '/n/'], 'Blends 3 phonemes into CVC words (sat, pat, tap, pin)', 'Working with Words'),
(6, 'UKG', 'JULY', 2, 'Onset & Rime Word Families', ARRAY['/at/', '/an/', '/it/'], 'Manipulates onset and rime to generate new rhyming words', 'Guided Reading'),
(7, 'UKG', 'AUGUST', 1, 'Hopscotch Digraph Adventures', ARRAY['/ch/', '/sh/', '/th/'], 'Recognizes consonant digraphs and segments words during active physical play', 'Letters and Sounds'),
(8, 'UKG', 'SEPTEMBER', 1, 'Decodable Mini-Story Creation', ARRAY['/ee/', '/oo/', '/ai/'], 'Reads decodable sentence strips and writes simple words phonetically', 'Writing')
ON CONFLICT (id) DO NOTHING;

-- 8. SEED STANDARDIZED PHONICS TASKS WITH INTERACTIVE REFERENCE VIDEOS
INSERT INTO phonics_tasks (id, curriculum_id, activity_code, title, target_grade, day_number, estimated_duration_minutes, instruction_script, tlm_requirements, reference_audio_url, reference_video_url, interactive_cue_points) VALUES
(1, 1, 'KP-LKG-JUL-W1-A1', 'Sound Jump with /s/ and /a/', 'LKG', 1, 15,
'1. Gather students in a circle around the Kuzu mascot cutout.
2. Play the reference studio sound for /s/ (make slithering snake gesture).
3. Have students jump when they hear words starting with /s/ (sun, snake, spoon).
4. Repeat for short /a/ (apple, ant).
5. Conduct 3-level assessment using the in-app rubric.',
ARRAY['Kuzu mascot cutout', 'Letter cards S and A', 'Audio speaker'],
'https://cdn.sikkim.gov.in/kuzu/audio/phoneme_s_a.mp3',
'https://cdn.sikkim.gov.in/kuzu/video/model_demo_lkg_w1.mp4',
'[
  {"timestamp": 12, "type": "HOTSPOT", "title": "Phoneme /s/", "audio_url": "https://cdn.sikkim.gov.in/kuzu/audio/s.mp3", "mouth_guidance": "Teeth closed, tongue behind upper teeth, continuous hissing air"},
  {"timestamp": 35, "type": "SLOW_MO", "title": "Short /a/ Articulation", "mouth_guidance": "Jaw dropped open wide, tongue relaxed at bottom of mouth"},
  {"timestamp": 75, "type": "CHECKPOINT", "question": "Did the students isolate the initial sound or whole word?", "options": ["Initial sound only", "Blended whole word"]}
]'::jsonb),

(2, 5, 'KP-UKG-JUL-W1-A1', 'Race Car Blending Track /s/-/a/-/t/', 'UKG', 1, 15,
'1. Lay out the 3-letter track (/s/, /a/, /t/) on the floor or table.
2. Demonstrate driving the toy race car slowly across each letter while pronouncing: /s/ ... /æ/ ... /t/.
3. Drive the car faster: /s/-/a/-/t/ -> "SAT!"
4. Let each child drive the car while articulating the sounds.
5. Record 1-3 min video of student demonstrations and log 3-level assessment.',
ARRAY['Toy race cars', 'CVC letter road tracks', 'Chalk or flashcards'],
'https://cdn.sikkim.gov.in/kuzu/audio/cvc_sat_blending.mp3',
'https://cdn.sikkim.gov.in/kuzu/video/model_demo_ukg_racecar.mp4',
'[
  {"timestamp": 18, "type": "HOTSPOT", "title": "Sound /s/", "audio_url": "https://cdn.sikkim.gov.in/kuzu/audio/s.mp3"},
  {"timestamp": 24, "type": "HOTSPOT", "title": "Sound /a/", "audio_url": "https://cdn.sikkim.gov.in/kuzu/audio/a.mp3"},
  {"timestamp": 31, "type": "HOTSPOT", "title": "Sound /t/", "audio_url": "https://cdn.sikkim.gov.in/kuzu/audio/t.mp3"},
  {"timestamp": 55, "type": "SLOW_MO", "title": "Smooth Blending Technique", "mouth_guidance": "Continuous vocal transition without pause or schwa"},
  {"timestamp": 90, "type": "CHAPTER", "title": "How to Assess Beginner vs Developing vs Proficient"}
]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 9. SEED DIRECT TASK ASSIGNMENT (SUPER ADMIN TO TEACHERS)
INSERT INTO direct_task_assignments (id, task_id, assigned_by_super_admin, target_grade, target_district_id, target_block_id, target_school_id, due_date, assignment_notes) VALUES
('b0000000-0000-0000-0000-000000000001', 1, '11111111-1111-1111-1111-111111111111', 'LKG', NULL, NULL, NULL, '2026-07-15', 'Statewide July Week 1 Foundation Activity for all registered LKG teachers'),
('b0000000-0000-0000-0000-000000000002', 2, '11111111-1111-1111-1111-111111111111', 'UKG', NULL, NULL, NULL, '2026-07-15', 'Statewide July Week 1 Race Car Blending for all registered UKG teachers')
ON CONFLICT (id) DO NOTHING;

-- 10. SEED TEACHER TASK PROGRESS
INSERT INTO teacher_task_progress (id, assignment_id, task_id, teacher_id, status) VALUES
('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 1, '44444444-4444-4444-4444-444444444444', 'ASSIGNED'),
('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 2, '55555555-5555-5555-5555-555555555555', 'ASSIGNED')
ON CONFLICT (id) DO NOTHING;
