import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: Record<string, { properties: Record<string, unknown>; required: string[] }>;
  firestore: Record<string, unknown>;
};

test('firestore.rules enforces global default-deny, disables collection listing, and prevents PII leakage', () => {
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  const listFalseMatches = rules.match(/allow list:\s*if false;/g) ?? [];
  assert.equal(listFalseMatches.length, 3, 'All collections (/users, /saves, /achievements) must block list queries');

  assert.doesNotMatch(rules, /\bemail\b/, 'Firestore rules must not reference or store PII email field');
  assert.equal('email' in blueprint.entities.UserProfile.properties, false);
  assert.equal('email' in blueprint.entities.GameSave.properties, false);
  assert.equal('email' in blueprint.entities.UserAchievements.properties, false);
});

test('firestore.rules enforces path-id validation, server timestamps, immutability, and Dirty Dozen invariants', () => {
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /function isValidUserAchievements\(data, userId\)/);
  assert.match(rules, /isValidId\(userId\)/);
  assert.match(rules, /isValidId\(saveId\)/);
  assert.match(rules, /isValidId\(achievementDocId\)/);
  assert.match(rules, /saveId == 'main'/);
  assert.match(rules, /achievementDocId == 'main'/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.schemaVersion == existing\(\)\.schemaVersion/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
  assert.match(rules, /\(!data\.wearingRaincoat \|\| data\.hasRaincoat\)/);
  assert.match(rules, /data\.snapshot\.keys\(\)\.size\(\) <= 40/);
  assert.match(rules, /data\.unlockedIds\.size\(\) == data\.unlockedCount/);
});

test('firestore.rules has exact schema parity with firebase-blueprint.json', () => {
  const userRequired = blueprint.entities.UserProfile.required;
  const saveRequired = blueprint.entities.GameSave.required;
  const achRequired = blueprint.entities.UserAchievements.required;
  for (const field of userRequired) {
    assert.ok(rules.includes(`'${field}'`), `Missing UserProfile field '${field}' in rules`);
  }
  for (const field of saveRequired) {
    assert.ok(rules.includes(`'${field}'`), `Missing GameSave field '${field}' in rules`);
  }
  for (const field of achRequired) {
    assert.ok(rules.includes(`'${field}'`), `Missing UserAchievements field '${field}' in rules`);
  }
  assert.ok('/users/{userId}' in blueprint.firestore);
  assert.ok('/users/{userId}/saves/{saveId}' in blueprint.firestore);
  assert.ok('/users/{userId}/achievements/{achievementDocId}' in blueprint.firestore);
});
