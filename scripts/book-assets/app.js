const themeButton = document.querySelector('#themeToggle');
const savedTheme = localStorage.getItem('book-theme');
if (savedTheme === 'dark') document.body.classList.add('dark');
if (themeButton) themeButton.textContent = document.body.classList.contains('dark') ? '浅色' : '深色';
themeButton?.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const dark = document.body.classList.contains('dark');
  localStorage.setItem('book-theme', dark ? 'dark' : 'light');
  themeButton.textContent = dark ? '浅色' : '深色';
});

const menuToggle = document.querySelector('#edgeMenuToggle');
const sidebarClose = document.querySelector('#sidebarClose');
const sidebarBackdrop = document.querySelector('#sidebarBackdrop');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuToggle?.setAttribute('aria-expanded', String(open));
}
menuToggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
sidebarClose?.addEventListener('click', () => setMenu(false));
sidebarBackdrop?.addEventListener('click', () => setMenu(false));
document.querySelectorAll('#bookSidebar a').forEach((link) => link.addEventListener('click', () => setMenu(false)));

let previousScrollY = window.scrollY;
window.addEventListener('scroll', () => {
  const currentScrollY = window.scrollY;
  const header = document.querySelector('.site-header');
  if (currentScrollY > 72 && currentScrollY > previousScrollY + 3) header?.classList.add('header-hidden');
  else if (currentScrollY < previousScrollY - 3 || currentScrollY < 24) header?.classList.remove('header-hidden');
  previousScrollY = currentScrollY;
}, { passive: true });

const searchInput = document.querySelector('#searchInput');
const isHome = location.pathname.endsWith('/index.html') || location.pathname.endsWith('/');
const searchFromQuery = new URLSearchParams(location.search).get('q');
if (searchInput && searchFromQuery) searchInput.value = searchFromQuery;

async function renderSearch(value) {
  const query = value.trim().toLowerCase();
  document.querySelector('#searchResults')?.remove();
  if (!query || !isHome) return;
  const data = await fetch('search-index.json').then((response) => response.json());
  const results = data.filter((item) => `${item.title} ${item.book} ${item.text}`.toLowerCase().includes(query)).slice(0, 20);
  const panel = document.createElement('div');
  panel.id = 'searchResults'; panel.className = 'toc-group';
  panel.innerHTML = `<h2>搜索结果</h2>${results.length ? `<ol>${results.map((item) => `<li><a href="${item.href}">${item.title}</a><small> ${item.book}</small></li>`).join('')}</ol>` : '<p>没有找到匹配章节。</p>'}`;
  document.querySelector('.toc')?.prepend(panel);
}

searchInput?.addEventListener('input', () => {
  if (!isHome) return;
  const url = new URL(location.href);
  const value = searchInput.value.trim();
  value ? url.searchParams.set('q', value) : url.searchParams.delete('q');
  history.replaceState(null, '', url);
  renderSearch(value);
});
searchInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !isHome) location.href = `../index.html?q=${encodeURIComponent(searchInput.value.trim())}`;
});
if (isHome && searchFromQuery) renderSearch(searchFromQuery);
