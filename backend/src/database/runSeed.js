const fs = require('fs');
const path = require('path');
const { resetStore, testConnection, pool } = require('./db');

async function seedDatabase() {
  console.log('[Seed] Initializing Kuzu Phonics Statewide Database Seed...');
  const store = resetStore();
  console.log(`[Seed] Persistent store seeded with:
  - ${store.districts.length} Sikkim Districts
  - ${store.blocks.length} Educational Blocks
  - ${store.schools.length} Government Primary Schools
  - ${store.users.length} Role-Based Users (Super, District, Block, Teachers)
  - ${store.students.length} Enrolled LKG & UKG Students
  - ${store.phonemes_library.length} Standard English Phonemes
  - ${store.phonics_curriculums.length} Monthly Curriculum Modules (July–November)
  - ${store.phonics_tasks.length} Standardized Classroom Phonics Tasks`);

  const pgConnected = await testConnection();
  if (pgConnected && pool) {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(sql);
    console.log('[Seed] PostgreSQL 16 schema and RLS policies applied successfully.');
  }

  process.exit(0);
}

seedDatabase().catch(err => {
  console.error('[Seed Error]', err);
  process.exit(1);
});

