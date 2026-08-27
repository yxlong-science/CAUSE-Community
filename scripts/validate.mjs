import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileKnowledgeV1, extractCompilerV1Templates } from './compiler.mjs';

const BUNDLE_API_VERSION = 'cause-inference/v1';
const KNOWLEDGE_API_VERSION = 'cause-inference-items/v1';
const RULES_FILENAME = 'v2g_inference_rules.md';
const EXAMPLES_FILENAME = 'v2g_inference_examples.md';
const KNOWLEDGE_FILENAME = 'knowledge.json';
const MANIFEST_FILENAME = 'manifest.json';
const PROVENANCE_FILENAME = 'provenance.json';
const RELEASES_FILENAME = 'releases.json';
const RELEASES_API_VERSION = 'cause-community-releases/v1';
const PROVENANCE_API_VERSION = 'cause-inference-provenance/v1';
const RELEASE_API_VERSION = 'cause-community-release/v1';
const MAX_MARKDOWN_BYTES = 40 * 1024;
const MAX_ITEM_MARKDOWN_BYTES = 20 * 1024;
const MAX_PAIR_BYTES = 80 * 1024;
const MAX_MARKDOWN_LINES = 1_500;
const MAX_MARKDOWN_LINE_BYTES = 4_096;
const MAX_KNOWLEDGE_BYTES = 1_000_000;
const COMMUNITY_BUNDLE_ID = /^community-[a-f0-9]{64}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const COMMIT_SHA = /^[a-f0-9]{40}$/;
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

function releaseSha256(rulesSha256, examplesSha256, knowledgeSha256, provenanceSha256) {
  return sha256(`${RELEASE_API_VERSION}\n${rulesSha256}\n${examplesSha256}\n${knowledgeSha256}\n${provenanceSha256}\n`);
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

function canonicalCommunityUrl(value, kind) {
  if (typeof value !== 'string') return undefined;
  const suffix = kind === 'issue' ? 'issues' : 'pull';
  const pattern = new RegExp(`^https://github\\.com/yxlong-science/CAUSE-Community/${suffix}/[1-9][0-9]*$`);
  return pattern.test(value) ? value : undefined;
}

function assertExactKeys(record, keys, label) {
  invariant(asRecord(record), `${label} must be an object`);
  const expected = [...keys].sort();
  const actual = Object.keys(record).sort();
  invariant(JSON.stringify(actual) === JSON.stringify(expected), `${label} has unexpected or missing fields`);
}

function validateProvenance(value, knowledge, generalVersion, label) {
  const provenance = asRecord(value);
  invariant(provenance, `${label} must be an object`);
  assertExactKeys(provenance, ['schemaVersion', 'apiVersion', 'items'], label);
  invariant(provenance.schemaVersion === 1, `${label}.schemaVersion must be 1`);
  invariant(provenance.apiVersion === PROVENANCE_API_VERSION, `${label} has an unexpected API`);
  const entries = asRecord(provenance.items);
  invariant(entries, `${label}.items must be an object`);
  const knowledgeIds = [...knowledge.principles, ...knowledge.pitfalls, ...knowledge.patterns, ...knowledge.lessons]
    .map((item) => item.id).sort();
  invariant(JSON.stringify(Object.keys(entries).sort()) === JSON.stringify(knowledgeIds), `${label} must contain exactly one entry for every retained knowledge item`);
  for (const [id, raw] of Object.entries(entries)) {
    const item = asRecord(raw);
    invariant(item, `${label}.${id} must be an object`);
    invariant(item.origin === 'official-general' || item.origin === 'community-accepted', `${label}.${id} has an invalid origin`);
    invariant(SEMVER.test(item.introducedInGeneralVersion), `${label}.${id} has an invalid introducedInGeneralVersion`);
    invariant(compareSemver(item.introducedInGeneralVersion, generalVersion) <= 0, `${label}.${id} cannot be introduced after ${generalVersion}`);
    if (item.origin === 'official-general') {
      assertExactKeys(item, ['origin', 'introducedInGeneralVersion'], `${label}.${id}`);
      continue;
    }
    assertExactKeys(item, ['origin', 'introducedInGeneralVersion', 'issueUrl', 'pullRequestUrl', 'contributorGithubUrl'], `${label}.${id}`);
    invariant(canonicalCommunityUrl(item.issueUrl, 'issue') === item.issueUrl, `${label}.${id}.issueUrl is not a canonical repository issue URL`);
    invariant(canonicalCommunityUrl(item.pullRequestUrl, 'pull') === item.pullRequestUrl, `${label}.${id}.pullRequestUrl is not a canonical repository pull request URL`);
    invariant(canonicalGithubProfileUrl(item.contributorGithubUrl) === item.contributorGithubUrl, `${label}.${id}.contributorGithubUrl must be canonical`);
  }
  return provenance;
}

function compareSemver(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

function assertFileDescriptor(value, expectedFilename, bytes, label) {
  const descriptor = asRecord(value);
  invariant(descriptor, `${label} must be a file descriptor`);
  assertExactKeys(descriptor, ['filename', 'bytes', 'sha256'], label);
  invariant(descriptor.filename === expectedFilename, `${label}.filename must be ${expectedFilename}`);
  invariant(Number.isInteger(descriptor.bytes) && descriptor.bytes === bytes.byteLength, `${label}.bytes mismatch`);
  invariant(SHA256.test(descriptor.sha256) && descriptor.sha256 === sha256(bytes), `${label}.sha256 mismatch`);
  return descriptor;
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
  invariant(content === content.trim(), `${name} must not contain surrounding whitespace`);
  invariant(Buffer.byteLength(content, 'utf8') <= MAX_ITEM_MARKDOWN_BYTES, `${name} exceeds 20 KiB`);
  const lines = content.split(/\r?\n/);
  invariant(lines.length <= MAX_MARKDOWN_LINES, `${name} exceeds 1500 lines`);
  invariant(lines.every((line) => Buffer.byteLength(line, 'utf8') <= MAX_MARKDOWN_LINE_BYTES), `${name} contains a line longer than 4096 bytes`);
  invariant(!hasUnpairedSurrogate(content) && Buffer.from(content, 'utf8').toString('utf8') === content && !content.includes('\uFFFD'), `${name} is not clean UTF-8 text`);
  invariant(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(content), `${name} contains forbidden control characters`);
  invariant(!/[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/u.test(content), `${name} contains hidden text controls`);
  invariant(!/<!--[\s\S]*?-->/.test(content), `${name} contains a hidden HTML comment`);
  invariant(!/^#{1,3}\s+/m.test(content) && !/^\s*---\s*$/m.test(content), `${name} attempts to modify the compiler-owned document structure`);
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
  assertExactKeys(knowledge, ['schemaVersion', 'apiVersion', 'compilerVersion', 'principles', 'pitfalls', 'patterns', 'lessons', 'tombstones'], label);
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
      const allowedKeys = prefix === 'GP'
        ? ['id', 'number', 'title', 'status', 'bodyMarkdown']
        : prefix === 'PF'
          ? ['id', 'number', 'title', 'status', 'bodyMarkdown', 'relatedPrincipleIds']
          : prefix === 'EX'
            ? ['id', 'number', 'title', 'status', 'fields', 'relatedPrincipleIds', 'relatedPitfallIds']
            : ['id', 'number', 'title', 'status', 'bodyMarkdown', 'sourcePatternIds'];
      assertExactKeys(item, allowedKeys, `${label}.${item.id ?? collection}`);
      invariant(new RegExp(`^${prefix}-[0-9]{4}$`).test(item.id), `${label}.${item.id ?? collection} has an invalid ID`);
      invariant(item.number === Number(item.id.slice(3)) && item.number >= 1, `${label}.${item.id} number does not match its ID`);
      invariant(!seenIds.has(item.id), `${label} contains duplicate ID ${item.id}`);
      assertMetadata(item.title, `${label}.${item.id}.title`, 240, true);
      invariant(!/^(?:Principle|Pitfall|Pattern|Lesson)\s+\d+\s*:/i.test(item.title), `${label}.${item.id}.title repeats a compiler-owned numbered heading`);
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
    assertExactKeys(tombstone, ['id', 'kind', 'retiredFromBundleId', 'previousContentSha256'], `${label}.${tombstone.id ?? 'tombstone'}`);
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
  const provenanceBytes = realFile(path.join(bundleRoot, PROVENANCE_FILENAME), bundleReal, `bundle/${PROVENANCE_FILENAME}`);
  invariant(knowledgeBytes.byteLength <= MAX_KNOWLEDGE_BYTES, `bundle/${KNOWLEDGE_FILENAME} exceeds 1,000,000 bytes`);

  const manifest = asRecord(parseJson(manifestBytes, `bundle/${MANIFEST_FILENAME}`));
  invariant(manifest, `bundle/${MANIFEST_FILENAME} must contain an object`);
  assertExactKeys(manifest, [
    'schemaVersion',
    'apiVersion',
    'knowledgeApiVersion',
    'provenanceApiVersion',
    'compilerVersion',
    'releaseSequence',
    'generalVersion',
    'minAppVersion',
    'publishedAt',
    'source',
    'rulesSha256',
    'examplesSha256',
    'bundleSha256',
    'releaseSha256',
    'knowledgeSha256',
    'counts',
    'files',
  ], 'bundle/manifest.json');
  const { knowledge, counts, canonicalSha256 } = validateKnowledge(parseJson(knowledgeBytes, `bundle/${KNOWLEDGE_FILENAME}`), 'bundle/knowledge.json');
  const rules = rulesBytes.toString('utf8');
  const examples = examplesBytes.toString('utf8');
  assertPair(rules, examples, 'bundle');

  const templates = extractCompilerV1Templates(rules, examples);
  const compiled = compileKnowledgeV1(knowledge, templates);
  invariant(compiled.rules === rules, `bundle/${RULES_FILENAME} is not the deterministic compiler v1 output of bundle/${KNOWLEDGE_FILENAME}`);
  invariant(compiled.examples === examples, `bundle/${EXAMPLES_FILENAME} is not the deterministic compiler v1 output of bundle/${KNOWLEDGE_FILENAME}`);

  const rulesSha256 = sha256(rulesBytes);
  const examplesSha256 = sha256(examplesBytes);
  const bundleSha256 = combinedSha256(rulesSha256, examplesSha256);
  const rawKnowledgeSha256 = sha256(knowledgeBytes);
  const rawProvenanceSha256 = sha256(provenanceBytes);
  const calculatedReleaseSha256 = releaseSha256(rulesSha256, examplesSha256, rawKnowledgeSha256, rawProvenanceSha256);
  invariant(manifest.schemaVersion === 2, 'bundle/manifest.json schemaVersion must be 2');
  invariant(manifest.apiVersion === BUNDLE_API_VERSION, 'bundle/manifest.json has an unexpected API');
  invariant(manifest.knowledgeApiVersion === knowledge.apiVersion, 'baseline knowledge API mismatch');
  invariant(manifest.provenanceApiVersion === PROVENANCE_API_VERSION, 'baseline provenance API mismatch');
  invariant(manifest.compilerVersion === knowledge.compilerVersion, 'baseline compiler version mismatch');
  invariant(Number.isInteger(manifest.releaseSequence) && manifest.releaseSequence >= 1, 'baseline releaseSequence must be a positive integer');
  invariant(SEMVER.test(manifest.generalVersion), 'baseline generalVersion must be semantic x.y.z');
  invariant(SEMVER.test(manifest.minAppVersion), 'baseline minAppVersion must be semantic x.y.z');
  invariant(typeof manifest.publishedAt === 'string' && Number.isFinite(Date.parse(manifest.publishedAt)), 'baseline publishedAt is invalid');
  invariant(manifest.source === 'official-general' || manifest.source === 'community-reviewed', 'baseline source is invalid');
  invariant(manifest.rulesSha256 === rulesSha256, 'baseline rules hash mismatch');
  invariant(manifest.examplesSha256 === examplesSha256, 'baseline examples hash mismatch');
  invariant(manifest.bundleSha256 === bundleSha256, 'baseline bundle hash mismatch');
  invariant(manifest.releaseSha256 === calculatedReleaseSha256, 'baseline release hash mismatch');
  invariant(manifest.knowledgeSha256 === canonicalSha256, 'baseline knowledge hash mismatch');
  invariant(JSON.stringify(manifest.counts) === JSON.stringify(counts), 'baseline manifest counts mismatch');
  const files = asRecord(manifest.files);
  invariant(files, 'baseline manifest files must be an object');
  assertExactKeys(files, ['rules', 'examples', 'knowledge', 'provenance'], 'bundle/manifest.json.files');
  assertFileDescriptor(files.rules, RULES_FILENAME, rulesBytes, 'bundle/manifest.json.files.rules');
  assertFileDescriptor(files.examples, EXAMPLES_FILENAME, examplesBytes, 'bundle/manifest.json.files.examples');
  assertFileDescriptor(files.knowledge, KNOWLEDGE_FILENAME, knowledgeBytes, 'bundle/manifest.json.files.knowledge');
  assertFileDescriptor(files.provenance, PROVENANCE_FILENAME, provenanceBytes, 'bundle/manifest.json.files.provenance');
  validateProvenance(parseJson(provenanceBytes, `bundle/${PROVENANCE_FILENAME}`), knowledge, manifest.generalVersion, 'bundle/provenance.json');
  return {
    bundleSha256,
    releaseSha256: calculatedReleaseSha256,
    manifest,
    manifestSha256: sha256(manifestBytes),
    counts,
    templates,
  };
}

function validateVersion(versionId, versionsReal, templates) {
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
  const { knowledge } = validateKnowledge(parseJson(knowledgeBytes, `${versionId}/${KNOWLEDGE_FILENAME}`), `${versionId}/knowledge.json`);
  const compiled = compileKnowledgeV1(knowledge, templates);
  invariant(compiled.rules === rules, `${versionId}/${RULES_FILENAME} is not deterministic compiler v1 output`);
  invariant(compiled.examples === examples, `${versionId}/${EXAMPLES_FILENAME} is not deterministic compiler v1 output`);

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

function validateReleaseIndex(repoReal, baseline) {
  const releasesBytes = realFile(path.join(repoRoot, RELEASES_FILENAME), repoReal, RELEASES_FILENAME);
  const index = asRecord(parseJson(releasesBytes, RELEASES_FILENAME));
  invariant(index, `${RELEASES_FILENAME} must contain an object`);
  assertExactKeys(index, ['schemaVersion', 'apiVersion', 'channels'], RELEASES_FILENAME);
  invariant(index.schemaVersion === 1, `${RELEASES_FILENAME}.schemaVersion must be 1`);
  invariant(index.apiVersion === RELEASES_API_VERSION, `${RELEASES_FILENAME} has an unexpected API`);
  const channels = asRecord(index.channels);
  assertExactKeys(channels, ['stable'], `${RELEASES_FILENAME}.channels`);
  const stable = asRecord(channels.stable);
  assertExactKeys(stable, [
    'releaseSequence',
    'generalVersion',
    'minAppVersion',
    'publishedAt',
    'bundlePath',
    'manifestPath',
    'bundleSha256',
    'releaseSha256',
    'manifestSha256',
    'traitSpecificSkills',
    'provenance',
  ], `${RELEASES_FILENAME}.channels.stable`);
  invariant(stable.releaseSequence === baseline.manifest.releaseSequence, 'stable releaseSequence does not match the manifest');
  invariant(stable.generalVersion === baseline.manifest.generalVersion, 'stable generalVersion does not match the manifest');
  invariant(stable.minAppVersion === baseline.manifest.minAppVersion, 'stable minAppVersion does not match the manifest');
  invariant(stable.publishedAt === baseline.manifest.publishedAt, 'stable publishedAt does not match the manifest');
  invariant(stable.bundlePath === 'bundle' && stable.manifestPath === 'bundle/manifest.json', 'stable paths must be repository-relative canonical paths');
  invariant(stable.bundleSha256 === baseline.bundleSha256, 'stable bundleSha256 does not match the manifest');
  invariant(stable.releaseSha256 === baseline.releaseSha256, 'stable releaseSha256 does not match the manifest');
  invariant(stable.manifestSha256 === baseline.manifestSha256, 'stable manifestSha256 does not match the raw manifest bytes');
  const traitSpecificSkills = asRecord(stable.traitSpecificSkills);
  assertExactKeys(
    traitSpecificSkills,
    ['catalogVersion', 'catalogPath', 'catalogSha256'],
    `${RELEASES_FILENAME}.channels.stable.traitSpecificSkills`,
  );
  invariant(SEMVER.test(traitSpecificSkills.catalogVersion), 'Trait-specific Skills catalogVersion must be semantic x.y.z');
  invariant(
    traitSpecificSkills.catalogPath === 'trait-specific-skills/catalog.json',
    'Trait-specific Skills catalogPath must be the canonical repository-relative path',
  );
  invariant(SHA256.test(traitSpecificSkills.catalogSha256), 'Trait-specific Skills catalogSha256 is invalid');
  const traitSkillsRoot = path.join(repoRoot, 'trait-specific-skills');
  const traitSkillsReal = realDirectory(traitSkillsRoot, repoReal, 'trait-specific-skills');
  const traitCatalogBytes = realFile(
    path.join(traitSkillsRoot, 'catalog.json'),
    traitSkillsReal,
    'trait-specific-skills/catalog.json',
  );
  const traitCatalog = asRecord(parseJson(traitCatalogBytes, 'trait-specific-skills/catalog.json'));
  invariant(
    traitCatalog?.catalogVersion === traitSpecificSkills.catalogVersion,
    'Trait-specific Skills catalogVersion does not match the catalog',
  );
  invariant(
    sha256(traitCatalogBytes) === traitSpecificSkills.catalogSha256,
    'Trait-specific Skills catalogSha256 does not match the raw catalog bytes',
  );

  const provenance = asRecord(stable.provenance);
  assertExactKeys(provenance, [
    'status',
    'issueUrl',
    'pullRequestUrl',
    'mergeCommit',
    'contributor',
    'contributorGithubUrl',
    'reviewer',
    'reviewerGithubUrl',
  ], `${RELEASES_FILENAME}.channels.stable.provenance`);
  invariant(provenance.status === 'official-baseline' || provenance.status === 'reviewed', 'stable provenance status is invalid');
  if (provenance.status === 'official-baseline') {
    for (const field of ['issueUrl', 'pullRequestUrl', 'mergeCommit', 'contributor', 'contributorGithubUrl', 'reviewer', 'reviewerGithubUrl']) {
      invariant(provenance[field] === null, `official baseline ${field} must be null`);
    }
  } else {
    invariant(canonicalCommunityUrl(provenance.issueUrl, 'issue') === provenance.issueUrl, 'reviewed stable issueUrl is invalid');
    invariant(canonicalCommunityUrl(provenance.pullRequestUrl, 'pull') === provenance.pullRequestUrl, 'reviewed stable pullRequestUrl is invalid');
    invariant(COMMIT_SHA.test(provenance.mergeCommit), 'reviewed stable mergeCommit must be a full lowercase SHA');
    assertMetadata(provenance.contributor, 'stable provenance contributor', 200, true);
    assertMetadata(provenance.reviewer, 'stable provenance reviewer', 200, true);
    invariant(provenance.contributor !== provenance.reviewer, 'stable contributor and reviewer must be different');
    invariant(canonicalGithubProfileUrl(provenance.contributorGithubUrl) === provenance.contributorGithubUrl, 'stable contributorGithubUrl must be canonical');
    invariant(canonicalGithubProfileUrl(provenance.reviewerGithubUrl) === provenance.reviewerGithubUrl, 'stable reviewerGithubUrl must be canonical');
    invariant(provenance.contributorGithubUrl.toLowerCase() !== provenance.reviewerGithubUrl.toLowerCase(), 'stable contributor and reviewer GitHub profiles must differ');
  }
}

const repoReal = realDirectory(repoRoot, undefined, 'repository');
const bundleReal = realDirectory(bundleRoot, repoReal, 'bundle');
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
  validVersions.set(entry.name, validateVersion(entry.name, versionsReal, baseline.templates));
}
invariant(!fs.existsSync(path.join(bundleRoot, 'active.json')), 'bundle/active.json is obsolete; releases.json is the only stable channel pointer');
validateReleaseIndex(repoReal, baseline);

console.log(`CAUSE Community baseline valid: ${baseline.bundleSha256}`);
console.log(`Items: ${baseline.counts.principles} principles, ${baseline.counts.pitfalls} pitfalls, ${baseline.counts.patterns} patterns, ${baseline.counts.lessons} lessons, ${baseline.counts.tombstones} tombstones`);
console.log(`Immutable community versions valid: ${validVersions.size}`);
console.log(`Stable General Skills ${baseline.manifest.generalVersion} (release sequence ${baseline.manifest.releaseSequence}) is client-sync ready.`);
console.log('Integrity scope: structured knowledge is deterministically recompiled and byte-compared with both fixed runtime Markdown files.');
