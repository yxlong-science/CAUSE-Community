import crypto from 'node:crypto';

export const COMPILER_VERSION = 1;
export const LEGACY_EXAMPLES_LESSONS_SECTION = '---\n\n## Summary of Key Lessons';

const TEMPLATE_SHA256 = Object.freeze({
  rulesPrefix: '60f01af50582c7c2a8702d474bc630dac9adc8a8d19fa73d172756def5b4022d',
  rulesBetween: '63ce1e7d69372965708b08b544baeff50012ce83de9442a441aa24629f3ba7f4',
  examplesPrefix: '31b90548d87d05e9a6eae12743afd821379c9669134d5d303df9af521951cd8b',
  examplesBetween: '8fcce5741545fe978a4a09007645bbee3b63ddb4eccfe25ed095d18c122ff153',
});

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function separatorBefore(source, sectionHeading) {
  const section = source.indexOf(`\n## ${sectionHeading}`);
  if (section < 0) throw new Error(`Compiler template is missing section ${sectionHeading}`);
  const separator = source.lastIndexOf('\n---\n', section);
  if (separator < 0) throw new Error(`Compiler template is missing the separator before ${sectionHeading}`);
  return separator + 1;
}

function headingStart(source, pattern, label) {
  const match = pattern.exec(source);
  if (!match || match.index < 0) throw new Error(`Compiler template is missing ${label}`);
  return match.index;
}

export function extractCompilerV1Templates(rulesInput, examplesInput) {
  const rules = rulesInput.replace(/\r\n?/g, '\n');
  const examples = examplesInput.replace(/\r\n?/g, '\n');
  const principlesBoundary = separatorBefore(rules, 'Uncertainty and Confidence');
  const principleStart = headingStart(rules, /^### Principle 1:.*$/m, 'Principle 1');
  const pitfallStart = headingStart(rules, /^### Pitfall 1:.*$/m, 'Pitfall 1');
  const patternStart = headingStart(examples, /^## Pattern 1:.*$/m, 'Pattern 1');
  const templates = {
    rulesPrefix: rules.slice(0, principleStart).trimEnd(),
    rulesBetween: rules.slice(principlesBoundary, pitfallStart).trim(),
    examplesPrefix: examples.slice(0, patternStart).trimEnd(),
    examplesBetween: LEGACY_EXAMPLES_LESSONS_SECTION,
  };
  for (const [name, expected] of Object.entries(TEMPLATE_SHA256)) {
    const actual = sha256(templates[name]);
    if (actual !== expected) {
      throw new Error(`Compiler v1 frozen template ${name} changed (${actual} != ${expected}); publish a new compiler contract instead`);
    }
  }
  return Object.freeze(templates);
}

function cleanMarkdown(value, label) {
  if (typeof value !== 'string') throw new Error(`${label} must be Markdown text`);
  const normalized = value.replace(/\r\n?/g, '\n').trim();
  if (!normalized) throw new Error(`${label} cannot be empty`);
  return normalized;
}

function cleanTitle(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} must be non-empty text`);
  return value.trim();
}

export function compileKnowledgeV1(knowledge, templates) {
  if (!knowledge || knowledge.compilerVersion !== COMPILER_VERSION) {
    throw new Error(`Compiler v1 cannot compile knowledge compilerVersion ${knowledge?.compilerVersion ?? 'missing'}`);
  }
  const activePrinciples = knowledge.principles.filter((item) => item.status === 'active');
  const activePitfalls = knowledge.pitfalls.filter((item) => item.status === 'active');
  const activePatterns = knowledge.patterns.filter((item) => item.status === 'active');
  const activeLessons = knowledge.lessons.filter((item) => item.status === 'active');

  const principleMarkdown = activePrinciples.map((item) =>
    `### Principle ${item.number}: ${cleanTitle(item.title, `${item.id}.title`)}\n\n${cleanMarkdown(item.bodyMarkdown, `${item.id}.bodyMarkdown`)}`,
  ).join('\n\n');
  const pitfallMarkdown = activePitfalls.map((item) =>
    `### Pitfall ${item.number}: ${cleanTitle(item.title, `${item.id}.title`)}\n\n${cleanMarkdown(item.bodyMarkdown, `${item.id}.bodyMarkdown`)}`,
  ).join('\n\n');
  const patternMarkdown = activePatterns.map((item) => {
    const fields = item.fields;
    const narrativeLabel = item.id === 'EX-0004' || item.id === 'EX-0005'
      ? 'Narrative comparison'
      : 'Narrative';
    const narrative = cleanMarkdown(fields.narrativeMarkdown, `${item.id}.fields.narrativeMarkdown`);
    const narrativeBlock = narrativeLabel === 'Narrative comparison'
      ? `**${narrativeLabel}**:\n${narrative}`
      : `**${narrativeLabel}**: ${narrative}`;
    return [
      `## Pattern ${item.number}: ${cleanTitle(item.title, `${item.id}.title`)}`,
      `**Scenario**: ${cleanMarkdown(fields.scenarioMarkdown, `${item.id}.fields.scenarioMarkdown`)}`,
      `**Screening**: ${cleanMarkdown(fields.screeningMarkdown, `${item.id}.fields.screeningMarkdown`)}`,
      cleanMarkdown(fields.deepDiveMarkdown, `${item.id}.fields.deepDiveMarkdown`),
      narrativeBlock,
      `**Inference**: ${cleanMarkdown(fields.inferenceMarkdown, `${item.id}.fields.inferenceMarkdown`)}`,
      `**Pattern takeaway**: ${cleanMarkdown(fields.takeawayMarkdown, `${item.id}.fields.takeawayMarkdown`)}`,
      `**Key references**:\n${cleanMarkdown(fields.referencesMarkdown, `${item.id}.fields.referencesMarkdown`)}`,
    ].join('\n\n');
  }).join('\n\n---\n\n');
  const lessonMarkdown = activeLessons.map((item) =>
    `### Lesson ${item.number}: ${cleanTitle(item.title, `${item.id}.title`)}\n\n${cleanMarkdown(item.bodyMarkdown, `${item.id}.bodyMarkdown`)}`,
  ).join('\n\n');

  const examplesParts = [templates.examplesPrefix, patternMarkdown];
  if (activeLessons.length > 0) examplesParts.push(templates.examplesBetween, lessonMarkdown);
  return {
    rules: [templates.rulesPrefix, principleMarkdown, templates.rulesBetween, pitfallMarkdown]
      .filter(Boolean).join('\n\n').trimEnd() + '\n',
    examples: examplesParts.filter(Boolean).join('\n\n').trimEnd() + '\n',
  };
}
