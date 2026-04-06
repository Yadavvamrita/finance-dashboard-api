require('dotenv').config();
const { connectDb, closeDb } = require('../models/database');
const User = require('../models/User');
const FinancialRecord = require('../models/FinancialRecord');

//  Fix #5: use same VALID_CATEGORIES as route validation
const VALID_CATEGORIES = {
  income:  ['salary', 'freelance', 'investment', 'rental', 'other_income'],
  expense: ['food', 'transport', 'housing', 'utilities', 'healthcare',
            'entertainment', 'education', 'shopping', 'travel', 'other_expense']
};

const USERS = [
  { name: 'Alice Admin',   email: 'admin@example.com',   password: 'password123', role: 'admin' },
  { name: 'Ana Analyst',   email: 'analyst@example.com', password: 'password123', role: 'analyst' },
  { name: 'Victor Viewer', email: 'viewer@example.com',  password: 'password123', role: 'viewer' }
];

const NOTES = ['Q1 payment', 'Monthly recurring', 'One-time purchase', 'Annual fee', 'Client project', null];

function randomBetween(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}
function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

async function seed() {
  await connectDb();
  console.log('🌱 Seeding database...');

  await FinancialRecord.deleteMany({});
  await User.deleteMany({});

  const users = await User.insertMany(USERS);
  for (const u of USERS) console.log(`  ✓ Created ${u.role}: ${u.email} / ${u.password}`);

  const records = [];
  for (let i = 0; i < 120; i++) {
    const type = Math.random() > 0.4 ? 'expense' : 'income';
    records.push({
      amount:    type === 'income' ? randomBetween(500, 8000) : randomBetween(20, 2000),
      type,
      category:  randomFrom(VALID_CATEGORIES[type]),
      date:      daysAgo(Math.floor(Math.random() * 90)),
      notes:     randomFrom(NOTES),
      createdBy: randomFrom(users)._id
    });
  }
  await FinancialRecord.insertMany(records);
  console.log('  ✓ Created 120 financial records (last 90 days)');
  console.log('\n✅ Seed complete. Start the server with: npm start');
}

seed().catch(console.error).finally(closeDb);
