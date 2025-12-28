import Database from 'better-sqlite3';

const db = new Database('./database.db');

console.log('Seeding sports data...');

// Check if sports already exist
const existing = db.prepare('SELECT COUNT(*) as count FROM sports').get() as { count: number };

if (existing.count > 0) {
  console.log('Sports data already exists. Skipping seed.');
  db.close();
  process.exit(0);
}

// Basketball data
const basketball = {
  name: 'Basketball',
  positions: JSON.stringify(['Guard', 'Forward', 'Center']),
  actionTypes: JSON.stringify(['Shot', 'Assist', 'Rebound', 'Block', 'Steal', 'Turnover']),
};

// Volleyball data
const volleyball = {
  name: 'Volleyball',
  positions: JSON.stringify(['Libero', 'Setter', 'Outside Hitter', 'Middle Blocker', 'Opposite']),
  actionTypes: JSON.stringify(['Serve', 'Attack', 'Block', 'Dig', 'Set', 'Ace']),
};

// Insert sports
const insertStmt = db.prepare(`
  INSERT INTO sports (name, positions, action_types)
  VALUES (?, ?, ?)
`);

insertStmt.run(basketball.name, basketball.positions, basketball.actionTypes);
insertStmt.run(volleyball.name, volleyball.positions, volleyball.actionTypes);

console.log('✓ Seeded Basketball with positions:', JSON.parse(basketball.positions));
console.log('✓ Seeded Basketball with actions:', JSON.parse(basketball.actionTypes));
console.log('✓ Seeded Volleyball with positions:', JSON.parse(volleyball.positions));
console.log('✓ Seeded Volleyball with actions:', JSON.parse(volleyball.actionTypes));

db.close();
console.log('✓ Sports data seeded successfully!');
