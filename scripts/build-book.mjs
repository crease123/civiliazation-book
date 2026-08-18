import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';

const projectRoot = path.resolve(import.meta.dirname, '..');
const sourceRoot = path.join(projectRoot, '上部_地球文明的过去');
const outputRoot = path.join(projectRoot, '上部_地球文明_web');
const assetRoot = path.join(projectRoot, 'scripts', 'book-assets');
const md = new MarkdownIt({ html: false, breaks: false, linkify: true, typographer: true });

const fixedSections = new Set(['本章任务', '正文', '本章小结', '资料依据']);
const bookFiles = [];

function walk(dir) {
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (/^\d\d_.*\.md$/.test(name)) bookFiles.push(full);
  }
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function parseChapter(file) {
  const source = fs.readFileSync(file, 'utf8');
  const headings = [...source.matchAll(/^# (.+)$/gm)];
  const title = headings[0]?.[1] ?? path.basename(file, '.md');
  const relative = path.relative(sourceRoot, file);
  const parts = relative.split(path.sep);
  const fileName = path.basename(file);
  const book = parts.length > 1
    ? parts[0].replace(/^\d\d_/, '').replace('_', '：')
    : (fileName.startsWith('00_') ? '序章' : '尾声');
  const number = path.basename(file).match(/^(\d\d)_/)?.[1] ?? '00';
  const chapterSlug = `${number}-${path.basename(file, '.md').replace(/^\d\d_/, '')}`;
  const sections = [];
  const sectionPattern = /^## (本章任务|正文|本章小结|资料依据)\s*$/gm;
  const matches = [...source.matchAll(sectionPattern)];
  for (let i = 0; i < matches.length; i += 1) {
    const start = matches[i].index + matches[i][0].length;
    const end = matches[i + 1]?.index ?? source.length;
    const sectionTitle = matches[i][1];
    sections.push({ title: sectionTitle, html: md.render(source.slice(start, end).trim()) });
  }
  return { title, book, number, chapterSlug, relative, sections };
}

function layout({ title, book = '', content, previous = null, next = null, sidebar = '', home = false }) {
  const nav = home ? '' : `<nav class="chapter-nav" aria-label="章节导航">
    ${previous ? `<a href="${previous.href}" rel="prev">上一章</a>` : '<span></span>'}
    <a href="../index.html">返回目录</a>
    ${next ? `<a href="${next.href}" rel="next">下一章</a>` : '<span></span>'}
  </nav>`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="《地球文明的过去》上部，追踪地球文明能力的形成与演化。">
  <title>${escapeHtml(title)} | 地球文明的过去</title>
  <link rel="stylesheet" href="${home ? 'assets/style.css' : '../assets/style.css'}">
</head>
<body>
  <header class="site-header">
    <a class="brand" href="${home ? 'index.html' : '../index.html'}">地球文明的过去</a>
    <div class="header-actions">
      <label class="search"><span class="sr-only">搜索全书</span><input id="searchInput" type="search" placeholder="搜索全书" autocomplete="off"></label>
      <button id="themeToggle" type="button" aria-label="切换深色模式">深色</button>
    </div>
  </header>
  <main class="site-main">
    ${sidebar ? `<div class="reading-layout">${sidebar}<div class="reading-content">${book ? `<p class="eyebrow">${escapeHtml(book)}</p>` : ''}${content}${nav}</div></div>` : `${content}${nav}`}
  </main>
  <footer class="site-footer">《地球文明的过去》上部 · Markdown自动生成版</footer>
  <script src="${home ? 'assets/app.js' : '../assets/app.js'}"></script>
</body>
</html>`;
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

walk(sourceRoot);
const chapters = bookFiles.map(parseChapter);
fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(path.join(outputRoot, 'chapters'), { recursive: true });
fs.mkdirSync(path.join(outputRoot, 'assets'), { recursive: true });
for (const asset of ['style.css', 'app.js']) fs.copyFileSync(path.join(assetRoot, asset), path.join(outputRoot, 'assets', asset));

const chapterLinks = chapters.map((chapter, index) => ({
  ...chapter,
  href: `chapters/${chapter.chapterSlug}.html`,
  previous: index > 0 ? { href: `./${chapters[index - 1].chapterSlug}.html` } : null,
  next: index < chapters.length - 1 ? { href: `./${chapters[index + 1].chapterSlug}.html` } : null,
}));

const groups = [];
for (const chapter of chapterLinks) {
  let group = groups.at(-1);
  if (!group || group.name !== chapter.book) { group = { name: chapter.book, chapters: [] }; groups.push(group); }
  group.chapters.push(chapter);
}

function sidebarFor(currentSlug) {
  const toc = groups.map((group) => `<section class="sidebar-group"><h3>${escapeHtml(group.name)}</h3><ol>${group.chapters.map((chapter) => `<li>${chapter.chapterSlug === currentSlug ? `<a class="current" aria-current="page" href="../${chapter.href}">${escapeHtml(chapter.title)}</a>` : `<a href="../${chapter.href}">${escapeHtml(chapter.title)}</a>`}</li>`).join('')}</ol></section>`).join('');
  return `<button id="edgeMenuToggle" class="edge-menu-toggle" type="button" aria-expanded="false" aria-controls="bookSidebar" aria-label="打开全书目录" title="打开全书目录">☰</button><div id="sidebarBackdrop" class="sidebar-backdrop" aria-hidden="true"></div><aside id="bookSidebar" class="book-sidebar" aria-label="全书目录"><div class="sidebar-header"><strong>全书目录</strong><button id="sidebarClose" type="button" aria-label="收起目录">收起</button></div><nav aria-label="全书目录">${toc}</nav></aside>`;
}

for (const [index, chapter] of chapterLinks.entries()) {
  const sections = chapter.sections.map((section) => `<section class="book-section section-${section.title === '正文' ? 'body' : 'meta'}"><h2>${escapeHtml(section.title)}</h2>${section.html}</section>`).join('\n');
  const content = `<article class="chapter"><p class="chapter-number">${escapeHtml(chapter.book)} · ${index === 0 ? '序章' : chapter.number}</p><h1>${escapeHtml(chapter.title.replace(/^第[一二三四五六七八九十]+章：/, ''))}</h1>${sections}</article>`;
  write(path.join(outputRoot, chapter.href), layout({ title: chapter.title, book: chapter.book, content, previous: chapter.previous, next: chapter.next, sidebar: sidebarFor(chapter.chapterSlug) }));
}

const toc = groups.map((group) => `<section class="toc-group"><h2>${escapeHtml(group.name)}</h2><ol>${group.chapters.map((chapter) => `<li><a href="${chapter.href}">${escapeHtml(chapter.title)}</a></li>`).join('')}</ol></section>`).join('\n');
const homeContent = `<section class="book-intro"><p class="eyebrow">上部 · 文明的过去</p><h1>地球文明的过去</h1><p>从人类成为能够累积文化的动物，到信息创造新的智能，本书追踪地球文明能力如何在不同生态、制度与网络中形成。</p><p class="book-stats">${chapters.length}篇 · 九编 · 一部尾声</p></section><div class="toc">${toc}</div>`;
write(path.join(outputRoot, 'index.html'), layout({ title: '目录', content: homeContent, home: true }));
write(path.join(outputRoot, 'search-index.json'), JSON.stringify(chapterLinks.map((chapter) => ({ title: chapter.title, book: chapter.book, href: chapter.href, text: chapter.sections.map((section) => section.html.replace(/<[^>]+>/g, ' ')).join(' ') })), null, 2));
console.log(`Generated ${chapters.length} chapters in ${path.relative(projectRoot, outputRoot)}`);
