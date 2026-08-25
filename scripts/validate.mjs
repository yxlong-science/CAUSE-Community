import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bundleRoot = path.join(repoRoot, 'bundle');

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, canonicalize(entry)]),
  );
}

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function assertMarkdown(name, content) {
  invariant(content.trim().length > 0, `${name} is empty`);
  invariant(Buffer.byteLength(content, 'utf8') <= 40 * 1024, `${name} exceeds 40 KiB`);
  invariant(content.split(/\r?\n/).length <= 1500, `${name} exceeds 1500 lines`);
  invariant(!content.includes('\0'), `${name} contains NUL`);
  invariant(!/[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u.test(content), `${name} contains hidden text controls`);
  invariant(/^\s*#\s+\S/m.test(content), `${name} needs a top-level heading`);
}

const manifest = JSON.parse(read('bundle/manifest.json'));
const knowledgeText = read('bundle/knowledge.json');
const knowledge = JSON.parse(knowledgeText);
const rules = read('bundle/v2g_inference_rules.md');
const examples = read('bundle/v2g_inference_examples.md');

assertMarkdown('v2g_inference_rules.md', rules);
assertMarkdown('v2g_inference_examples.md', examples);
invariant(Buffer.byteLength(rules, 'utf8') + Buffer.byteLength(examples, 'utf8') <= 80 * 1024, 'paired Markdown exceeds 80 KiB');

invariant(knowledge.schemaVersion === 1, 'knowledge.schemaVersion must be 1');
invariant(knowledge.apiVersion === 'cause-inference-items/v1', 'unexpected knowledge API');
invariant(knowledge.compilerVersion === 1, 'unexpected compiler version');

const definitions = [
  ['principles', 'GP', ['bodyMarkdown']],
  ['pitfalls', 'PF', ['bodyMarkdown', 'relatedPrincipleIds']],
  ['patterns', 'EX', ['fields', 'relatedPrincipleIds', 'relatedPitfallIds']],
  ['lessons', 'KL', ['bodyMarkdown', 'sourcePatternIds']],
];
const items = [];
const activeIds = new Set();
const seenIds = new Set();

for (const [collection, prefix, requiredFields] of definitions) {
  invariant(Array.isArray(knowledge[collection]), `${collection} must be an array`);
  invariant(knowledge[collection].length <= 256, `${collection} exceeds 256 items`);
  for (const item of knowledge[collection]) {
    invariant(item && typeof item === 'object' && !Array.isArray(item), `${collection} contains a non-object`);
    invariant(new RegExp(`^${prefix}-[0-9]{4}$`).test(item.id), `${item.id ?? collection} has an invalid ID`);
    invariant(item.number === Number(item.id.slice(3)), `${item.id} number does not match its ID`);
    invariant(!seenIds.has(item.id), `duplicate ID ${item.id}`);
    invariant(typeof item.title === 'string' && item.title.trim() && item.title.length <= 240, `${item.id} has an invalid title`);
    invariant(item.status === 'active' || item.status === 'retired', `${item.id} has an invalid status`);
    for (const field of requiredFields) invariant(field in item, `${item.id} is missing ${field}`);
    if (prefix === 'EX') {
      const names = ['scenarioMarkdown', 'screeningMarkdown', 'deepDiveMarkdown', 'narrativeMarkdown', 'inferenceMarkdown', 'takeawayMarkdown', 'referencesMarkdown'];
      invariant(item.fields && names.every((name) => typeof item.fields[name] === 'string' && item.fields[name].trim()), `${item.id} has incomplete pattern fields`);
    }
    seenIds.add(item.id);
    if (item.status === 'active') activeIds.add(item.id);
    items.push(item);
  }
}

invariant(knowledge.principles.some((item) => item.status === 'active'), 'at least one active principle is required');
invariant(knowledge.pitfalls.some((item) => item.status === 'active'), 'at least one active pitfall is required');
invariant(knowledge.patterns.some((item) => item.status === 'active'), 'at least one active pattern is required');

for (const item of items) {
  for (const field of ['relatedPrincipleIds', 'relatedPitfallIds', 'sourcePatternIds']) {
    if (!(field in item)) continue;
    invariant(Array.isArray(item[field]) && item[field].length <= 64, `${item.id}.${field} is invalid`);
    invariant(new Set(item[field]).size === item[field].length, `${item.id}.${field} contains duplicates`);
    for (const target of item[field]) invariant(activeIds.has(target), `${item.id} references inactive or missing ${target}`);
  }
}

invariant(Array.isArray(knowledge.tombstones), 'tombstones must be an array');
const tombstoneIds = new Set();
for (const tombstone of knowledge.tombstones) {
  invariant(/^(GP|PF|EX|KL)-[0-9]{4}$/.test(tombstone.id), 'invalid tombstone ID');
  invariant(!tombstoneIds.has(tombstone.id), `duplicate tombstone ${tombstone.id}`);
  invariant(/^[a-f0-9]{64}$/.test(tombstone.previousContentSha256), `${tombstone.id} has an invalid previous hash`);
  tombstoneIds.add(tombstone.id);
}

const rulesSha256 = sha256(rules);
const examplesSha256 = sha256(examples);
const bundleSha256 = sha256(`cause-inference/v1\n${rulesSha256}\n${examplesSha256}\n`);
const knowledgeSha256 = sha256(JSON.stringify(canonicalize(knowledge)));

invariant(manifest.schemaVersion === 1, 'manifest.schemaVersion must be 1');
invariant(manifest.apiVersion === 'cause-inference/v1', 'unexpected bundle API');
invariant(manifest.knowledgeApiVersion === knowledge.apiVersion, 'knowledge API mismatch');
invariant(manifest.compilerVersion === knowledge.compilerVersion, 'compiler version mismatch');
invariant(manifest.rulesSha256 === rulesSha256, 'rules hash mismatch');
invariant(manifest.examplesSha256 === examplesSha256, 'examples hash mismatch');
invariant(manifest.bundleSha256 === bundleSha256, 'bundle hash mismatch');
invariant(manifest.knowledgeSha256 === knowledgeSha256, 'knowledge hash mismatch');

const counts = Object.fromEntries(definitions.map(([collection]) => [collection, knowledge[collection].length]));
counts.tombstones = knowledge.tombstones.length;
invariant(JSON.stringify(manifest.counts) === JSON.stringify(counts), 'manifest counts mismatch');

console.log(`CAUSE Community bundle valid: ${bundleSha256}`);
console.log(`Items: ${counts.principles} principles, ${counts.pitfalls} pitfalls, ${counts.patterns} patterns, ${counts.lessons} lessons, ${counts.tombstones} tombstones`);
