const pool = require('../src/config/database');

async function runMigration() {
  console.log('Checking PostgreSQL (Supabase) schema & demo accounts...');

  const { rows: cols } = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports'
  `);
  const existingCols = cols.map((c) => c.column_name.toLowerCase());

  if (!existingCols.includes('photo_url')) {
    console.log('Adding column photo_url to reports...');
    await pool.query('ALTER TABLE reports ADD COLUMN photo_url TEXT NULL');
  }

  if (!existingCols.includes('evidence_photo_url')) {
    console.log('Adding column evidence_photo_url to reports...');
    await pool.query('ALTER TABLE reports ADD COLUMN evidence_photo_url TEXT NULL');
  }

  const avatarBase = ['https:/', 'ui-avatars.com', 'api'].join('/');

  const { rows: mhsRows } = await pool.query(
    'SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1',
    ['mahasiswa@kampuscare.ac.id']
  );

  if (mhsRows.length === 0) {
    const { rows: nimTaken } = await pool.query(
      'SELECT id FROM users WHERE nim = $1 LIMIT 1',
      ['202410370110167']
    );
    const demoNim = nimTaken.length > 0 ? '202410370110001' : '202410370110167';

    await pool.query(
      `INSERT INTO users (name, nim, email, password_hash, major, avatar_url, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'mahasiswa')`,
      [
        'Fiqri Ridho F',
        demoNim,
        'mahasiswa@kampuscare.ac.id',
        '$2b$10$3SEb9tTbvEd90Y9ik/ZchOrinKUdcVhyB7fQ/44eoQXyN/qjmIBF2',
        'Teknik Informatika',
        `${avatarBase}/?name=Fiqri+Ridho+F&background=4F46E5&color=fff`,
      ]
    );
    console.log(`Demo account mahasiswa@kampuscare.ac.id created (NIM: ${demoNim}).`);
  } else {
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE LOWER(email) = $2',
      [
        '$2b$10$3SEb9tTbvEd90Y9ik/ZchOrinKUdcVhyB7fQ/44eoQXyN/qjmIBF2',
        'mahasiswa@kampuscare.ac.id',
      ]
    );
    console.log('Mahasiswa demo password hash verified.');
  }

  await pool.query(
    `INSERT INTO users (name, nim, email, password_hash, major, avatar_url, role)
     VALUES ($1, NULL, $2, $3, $4, $5, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [
      'Admin KampusCare',
      'admin@kampuscare.ac.id',
      '$2b$10$A3KCFU.iG2q9m5kN3VPpi.UiVeRhLc84VSvfq.UQIRJk3xqSk8M.a',
      'Administrator',
      `${avatarBase}/?name=Admin&background=4F46E5&color=fff`,
    ]
  );
  console.log('Admin demo account verified.');

  await pool.query(
    `SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1))`
  );
  await pool.query(
    `SELECT setval(pg_get_serial_sequence('classrooms', 'id'), COALESCE((SELECT MAX(id) FROM classrooms), 1))`
  );

  const { rows: users } = await pool.query('SELECT id, name, nim, email, role FROM users ORDER BY id ASC');
  console.log('Users in Supabase DB:', users);

  await pool.end();
  process.exit(0);
}

runMigration().catch((err) => {
  console.error('Migration execution failed:', err);
  process.exit(1);
});
