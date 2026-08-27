import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileKnowledgeV1, extractCompilerV1Templates } from './compiler.mjs';

const API_VERSION = 'cause-trait-specific-skills-catalog/v1';
const MANIFEST_API_VERSION = 'cause-trait-specific-skill/v1';
const KNOWLEDGE_API_VERSION = 'cause-inference-items/v1';
const PROVENANCE_API_VERSION = 'cause-trait-specific-skill-provenance/v1';
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const SKILL_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EFO_ACCESSION = /^EFO:[0-9]{7}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const COMMIT_SHA = /^[a-f0-9]{40}$/;
const GITHUB_PROFILE = /^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const ISSUE_URL = /^https:\/\/github\.com\/yxlong-science\/CAUSE-Community\/issues\/[1-9][0-9]*$/;
const PULL_URL = /^https:\/\/github\.com\/yxlong-science\/CAUSE-Community\/pull\/[1-9][0-9]*$/;
const TRAIT_CLASS_IDS = new Set([
  'disease-disorder',
  'body-size-morphology',
  'molecular-cellular-measurement',
  'physiological-biological-process',
  'behavior-cognition-exposure',
  'treatment-response-outcome',
  'other-mixed-trait',
]);
const PACKAGE_FILENAMES = Object.freeze({
  rules: 'v2g_inference_rules.md',
  examples: 'v2g_inference_examples.md',
  skill: 'SKILL.md',
  knowledge: 'knowledge.json',
  provenance: 'provenance.json',
});

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(repoRoot, 'trait-specific-skills', 'catalog.json');
const generalManifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'bundle', 'manifest.json'), 'utf8'));
const activeGeneralVersion = generalManifest.generalVersion;
if (!SEMVER.test(activeGeneralVersion)) throw new Error('bundle/manifest.json has an invalid General Skills version');

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function record(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}

function exactKeys(value, keys, label) {
  invariant(record(value), `${label} must be an object`);
  invariant(
    JSON.stringify(Object.keys(value).sort()) === JSON.stringify([...keys].sort()),
    `${label} has unexpected or missing fields`,
  );
}

function nonEmpty(value, label, maximum) {
  invariant(typeof value === 'string' && value.trim() === value && value.length > 0, `${label} must be non-empty text without surrounding whitespace`);
  invariant(value.length <= maximum, `${label} exceeds ${maximum} characters`);
}

function compareSemver(left, right) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function parseJson(bytes, label) {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`${label} is not valid JSON: ${error.message}`);
  }
}

function readPublishedFile(packageRoot, filename, label) {
  const absolutePath = path.join(packageRoot, filename);
  const stat = fs.lstatSync(absolutePath);
  invariant(stat.isFile() && !stat.isSymbolicLink(), `${label} must be a real file`);
  invariant(stat.size > 0 && stat.size <= 1_000_000, `${label} has an invalid size`);
  return fs.readFileSync(absolutePath);
}

function assertDescriptor(descriptor, expectedFilename, bytes, label) {
  exactKeys(descriptor, ['filename', 'bytes', 'sha256'], label);
  invariant(descriptor.filename === expectedFilename, `${label}.filename must be ${expectedFilename}`);
  invariant(descriptor.bytes === bytes.length, `${label}.bytes does not match the published file`);
  invariant(SHA256.test(descriptor.sha256), `${label}.sha256 is invalid`);
  invariant(descriptor.sha256 === sha256(bytes), `${label}.sha256 does not match the published file`);
}

function assertSameJson(left, right, label) {
  invariant(JSON.stringify(left) === JSON.stringify(right), `${label} does not match the catalog entry`);
}

function validateKnowledge(value, skillId) {
  const label = `${skillId}/knowledge.json`;
  exactKeys(value, [
    'schemaVersion',
    'apiVersion',
    'compilerVersion',
    'principles',
    'pitfalls',
    'patterns',
    'lessons',
    'tombstones',
  ], label);
  invariant(value.schemaVersion === 1, `${label}.schemaVersion must be 1`);
  invariant(value.apiVersion === KNOWLEDGE_API_VERSION, `${label}.apiVersion is invalid`);
  invariant(value.compilerVersion === 1, `${label}.compilerVersion must be 1`);
  for (const collection of ['principles', 'pitfalls', 'patterns', 'lessons', 'tombstones']) {
    invariant(Array.isArray(value[collection]) && value[collection].length <= 256, `${label}.${collection} must be an array of no more than 256 items`);
  }
  invariant(
    value.principles.length + value.pitfalls.length + value.patterns.length > 0,
    `${label} must publish at least one Rule, Example, or Pitfall`,
  );
  invariant(value.lessons.length === 0, `${label}.lessons is reserved; Trait-specific Skills publish only Rules, Examples, and Pitfalls`);

  const itemIds = [];

  function validateBase(item, prefix, kind) {
    invariant(record(item), `${label}.${kind} entries must be objects`);
    invariant(new RegExp(`^${prefix}-[0-9]{4}$`).test(item.id), `${label}.${kind} contains an invalid item ID`);
    invariant(Number.isInteger(item.number) && item.number >= 1 && item.number <= 9999, `${label}.${item.id}.number is invalid`);
    nonEmpty(item.title, `${label}.${item.id}.title`, 240);
    invariant(item.status === 'active' || item.status === 'retired', `${label}.${item.id}.status is invalid`);
    itemIds.push(item.id);
  }

  function validateIdArray(ids, prefix, fieldLabel) {
    invariant(Array.isArray(ids) && ids.length <= 64 && new Set(ids).size === ids.length, `${fieldLabel} must be a unique array`);
    for (const id of ids) invariant(new RegExp(`^${prefix}-[0-9]{4}$`).test(id), `${fieldLabel} contains an invalid ID`);
  }

  for (const item of value.principles) {
    exactKeys(item, ['id', 'number', 'title', 'status', 'bodyMarkdown'], `${label}.principles entry`);
    validateBase(item, 'GP', 'principles');
    nonEmpty(item.bodyMarkdown, `${label}.${item.id}.bodyMarkdown`, 20_000);
  }
  for (const item of value.pitfalls) {
    exactKeys(item, ['id', 'number', 'title', 'status', 'bodyMarkdown', 'relatedPrincipleIds'], `${label}.pitfalls entry`);
    validateBase(item, 'PF', 'pitfalls');
    nonEmpty(item.bodyMarkdown, `${label}.${item.id}.bodyMarkdown`, 20_000);
    validateIdArray(item.relatedPrincipleIds, 'GP', `${label}.${item.id}.relatedPrincipleIds`);
  }
  const patternFields = [
    'scenarioMarkdown',
    'screeningMarkdown',
    'deepDiveMarkdown',
    'narrativeMarkdown',
    'inferenceMarkdown',
    'takeawayMarkdown',
    'referencesMarkdown',
  ];
  for (const item of value.patterns) {
    exactKeys(item, ['id', 'number', 'title', 'status', 'fields', 'relatedPrincipleIds', 'relatedPitfallIds'], `${label}.patterns entry`);
    validateBase(item, 'EX', 'patterns');
    exactKeys(item.fields, patternFields, `${label}.${item.id}.fields`);
    for (const field of patternFields) nonEmpty(item.fields[field], `${label}.${item.id}.fields.${field}`, 20_000);
    validateIdArray(item.relatedPrincipleIds, 'GP', `${label}.${item.id}.relatedPrincipleIds`);
    validateIdArray(item.relatedPitfallIds, 'PF', `${label}.${item.id}.relatedPitfallIds`);
  }
  invariant(new Set(itemIds).size === itemIds.length, `${label} contains duplicate item IDs`);
  const idSet = new Set(itemIds);
  for (const item of [...value.pitfalls, ...value.patterns]) {
    for (const field of ['relatedPrincipleIds', 'relatedPitfallIds']) {
      if (!Array.isArray(item[field])) continue;
      for (const relatedId of item[field]) invariant(idSet.has(relatedId), `${label}.${item.id}.${field} references missing ${relatedId}`);
    }
  }
  for (const tombstone of value.tombstones) {
    exactKeys(tombstone, ['id', 'kind', 'retiredFromBundleId', 'previousContentSha256'], `${label}.tombstones entry`);
    invariant(/^(GP|PF|EX)-[0-9]{4}$/.test(tombstone.id), `${label}.tombstones contains an invalid item ID`);
    invariant(['principle', 'pitfall', 'pattern'].includes(tombstone.kind), `${label}.${tombstone.id}.kind is invalid`);
    nonEmpty(tombstone.retiredFromBundleId, `${label}.${tombstone.id}.retiredFromBundleId`, 240);
    invariant(SHA256.test(tombstone.previousContentSha256), `${label}.${tombstone.id}.previousContentSha256 is invalid`);
  }
  return itemIds;
}

function validateItemProvenance(value, skill, itemIds) {
  const label = `${skill.skillId}/provenance.json`;
  exactKeys(value, ['schemaVersion', 'apiVersion', 'skillId', 'skillVersion', 'items'], label);
  invariant(value.schemaVersion === 1, `${label}.schemaVersion must be 1`);
  invariant(value.apiVersion === PROVENANCE_API_VERSION, `${label}.apiVersion is invalid`);
  invariant(value.skillId === skill.skillId, `${label}.skillId does not match the catalog`);
  invariant(value.skillVersion === skill.currentVersion, `${label}.skillVersion does not match the catalog`);
  const items = record(value.items);
  invariant(items, `${label}.items must be an object`);
  invariant(
    JSON.stringify(Object.keys(items).sort()) === JSON.stringify([...itemIds].sort()),
    `${label}.items must cover every published knowledge item exactly once`,
  );
  for (const [itemId, provenance] of Object.entries(items)) {
    exactKeys(provenance, ['issueUrl', 'pullRequestUrl', 'mergeCommit', 'contributorGithubUrl', 'reviewerGithubUrl'], `${label}.items.${itemId}`);
    invariant(ISSUE_URL.test(provenance.issueUrl), `${label}.items.${itemId}.issueUrl is invalid`);
    invariant(PULL_URL.test(provenance.pullRequestUrl), `${label}.items.${itemId}.pullRequestUrl is invalid`);
    invariant(COMMIT_SHA.test(provenance.mergeCommit), `${label}.items.${itemId}.mergeCommit is invalid`);
    invariant(GITHUB_PROFILE.test(provenance.contributorGithubUrl), `${label}.items.${itemId}.contributorGithubUrl is invalid`);
    invariant(GITHUB_PROFILE.test(provenance.reviewerGithubUrl), `${label}.items.${itemId}.reviewerGithubUrl is invalid`);
    invariant(
      provenance.contributorGithubUrl.toLowerCase() !== provenance.reviewerGithubUrl.toLowerCase(),
      `${label}.items.${itemId} contributor and reviewer must be different GitHub users`,
    );
  }
}

const stat = fs.lstatSync(catalogPath);
invariant(stat.isFile() && !stat.isSymbolicLink(), 'trait-specific-skills/catalog.json must be a real file');
invariant(stat.size > 0 && stat.size <= 1_000_000, 'trait-specific-skills/catalog.json has an invalid size');

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
exactKeys(catalog, ['schemaVersion', 'apiVersion', 'catalogVersion', 'updatedAt', 'skills'], 'catalog');
invariant(catalog.schemaVersion === 1, 'catalog.schemaVersion must be 1');
invariant(catalog.apiVersion === API_VERSION, `catalog.apiVersion must be ${API_VERSION}`);
invariant(SEMVER.test(catalog.catalogVersion), 'catalog.catalogVersion must be semantic x.y.z');
invariant(typeof catalog.updatedAt === 'string' && Number.isFinite(Date.parse(catalog.updatedAt)), 'catalog.updatedAt must be an ISO date-time');
invariant(Array.isArray(catalog.skills) && catalog.skills.length <= 256, 'catalog.skills must be an array of no more than 256 entries');

const seenSkillIds = new Set();
for (const skill of catalog.skills) {
  exactKeys(skill, [
    'skillId',
    'name',
    'description',
    'status',
    'currentVersion',
    'publishedAt',
    'traitClassHints',
    'traitScope',
    'generalSkillsCompatibility',
    'manifestPath',
    'manifestSha256',
    'provenance',
  ], `catalog.skills.${skill?.skillId ?? 'entry'}`);
  invariant(SKILL_ID.test(skill.skillId), `${skill.skillId} has an invalid skillId`);
  invariant(!seenSkillIds.has(skill.skillId), `${skill.skillId} is duplicated`);
  seenSkillIds.add(skill.skillId);
  nonEmpty(skill.name, `${skill.skillId}.name`, 160);
  nonEmpty(skill.description, `${skill.skillId}.description`, 1000);
  invariant(skill.status === 'published' || skill.status === 'retired', `${skill.skillId}.status is invalid`);
  invariant(SEMVER.test(skill.currentVersion), `${skill.skillId}.currentVersion must be semantic x.y.z`);
  invariant(typeof skill.publishedAt === 'string' && Number.isFinite(Date.parse(skill.publishedAt)), `${skill.skillId}.publishedAt is invalid`);
  invariant(Array.isArray(skill.traitClassHints)
    && skill.traitClassHints.length >= 1
    && skill.traitClassHints.length <= TRAIT_CLASS_IDS.size
    && new Set(skill.traitClassHints).size === skill.traitClassHints.length,
    `${skill.skillId}.traitClassHints must be a non-empty unique array`);
  for (const hint of skill.traitClassHints) {
    invariant(TRAIT_CLASS_IDS.has(hint), `${skill.skillId}.traitClassHints contains an unknown Trait class`);
  }

  const scope = skill.traitScope;
  exactKeys(scope, ['preferredLabel', 'accession', 'termUrl', 'ontologyVersion', 'applicability', 'scopeRationale'], `${skill.skillId}.traitScope`);
  nonEmpty(scope.preferredLabel, `${skill.skillId}.traitScope.preferredLabel`, 240);
  invariant(EFO_ACCESSION.test(scope.accession), `${skill.skillId}.traitScope.accession must use EFO:#######`);
  invariant(scope.termUrl === `http://www.ebi.ac.uk/efo/${scope.accession.replace(':', '_')}`, `${skill.skillId}.traitScope.termUrl does not match its accession`);
  nonEmpty(scope.ontologyVersion, `${skill.skillId}.traitScope.ontologyVersion`, 80);
  invariant(scope.applicability === 'exact' || scope.applicability === 'include-descendants', `${skill.skillId}.traitScope.applicability is invalid`);
  nonEmpty(scope.scopeRationale, `${skill.skillId}.traitScope.scopeRationale`, 2000);

  const compatibility = skill.generalSkillsCompatibility;
  exactKeys(compatibility, ['minimumGeneralSkillsVersion', 'maximumGeneralSkillsVersion'], `${skill.skillId}.generalSkillsCompatibility`);
  invariant(SEMVER.test(compatibility.minimumGeneralSkillsVersion), `${skill.skillId}.minimumGeneralSkillsVersion is invalid`);
  invariant(compatibility.maximumGeneralSkillsVersion === null || SEMVER.test(compatibility.maximumGeneralSkillsVersion), `${skill.skillId}.maximumGeneralSkillsVersion is invalid`);
  if (compatibility.maximumGeneralSkillsVersion !== null) {
    invariant(compareSemver(compatibility.minimumGeneralSkillsVersion, compatibility.maximumGeneralSkillsVersion) <= 0, `${skill.skillId} has an inverted General Skills compatibility range`);
  }
  if (skill.status === 'published') {
    invariant(
      compareSemver(activeGeneralVersion, compatibility.minimumGeneralSkillsVersion) >= 0
        && (compatibility.maximumGeneralSkillsVersion === null
          || compareSemver(activeGeneralVersion, compatibility.maximumGeneralSkillsVersion) <= 0),
      `${skill.skillId} is published but incompatible with stable General Skills ${activeGeneralVersion}`,
    );
  }

  const expectedManifestPath = `trait-specific-skills/skills/${skill.skillId}/versions/${skill.currentVersion}/manifest.json`;
  invariant(skill.manifestPath === expectedManifestPath, `${skill.skillId}.manifestPath must match its ID and version`);
  invariant(SHA256.test(skill.manifestSha256), `${skill.skillId}.manifestSha256 is invalid`);
  const absoluteManifestPath = path.resolve(repoRoot, ...skill.manifestPath.split('/'));
  invariant(absoluteManifestPath.startsWith(`${repoRoot}${path.sep}`), `${skill.skillId}.manifestPath escapes the repository`);
  const manifestStat = fs.lstatSync(absoluteManifestPath);
  invariant(manifestStat.isFile() && !manifestStat.isSymbolicLink(), `${skill.skillId}.manifestPath must point to a real file`);
  const actualManifestSha256 = crypto.createHash('sha256').update(fs.readFileSync(absoluteManifestPath)).digest('hex');
  invariant(actualManifestSha256 === skill.manifestSha256, `${skill.skillId}.manifestSha256 does not match its published manifest`);

  const packageRoot = path.dirname(absoluteManifestPath);
  const packageStat = fs.lstatSync(packageRoot);
  invariant(packageStat.isDirectory() && !packageStat.isSymbolicLink(), `${skill.skillId} version root must be a real directory`);
  const expectedPackageEntries = ['manifest.json', ...Object.values(PACKAGE_FILENAMES)].sort();
  invariant(
    JSON.stringify(fs.readdirSync(packageRoot).sort()) === JSON.stringify(expectedPackageEntries),
    `${skill.skillId} version root must contain exactly the manifest and five published files`,
  );

  const manifestBytes = fs.readFileSync(absoluteManifestPath);
  const manifest = parseJson(manifestBytes, `${skill.skillId}/manifest.json`);
  exactKeys(manifest, [
    'schemaVersion',
    'apiVersion',
    'skillId',
    'skillVersion',
    'publishedAt',
    'traitClassIds',
    'traitScope',
    'generalSkillsCompatibility',
    'files',
  ], `${skill.skillId}/manifest.json`);
  invariant(manifest.schemaVersion === 1, `${skill.skillId}/manifest.json schemaVersion must be 1`);
  invariant(manifest.apiVersion === MANIFEST_API_VERSION, `${skill.skillId}/manifest.json apiVersion is invalid`);
  invariant(manifest.skillId === skill.skillId, `${skill.skillId}/manifest.json skillId does not match the catalog`);
  invariant(manifest.skillVersion === skill.currentVersion, `${skill.skillId}/manifest.json skillVersion does not match the catalog`);
  invariant(manifest.publishedAt === skill.publishedAt, `${skill.skillId}/manifest.json publishedAt does not match the catalog`);
  assertSameJson(manifest.traitClassIds, skill.traitClassHints, `${skill.skillId}/manifest.json traitClassIds`);
  assertSameJson(manifest.traitScope, skill.traitScope, `${skill.skillId}/manifest.json traitScope`);
  assertSameJson(manifest.generalSkillsCompatibility, skill.generalSkillsCompatibility, `${skill.skillId}/manifest.json generalSkillsCompatibility`);

  const files = manifest.files;
  exactKeys(files, Object.keys(PACKAGE_FILENAMES), `${skill.skillId}/manifest.json.files`);
  const packageBytes = {};
  for (const [key, filename] of Object.entries(PACKAGE_FILENAMES)) {
    packageBytes[key] = readPublishedFile(packageRoot, filename, `${skill.skillId}/${filename}`);
    assertDescriptor(files[key], filename, packageBytes[key], `${skill.skillId}/manifest.json.files.${key}`);
  }

  const knowledge = parseJson(packageBytes.knowledge, `${skill.skillId}/knowledge.json`);
  const itemIds = validateKnowledge(knowledge, skill.skillId);
  const rules = packageBytes.rules.toString('utf8');
  const examples = packageBytes.examples.toString('utf8');
  const compiled = compileKnowledgeV1(knowledge, extractCompilerV1Templates(rules, examples));
  invariant(compiled.rules === rules, `${skill.skillId}/knowledge.json does not compile byte-for-byte to its published Rules`);
  invariant(compiled.examples === examples, `${skill.skillId}/knowledge.json does not compile byte-for-byte to its published Examples`);
  const itemProvenance = parseJson(packageBytes.provenance, `${skill.skillId}/provenance.json`);
  validateItemProvenance(itemProvenance, skill, itemIds);
  const skillMarkdown = packageBytes.skill.toString('utf8');
  invariant(skillMarkdown.startsWith('---\n'), `${skill.skillId}/SKILL.md must start with YAML frontmatter`);
  invariant(skillMarkdown.includes(PACKAGE_FILENAMES.rules), `${skill.skillId}/SKILL.md must reference ${PACKAGE_FILENAMES.rules}`);
  invariant(skillMarkdown.includes(PACKAGE_FILENAMES.examples), `${skill.skillId}/SKILL.md must reference ${PACKAGE_FILENAMES.examples}`);

  const provenance = skill.provenance;
  exactKeys(provenance, ['issueUrl', 'pullRequestUrl', 'mergeCommit', 'contributorGithubUrl', 'reviewerGithubUrl'], `${skill.skillId}.provenance`);
  invariant(ISSUE_URL.test(provenance.issueUrl), `${skill.skillId}.provenance.issueUrl is invalid`);
  invariant(PULL_URL.test(provenance.pullRequestUrl), `${skill.skillId}.provenance.pullRequestUrl is invalid`);
  invariant(COMMIT_SHA.test(provenance.mergeCommit), `${skill.skillId}.provenance.mergeCommit is invalid`);
  invariant(GITHUB_PROFILE.test(provenance.contributorGithubUrl), `${skill.skillId}.provenance.contributorGithubUrl is invalid`);
  invariant(GITHUB_PROFILE.test(provenance.reviewerGithubUrl), `${skill.skillId}.provenance.reviewerGithubUrl is invalid`);
  invariant(provenance.contributorGithubUrl.toLowerCase() !== provenance.reviewerGithubUrl.toLowerCase(), `${skill.skillId} contributor and reviewer must be different GitHub users`);
}

console.log(`Trait-specific Skills catalog valid: ${catalog.skills.length} published entries`);
