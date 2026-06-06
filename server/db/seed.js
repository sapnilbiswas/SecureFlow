/**
 * @fileoverview Database seed script
 * Seeds: 1 admin user, 50 sample transactions, 5 fraud cases
 *
 * Usage: node server/db/seed.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const User = require('../models/User.model');
const Transaction = require('../models/Transaction.model');
const Case = require('../models/Case.model');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/secureflow';

// ─── Sample Data Generators ───────────────
const merchants = [
  { name: 'Amazon', category: 'online' },
  { name: 'Walmart', category: 'retail' },
  { name: 'Starbucks', category: 'restaurant' },
  { name: 'Shell Gas Station', category: 'utilities' },
  { name: 'Netflix', category: 'entertainment' },
  { name: 'CVS Pharmacy', category: 'healthcare' },
  { name: 'Delta Airlines', category: 'travel' },
  { name: 'Casino Royale', category: 'gambling' },
  { name: 'Crypto Exchange', category: 'crypto' },
  { name: 'Whole Foods', category: 'grocery' },
];

const countries = ['US', 'US', 'US', 'US', 'US', 'GB', 'NG', 'RU', 'CN', 'BR'];
const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'London', 'Lagos', 'Moscow', 'Beijing', 'São Paulo', 'Miami'];
const riskLevels = ['low', 'low', 'low', 'medium', 'medium', 'high', 'high', 'critical', 'critical', 'low'];

const randomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(2));

const generateTransaction = (userId, index) => {
  const merchant = randomElement(merchants);
  const countryIndex = Math.floor(Math.random() * countries.length);
  const riskLevel = riskLevels[Math.floor(Math.random() * riskLevels.length)];

  let riskScore;
  let status;
  switch (riskLevel) {
    case 'low': riskScore = randomInt(5, 30); status = 'approved'; break;
    case 'medium': riskScore = randomInt(31, 60); status = 'approved'; break;
    case 'high': riskScore = randomInt(61, 85); status = 'flagged'; break;
    case 'critical': riskScore = randomInt(86, 99); status = 'blocked'; break;
    default: riskScore = 50; status = 'approved';
  }

  const amount = riskLevel === 'critical'
    ? randomFloat(5000, 25000)
    : riskLevel === 'high'
    ? randomFloat(500, 8000)
    : randomFloat(5, 500);

  const daysAgo = randomInt(0, 30);
  const timestamp = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  return {
    transactionId: `TXN-${Date.now()}-${index}-${uuidv4().slice(0, 8).toUpperCase()}`,
    userId,
    amount,
    currency: 'USD',
    merchantName: merchant.name,
    merchantCategory: merchant.category,
    location: {
      country: countries[countryIndex],
      city: cities[countryIndex],
      ipAddress: `${randomInt(1, 254)}.${randomInt(1, 254)}.${randomInt(1, 254)}.${randomInt(1, 254)}`,
      coordinates: {
        lat: randomFloat(-90, 90),
        lng: randomFloat(-180, 180),
      },
    },
    deviceFingerprint: `fp_${Math.random().toString(36).substr(2, 16)}`,
    timestamp,
    status,
    riskScore,
    riskLevel,
    geminiExplanation: riskLevel === 'low'
      ? 'Transaction appears normal based on user history and location patterns.'
      : riskLevel === 'medium'
      ? 'Some unusual patterns detected — transaction differs slightly from user baseline.'
      : riskLevel === 'high'
      ? 'Multiple risk factors identified including unusual amount and location deviation.'
      : 'Critical fraud indicators present — transaction pattern matches known fraud signatures.',
    geminiReasoning:
      riskLevel === 'low'
        ? ['Amount within normal range', 'Known merchant category', 'Familiar location']
        : riskLevel === 'medium'
        ? ['Amount slightly above average', 'New merchant category', 'Transaction at unusual hour']
        : riskLevel === 'high'
        ? ['Large amount exceeds historical average', 'Foreign country transaction', 'New device fingerprint']
        : ['Extremely high amount', 'High-risk merchant category', 'Foreign country + unusual hour', 'Velocity breach detected'],
    flags:
      riskLevel === 'critical'
        ? ['large_amount', 'geo_anomaly', 'new_device', 'high_risk_merchant']
        : riskLevel === 'high'
        ? ['large_amount', 'foreign_transaction', 'new_device']
        : riskLevel === 'medium'
        ? ['unusual_hour']
        : [],
    processedAt: new Date(timestamp.getTime() + 5000),
  };
};

// ─── Seed Function ────────────────────────
const seed = async () => {
  console.log('\n🌱 Starting SecureFlow database seed...\n');

  await mongoose.connect(MONGODB_URI);
  console.log(`✓ Connected to MongoDB: ${MONGODB_URI}`);

  // ── Clear existing data ────────────────
  await Promise.all([
    User.deleteMany({}),
    Transaction.deleteMany({}),
    Case.deleteMany({}),
  ]);
  console.log('✓ Cleared existing data');

  // ── Create admin user ──────────────────
  const adminUser = new User({
    email: 'admin@secureflow.com',
    fullName: 'Admin User',
    role: 'admin',
    isActive: true,
  });
  await adminUser.setPassword('Admin@123');
  await adminUser.save();
  console.log(`✓ Admin user created: admin@secureflow.com / Admin@123`);

  // ── Create analyst user ────────────────
  const analystUser = new User({
    email: 'analyst@secureflow.com',
    fullName: 'Jane Analyst',
    role: 'analyst',
    isActive: true,
  });
  await analystUser.setPassword('Analyst@123');
  await analystUser.save();
  console.log(`✓ Analyst user created: analyst@secureflow.com / Analyst@123`);

  // ── Create viewer user ─────────────────
  const viewerUser = new User({
    email: 'viewer@secureflow.com',
    fullName: 'Bob Viewer',
    role: 'viewer',
    isActive: true,
  });
  await viewerUser.setPassword('Viewer@123');
  await viewerUser.save();
  console.log(`✓ Viewer user created: viewer@secureflow.com / Viewer@123`);

  // ── Create 50 transactions ─────────────
  const transactionDocs = [];
  for (let i = 0; i < 50; i++) {
    const userId = i % 3 === 0 ? adminUser._id : i % 3 === 1 ? analystUser._id : viewerUser._id;
    transactionDocs.push(generateTransaction(userId, i));
    // Tiny delay to avoid duplicate transactionId on same millisecond
    await new Promise((r) => setTimeout(r, 5));
  }

  const insertedTransactions = await Transaction.insertMany(transactionDocs);
  console.log(`✓ Created ${insertedTransactions.length} sample transactions`);

  // ── Create Graph Collision & Biometric Anomalies ──
  const sharedDeviceFp = `fp_collusion_${Math.random().toString(36).substr(2, 8)}`;
  const sharedIp = `192.168.100.${randomInt(1, 20)}`;
  
  const anomalyDocs = [
    // 1. Shared Device across 3 users (GRAPH_SHARED_DEVICE)
    generateTransaction(adminUser._id, 100),
    generateTransaction(analystUser._id, 101),
    generateTransaction(viewerUser._id, 102),
    // 2. IP Velocity (GRAPH_IP_VELOCITY_BREACH)
    generateTransaction(adminUser._id, 103),
    generateTransaction(analystUser._id, 104),
    generateTransaction(viewerUser._id, 105),
  ];

  // Modify anomalies to trigger graph checks and biometrics
  anomalyDocs[0].deviceFingerprint = sharedDeviceFp;
  anomalyDocs[1].deviceFingerprint = sharedDeviceFp;
  anomalyDocs[2].deviceFingerprint = sharedDeviceFp;
  
  anomalyDocs[3].location.ipAddress = sharedIp;
  anomalyDocs[4].location.ipAddress = sharedIp;
  anomalyDocs[5].location.ipAddress = sharedIp;

  // Add Bot Behavior to the last one
  anomalyDocs[5].biometrics = {
    botProbability: 0.95,
    timeToSubmit: 200,
    mouseVelocityVariance: 0,
    backspaceCount: 0
  };
  anomalyDocs[5].status = 'blocked';
  anomalyDocs[5].riskScore = 99;
  anomalyDocs[5].geminiReasoning.push('Bot-like interaction speed');

  // Add Unfamiliar Typing to another
  anomalyDocs[4].biometrics = {
    botProbability: 0.1,
    timeToSubmit: 45000,
    mouseVelocityVariance: 950,
    backspaceCount: 15
  };
  anomalyDocs[4].status = 'flagged';
  anomalyDocs[4].riskScore = 88;
  anomalyDocs[4].geminiReasoning.push('Highly erratic typing and mouse movement');

  const insertedAnomalies = await Transaction.insertMany(anomalyDocs);
  console.log(`✓ Created ${insertedAnomalies.length} graph collision & biometric anomaly transactions`);

  const allTransactions = [...insertedTransactions, ...insertedAnomalies];

  // ── Create 5 fraud cases ───────────────
  const flaggedTransactions = allTransactions.filter(
    (t) => t.status === 'flagged' || t.status === 'blocked'
  );

  const caseTitles = [
    'Suspicious high-value international transfer',
    'Multiple rapid transactions — velocity breach detected',
    'New device + foreign country pattern',
    'High-risk merchant category transaction',
    'Critical fraud pattern — immediate review required',
  ];

  const caseDescriptions = [
    'Transaction flagged due to unusually large amount transferred to a foreign merchant. User has no prior international transaction history.',
    'System detected 6 transactions within a 10-minute window from the same user, triggering velocity breach protocols.',
    'Transaction originated from an unrecognized device fingerprint while the user appears to be in a foreign country.',
    'Transaction at a known high-risk merchant category (gambling/crypto). Requires manual verification of user intent.',
    'Multiple critical risk indicators present simultaneously. Immediate analyst review and potential account suspension recommended.',
  ];

  for (let i = 0; i < 5; i++) {
    const txn = flaggedTransactions[i] || insertedTransactions[i];
    await Case.create({
      transactionId: txn._id,
      createdBy: adminUser._id,
      assignedTo: analystUser._id,
      status: 'open',
      priority: i < 2 ? 'critical' : i < 4 ? 'high' : 'medium',
      title: caseTitles[i],
      description: caseDescriptions[i],
      timeline: [
        {
          action: 'Case created by system',
          performedBy: adminUser._id,
          note: `Auto-created during seeding. Risk score: ${txn.riskScore}`,
          timestamp: new Date(),
        },
      ],
    });
  }
  console.log('✓ Created 5 fraud cases');

  // ─── Summary ──────────────────────────
  console.log('\n═══════════════════════════════════');
  console.log('🎉 Database seeded successfully!');
  console.log('═══════════════════════════════════');
  console.log('\nLogin credentials:');
  console.log('  Admin:   admin@secureflow.com    / Admin@123');
  console.log('  Analyst: analyst@secureflow.com  / Analyst@123');
  console.log('  Viewer:  viewer@secureflow.com   / Viewer@123');
  console.log('\nData created:');
  console.log(`  Users:        3`);
  console.log(`  Transactions: ${insertedTransactions.length}`);
  console.log(`  Cases:        5\n`);

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('\n❌ Seed failed:', err);
  process.exit(1);
});
