import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API_VERSION = 'cause-trait-specific-skills-catalog/v1';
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

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(repoRoot, 'trait-specific-skills', 'catalog.json');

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

  const expectedManifestPath = `trait-specific-skills/skills/${skill.skillId}/versions/${skill.currentVersion}/manifest.json`;
  invariant(skill.manifestPath === expectedManifestPath, `${skill.skillId}.manifestPath must match its ID and version`);
  invariant(SHA256.test(skill.manifestSha256), `${skill.skillId}.manifestSha256 is invalid`);
  const absoluteManifestPath = path.resolve(repoRoot, ...skill.manifestPath.split('/'));
  invariant(absoluteManifestPath.startsWith(`${repoRoot}${path.sep}`), `${skill.skillId}.manifestPath escapes the repository`);
  const manifestStat = fs.lstatSync(absoluteManifestPath);
  invariant(manifestStat.isFile() && !manifestStat.isSymbolicLink(), `${skill.skillId}.manifestPath must point to a real file`);
  const actualManifestSha256 = crypto.createHash('sha256').update(fs.readFileSync(absoluteManifestPath)).digest('hex');
  invariant(actualManifestSha256 === skill.manifestSha256, `${skill.skillId}.manifestSha256 does not match its published manifest`);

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
