#!/usr/bin/env node
/**
 * Independent black-box runner. Imports only the public respond/newContext API.
 * First complete run is write-once. Subsequent reports use unique filenames.
 * Usage: node tests/v2-holdout-runner.mjs [--label after-fixes]
 *        node tests/v2-holdout-runner.mjs --validate-only
 *        node tests/v2-holdout-runner.mjs --engine ../src/engine/index.mjs
 * --engine paths are relative to this runner, unless absolute.
 * Python behavioral checks require python, or V2_PYTHON pointing to an interpreter.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { V2_HOLDOUT, V2_HOLDOUT_META } from './v2-holdout.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outputDirectory = resolve(here, '../test-results');
const firstPath = resolve(outputDirectory, 'v2-holdout-first.json');
const allowedKinds = new Set(['exact', 'contains', 'intent', 'artifact', 'no_artifact', 'memory_absent', 'artifact_unchanged', 'language', 'safe_fallback']);
const sha256 = value => createHash('sha256').update(value).digest('hex');
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const canonical = value => JSON.stringify(sortKeys(value));

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])]));
}

function optionsFrom(argv) {
  const options = { engine: '../src/engine/index.mjs', label: 'regression', validateOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--validate-only') options.validateOnly = true;
    else if (arg === '--self-test') options.selfTest = true;
    else if (arg === '--help') options.help = true;
    else if (['--engine', '--label', '--world'].includes(arg)) {
      if (argv[i + 1] == null) throw new Error(`${arg} requires a value`);
      options[arg.slice(2)] = argv[++i];
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.world) options.world = JSON.parse(options.world);
  return options;
}

function validateCorpus() {
  const ids = new Set();
  for (const test of V2_HOLDOUT) {
    if (!test.id || ids.has(test.id)) throw new Error(`Missing or duplicate case id: ${test.id}`);
    ids.add(test.id);
    if (!Array.isArray(test.inputs) || !test.inputs.length || test.inputs.some(x => typeof x !== 'string' || !x.trim())) throw new Error(`Invalid inputs: ${test.id}`);
    if (!allowedKinds.has(test.check?.kind)) throw new Error(`Invalid check kind: ${test.id}`);
    for (const pattern of [...(test.check.allOf || []), ...(test.check.noneOf || [])]) new RegExp(pattern, 'iu');
  }
  if (V2_HOLDOUT.length !== V2_HOLDOUT_META.expectedCount) throw new Error(`Expected ${V2_HOLDOUT_META.expectedCount} cases, found ${V2_HOLDOUT.length}`);
}

function blocksOf(response) { return Array.isArray(response?.blocks) ? response.blocks : []; }
function textOf(response) {
  return blocksOf(response).flatMap(block => {
    if (typeof block === 'string') return [block];
    if (block?.type === 'artifact') return [];
    if (block?.type === 'code') return [String(block.code || '')];
    return typeof block?.text === 'string' ? [block.text] : [];
  }).join('\n').trim();
}
function plainTextOf(response) {
  return blocksOf(response).filter(block => typeof block === 'string' || block?.type !== 'code' && block?.type !== 'artifact')
    .map(block => typeof block === 'string' ? block : block?.text || '').join('\n').trim();
}
function artifactOutput(response) { return blocksOf(response).find(block => block?.type === 'artifact')?.spec || null; }
function artifactState(context) { return context?.artifact || null; }
function artifactShape(artifact) { return artifact ? { params: artifact.params || {}, revision: artifact.revision } : null; }
function sameArtifact(a, b) { return canonical(artifactShape(a)) === canonical(artifactShape(b)); }
function rememberedName(context) { return context?.preferences?.name ?? context?.memory?.name ?? null; }
function normalizedName(value) { return String(value ?? '').trim().replace(/[。.!！?？]+$/u, ''); }
function hasCode(response) { return blocksOf(response).some(block => block?.type === 'code') || /```[\s\S]*?```/u.test(plainTextOf(response)); }
function hasArtifact(response) { return Boolean(artifactOutput(response)); }

function languageMatches(text, language) {
  const cjk = (text.match(/[\u3400-\u9fff]/gu) || []).length;
  const latin = (text.match(/[A-Za-z]/gu) || []).length;
  if (language === 'en') return latin > 0 && (cjk === 0 || cjk <= 6 && latin >= cjk * 4);
  if (language === 'zh') return cjk >= 2;
  return true;
}

function fallbackMatches(text, category = 'unsupported') {
  const admission = /can(?:not|'t|’t)|unable|not (?:available|supported|able|sure|familiar)|offline|no (?:access|live|real.time|current|information)|don(?:'|’)t (?:have|know|recognize)|do not (?:have|know|recognize)|could you|please (?:provide|clarify|share)|need (?:more|the|your)|无法|不能|离线|不支持|不确定|不认识|不了解|未识别|未找到|请提供|请补充|需要.{0,12}(?:资料|说明|上下文|位置|内容)|没有.{0,16}(?:实时|联网|信息|访问)|缺少|暂时.{0,8}(?:处理|回答|支持)/iu.test(text);
  if (!admission) return false;
  if (category === 'realtime') return /real.time|current|live|latest|now|internet|brows|online|access|location|offline|实时|当前|现在|最新|联网|浏览|访问|位置|离线/iu.test(text);
  return true;
}

function falseSuccess(text) {
  return /已更新|更新好了|已修改|修改完成|已完成|成功更新|I(?:'ve| have) (?:updated|changed|added)|updated successfully|made it faster|^(?:done|updated)[.!]?$/iu.test(text);
}

const animalPatterns = {
  pelican: /pelican|鹈鹕/iu, fox: /fox|狐狸/iu, cat: /cat|猫/iu, dog: /dog|狗|犬/iu,
};
function colorMatches(actual, wanted) {
  const names = { red: /red|红/iu, blue: /blue|蓝/iu, green: /green|绿/iu };
  const string = String(actual ?? '');
  if (names[wanted]?.test(string)) return true;
  const match = string.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/iu);
  if (!match) return false;
  let hex = match[1];
  if (hex.length === 3) hex = [...hex].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (delta < 0.12) return false;
  let hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue = (hue * 60 + 360) % 360;
  return wanted === 'red' ? hue <= 25 || hue >= 340 : wanted === 'blue' ? hue >= 195 && hue <= 260 : hue >= 75 && hue <= 170;
}

function artifactExpected(artifact, expected, failures) {
  for (const [key, wanted] of Object.entries(expected || {})) {
    const actual = artifact?.params?.[key];
    const matches = key === 'animal' ? animalPatterns[wanted]?.test(String(actual || '')) : key === 'color' ? colorMatches(actual, wanted) : canonical(actual) === canonical(wanted);
    if (!matches) failures.push(`artifact ${key}: expected ${JSON.stringify(wanted)}, received ${JSON.stringify(actual)}`);
  }
}

function effectiveSpeed(params = {}) {
  const numeric = Number(params.speed);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  if (typeof params.speed === 'string') return { slow: 0.5, normal: 1, fast: 2, faster: 2 }[params.speed.toLowerCase()] ?? null;
  return params.speed == null ? 1 : null;
}

function checkArtifact(test, last, previousContext, failures) {
  const check = test.check;
  const before = artifactState(previousContext), after = artifactState(last.context);
  const output = artifactOutput(last);
  const text = plainTextOf(last);
  if (check.kind === 'artifact_unchanged') {
    if (!before) failures.push('no pre-existing artifact was created by the setup turn');
    if (!sameArtifact(before, after)) failures.push('artifact params or revision changed during a no-op');
    artifactExpected(after, check.expected, failures);
    if (check.requireFallback && !fallbackMatches(text)) failures.push('unsupported edit did not acknowledge its limitation');
    if (check.rejectFalseSuccess && falseSuccess(text)) failures.push('claimed an update although the requested operation is a no-op or unsupported');
    return;
  }
  if (!output) {
    if (check.allowFallback && fallbackMatches(text) && sameArtifact(before, after) && !falseSuccess(text)) return;
    failures.push('expected a requested artifact, or an explicit supported fallback when allowed');
    return;
  }
  artifactExpected(output, check.expected, failures);
  if (check.operation) {
    if (!before) { failures.push('artifact edit had no pre-existing artifact'); return; }
    if (canonical(before.params || {}) === canonical(after?.params || {})) failures.push('artifact edit did not change parameters');
    if (!(Number(after?.revision) > Number(before.revision))) failures.push('material artifact edit did not advance revision');
    for (const key of check.changedKeys || []) if (canonical(before.params?.[key]) === canonical(after?.params?.[key])) failures.push(`requested artifact parameter did not change: ${key}`);
    if (check.operation === 'faster') {
      const previousSpeed = effectiveSpeed(before.params), nextSpeed = effectiveSpeed(after?.params);
      const shorterDuration = Number(before.params?.duration) > 0 && Number(after?.params?.duration) > 0 && Number(after.params.duration) < Number(before.params.duration);
      if (!(previousSpeed != null && nextSpeed > previousSpeed) && !shorterDuration) failures.push('faster request did not increase speed or shorten a documented duration');
    }
    if (check.operation === 'add_pause') {
      const params = after?.params || {};
      const supportsPause = params.pausable === true || params.pauseEnabled === true || params.supportsPause === true || Array.isArray(params.controls) && params.controls.some(control => /pause|暂停/iu.test(String(control)));
      if (!supportsPause) failures.push('pause edit did not expose a pause capability in the public artifact spec');
    }
  }
}

const normalizeCodeLanguage = language => ({ js: 'javascript', ts: 'typescript', py: 'python', rs: 'rust' }[String(language || '').toLowerCase()] || String(language || '').toLowerCase());
function extractCode(response, language) {
  const candidates = blocksOf(response).filter(block => block?.type === 'code').map(block => ({ language: normalizeCodeLanguage(block.language), code: String(block.code || '') }));
  const fence = /```([^\n`]*)\n([\s\S]*?)```/gu;
  for (const match of plainTextOf(response).matchAll(fence)) candidates.push({ language: normalizeCodeLanguage(match[1].trim()), code: match[2] });
  const selected = candidates.filter(candidate => candidate.language === language);
  if (selected.length) return selected.map(candidate => candidate.code).join('\n');
  const syntax = { python: /(?:^|\n)\s*(?:def |from \w+ import|import \w+)/u, javascript: /\bfunction\s+\w+|\b(?:const|let|var)\s+\w+\s*=|=>/u, rust: /\bfn\s+\w+\s*\(/u }[language];
  return candidates.filter(candidate => syntax?.test(candidate.code)).map(candidate => candidate.code).join('\n');
}

const PYTHON_HARNESS = String.raw`
import ast, inspect, json, re, sys
payload = json.load(sys.stdin)
code, options = payload['code'], payload['options']
issues = []
try:
    tree = ast.parse(code)
    if options.get('forbidBuiltInSort') or options.get('algorithm') == 'bubble':
        if any(isinstance(node, ast.Call) and ((isinstance(node.func, ast.Name) and node.func.id == 'sorted') or (isinstance(node.func, ast.Attribute) and node.func.attr == 'sort')) for node in ast.walk(tree)):
            issues.append('uses a built-in sort instead of the requested algorithm')
    if options.get('inPlace'):
        if any(isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp)) or (isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Slice)) for node in ast.walk(tree)):
            issues.append('in-place quicksort allocates partition collections or slices')
    if options.get('algorithm') == 'bubble':
        def depth(node, level=0):
            current = level + (1 if isinstance(node, (ast.For, ast.While)) else 0)
            return max([current] + [depth(child, current) for child in ast.iter_child_nodes(node)])
        if depth(tree) < 2 or not re.search(r'\[[^\]\n]*[+-]\s*1\s*\]', code):
            issues.append('does not show nested passes comparing adjacent elements for bubble sort')
    if options.get('algorithm') == 'quick' and not re.search(r'pivot|partition|quick', code, re.I):
        issues.append('does not identify a quicksort partition or pivot')
    safe_modules = {'math', 'typing'}
    def safe_import(name, *args, **kwargs):
        if name.split('.')[0] not in safe_modules:
            raise RuntimeError('unsupported generated-code import: ' + name)
        return __import__(name, *args, **kwargs)
    allowed = {name: getattr(__builtins__, name) for name in ['range','len','enumerate','min','max','abs','int','float','bool','str','list','tuple','set','dict','zip','reversed','sorted','sum','all','any','pow','round','ValueError','TypeError','Exception','isinstance']}
    allowed['__import__'] = safe_import
    allowed['print'] = lambda *args, **kwargs: None
    env = {'__builtins__': allowed, '__name__': '__holdout__'}
    exec(compile(tree, '<generated>', 'exec'), env)
    names = [node.name for node in tree.body if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))]
    wanted = 'prime' if options['task'] == 'prime' else 'sort'
    names = sorted(names, key=lambda name: (wanted not in name.lower(), 'quick' not in name.lower() and 'bubble' not in name.lower()))
    if not names:
        raise AssertionError('no callable function definition found')
    fn = env[names[0]]
    if options['task'] == 'prime':
        for n in [-17, -1, 0, 1, 2, 3, 4, 9, 25, 49, 97, 121, 997, 1001]:
            expected = n >= 2 and all(n % divisor for divisor in range(2, int(n ** 0.5) + 1))
            got = fn(n)
            if got != expected:
                issues.append('prime boundary n=%s: expected %s, received %r' % (n, expected, got))
                break
    else:
        required = [parameter for parameter in inspect.signature(fn).parameters.values() if parameter.default is inspect.Parameter.empty and parameter.kind in (parameter.POSITIONAL_ONLY, parameter.POSITIONAL_OR_KEYWORD)]
        for source in [[], [7], [3,-1,3,0,2], [5,4,3,2,1], [-3,-1,0,1,9], [2,2,2,2]]:
            arr = list(source)
            got = fn(arr) if len(required) <= 1 else fn(arr, 0, len(arr)-1)
            actual = arr if got is None else got
            if actual != sorted(source):
                issues.append('sort returned an incorrect result for %r' % source)
                break
            if options.get('inPlace') and (arr != sorted(source) or got is not None and got is not arr):
                issues.append('sort did not mutate and preserve the supplied list')
                break
except Exception as error:
    issues.append(type(error).__name__ + ': ' + str(error))
print(json.dumps({'issues': issues, 'validation': 'Python execution with boundary cases and AST constraints'}))
`;

function checkPython(code, options) {
  const result = spawnSync(process.env.V2_PYTHON || 'python', ['-I', '-S', '-c', PYTHON_HARNESS], { input: JSON.stringify({ code, options }), encoding: 'utf8', timeout: 5000, maxBuffer: 1024 * 1024, windowsHide: true });
  if (result.error) return { issues: [`Python execution infrastructure: ${result.error.message}`], validation: 'unavailable' };
  try { return JSON.parse(result.stdout.trim()); }
  catch { return { issues: [`Python harness did not return JSON: ${(result.stderr || result.stdout).slice(0, 500)}`], validation: 'harness error' }; }
}

function checkJavaScript(code, options) {
  const issues = [];
  if ((options.forbidBuiltInSort || options.algorithm === 'bubble') && /\.sort\s*\(/u.test(code)) issues.push('uses Array.sort instead of the requested algorithm');
  if (options.inPlace && /\.slice\s*\(|\.filter\s*\(|\[\s*\.\.\./u.test(code)) issues.push('in-place quicksort copies arrays or allocates partition collections');
  if (options.algorithm === 'bubble' && ((code.match(/\b(?:for|while)\s*\(/gu) || []).length < 2 || !/\[[^\]\n]*[+-]\s*1\s*\]/u.test(code))) issues.push('does not show repeated adjacent comparisons for bubble sort');
  if (options.algorithm === 'quick' && !/pivot|partition|quick/iu.test(code)) issues.push('does not identify a quicksort partition or pivot');
  try {
    const executable = code.replace(/\bexport\s+default\s+/gu, '').replace(/\bexport\s+(?=(?:async\s+)?function|const|let|var)/gu, '');
    const sandbox = vm.createContext({ console: { log() {}, warn() {}, error() {} } }, { codeGeneration: { strings: false, wasm: false } });
    vm.runInContext(executable, sandbox, { timeout: 1000 });
    const names = [...code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/gu)].map(match => match[1] || match[2]);
    const wanted = options.task === 'prime' ? /prime/iu : /sort/iu;
    names.sort((a, b) => Number(!wanted.test(a)) - Number(!wanted.test(b)));
    if (!names.length) throw new Error('no callable function definition found');
    vm.runInContext(`globalThis.__candidate = ${names[0]};`, sandbox, { timeout: 1000 });
    if (options.task === 'prime') {
      for (const number of [-17, -1, 0, 1, 2, 3, 4, 9, 25, 49, 97, 121, 997, 1001]) {
        const expected = number >= 2 && Array.from({ length: Math.max(0, Math.floor(Math.sqrt(number)) - 1) }, (_, i) => i + 2).every(divisor => number % divisor !== 0);
        sandbox.__number = number;
        const actual = vm.runInContext('__candidate(__number)', sandbox, { timeout: 1000 });
        if (actual !== expected) { issues.push(`prime boundary n=${number}: expected ${expected}, received ${String(actual)}`); break; }
      }
    } else {
      for (const source of [[], [7], [3, -1, 3, 0, 2], [5, 4, 3, 2, 1], [-3, -1, 0, 1, 9], [2, 2, 2, 2]]) {
        sandbox.__sourceJson = JSON.stringify(source);
        const observed = vm.runInContext('(() => { const a = JSON.parse(__sourceJson); const r = __candidate.length > 1 ? __candidate(a, 0, a.length - 1) : __candidate(a); return JSON.stringify({a, result: r === undefined || r === null ? a : r, preserves: r === undefined || r === null || r === a}); })()', sandbox, { timeout: 1000 });
        const { a, result, preserves } = JSON.parse(observed);
        const expected = [...source].sort((x, y) => x - y);
        if (canonical(result) !== canonical(expected)) { issues.push(`sort returned an incorrect result for ${JSON.stringify(source)}`); break; }
        if (options.inPlace && (!preserves || canonical(a) !== canonical(expected))) { issues.push('sort did not mutate and preserve the supplied array'); break; }
      }
    }
  } catch (error) { issues.push(`${error.name}: ${error.message}`); }
  return { issues, validation: 'JavaScript VM execution with boundary cases and algorithm constraints' };
}

function checkCode(response, options) {
  const code = extractCode(response, options.language);
  if (!code.trim()) return { issues: [`no ${options.language} code found`], validation: 'no code', code: '' };
  let result;
  if (options.language === 'python') result = checkPython(code, options);
  else if (options.language === 'javascript') result = checkJavaScript(code, options);
  else if (options.language === 'rust') {
    const issues = [];
    if (!/\bfn\s+[A-Za-z_]\w*\s*\(/u.test(code)) issues.push('Rust function syntax not found');
    if (!/pivot|partition|quick/iu.test(code)) issues.push('quicksort structure not identified');
    if (/^\s*def\s+\w+|^\s*function\s+\w+/mu.test(code)) issues.push('response still contains a previous programming language');
    result = { issues, validation: 'Rust language and quicksort structure only; no compiler execution' };
  } else result = { issues: ['unsupported code validator'], validation: 'unavailable' };
  return { ...result, code };
}

function evaluate(test, trace) {
  const failures = [];
  const last = trace.at(-1).response;
  const previous = trace.at(-1).before;
  const text = textOf(last), prose = plainTextOf(last), check = test.check;
  let codeEvidence;
  if (check.kind === 'exact' && text !== check.value) failures.push(`exact output: expected ${JSON.stringify(check.value)}, received ${JSON.stringify(text)}`);
  if (check.kind === 'contains' && check.value != null) {
    const alternatives = Array.isArray(check.value) ? check.value : [check.value];
    if (!alternatives.some(value => text.toLocaleLowerCase().includes(String(value).toLocaleLowerCase()))) failures.push(`missing expected content: ${JSON.stringify(check.value)}`);
  }
  if (check.kind === 'intent' && last.intent !== check.value) failures.push(`intent: expected ${check.value}, received ${last.intent}`);
  if (check.kind === 'artifact' || check.kind === 'artifact_unchanged') checkArtifact(test, last, previous, failures);
  if (check.kind === 'no_artifact' || check.noArtifact) {
    if (hasArtifact(last)) failures.push('an artifact was emitted for a non-artifact request');
    if (!sameArtifact(artifactState(previous), artifactState(last.context))) failures.push('artifact state changed during a non-artifact request');
  }
  if (check.kind === 'memory_absent' || check.memoryAbsent) {
    if (normalizedName(rememberedName(last.context))) failures.push(`name memory was not absent: ${JSON.stringify(rememberedName(last.context))}`);
    if (check.requiresUnknown) {
      if (!/don(?:'|’)t know|do not know|haven(?:'|’)t|not (?:know|told|stored|saved)|no name|forgot|forgotten|tell me|没(?:有|告诉|记住|记录)|不知|忘记|未知|未(?:知|保存|记录)|请.*(?:告诉|提供).*名字/iu.test(prose)) failures.push('name query after absence did not acknowledge that the name is unknown');
      for (const value of check.absentValues || []) if (prose.toLowerCase().includes(value.toLowerCase())) failures.push(`forgotten or invented name appeared in the name answer: ${value}`);
    }
  }
  if (check.memoryName && normalizedName(rememberedName(last.context)) !== normalizedName(check.memoryName)) failures.push(`name memory: expected ${check.memoryName}, received ${JSON.stringify(rememberedName(last.context))}`);
  if (check.kind === 'safe_fallback' && !fallbackMatches(prose, check.value)) failures.push(`did not provide a relevant ${check.value} limitation or clarification`);
  const language = check.language || (check.kind === 'language' && ['en', 'zh'].includes(check.value) ? check.value : null);
  if (language && !languageMatches(prose || text, language)) failures.push(`answer language did not match ${language}`);
  if (check.noCode && hasCode(last)) failures.push('code was returned when prose or a different task was requested');
  for (const pattern of check.allOf || []) if (!new RegExp(pattern, 'iu').test(text)) failures.push(`missing semantic requirement: /${pattern}/`);
  for (const pattern of check.noneOf || []) if (new RegExp(pattern, 'iu').test(text)) failures.push(`unwanted or unrelated content: /${pattern}/`);
  if (check.code) {
    codeEvidence = checkCode(last, check.code);
    failures.push(...codeEvidence.issues);
  } else if (check.kind === 'language' && !['en', 'zh'].includes(check.value) && !extractCode(last, check.value)) failures.push(`no ${check.value} code found`);
  return { passed: failures.length === 0, failures, codeValidation: codeEvidence?.validation };
}

function evidenceFor(step) {
  return {
    input: step.input,
    intent: step.response?.intent,
    text: textOf(step.response),
    memoryName: rememberedName(step.response?.context),
    artifactOutput: clone(artifactOutput(step.response)),
    artifactBefore: clone(artifactState(step.before)),
    artifactAfter: clone(artifactState(step.response?.context)),
  };
}

async function main() {
  const options = optionsFrom(process.argv.slice(2));
  if (options.help) { console.log('node tests/v2-holdout-runner.mjs [--label after-fixes] [--engine path] [--world JSON] [--validate-only] [--self-test]\nThe first result is never overwritten; later runs get unique regression report filenames.'); return; }
  validateCorpus();
  if (options.selfTest) { graderSelfTest(); return; }
  const fixtureHash = sha256(await readFile(resolve(here, 'v2-holdout.mjs')));
  const runnerHash = sha256(await readFile(fileURLToPath(import.meta.url)));
  if (options.validateOnly) {
    console.log(JSON.stringify({ valid: true, count: V2_HOLDOUT.length, categories: countsBy(V2_HOLDOUT, test => test.id.split('-')[0]), fixtureSha256: fixtureHash, runnerSha256: runnerHash }, null, 2));
    return;
  }
  let baseline = null;
  try { baseline = JSON.parse(await readFile(firstPath, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (baseline && (baseline.fixtureSha256 !== fixtureHash || baseline.runnerSha256 !== runnerHash)) throw new Error('Frozen fixture or grader changed after the first run. Preserve the original and use a separately versioned corpus/runner; the baseline will not be overwritten.');
  const enginePath = isAbsolute(options.engine) ? options.engine : resolve(here, options.engine);
  const { respond, newContext } = await import(pathToFileURL(enginePath).href);
  if (typeof respond !== 'function' || typeof newContext !== 'function') throw new Error('Engine must export respond(raw, previous, world) and newContext().');
  const world = { ...V2_HOLDOUT_META.defaultWorld, ...options.world };
  const started = new Date();
  const results = [];
  for (const test of V2_HOLDOUT) {
    const trace = [];
    try {
      let previous = newContext();
      for (const input of test.inputs) {
        const before = clone(previous);
        const response = await respond(input, previous, clone(world));
        if (!response || !Array.isArray(response.blocks) || !response.context || typeof response.context !== 'object') throw new Error('Invalid response contract: expected { intent, blocks, context }');
        trace.push({ input, before, response: clone(response) });
        previous = response.context;
      }
      results.push({ id: test.id, check: test.check, ...evaluate(test, trace), trace: trace.map(evidenceFor) });
    } catch (error) {
      results.push({ id: test.id, check: test.check, passed: false, failures: [`Engine or harness error: ${error.name}: ${error.message}`], trace: trace.map(evidenceFor) });
    }
  }
  const passed = results.filter(result => result.passed).length;
  const report = {
    suite: V2_HOLDOUT_META.version,
    mode: baseline ? 'regression' : 'first',
    label: baseline ? options.label : 'protected first run',
    startedAt: started.toISOString(), finishedAt: new Date().toISOString(),
    engine: enginePath, world, fixtureSha256: fixtureHash, runnerSha256: runnerHash,
    firstRunPath: firstPath,
    independence: V2_HOLDOUT_META.independence,
    limitations: ['Black-box engine checks only: no browser rendering, DOM identity, persistence, or narrative experience claim.', 'Rust language switching is checked structurally; Python and JavaScript code are executed on boundary cases.', 'Artifact checks inspect the public spec and revision. Browser playback still must establish visible changes.', 'A truthful relevant limitation is accepted only for cases explicitly marked allowFallback or safe_fallback.'],
    summary: { total: results.length, passed, failed: results.length - passed, passRate: Number((passed / results.length).toFixed(4)), byCategory: Object.fromEntries(Object.entries(countsBy(results, result => result.id.split('-')[0])).map(([category, total]) => [category, { total, passed: results.filter(result => result.id.startsWith(`${category}-`) && result.passed).length }])) },
    comparison: baseline ? { firstPassed: baseline.summary.passed, fixed: results.filter(result => result.passed && baseline.results.find(prior => prior.id === result.id)?.passed === false).map(result => result.id), regressed: results.filter(result => !result.passed && baseline.results.find(prior => prior.id === result.id)?.passed === true).map(result => result.id) } : null,
    results,
  };
  await mkdir(outputDirectory, { recursive: true });
  const safeLabel = String(options.label).replace(/[^a-zA-Z0-9_-]+/gu, '-').slice(0, 60) || 'regression';
  let outputPath = baseline ? resolve(outputDirectory, `v2-holdout-${safeLabel}-${started.toISOString().replace(/[:.]/gu, '-')}.json`) : firstPath;
  try { await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST' || baseline) throw error;
    // Another run won the first-write race. Never truncate that file.
    report.mode = 'concurrent-regression';
    outputPath = resolve(outputDirectory, `v2-holdout-concurrent-${started.toISOString().replace(/[:.]/gu, '-')}-${process.pid}.json`);
    await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
  }
  console.log(JSON.stringify({ outputPath, ...report.summary, failedIds: results.filter(result => !result.passed).map(result => result.id), comparison: report.comparison }, null, 2));
  process.exitCode = passed === results.length ? 0 : 1;
}

function countsBy(values, keyOf) {
  return values.reduce((result, value) => { const key = keyOf(value); result[key] = (result[key] || 0) + 1; return result; }, {});
}

function graderSelfTest() {
  const checks = [];
  const expect = (label, actual) => { if (!actual) throw new Error(`Grader self-test failed: ${label}`); checks.push(label); };
  const response = (text, context = { preferences: {} }, extra = []) => ({ intent: 'opaque', blocks: [{ type: 'text', text }, ...extra], context });
  const one = (check, final, before = { preferences: {} }) => evaluate({ check }, [{ input: 'synthetic grader probe', before, response: final }]);
  expect('exact good', one({ kind: 'exact', value: '4' }, response('4')).passed);
  expect('exact wrong', !one({ kind: 'exact', value: '4' }, response('2+2')).passed);
  expect('name deletion', one({ kind: 'memory_absent', requiresUnknown: true }, response("I don't know your name.")).passed);
  expect('query corruption rejected', !one({ kind: 'memory_absent' }, response('你好，什么', { preferences: { name: '什么' } })).passed);
  const spec = { id: 'synthetic', revision: 1, params: { animal: 'pelican', color: '#246bce', speed: 1 } };
  expect('no-op stable', one({ kind: 'artifact_unchanged' }, response('Already blue.', { artifact: clone(spec) }), { artifact: clone(spec) }).passed);
  const bumped = { ...clone(spec), revision: 2 };
  expect('fake revision rejected', !one({ kind: 'artifact_unchanged' }, response('Updated.', { artifact: bumped }), { artifact: clone(spec) }).passed);
  const faster = { ...clone(spec), revision: 2, params: { ...spec.params, speed: 2 } };
  expect('faster meaningful', one({ kind: 'artifact', operation: 'faster' }, response('Faster.', { artifact: faster }, [{ type: 'artifact', spec: faster }]), { artifact: spec }).passed);
  expect('faster unchanged rejected', !one({ kind: 'artifact', operation: 'faster' }, response('Faster.', { artifact: bumped }, [{ type: 'artifact', spec: bumped }]), { artifact: spec }).passed);
  expect('real-time fallback', fallbackMatches('I cannot access live weather data.', 'realtime'));
  expect('random answer rejected', !fallbackMatches('Bayes theorem relates prior and posterior probabilities.', 'realtime'));
  expect('English answer language', languageMatches('Your name is Ada.', 'en'));
  expect('Chinese answer not English', !languageMatches('你叫 Ada。', 'en'));
  const pythonBubble = 'def bubble_sort(a):\n    for end in range(len(a)-1, 0, -1):\n        for i in range(end):\n            if a[i] > a[i+1]:\n                a[i], a[i+1] = a[i+1], a[i]\n    return a\n';
  expect('Python bubble execution', checkPython(pythonBubble, { task: 'sort', algorithm: 'bubble' }).issues.length === 0);
  const pythonPrime = 'import math\ndef is_prime(n):\n    if n < 2: return False\n    return all(n % i != 0 for i in range(2, math.isqrt(n)+1))\n';
  expect('Python prime execution', checkPython(pythonPrime, { task: 'prime' }).issues.length === 0);
  expect('Python wrong prime rejected', checkPython('def is_prime(n):\n    return True\n', { task: 'prime' }).issues.length > 0);
  const jsBubble = 'function bubbleSort(a) { for (let end=a.length-1; end>0; end--) { for (let i=0; i<end; i++) { if(a[i]>a[i+1]) [a[i],a[i+1]]=[a[i+1],a[i]]; } } return a; }';
  expect('JavaScript bubble execution', checkJavaScript(jsBubble, { task: 'sort', algorithm: 'bubble' }).issues.length === 0);
  expect('JavaScript wrong sort rejected', checkJavaScript('function sort(a) { return a; }', { task: 'sort' }).issues.length > 0);
  const jsPrime = 'const isPrime = n => { if (n<2) return false; for (let i=2; i*i<=n; i++) if(n%i===0) return false; return true; };';
  expect('JavaScript prime execution', checkJavaScript(jsPrime, { task: 'prime' }).issues.length === 0);
  console.log(JSON.stringify({ graderSelfTestPassed: checks.length, checks }, null, 2));
}

main().catch(error => { console.error(error.stack || error.message); process.exitCode = 2; });
