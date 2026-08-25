import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BUNDLE_API_VERSION = 'cause-inference/v1';
const KNOWLEDGE_API_VERSION = 'cause-inference-items/v1';
const RULES_FILENAME = 'v2g_inference_rules.md';
const EXAMPLES_FILENAME = 'v2g_inference_examples.md';
const KNOWLEDGE_FILENAME = 'knowledge.json';
const MANIFEST_FILENAME = 'manifest.json';
const MAX_MARKDOWN_BYTES = 40 * 1024;
const MAX_PAIR_BYTES = 80 * 1024;
const MAX_MARKDOWN_LINES = 1_500;
const MAX_MARKDOWN_LINE_BYTES = 4_096;
const MAX_KNOWLEDGE_BYTES = 1_000_000;
const COMMUNITY_BUNDLE_ID = /^community-[a-f0-9]{64}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const SAFE_BUNDLE_ID = /^(?:builtin|community)-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const HIDDEN_TEXT_CONTROLS = /[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bundleRoot = path.join(repoRoot, 'bundle');
const versionsRoot = path.join(bundleRoot, 'versions');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function combinedSha256(rulesSha256, examplesSha256) {
  return sha256(`${BUNDLE_API_VERSION}\n${rulesSha256}\n${examplesSha256}\n`);
}

// This byte-for-byte algorithm is shared with CAUSE's desktop publisher and
// runtime resolver. Property order and the explicit null notes value are part
// of the version identity contract.
function versionSha(input) {
  return sha256(JSON.stringify({
    apiVersion: BUNDLE_API_VERSION,
    createdAt: input.createdAt,
    contributor: input.contributor,
    ...(input.contributorGithubUrl ? { contributorGithubUrl: input.contributorGithubUrl } : {}),
    reviewer: input.reviewer,
    ...(input.reviewerGithubUrl ? { reviewerGithubUrl: input.reviewerGithubUrl } : {}),
    reviewedAt: input.reviewedAt,
    reviewConfirmed: input.reviewConfirmed,
    notes: input.notes ?? null,
    rulesSha256: input.rulesSha256,
    examplesSha256: input.examplesSha256,
    bundleSha256: input.bundleSha256,
    rulesBytes: input.rulesBytes,
    examplesBytes: input.examplesBytes,
  }));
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

function asRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}

function parseJson(bytes, label) {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`${label} is not valid JSON: ${detail}`);
  }
}

function within(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function realDirectory(directory, parentReal, label) {
  const stat = fs.lstatSync(directory);
  invariant(stat.isDirectory() && !stat.isSymbolicLink(), `${label} must be a real directory`);
  const real = fs.realpathSync(directory);
  if (parentReal) {
    invariant(within(parentReal, real) && path.dirname(real) === parentReal, `${label} escapes its parent directory`);
  }
  return real;
}

function realFile(filePath, parentReal, label) {
  const stat = fs.lstatSync(filePath);
  invariant(stat.isFile() && !stat.isSymbolicLink(), `${label} must be a real file`);
  const real = fs.realpathSync(filePath);
  invariant(within(parentReal, real) && path.dirname(real) === parentReal, `${label} escapes its parent directory`);
  return fs.readFileSync(filePath);
}

function hasUnpairedSurrogate(content) {
  for (let index = 0; index < content.length; index += 1) {
    const code = content.charCodeAt(index);
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = content.charCodeAt(index + 1);
      if (!(next >= 0xDC00 && next <= 0xDFFF)) return true;
      index += 1;
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      return true;
    }
  }
  return false;
}

function assertMetadata(value, field, maximum, required) {
  if (value === undefined && !required) return;
  invariant(typeof value === 'string', `${field} must be a string`);
  const trimmed = value.trim();
  invariant(!required || trimmed.length > 0, `${field} is required`);
  invariant(trimmed === value, `${field} must not contain surrounding whitespace`);
  invariant(trimmed.length <= maximum, `${field} exceeds ${maximum} characters`);
  invariant(!hasUnpairedSurrogate(trimmed), `${field} contains an unpaired surrogate`);
  invariant(!HIDDEN_TEXT_CONTROLS.test(trimmed), `${field} contains unsafe text controls`);
  invariant(!/<!--[\s\S]*?-->/.test(trimmed), `${field} contains a hidden HTML comment`);
}

function canonicalGithubProfileUrl(value) {
  if (typeof value !== 'string') return undefined;
  const usernamePattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
  try {
    const parsed = new URL(value);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (parsed.protocol !== 'https:'
      || parsed.hostname.toLocaleLowerCase() !== 'github.com'
      || parsed.port
      || parsed.username
      || parsed.password
      || parsed.search
      || parsed.hash
      || segments.length !== 1) return undefined;
    const username = segments[0];
    if (!username || !usernamePattern.test(username) || username.includes('--')) return undefined;
    return `https://github.com/${username}`;
  } catch {
    return undefined;
  }
}

function assertMarkdown(name, content) {
  invariant(content.trim().length > 0, `${name} is empty`);
  invariant(Buffer.byteLength(content, 'utf8') <= MAX_MARKDOWN_BYTES, `${name} exceeds 40 KiB`);
  const lines = content.split(/\r?\n/);
  invariant(lines.length <= MAX_MARKDOWN_LINES, `${name} exceeds 1500 lines`);
  invariant(lines.every((line) => Buffer.byteLength(line, 'utf8') <= MAX_MARKDOWN_LINE_BYTES), `${name} contains a line longer than 4096 bytes`);
  invariant(!content.includes('\0'), `${name} contains NUL`);
  invariant(!hasUnpairedSurrogate(content) && Buffer.from(content, 'utf8').toString('utf8') === content && !content.includes('\uFFFD'), `${name} is not clean UTF-8 text`);
  invariant(!/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(content), `${name} contains forbidden control characters`);
  invariant(!/[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u.test(content), `${name} contains hidden text controls`);
  invariant(!/<!--[\s\S]*?-->/.test(content), `${name} contains a hidden HTML comment`);
  invariant(/^\s*#\s+\S/m.test(content), `${name} needs a top-level heading`);
}

function assertKnowledgeMarkdown(name, content) {
  invariant(typeof content === 'string' && content.trim().length > 0, `${name} is empty`);
  invariant(Buffer.byteLength(content, 'utf8') <= MAX_MARKDOWN_BYTES, `${name} exceeds 40 KiB`);
  const lines = content.split(/\r?\n/);
  invariant(lines.length <= MAX_MARKDOWN_LINES, `${name} exceeds 1500 lines`);
  invariant(lines.every((line) => Buffer.byteLength(line, 'utf8') <= MAX_MARKDOWN_LINE_BYTES), `${name} contains a line longer than 4096 bytes`);
  invariant(!hasUnpairedSurrogate(content) && Buffer.from(content, 'utf8').toString('utf8') === content && !content.includes('\uFFFD'), `${name} is not clean UTF-8 text`);
  invariant(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(content), `${name} contains forbidden control characters`);
  invariant(!/[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u.test(content), `${name} contains hidden text controls`);
  invariant(!/<!--[\s\S]*?-->/.test(content), `${name} contains a hidden HTML comment`);
}

const definitions = [
  ['principles', 'GP', ['bodyMarkdown']],
  ['pitfalls', 'PF', ['bodyMarkdown', 'relatedPrincipleIds']],
  ['patterns', 'EX', ['fields', 'relatedPrincipleIds', 'relatedPitfallIds']],
  ['lessons', 'KL', ['bodyMarkdown', 'sourcePatternIds']],
];

function validateKnowledge(value, label) {
  const knowledge = asRecord(value);
  invariant(knowledge, `${label} must be an object`);
  invariant(knowledge.schemaVersion === 1, `${label}.schemaVersion must be 1`);
  invariant(knowledge.apiVersion === KNOWLEDGE_API_VERSION, `${label} has an unexpected API`);
  invariant(knowledge.compilerVersion === 1, `${label} has an unexpected compiler version`);

  const items = [];
  const activeIds = new Set();
  const seenIds = new Set();
  for (const [collection, prefix, requiredFields] of definitions) {
    invariant(Array.isArray(knowledge[collection]), `${label}.${collection} must be an array`);
    invariant(knowledge[collection].length <= 256, `${label}.${collection} exceeds 256 items`);
    for (const item of knowledge[collection]) {
      invariant(asRecord(item), `${label}.${collection} contains a non-object`);
      invariant(new RegExp(`^${prefix}-[0-9]{4}$`).test(item.id), `${label}.${item.id ?? collection} has an invalid ID`);
      invariant(item.number === Number(item.id.slice(3)) && item.number >= 1, `${label}.${item.id} number does not match its ID`);
      invariant(!seenIds.has(item.id), `${label} contains duplicate ID ${item.id}`);
      assertMetadata(item.title, `${label}.${item.id}.title`, 240, true);
      invariant(item.status === 'active' || item.status === 'retired', `${label}.${item.id} has an invalid status`);
      for (const field of requiredFields) invariant(Object.hasOwn(item, field), `${label}.${item.id} is missing ${field}`);
      if (prefix === 'EX') {
        const names = ['scenarioMarkdown', 'screeningMarkdown', 'deepDiveMarkdown', 'narrativeMarkdown', 'inferenceMarkdown', 'takeawayMarkdown', 'referencesMarkdown'];
        invariant(asRecord(item.fields) && names.every((name) => typeof item.fields[name] === 'string' && item.fields[name].trim()), `${label}.${item.id} has incomplete pattern fields`);
        for (const name of names) assertKnowledgeMarkdown(`${label}.${item.id}.fields.${name}`, item.fields[name]);
      } else {
        assertKnowledgeMarkdown(`${label}.${item.id}.bodyMarkdown`, item.bodyMarkdown);
      }
      seenIds.add(item.id);
      if (item.status === 'active') activeIds.add(item.id);
      items.push(item);
    }
    const numbers = knowledge[collection].map((item) => item.number);
    invariant(new Set(numbers).size === numbers.length, `${label}.${collection} contains duplicate stable numbers`);
    invariant(numbers.every((number, index) => index === 0 || numbers[index - 1] < number), `${label}.${collection} must be sorted by stable number`);
  }

  invariant(knowledge.principles.some((item) => item.status === 'active'), `${label} needs at least one active principle`);
  invariant(knowledge.pitfalls.some((item) => item.status === 'active'), `${label} needs at least one active pitfall`);
  invariant(knowledge.patterns.some((item) => item.status === 'active'), `${label} needs at least one active pattern`);

  const referencePrefixes = { relatedPrincipleIds: 'GP-', relatedPitfallIds: 'PF-', sourcePatternIds: 'EX-' };
  for (const item of items) {
    for (const [field, targetPrefix] of Object.entries(referencePrefixes)) {
      if (!Object.hasOwn(item, field)) continue;
      invariant(Array.isArray(item[field]) && item[field].length <= 64, `${label}.${item.id}.${field} is invalid`);
      invariant(new Set(item[field]).size === item[field].length, `${label}.${item.id}.${field} contains duplicates`);
      for (const target of item[field]) {
        invariant(typeof target === 'string' && target.startsWith(targetPrefix), `${label}.${item.id}.${field} references wrong item type ${target}`);
        if (item.status === 'active') invariant(activeIds.has(target), `${label}.${item.id} references inactive or missing ${target}`);
      }
    }
  }
  for (const lesson of knowledge.lessons.filter((item) => item.status === 'active')) {
    invariant(lesson.sourcePatternIds.length >= 1, `${label}.${lesson.id} must reference at least one active pattern`);
  }

  invariant(Array.isArray(knowledge.tombstones), `${label}.tombstones must be an array`);
  invariant(knowledge.tombstones.length <= 1024, `${label}.tombstones exceeds 1024 items`);
  const tombstoneIds = new Set();
  const expectedKinds = { GP: 'principle', PF: 'pitfall', EX: 'pattern', KL: 'lesson' };
  for (const tombstone of knowledge.tombstones) {
    invariant(asRecord(tombstone) && /^(GP|PF|EX|KL)-[0-9]{4}$/.test(tombstone.id), `${label} has an invalid tombstone ID`);
    invariant(!tombstoneIds.has(tombstone.id), `${label} contains duplicate tombstone ${tombstone.id}`);
    invariant(tombstone.kind === expectedKinds[tombstone.id.slice(0, 2)], `${label}.${tombstone.id} has an invalid tombstone kind`);
    assertMetadata(tombstone.retiredFromBundleId, `${label}.${tombstone.id}.retiredFromBundleId`, 160, true);
    invariant(SAFE_BUNDLE_ID.test(tombstone.retiredFromBundleId), `${label}.${tombstone.id} has an invalid retiredFromBundleId`);
    invariant(SHA256.test(tombstone.previousContentSha256), `${label}.${tombstone.id} has an invalid previous hash`);
    tombstoneIds.add(tombstone.id);
  }
  for (const item of items) {
    if (item.status === 'retired') {
      invariant(tombstoneIds.has(item.id), `${label}.${item.id} is retired but has no tombstone`);
    } else {
      invariant(!tombstoneIds.has(item.id), `${label}.${item.id} is active but has a tombstone`);
    }
  }
  for (const tombstoneId of tombstoneIds) {
    invariant(seenIds.has(tombstoneId), `${label}.${tombstoneId} has no retained retired item`);
  }

  const counts = Object.fromEntries(definitions.map(([collection]) => [collection, knowledge[collection].length]));
  counts.tombstones = knowledge.tombstones.length;
  return { knowledge, counts, canonicalSha256: sha256(JSON.stringify(canonicalize(knowledge))) };
}

function assertPair(rules, examples, label) {
  assertMarkdown(`${label}/${RULES_FILENAME}`, rules);
  assertMarkdown(`${label}/${EXAMPLES_FILENAME}`, examples);
  invariant(Buffer.byteLength(rules, 'utf8') + Buffer.byteLength(examples, 'utf8') <= MAX_PAIR_BYTES, `${label} paired Markdown exceeds 80 KiB`);
}

function validateBaseline(bundleReal) {
  const manifestBytes = realFile(path.join(bundleRoot, MANIFEST_FILENAME), bundleReal, `bundle/${MANIFEST_FILENAME}`);
  const knowledgeBytes = realFile(path.join(bundleRoot, KNOWLEDGE_FILENAME), bundleReal, `bundle/${KNOWLEDGE_FILENAME}`);
  const rulesBytes = realFile(path.join(bundleRoot, RULES_FILENAME), bundleReal, `bundle/${RULES_FILENAME}`);
  const examplesBytes = realFile(path.join(bundleRoot, EXAMPLES_FILENAME), bundleReal, `bundle/${EXAMPLES_FILENAME}`);
  invariant(knowledgeBytes.byteLength <= MAX_KNOWLEDGE_BYTES, `bundle/${KNOWLEDGE_FILENAME} exceeds 1,000,000 bytes`);

  const manifest = asRecord(parseJson(manifestBytes, `bundle/${MANIFEST_FILENAME}`));
  invariant(manifest, `bundle/${MANIFEST_FILENAME} must contain an object`);
  const { knowledge, counts, canonicalSha256 } = validateKnowledge(parseJson(knowledgeBytes, `bundle/${KNOWLEDGE_FILENAME}`), 'bundle/knowledge.json');
  const rules = rulesBytes.toString('utf8');
  const examples = examplesBytes.toString('utf8');
  assertPair(rules, examples, 'bundle');

  const rulesSha256 = sha256(rulesBytes);
  const examplesSha256 = sha256(examplesBytes);
  const bundleSha256 = combinedSha256(rulesSha256, examplesSha256);
  invariant(manifest.schemaVersion === 1, 'bundle/manifest.json schemaVersion must be 1');
  invariant(manifest.apiVersion === BUNDLE_API_VERSION, 'bundle/manifest.json has an unexpected API');
  invariant(manifest.knowledgeApiVersion === knowledge.apiVersion, 'baseline knowledge API mismatch');
  invariant(manifest.compilerVersion === knowledge.compilerVersion, 'baseline compiler version mismatch');
  invariant(manifest.rulesSha256 === rulesSha256, 'baseline rules hash mismatch');
  invariant(manifest.examplesSha256 === examplesSha256, 'baseline examples hash mismatch');
  invariant(manifest.bundleSha256 === bundleSha256, 'baseline bundle hash mismatch');
  invariant(manifest.knowledgeSha256 === canonicalSha256, 'baseline knowledge hash mismatch');
  invariant(JSON.stringify(manifest.counts) === JSON.stringify(counts), 'baseline manifest counts mismatch');
  invariant(manifest.files?.rules === RULES_FILENAME && manifest.files?.examples === EXAMPLES_FILENAME && manifest.files?.knowledge === KNOWLEDGE_FILENAME, 'baseline manifest filenames mismatch');
  return { bundleSha256, counts };
}

function validateVersion(versionId, versionsReal) {
  const versionRoot = path.join(versionsRoot, versionId);
  const versionReal = realDirectory(versionRoot, versionsReal, `bundle/versions/${versionId}`);
  const entries = fs.readdirSync(versionRoot, { withFileTypes: true });
  const expectedFiles = new Set([MANIFEST_FILENAME, RULES_FILENAME, EXAMPLES_FILENAME, KNOWLEDGE_FILENAME]);
  for (const entry of entries) {
    invariant(expectedFiles.has(entry.name), `bundle/versions/${versionId} contains unexpected entry ${entry.name}`);
    invariant(entry.isFile() && !entry.isSymbolicLink(), `bundle/versions/${versionId}/${entry.name} must be a real file`);
  }
  invariant(entries.length === expectedFiles.size, `bundle/versions/${versionId} must contain exactly manifest, knowledge, rules, and examples`);

  const manifestBytes = realFile(path.join(versionRoot, MANIFEST_FILENAME), versionReal, `${versionId}/${MANIFEST_FILENAME}`);
  const rulesBytes = realFile(path.join(versionRoot, RULES_FILENAME), versionReal, `${versionId}/${RULES_FILENAME}`);
  const examplesBytes = realFile(path.join(versionRoot, EXAMPLES_FILENAME), versionReal, `${versionId}/${EXAMPLES_FILENAME}`);
  const knowledgeBytes = realFile(path.join(versionRoot, KNOWLEDGE_FILENAME), versionReal, `${versionId}/${KNOWLEDGE_FILENAME}`);
  invariant(knowledgeBytes.byteLength >= 1 && knowledgeBytes.byteLength <= MAX_KNOWLEDGE_BYTES, `${versionId}/${KNOWLEDGE_FILENAME} has an invalid size`);

  const manifest = asRecord(parseJson(manifestBytes, `${versionId}/${MANIFEST_FILENAME}`));
  invariant(manifest, `${versionId}/${MANIFEST_FILENAME} must contain an object`);
  const files = asRecord(manifest.files);
  const rulesFile = asRecord(files?.rules);
  const examplesFile = asRecord(files?.examples);
  const knowledgeFile = asRecord(files?.knowledge);

  invariant(manifest.schemaVersion === 1, `${versionId} manifest schemaVersion must be 1`);
  invariant(manifest.apiVersion === BUNDLE_API_VERSION, `${versionId} manifest has an unexpected API`);
  invariant(manifest.source === 'community', `${versionId} manifest source must be community`);
  invariant(manifest.bundleId === versionId, `${versionId} manifest bundleId mismatch`);
  invariant(manifest.versionSha256 === versionId.slice('community-'.length), `${versionId} manifest versionSha256 mismatch`);
  invariant(typeof manifest.createdAt === 'string' && Number.isFinite(Date.parse(manifest.createdAt)), `${versionId} has an invalid createdAt`);
  invariant(typeof manifest.reviewedAt === 'string' && Number.isFinite(Date.parse(manifest.reviewedAt)), `${versionId} has an invalid reviewedAt`);
  invariant(manifest.reviewConfirmed === true, `${versionId} must record confirmed review`);
  assertMetadata(manifest.contributor, `${versionId}.contributor`, 200, true);
  assertMetadata(manifest.reviewer, `${versionId}.reviewer`, 200, true);
  invariant(manifest.contributor.localeCompare(manifest.reviewer, undefined, { sensitivity: 'accent' }) !== 0, `${versionId} contributor and reviewer must be different people`);
  assertMetadata(manifest.notes, `${versionId}.notes`, 4_000, false);

  for (const field of ['contributorGithubUrl', 'reviewerGithubUrl']) {
    if (manifest[field] === undefined) continue;
    assertMetadata(manifest[field], `${versionId}.${field}`, 200, false);
    invariant(canonicalGithubProfileUrl(manifest[field]) === manifest[field], `${versionId}.${field} must be a canonical GitHub profile URL`);
  }
  if (manifest.contributorGithubUrl && manifest.reviewerGithubUrl) {
    invariant(manifest.contributorGithubUrl.toLocaleLowerCase() !== manifest.reviewerGithubUrl.toLocaleLowerCase(), `${versionId} contributor and reviewer must not share a GitHub profile`);
  }

  invariant(rulesFile?.filename === RULES_FILENAME && rulesFile.sha256 === manifest.rulesSha256, `${versionId} rules manifest entry mismatch`);
  invariant(examplesFile?.filename === EXAMPLES_FILENAME && examplesFile.sha256 === manifest.examplesSha256, `${versionId} examples manifest entry mismatch`);
  invariant(knowledgeFile?.filename === KNOWLEDGE_FILENAME, `${versionId} knowledge manifest entry mismatch`);
  for (const [name, file] of [['rules', rulesFile], ['examples', examplesFile], ['knowledge', knowledgeFile]]) {
    invariant(SHA256.test(file?.sha256), `${versionId} ${name} hash is invalid`);
    invariant(Number.isInteger(file?.bytes) && file.bytes >= 1, `${versionId} ${name} byte count is invalid`);
  }

  const rules = rulesBytes.toString('utf8');
  const examples = examplesBytes.toString('utf8');
  assertPair(rules, examples, `bundle/versions/${versionId}`);
  const actualRulesSha256 = sha256(rulesBytes);
  const actualExamplesSha256 = sha256(examplesBytes);
  const actualKnowledgeSha256 = sha256(knowledgeBytes);
  invariant(rulesFile.bytes === rulesBytes.byteLength && rulesFile.sha256 === actualRulesSha256, `${versionId} rules size or hash mismatch`);
  invariant(examplesFile.bytes === examplesBytes.byteLength && examplesFile.sha256 === actualExamplesSha256, `${versionId} examples size or hash mismatch`);
  invariant(knowledgeFile.bytes === knowledgeBytes.byteLength && knowledgeFile.sha256 === actualKnowledgeSha256, `${versionId} knowledge size or hash mismatch`);
  validateKnowledge(parseJson(knowledgeBytes, `${versionId}/${KNOWLEDGE_FILENAME}`), `${versionId}/knowledge.json`);

  const actualBundleSha256 = combinedSha256(actualRulesSha256, actualExamplesSha256);
  invariant(manifest.rulesSha256 === actualRulesSha256, `${versionId} rulesSha256 mismatch`);
  invariant(manifest.examplesSha256 === actualExamplesSha256, `${versionId} examplesSha256 mismatch`);
  invariant(manifest.bundleSha256 === actualBundleSha256, `${versionId} bundleSha256 mismatch`);
  const expectedVersionSha256 = versionSha({
    createdAt: manifest.createdAt,
    contributor: manifest.contributor,
    ...(manifest.contributorGithubUrl ? { contributorGithubUrl: manifest.contributorGithubUrl } : {}),
    reviewer: manifest.reviewer,
    ...(manifest.reviewerGithubUrl ? { reviewerGithubUrl: manifest.reviewerGithubUrl } : {}),
    reviewedAt: manifest.reviewedAt,
    reviewConfirmed: true,
    ...(typeof manifest.notes === 'string' && manifest.notes ? { notes: manifest.notes } : {}),
    rulesSha256: actualRulesSha256,
    examplesSha256: actualExamplesSha256,
    bundleSha256: actualBundleSha256,
    rulesBytes: rulesBytes.byteLength,
    examplesBytes: examplesBytes.byteLength,
  });
  invariant(manifest.versionSha256 === expectedVersionSha256, `${versionId} versionSha256 does not match the CAUSE identity algorithm`);
  return { manifest, manifestSha256: sha256(manifestBytes) };
}

function validateActivePointer(validVersions, bundleReal) {
  const activePath = path.join(bundleRoot, 'active.json');
  if (!fs.existsSync(activePath)) return;
  const activeBytes = realFile(activePath, bundleReal, 'bundle/active.json');
  const pointer = asRecord(parseJson(activeBytes, 'bundle/active.json'));
  invariant(pointer, 'bundle/active.json must contain an object');
  invariant(pointer.schemaVersion === 1 && pointer.apiVersion === BUNDLE_API_VERSION, 'bundle/active.json has an unexpected contract');
  invariant(pointer.source === 'community' && COMMUNITY_BUNDLE_ID.test(pointer.bundleId), 'bundle/active.json must point to a community version');
  invariant(typeof pointer.activatedAt === 'string' && Number.isFinite(Date.parse(pointer.activatedAt)), 'bundle/active.json has an invalid activatedAt');
  if (pointer.previousBundleId !== undefined) {
    invariant(typeof pointer.previousBundleId === 'string' && pointer.previousBundleId.length <= 160 && SAFE_BUNDLE_ID.test(pointer.previousBundleId), 'bundle/active.json has an invalid previousBundleId');
  }
  invariant(SHA256.test(pointer.bundleSha256), 'bundle/active.json has an invalid bundleSha256');
  invariant(SHA256.test(pointer.versionSha256), 'bundle/active.json has an invalid versionSha256');
  invariant(SHA256.test(pointer.manifestSha256), 'bundle/active.json has an invalid manifestSha256');
  const selected = validVersions.get(pointer.bundleId);
  invariant(selected, `bundle/active.json points to missing or invalid version ${pointer.bundleId}`);
  invariant(pointer.versionSha256 === selected.manifest.versionSha256, 'active versionSha256 mismatch');
  invariant(pointer.bundleSha256 === selected.manifest.bundleSha256, 'active bundleSha256 mismatch');
  invariant(pointer.manifestSha256 === selected.manifestSha256, 'active manifestSha256 mismatch');
}

const bundleReal = realDirectory(bundleRoot, undefined, 'bundle');
const versionsReal = realDirectory(versionsRoot, bundleReal, 'bundle/versions');
const baseline = validateBaseline(bundleReal);
const validVersions = new Map();
for (const entry of fs.readdirSync(versionsRoot, { withFileTypes: true })) {
  if (entry.name === 'README.md') {
    invariant(entry.isFile() && !entry.isSymbolicLink(), 'bundle/versions/README.md must be a real file');
    realFile(path.join(versionsRoot, entry.name), versionsReal, 'bundle/versions/README.md');
    continue;
  }
  invariant(COMMUNITY_BUNDLE_ID.test(entry.name), `bundle/versions contains unexpected entry ${entry.name}`);
  invariant(entry.isDirectory() && !entry.isSymbolicLink(), `bundle/versions/${entry.name} must be a real directory`);
  validVersions.set(entry.name, validateVersion(entry.name, versionsReal));
}
validateActivePointer(validVersions, bundleReal);

console.log(`CAUSE Community baseline valid: ${baseline.bundleSha256}`);
console.log(`Items: ${baseline.counts.principles} principles, ${baseline.counts.pitfalls} pitfalls, ${baseline.counts.patterns} patterns, ${baseline.counts.lessons} lessons, ${baseline.counts.tombstones} tombstones`);
console.log(`Immutable community versions valid: ${validVersions.size}`);
console.log('Integrity scope: structured knowledge is validated and hashed; this standalone check does not recompile it to compare Markdown output.');
