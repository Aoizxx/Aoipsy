/**
 * psyAoi · 数据生成脚本 v2（修复：选项边界/题号误判/参考答案格式/主观题答案/2012剔除）
 * 从 scripts/raw/ 原始资料生成 data/*.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'scripts', 'raw');
const OUT = path.join(ROOT, 'data');

const read = (p) => fs.readFileSync(path.join(RAW, p), 'utf-8');
const writeJson = (name, obj) => {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1), 'utf-8');
  console.log(`  ✓ data/${name}  (${(JSON.stringify(obj).length / 1024) | 0} KB)`);
};
const norm = (s = '') => String(s).replace(/\u3000/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
const starsToImportance = (s = '') => { const m = String(s).match(/★/g); return m ? m.length : 3; };
const stripChapterPrefix = (name = '') => String(name).replace(/^[一二三四五六七八九十]+[、.．]/, '').replace(/^第[一二三四五六七八九十]+[章节部分]/, '').trim();

const SUBJECTS = JSON.parse(read('subjects.json'));

/* ============================== 1. 大纲解析 ============================== */
function parseOutline() {
  const lines = read('outline.txt').split('\n').map((l) => l.trim()).filter(Boolean);
  const items = [];
  let currentSubject = null, currentSection = null, currentSub = null, nextSubject = null, inTarget = false;
  const switchMap = { '心理学导论': '普通心理学', '实验心理学': '实验心理学' };
  for (const raw of lines) {
    const line = raw.replace(/^\d+\s*$/, '').trim();
    if (!line) continue;
    if (['心理学导论', '发展与教育心理学', '实验心理学', '心理统计与测量', '发展心理学', '教育心理学', '心理统计', '心理测量'].some((k) => line.startsWith(k))) {
      if (line.startsWith('发展与教育心理学')) { currentSubject = '发展心理学'; nextSubject = '教育心理学'; }
      else if (line.startsWith('心理统计与测量')) { currentSubject = '心理统计'; nextSubject = '心理测量'; }
      else if (line === '发展心理学') { currentSubject = '发展心理学'; nextSubject = '教育心理学'; }
      else if (line === '教育心理学') { currentSubject = '教育心理学'; nextSubject = null; }
      else if (line === '心理统计') { currentSubject = '心理统计'; nextSubject = null; }
      else if (line === '心理测量') { currentSubject = '心理测量'; nextSubject = null; }
      else { currentSubject = switchMap[line.split(' ')[0]] || null; nextSubject = null; }
      inTarget = false; currentSection = null; currentSub = null;
      continue;
    }
    if (line.includes('考查目标')) { inTarget = true; continue; }
    if (inTarget && /^[一二三四五六七八九十]+、/.test(line)) inTarget = false;
    if (inTarget || !currentSubject) continue;
    const secM = line.match(/^([一二三四五六七八九十]+)、(.+)$/);
    if (secM) {
      currentSection = secM[2].trim(); currentSub = null;
      if (nextSubject && /学习与心理发展/.test(line)) { currentSubject = nextSubject; nextSubject = null; }
      continue;
    }
    const subM = line.match(/^\(([一二三四五六七八九十]+)\)(.+)$/);
    if (subM) { currentSub = subM[2].trim(); continue; }
    const starM = line.match(/★/g);
    const stars = starM ? starM.length : 1;
    const typeM = line.match(/（([^）]*)）\s*$/);
    const types = typeM ? typeM[1].split(/[、\/]/).map((t) => t.trim()).filter(Boolean) : [];
    const title = line.replace(/^\d+\s*[.、．]\s*/, '').replace(/★+/g, '').replace(/（[^）]*）\s*$/, '').trim();
    if (!title || title.length < 2 || /公众号|晴天|耐嚼|干货|整理，禁止/.test(title)) continue;
    items.push({ subject: currentSubject, section: currentSection || '', sub: currentSub || '', title, stars, types, text: line });
  }
  return items;
}

/* ============================== 2. 知识点 ============================== */
const CHAPTER_SUBJECT_MAP = {
  '普通心理学': '普通心理学', '发展心理学': '发展心理学', '教育心理学': '教育心理学',
  '实验心理学': '实验心理学', '心理统计': '心理统计', '心理测量': '心理测量',
};
const SOCIAL_CHAPTERS = ['十三、社会心理', '十三、社会心理学'];
function mapSocialChapter(title) {
  const t = String(title);
  if (/(自我|归因|社会知觉|社会判断|内隐社会)/.test(t)) return '社会思维';
  if (/(态度|说服)/.test(t)) return '社会态度';
  if (/(人际关系|亲密|友谊|爱情)/.test(t)) return '社会关系';
  if (/(偏见|歧视|利他|侵犯|合作|竞争)/.test(t)) return '社会行为';
  return '社会影响';
}
function buildKnowledgePoints() {
  const dump = JSON.parse(read('recitation.json'));
  const kps = [];
  let seq = 0;
  for (const [sheetName, rows] of Object.entries(dump)) {
    const baseSubject = CHAPTER_SUBJECT_MAP[sheetName];
    if (!baseSubject) continue;
    for (const row of rows.slice(2)) {
      if (!row || row.length < 4) continue;
      const [no, chapter, title, content, method, types, importance] = row;
      if (!title || !content || /^序号$/.test(title)) continue;
      seq += 1;
      const isSocial = SOCIAL_CHAPTERS.some((c) => chapter && chapter.startsWith(c));
      const subject = isSocial ? '社会心理学' : baseSubject;
      const chapterName = isSocial ? mapSocialChapter(title) : stripChapterPrefix(chapter);
      kps.push({
        id: `kp-${String(seq).padStart(3, '0')}`, subject, chapter: chapterName, title: String(title).trim(),
        importance: starsToImportance(importance), starText: String(importance || '').trim(),
        types: String(types || '').split(/[\/、]/).map((t) => t.trim()).filter(Boolean),
        method: String(method || '').trim(), summary: String(content).trim(),
        exam_years: [], frequency: 0, related_kp: [], source: ['背诵重点xlsx', '312考试大纲', '真题答案解析'], tags: [],
      });
    }
  }
  return kps;
}

/* ============================== 3. 章节 ============================== */
function buildChapters(kps) {
  const chapters = [];
  let seq = 0;
  const seen = new Set();
  for (const kp of kps) {
    const key = `${kp.subject}::${kp.chapter}`;
    if (seen.has(key)) continue;
    seen.add(key); seq += 1;
    chapters.push({ id: `ch-${String(seq).padStart(3, '0')}`, subject: kp.subject, name: kp.chapter, order: seq });
  }
  for (const s of SUBJECTS) {
    for (const ch of s.chapters || []) {
      const key = `${s.name}::${ch}`;
      if (seen.has(key)) continue;
      seen.add(key); seq += 1;
      chapters.push({ id: `ch-${String(seq).padStart(3, '0')}`, subject: s.name, name: ch, order: seq });
    }
  }
  const chByKey = Object.fromEntries(chapters.map((c) => [`${c.subject}::${c.name}`, c.id]));
  for (const kp of kps) kp.chapter_id = chByKey[`${kp.subject}::${kp.chapter}`] || '';
  return chapters;
}

/* ============================== 4. 真题解析 ============================== */
const TYPE_RANGES = {
  standard: { 单选: [1, 65], 多选: [66, 75], 简答: [76, 80], 综合: [81, 83] },
  '2025': { 单选: [1, 60], 多选: [61, 70], 简答: [71, 74], 综合: [75, 78] },
};
function typeOfNumber(year, n) {
  const ranges = TYPE_RANGES[String(year)] || TYPE_RANGES.standard;
  for (const [t, [a, b]] of Object.entries(ranges)) if (n >= a && n <= b) return t;
  return '单选';
}

function normalizeExamText(txt) {
  return stripMarkers(txt)
    .replace(/[．·•]/g, '.')
    .replace(/[（(]\s*[）)]/g, '()')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** 去掉分页标记/页脚/水印/回车，保留行结构，并统一分隔符 */
function stripMarkers(txt) {
  return txt
    .split('\n')
    .filter((l) => !/^={5,}\s*PAGE/i.test(l) && !/^第\d+页/.test(l.trim()) && !/^第\s*\d+\s*页/.test(l.trim()) && !/公众号/.test(l) && !/干货资料/.test(l) && !/考研路上不孤单/.test(l) && !/比邻，一路相伴/.test(l) && !/耐嚼的干货/.test(l))
    .join('\n')
    .replace(/\r/g, '')
    .replace(/[．·•]/g, '.')
    .replace(/\|+/g, ' ');
}

/** 从“单项选择题”开始截断（去掉考生注意事项等前置内容），保留行结构 */
function cutAtSectionStart(raw) {
  const lines = raw.split('\n');
  const idx = lines.findIndex((l) => l.includes('单项选择题'));
  return idx === -1 ? raw : lines.slice(idx).join('\n');
}

function splitQuestions(raw, year) {
  const ranges = TYPE_RANGES[String(year)] || TYPE_RANGES.standard;
  const maxN = Math.max(...Object.values(ranges).map(([a, b]) => b));
  const seen = new Set();
  const starts = []; // {num, contentStart, numPos}
  const isDecimal = (rest) => /^\d{1,2}(?![\d\-～~]| ?[～~])/.test(rest); // 77.51 / 0.95，但保留 6-8、3 ~ 6、1922
  const add = (num, m, lastIndex) => {
    if (num < 1 || num > maxN || seen.has(num)) return;
    if (isDecimal(raw.slice(lastIndex))) return;
    seen.add(num);
    starts.push({ num, contentStart: lastIndex, numPos: m.index });
  };
  let m;
  // 通道一：行首带点题号（1.《论灵魂》）
  const lineDotRe = /^\s*(\d{1,2})\s*[.．]\s*/gm;
  while ((m = lineDotRe.exec(raw))) add(parseInt(m[1], 10), m, m.index + m[0].length);
  // 通道二：行首无点题号（“6 关于冥想”）
  const lineNoDotRe = /^\s*(\d{1,2})\s+(?=[\u4e00-\u9fa5])/gm;
  while ((m = lineNoDotRe.exec(raw))) add(parseInt(m[1], 10), m, m.index + m[0].length);
  // 通道三：行内粘连（“D.米尔格拉姆 17.”、“检验63.已知”、“80■在经典”）
  const gluedRe = /(?<![\d.])(\d{1,2})\s*[.．■]\s*/g;
  while ((m = gluedRe.exec(raw))) add(parseInt(m[1], 10), m, gluedRe.lastIndex);

  starts.sort((a, b) => a.numPos - b.numPos);
  const items = [];
  for (let i = 0; i < starts.length; i++) {
    const end = i + 1 < starts.length ? starts[i + 1].numPos : raw.length;
    const text = raw.slice(starts[i].contentStart, end).replace(/\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (text) items.push({ num: starts[i].num, text });
  }
  return items;
}

function splitStemOptions(text, year, num) {
  let answer = '';
  let explanation = '';
  let core = text;
  // 2023/2025 内嵌“答案：X [解析]…” / “参考答案：…”
  const ansM = core.match(/(?:^|\s)(?:参考)?答案\s*[:：]?\s*([A-Da-d]+)/);
  if (ansM) {
    answer = ansM[1].toUpperCase();
    const exM = core.slice(ansM.index).match(/解析\s*[:：]?\s*([\s\S]*)/);
    if (exM) explanation = exM[1].trim();
    core = core.slice(0, ansM.index);
  }
  // 兼容 “39. D [解析]” 式答案标记（2023 部分题目）
  const numAnsM = core.match(/(?:\d{1,2})\s*[.、．]\s*([A-Da-d])\s*[\[【]\s*解析/);
  if (numAnsM && !answer) {
    answer = numAnsM[1].toUpperCase();
    const exM = core.slice(numAnsM.index).match(/[\[【]\s*解析\s*[:：]?\s*([\s\S]*)/);
    if (exM) explanation = exM[1].trim();
    core = core.slice(0, numAnsM.index);
  }
  const refM = core.match(/【?\s*参考答案\s*】?\s*[:：]?\s*([\s\S]*)/);
  if (refM) {
    if (!answer) {
      const lm = refM[1].match(/\s*([A-Da-d]+)/);
      if (lm) answer = lm[1].toUpperCase();
    }
    if (!explanation) explanation = refM[1].trim();
  }
  // 首个选项字母
  let first = null;
  const optRe = /(?:^|\s)([A-Da-d])\s*[.．_]\s*/g;
  let om2;
  while ((om2 = optRe.exec(core))) { first = om2; break; }
  if (!first) {
    // 空格分隔选项的兜底（2025 部分题目：“A 记忆错误…”）
    const spaceOpts = trySpaceOptions(core, answer, explanation);
    if (spaceOpts) return spaceOpts;
    const ex2 = core.match(/解析\s*[:：]?\s*([\s\S]*)/);
    return { question: core.replace(/解析\s*[:：]?\s*[\s\S]*$/, '').trim(), options: [], answer, explanation: ex2 ? ex2[1].trim() : explanation, subjective: true };
  }
  const stem = core.slice(0, first.index).replace(/[()（）]\s*$/, '').trim();
  const optBlock = core.slice(first.index);
  const marks = [];
  const oRe = /(?:^|\s)([A-Da-d])\s*[.．_]\s*/g;
  let mm;
  while ((mm = oRe.exec(optBlock))) {
    // start = 下一个选项字母的绝对位置；end = 本选项分隔符之后的绝对位置
    marks.push({ letter: mm[1].toUpperCase(), start: mm.index + mm[0].indexOf(mm[1]), end: mm.index + mm[0].length });
  }
  const options = [];
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1].start : optBlock.length;
    const content = optBlock.slice(marks[i].end, end).trim();
    options.push(`${marks[i].letter}. ${content}`);
  }

  // 空格分隔选项的兜底（2025 部分题目：“A 记忆错误…”），要求“（ ）”在首个选项之前
  if (options.length === 0) {
    const spaceOpts = trySpaceOptions(core, answer, explanation);
    if (spaceOpts) return spaceOpts;
  }

  const flag = options.length >= 3 ? 'ok' : 'garble';
  return { question: stem, options, answer, explanation, subjective: false, flag };
}

/** 空格分隔选项解析（如 “A 记忆错误受个体年龄影响 B 记忆错误受情绪差异影响 …”） */
function trySpaceOptions(core, answer, explanation) {
  const parenIdx = core.search(/[（(]\s*[）)]/);
  const optRe2 = /(?:^|\s)([A-Da-d])\s+(?=[\u4e00-\u9fa5])/g;
  const marks2 = [];
  let mm2;
  while ((mm2 = optRe2.exec(core))) {
    if (parenIdx !== -1 && mm2.index < parenIdx) continue; // 题干内大写字母（如“A 主效应”）
    marks2.push({ letter: mm2[1].toUpperCase(), start: mm2.index, end: mm2.index + mm2[0].length });
  }
  if (marks2.length >= 3 && marks2[0].letter === 'A') {
    const stem2 = core.slice(0, marks2[0].start).replace(/[()（）]\s*$/, '').trim();
    const opts2 = [];
    for (let i = 0; i < marks2.length; i++) {
      const end = i + 1 < marks2.length ? marks2[i + 1].start : core.length;
      opts2.push(`${marks2[i].letter}. ${core.slice(marks2[i].end, end).trim()}`);
    }
    return { question: stem2, options: opts2, answer, explanation, subjective: false, flag: 'ok' };
  }
  return null;
}

/** 解析答案文件：按“答案/参考答案”标记切块（要求行首，兼容 OCR 丢题号、^行、题干复述等格式） */
function parseAnswerFile(txt) {
  const result = {};
  txt = stripMarkers(txt);
  // 行首匹配：允许 ^ 前缀（OCR 丢号）与可选题号；容忍“答 案”字间空格；答案字母必须在行首（避免公式中的 “10.” 误判）
  const re = /(?:^|\n)\s*\^?\s*(\d{1,2})?\s*[.、．■。]?\s*【?\s*(?:参\s*考\s*)?答\s*案\s*】?\s*[:：]?\s*([A-Da-d]+)/g;
  let m;
  const matches = [];
  while ((m = re.exec(txt))) {
    const expected = matches.length ? matches[matches.length - 1].num + 1 : 1;
    let num = expected;
    if (m[1]) {
      const n = parseInt(m[1], 10);
      // 编号一致性：与期望值接近才信编号，否则视为乱码（如选项公式中的 “10” 被误读）
      if (Math.abs(n - expected) <= 3) num = n;
    }
    matches.push({ num, answer: m[2].toUpperCase(), start: m.index, end: m.index + m[0].length });
  }
  for (let i = 0; i < matches.length; i++) {
    const mk = matches[i];
    if (mk.num < 1 || mk.num > 83) continue;
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : txt.length;
    const explain = txt
      .slice(mk.end, nextStart)
      .replace(/^[【\s]*解析[】\s]*[:：]?\s*/, '')
      .replace(/^[【\s]*参考答案?\s*】?\s*[:：]?\s*/, '')
      .trim();
    result[mk.num] = {
      num: mk.num,
      answer: /^[A-D]+$/.test(mk.answer) ? mk.answer : '',
      explain,
      raw: txt.slice(mk.start, nextStart).trim(),
      topic: extractTopic(explain || txt.slice(mk.start, nextStart)),
    };
  }
  return result;
}

function extractTopic(text) {
  const m = String(text).match(/本题主要考[查査]\s*[:：]?\s*([^。；;\n]+)/);
  return m ? m[1].trim() : '';
}
function guessAnswerFromExplain(explain) {
  const m = String(explain).match(/(?:因此|所以|故|则|本题)?\s*(?:选|答案(?:为|是)?|应选|选择)\s*[（(]?\s*([A-Da-d])\s*[）)]?/);
  return m ? m[1].toUpperCase() : '';
}

/** 已知 OCR 损坏答案的人工修正（依据解析文本可确证） */
const ANSWER_OVERRIDES = {
  2020: { 1: 'D', 11: 'B', 15: 'D', 16: 'C', 21: 'B', 29: 'A', 33: 'D', 38: 'B', 42: 'A', 47: 'C', 53: 'B', 55: 'A', 58: 'D', 61: 'C', 62: 'A' },
  2021: { 3: 'D', 5: 'A', 10: 'D', 22: 'B', 31: 'A', 40: 'D', 46: 'C', 51: 'B', 57: 'A', 60: 'C', 63: 'D', 64: 'B' },
};

function buildExamQuestions() {
  const questions = [];
  const rawDir = path.join(RAW, 'exam');
  const files = fs.readdirSync(rawDir).filter((f) => f.endsWith('.txt'));
  const getFile = (pat) => files.find((f) => f.includes(pat));
  const readRaw = (pat) => (getFile(pat) ? fs.readFileSync(path.join(rawDir, getFile(pat)), 'utf-8') : '');

  /** 组装一道题 */
  const pushQ = (year, num, stemInfo, ansRec, overrides) => {
    const { question, options, answer, explanation, subjective, flag } = stemInfo;
    let a = answer;
    let ex = explanation;
    if (ansRec) {
      if (!a && /^[A-D]+$/.test(ansRec.answer)) a = ansRec.answer;
      if (!ex) ex = ansRec.explain || '';
    }
    const ov = overrides && overrides[num];
    if (ov) a = ov;
    if (!a && ex) a = guessAnswerFromExplain(ex);
    const t = typeOfNumber(year, num);
    questions.push({
      id: `q-${year}-${String(num).padStart(2, '0')}`, year, number: num, type: t,
      question, options, answer: a || '', explanation: ex || '',
      knowledge_points: [],
      flag: subjective ? 'subjective' : (flag === 'garble' ? 'garble' : (a ? 'ok' : 'noanswer')),
      source: `${year}年312统考真题`,
    });
  };

  // —— 2020 / 2021 / 2022：题干来自真题文件，答案来自答案文件 ——
  for (const year of [2020, 2021, 2022]) {
    const examTxt = readRaw(`${year}年312心理学统考真题`);
    if (!examTxt) { console.warn(`  ! ${year} 真题文本缺失`); continue; }
    const raw = stripMarkers(examTxt);
    const items = splitQuestions(cutAtSectionStart(raw), year);
    const ansTxt = readRaw(`${year}年312心理学答案`);
    const ans = ansTxt ? parseAnswerFile(ansTxt) : {};
    for (const it of items) {
      pushQ(year, it.num, splitStemOptions(it.text, year, it.num), ans[it.num], ANSWER_OVERRIDES[year]);
    }
  }

  // —— 2023：答案文件即“真题及解析”（含题干+答案+解析）——
  {
    const year = 2023;
    const txt = readRaw('2023年312心理学答案及解析');
    if (txt) {
      const raw = stripMarkers(txt);
      for (const it of splitQuestions(cutAtSectionStart(raw), year)) {
        pushQ(year, it.num, splitStemOptions(it.text, year, it.num), null, null);
      }
    }
  }

  // —— 2025：真题+解析（内嵌答案）——
  {
    const year = 2025;
    const txt = readRaw('2025_312真题+解析');
    if (txt) {
      const raw = stripMarkers(txt);
      for (const it of splitQuestions(cutAtSectionStart(raw), year)) {
        pushQ(year, it.num, splitStemOptions(it.text, year, it.num), null, null);
      }
    }
  }

  // 主观题参考答案：从答案文件按题号补充（2020-2023）
  for (const year of [2020, 2021, 2022, 2023]) {
    const ansTxt = readRaw(`${year}年312心理学答案`);
    if (!ansTxt) continue;
    const parsed = parseAnswerFile(ansTxt);
    for (const q of questions.filter((x) => x.year === year && (x.type === '简答' || x.type === '综合'))) {
      const rec = parsed[q.number];
      if (rec && !q.explanation) q.explanation = rec.explain || rec.raw || '';
    }
  }

  questions.sort((a, b) => a.year - b.year || a.number - b.number);
  return questions;
}

/* ============================== 5. 关联与分类 ============================== */
const SUBJECT_KEYWORDS = {
  '普通心理学': /感觉|知觉|记忆|思维|注意|意识|睡眠|梦|情绪|情感|表情|动机|需要|意志|人格|气质|性格|智力|能力|言语|语言|词汇|句子|表象|想象|概念|推理|问题解决|决策|脑|神经元|神经|皮层|突触|流派|阈限|感受性|视觉|听觉|嗅觉|深度知觉|知觉特性|遗忘|识记|短时记忆|长时记忆|工作记忆|内隐|外显|定势|功能固着|启发|动机冲突|自我效能|需要层次|防御机制|强化(?!理论)|经典条件|操作性条件/,
  '发展心理学': /婴儿|幼儿|儿童|青少年|成年|老年|胎儿|新生儿|依恋|皮亚杰|维果茨基|维果斯基|埃里克森|艾里克森|科尔伯格|柯尔伯格|道德发展|同一性|游戏|心理理论|认知发展|言语发展|动作发展|同伴|青春期|临终|发展心理学|横断|纵向|追踪|双生子|关键期|守恒|客体永久|最近发展区|陌生情境|视崖/,
  '教育心理学': /学习理论|学习动机|内驱力|成就动机|自我效能感|归因|迁移|知识表征|心智技能|智慧技能|动作技能|认知策略|元认知|程序教学|教育心理|教学|学习准备|顿悟|认知地图|潜伏学习|观察学习|替代强化|试误|效果律|练习律|发现学习|有意义学习|先行组织者|建构主义|人本主义|强化(?!物)|惩罚|消退|泛化|分化|条件作用/,
  '实验心理学': /实验|自变量|因变量|额外变量|控制变量|被试|反应时|信号检测|阈限测量|心理物理|恒定刺激|极限法|平均差误|量表法|斯特鲁普|Stroop|启动效应|掩蔽|双耳分听|过滤器|衰减|返回抑制|负启动|特征整合|错觉性结合|眼动|ERP|fMRI|脑电|范式|前实验|准实验|真实验|被试间|被试内|混合设计|交互作用|主效应|内部效度|外部效度|构思效度|统计结论|唐德斯|加因素|减因素|开窗|IAT|内隐联想|错觉|双任务/,
  '心理统计': /统计|方差|标准差|平均数|中数|众数|百分位|百分等级|标准分数|Z分数|T分数|正态分布|二项分布|t分布|卡方|F分布|概率|抽样|标准误|参数估计|置信区间|假设检验|显著|t检验|方差分析|相关|回归|协方差|效果量|功效|Cohen|η2|非参数|秩和|Mann|Wilcoxon|Friedman|Kruskal|自由度|组间|组内|残差|散点图|直方图|检验/,
  '心理测量': /信度|效度|测验|量表|常模|项目分析|难度|区分度|经典测量|CTT|真分数|测量误差|随机误差|系统误差|项目反应|IRT|概化|等值|标准化|双向细目表|智商|智力测验|人格测验|MMPI|16PF|EPQ|罗夏|墨迹|TAT|主题统觉|斯坦福|比奈|韦氏|瑞文|离差智商|比率智商|学绩测验|能力倾向|投射|自陈|态度量表|利克特|瑟斯顿|霍兰德|SCL-90|多质多法/,
  '社会心理学': /社会|从众|服从|去个体化|归因|态度|偏见|歧视|利他|侵犯|攻击|群体|团体|人际关系|人际吸引|亲密关系|认知失调|平衡理论|社会促进|社会惰化|群体极化|群体思维|旁观者|责任扩散|自我服务|自尊|自我概念|自我参照|内隐社会|社会交换|囚徒困境|曝光效应|说服|合作|竞争|刻板印象|助人/,
};
function classifySubject(text) {
  const t = text || '';
  for (const [subj, re] of Object.entries(SUBJECT_KEYWORDS)) if (re.test(t)) return subj;
  return '普通心理学';
}
function kpKeywords(kp) {
  const alias = {
    '注意认知理论': ['过滤器理论', '衰减理论', '后期选择', '认知资源', '双加工'],
    '遗忘': ['遗忘曲线', '前摄抑制', '倒摄抑制', '系列位置'],
    '问题解决': ['问题解决策略', '手段-目的', '爬山法', '逆向搜索', '功能固着', '思维定势', '定势'],
    '情绪理论': ['詹姆斯', '兰格', '坎农', '巴德', '阿诺德', '沙赫特', '拉扎勒斯', '伊扎德'],
    '知觉概述与特性': ['知觉特性', '恒常性', '整体性', '选择性', '理解性', '组织原则'],
    '深度知觉': ['深度知觉', '双眼视差', '视轴辐合', '线条透视'],
    '依恋': ['依恋', '陌生情境', '安全型', '回避型'],
    '气质': ['胆汁质', '多血质', '粘液质', '抑郁质', '高级神经活动'],
    '智力理论': ['二因素', '群因素', '多元智力', '三维结构', '三元智力', 'PASS', '流体', '晶体'],
    '动机理论': ['驱力', '唤醒', '诱因', '成就动机', '自我决定', '归因理论', '自我效能', '目标定向'],
    '经典条件作用': ['巴甫洛夫', '经典条件', '无条件刺激', '条件刺激', '泛化', '分化'],
    '操作性条件作用': ['斯金纳', '操作性', '正强化', '负强化', '惩罚', '强化程式'],
    '观察学习': ['班杜拉', '观察学习', '替代强化', '波波'],
    '反应时': ['唐德斯', '简单反应', '选择反应', '辨别反应', '反应时'],
    '信号检测论': ['信号检测', "d'", 'β', 'ROC', '击中', '虚报'],
    '短时记忆与工作记忆': ['短时记忆', '工作记忆', '组块', '7±2', '语音环路', '中枢执行'],
    '内隐记忆': ['内隐记忆', '外显记忆', '加工分离', '任务分离'],
    '信度': ['信度', '重测信度', '复本信度', '分半信度', 'α系数', 'KR'],
    '效度': ['效度', '内容效度', '结构效度', '效标', '聚合效度', '区分效度'],
    '假设检验': ['假设检验', '两类错误', '显著性水平', '虚无假设'],
    '皮亚杰': ['皮亚杰', '图式', '同化', '顺应', '守恒', '客体永久'],
    '维果茨基': ['维果茨基', '维果斯基', '最近发展区', '内化'],
    '主要流派': ['构造主义', '机能主义', '行为主义', '格式塔', '精神分析', '人本主义', '认知心理学', '流派'],
    '注意概述': ['不随意注意', '随意注意', '随意后注意', '注意'],
    '感觉概述': ['韦伯定律', '费希纳定律', '史蒂文斯', '绝对阈限', '差别阈限', '感受性', '感觉适应', '联觉'],
    '记忆概述': ['情景记忆', '语义记忆', '陈述性记忆', '程序性记忆', '图尔文'],
    '动机概述': ['耶克斯', '多德森', '倒U', '动机'],
    '需要层次理论': ['马斯洛', '需要层次', '自我实现'],
    '人格特质理论': ['奥尔波特', '卡特尔', '16PF', '艾森克', 'EPQ', '大五', 'OCEAN', '特质'],
    '精神分析人格理论': ['弗洛伊德', '本我', '自我', '超我', '防御机制', '无意识', '潜意识'],
    '社会影响': ['从众', '服从', '社会助长', '社会惰化', '群体极化', '群体思维', '去个体化', '阿希', '米尔格拉姆', '津巴多'],
    '社会思维-归因': ['归因', '凯利', '三度', '基本归因错误', '自利偏差'],
    '社会思维-社会态度': ['态度', '认知失调', '费斯廷格', '平衡理论', '海德', '说服'],
    '婴儿社会性发展-依恋': ['依恋', '安斯沃斯', '陌生情境'],
    '青少年自我发展': ['同一性', '玛西亚', '延缓', '早闭', '扩散'],
    '青少年道德发展': ['科尔伯格', '道德', '两难', '习俗'],
    '研究设计': ['横断', '纵向', '聚合交叉', '双生子', '追踪'],
    '实验设计类型': ['被试间', '被试内', '混合设计', '多因素', '前实验', '准实验', '真实验'],
    '心理学实验变量': ['自变量', '因变量', '额外变量', '操作定义', '天花板', '地板'],
    '实验研究效度': ['内部效度', '外部效度', '构思效度', '统计结论效度'],
    '反应时技术': ['减法反应时', '加法反应时', '开窗技术', '内隐联想', 'IAT', '心理旋转', '波斯纳'],
    '阈限测量': ['极限法', '平均差误法', '恒定刺激法', '阈限'],
    '心理量表法': ['命名量表', '顺序量表', '等距量表', '比例量表', '对偶比较', '等级排列', '数量估计'],
    '集中量数': ['算术平均数', '中数', '众数', '偏态'],
    '差异量数': ['方差', '标准差', '变异系数', '平均差'],
    '相对量数': ['百分位数', '百分等级', '标准分数', 'Z分数', 'T分数'],
    '相关量数': ['积差相关', '等级相关', '肯德尔', '点二列', '二列相关', 'Φ相关', '相关'],
    '推断统计数学基础': ['正态分布', '二项分布', 't分布', '卡方', 'F分布', '标准误', '中心极限'],
    '参数估计': ['点估计', '区间估计', '置信区间', '无偏'],
    't检验': ['t检验', '单样本', '独立样本', '配对', '相关样本'],
    '方差分析ANOVA': ['方差分析', 'ANOVA', '组间', '组内', '交互作用', '事后检验', 'F检验'],
    '统计功效与效果量': ['功效', '效果量', "Cohen", 'η²'],
    '一元线性回归': ['回归', '决定系数', 'R²', '预测'],
    '卡方检验': ['卡方', 'χ2', '拟合度', '独立性', '列联表'],
    '非参数检验': ['非参数', 'Mann', 'Wilcoxon', '秩和', 'Kruskal', 'Friedman', '符号检验'],
    '多元统计初步': ['多元回归', '主成分', '因素分析', '因子'],
    '经典测量理论CTT': ['真分数', '经典测量', 'CTT', 'X=T+E', '方差分解'],
    '测量误差': ['随机误差', '系统误差', '测量误差'],
    '项目分析': ['难度', '区分度', '鉴别指数', '项目分析'],
    '项目反应理论IRT': ['项目反应', 'IRT', 'Rasch', '信息函数', 'CAT'],
    '概化理论GT': ['概化', 'G研究', 'D研究', '侧面'],
    '测验编制技术': ['测验编制', '双向细目表', '标准化', '合成测验'],
    '测验等值': ['等值', '等百分位', '线性等值'],
    '测验常模': ['常模', '常模团体', '百分等级', '年龄常模', '年级常模'],
    '标准参照测验': ['标准参照', '常模参照', '达标'],
    '常用心理测验-智力': ['韦氏', 'WAIS', '比奈', '斯坦福', '瑞文', '离差智商', '比率智商', '智力测验'],
    '常用心理测验-人格': ['MMPI', '16PF', 'EPQ', '大五', '罗夏', 'TAT', '投射', '自陈量表'],
    '其他常用测验': ['态度量表', '利克特', '瑟斯顿', '霍兰德', 'SCL-90', '兴趣测验', '创造力测验'],
  };
  const words = new Set([kp.title]);
  if (alias[kp.title]) for (const w of alias[kp.title]) words.add(w);
  return [...words];
}

function linkQuestionsAndKps(questions, kps) {
  for (const kp of kps) kp._kws = kpKeywords(kp);
  for (const q of questions) {
    const topic = extractTopic(q.explanation) || '';
    const searchText = `${topic} ${q.question} ${q.options.join(' ')}`;
    const hit = [];
    for (const kp of kps) {
      if (kp._kws.some((w) => w && searchText.includes(w))) hit.push(kp);
    }
    hit.sort((a, b) => b.importance - a.importance);
    q.knowledge_points = hit.slice(0, 3).map((k) => k.id);
    q.subject = hit[0] ? hit[0].subject : classifySubject(searchText);
    q.chapter = hit[0] ? hit[0].chapter : '';
    q.difficulty = hit[0] ? Math.min(5, Math.max(1, 7 - hit[0].importance)) : 3;
    for (const kp of hit.slice(0, 3)) {
      if (!kp.exam_years.includes(q.year)) kp.exam_years.push(q.year);
      kp.frequency += 1;
    }
  }
}

/* ============================== 6. 真题分析 ============================== */
function buildExamAnalysis(questions, kps) {
  const rawDir = path.join(RAW, 'exam');
  const files = fs.readdirSync(rawDir).filter((f) => f.endsWith('.txt'));
  const years = [];
  for (let y = 2010; y <= 2025; y++) {
    const yearQuestions = questions.filter((q) => q.year === y);
    const counts = { 单选: 0, 多选: 0, 简答: 0, 综合: 0 };
    for (const q of yearQuestions) counts[q.type] += 1;
    const subjects = {};
    for (const q of yearQuestions) subjects[q.subject] = (subjects[q.subject] || 0) + 1;

    // 无题干年份：用答案文件统计（2010-2019）
    if (!yearQuestions.length) {
      const ansFile = files.find((f) => f.includes(`${y}年312心理学答案`) && !f.includes('(2010-2021)'));
      if (ansFile) {
        const txt = fs.readFileSync(path.join(rawDir, ansFile), 'utf-8');
        const parsed = parseAnswerFile(txt);
        const objCount = Object.keys(parsed).filter((n) => +n <= 75).length;
        counts.单选 = Math.min(65, Object.keys(parsed).filter((n) => +n <= 65).length);
        counts.多选 = Math.max(0, objCount - counts.单选);
        counts.简答 = 5;
        counts.综合 = 3;
        for (const rec of Object.values(parsed)) {
          const subj = classifySubject(rec.topic);
          subjects[subj] = (subjects[subj] || 0) + 1;
        }
        // 主观题按参考答案文本粗分类
        for (const num of [76, 77, 78, 79, 80, 81, 82, 83]) {
          const rec = parsed[num];
          if (rec) {
            const subj = classifySubject(rec.raw || rec.topic);
            subjects[subj] = (subjects[subj] || 0) + 1;
          }
        }
      }
    }
    years.push({
      year: y,
      total: yearQuestions.length || 83,
      types: counts,
      subjects: Object.fromEntries(Object.entries(subjects).sort((a, b) => b[1] - a[1])),
      hasStems: yearQuestions.length > 0,
    });
  }
  const highFreq = kps
    .filter((k) => k.frequency > 0)
    .map((k) => ({ kpId: k.id, subject: k.subject, chapter: k.chapter, title: k.title, count: k.frequency, importance: k.importance, years: [...k.exam_years].sort((a, b) => a - b) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 80);
  return { years, highFreq, generatedAt: new Date().toISOString().slice(0, 10) };
}

/* ============================== 7. 人物/OCR ============================== */
function buildFigures(kps) {
  const figures = JSON.parse(read('figures.json'));
  figures.forEach((f, i) => {
    f.id = `fig-${String(i + 1).padStart(3, '0')}`;
    f.related_kp = [];
    f.related_subjects = [];
    const kws = [...(f.keywords || []), f.name];
    for (const kp of kps) {
      if (kws.some((w) => w && `${kp.title} ${kp.summary}`.includes(w))) {
        f.related_kp.push(kp.id);
        if (!f.related_subjects.includes(kp.subject)) f.related_subjects.push(kp.subject);
      }
    }
    f.kp_count = f.related_kp.length;
  });
  return figures;
}

function buildOcrPending() {
  return [
    { file: '学习资料/312学习资料/普通心理学.pdf', pages: 273, kind: '扫描版讲义', note: '普心科目讲义（扫描版），需 OCR 后转为章节知识点内容' },
    { file: '学习资料/312学习资料/发展心理学.pdf', pages: 174, kind: '扫描版讲义', note: '发展科目讲义（扫描版）' },
    { file: '学习资料/312学习资料/教育心理学.pdf', pages: 111, kind: '扫描版讲义', note: '教育科目讲义（扫描版）' },
    { file: '学习资料/312学习资料/实验心理学.pdf', pages: 76, kind: '扫描版讲义', note: '实验科目讲义（扫描版）' },
    { file: '学习资料/312学习资料/统计心理学.pdf', pages: 152, kind: '扫描版讲义', note: '统计科目讲义（扫描版）' },
    { file: '学习资料/312学习资料/测量心理学.pdf', pages: 108, kind: '扫描版讲义', note: '测量科目讲义（扫描版）' },
    { file: '学习资料/312学习资料/社会心理学.pdf', pages: 136, kind: '扫描版讲义', note: '社会科目讲义（扫描版）' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2010年312心理学统考真题.pdf', pages: 8, kind: '扫描版真题', note: '题干需 OCR；答案与解析已入库（文本型）' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2011年312心理学统考真题.pdf', pages: 9, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2012年312心理学统考真题.pdf', pages: 8, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2013年312心理学统考真题.pdf', pages: 7, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2014年312心理学统考真题.pdf', pages: 7, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2015年312心理学统考真题.pdf', pages: 9, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2016年312心理学统考真题.pdf', pages: 9, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2017年312心理学统考真题.pdf', pages: 8, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2018年312心理学统考真题.pdf', pages: 8, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2019年312心理学统考真题.pdf', pages: 9, kind: '扫描版真题', note: '题干需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/（2010-2021）心理学312真题.pdf', pages: 103, kind: '扫描版真题合集', note: '2010-2021 题干合集，需 OCR' },
    { file: '学习资料/312心理学真题/【01】312心理学真题（2010-2023）/2024年312真题+解析.pdf', pages: 23, kind: '扫描版真题', note: '2024 年真题+解析整本扫描，需 OCR 后才能入库' },
    { file: '学习资料/312心理学真题/2024年312真题+解析.pdf', pages: 23, kind: '扫描版真题', note: '与上文件重复副本' },
  ];
}

/* ============================== 主流程 ============================== */
console.log('▶ psyAoi 数据生成开始\n');
const outline = parseOutline();
const kps = buildKnowledgePoints();
const chapters = buildChapters(kps);
const questions = buildExamQuestions();
linkQuestionsAndKps(questions, kps);
const examAnalysis = buildExamAnalysis(questions, kps);
const figures = buildFigures(kps);

for (const kp of kps) {
  const sameChapter = kps.filter((k) => k.id !== kp.id && k.subject === kp.subject && k.chapter === kp.chapter);
  const rel = new Set(sameChapter.map((k) => k.id));
  for (const other of kps) {
    if (rel.has(other.id) || other.id === kp.id) continue;
    if (kpKeywords(kp).some((w) => w && other.title.includes(w)) || kpKeywords(other).some((w) => w && kp.title.includes(w))) rel.add(other.id);
    if (rel.size >= 6) break;
  }
  kp.related_kp = [...rel].slice(0, 6);
}

const recitation = kps.map((k, i) => ({
  id: `rec-${String(i + 1).padStart(3, '0')}`, kpId: k.id, subject: k.subject, chapter: k.chapter,
  title: k.title, content: k.summary, importance: k.importance, starText: k.starText,
  types: k.types, method: k.method, frequency: k.frequency,
}));

const outlineBySubjectSection = {};
for (const it of outline) (outlineBySubjectSection[`${it.subject}::${it.section}`] ||= []).push(it);
for (const ch of chapters) {
  ch.outline = (outlineBySubjectSection[`${ch.subject}::${ch.name}`] || []).map((o) => ({ title: o.title, stars: o.stars, types: o.types, sub: o.sub }));
  ch.kp_count = kps.filter((k) => k.chapter_id === ch.id).length;
}
for (const s of SUBJECTS) {
  s.kp_count = kps.filter((k) => k.subject === s.name).length;
  s.question_count = questions.filter((q) => q.subject === s.name).length;
  s.chapter_count = chapters.filter((c) => c.subject === s.name).length;
}

const site = JSON.parse(read('site.json'));
site.stats = {
  subjects: SUBJECTS.length, knowledge_points: kps.length, chapters: chapters.length,
  questions: questions.length, figures: figures.length,
  templates: JSON.parse(read('templates.json')).length, outline_items: outline.length,
  exam_years: [...new Set(questions.map((q) => q.year))].sort(),
};

console.log('生成 subjects / chapters / knowledge_points / outline …');
writeJson('subjects.json', SUBJECTS);
writeJson('chapters.json', chapters);
writeJson('knowledge_points.json', kps.map(({ _kws, ...k }) => k));
writeJson('outline.json', outline);
writeJson('recitation.json', recitation);
console.log('生成 exam_questions / exam_analysis …');
writeJson('exam_questions.json', questions.map(({ _topic, ...q }) => q));
writeJson('exam_analysis.json', examAnalysis);
console.log('生成 figures / answer_templates / tags / ocr_pending / site …');
writeJson('figures.json', figures);
writeJson('answer_templates.json', JSON.parse(read('templates.json')));
writeJson('tags.json', JSON.parse(read('tags.json')));
writeJson('ocr_pending.json', buildOcrPending());
writeJson('site.json', site);
console.log('\n✔ 数据生成完成');
console.log(`  知识点 ${kps.length} · 章节 ${chapters.length} · 真题 ${questions.length} · 人物 ${figures.length} · 大纲条目 ${outline.length}`);
