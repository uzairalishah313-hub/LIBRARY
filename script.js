'use strict';

/* =========================================================
   ATHENAEUM — Personal Book Library
   Vanilla JS. All state lives in localStorage.
   ========================================================= */

const STORAGE_KEYS = { books: 'athenaeum_books', history: 'athenaeum_history', theme: 'athenaeum_theme' };

const CATEGORY_COLORS = {
  Fiction:    '#5B729E',
  Science:    '#4E8C82',
  Technology: '#6E5A8A',
  History:    '#9C763F',
  Biography:  '#B8925A',
  Fantasy:    '#7C8F6E',
  Business:   '#A63D40',
  Other:      '#8B8878'
};

function categoryColor(cat){ return CATEGORY_COLORS[cat] || CATEGORY_COLORS.Other; }

/* ---------- demo data ---------- */
function demoBooks(){
  const now = Date.now();
  const day = 86400000;
  return [
    { id:'b1', title:'The Great Gatsby', author:'F. Scott Fitzgerald', isbn:'9780743273565', category:'Fiction', year:1925, cover:'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg', status:'available', addedAt: now - 40*day },
    { id:'b2', title:'Atomic Habits', author:'James Clear', isbn:'9780735211292', category:'Business', year:2018, cover:'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg', status:'borrowed', addedAt: now - 35*day },
    { id:'b3', title:"Harry Potter and the Sorcerer's Stone", author:'J.K. Rowling', isbn:'9780590353427', category:'Fantasy', year:1997, cover:'https://covers.openlibrary.org/b/isbn/9780590353427-L.jpg', status:'borrowed', addedAt: now - 30*day },
    { id:'b4', title:'The Hobbit', author:'J.R.R. Tolkien', isbn:'9780547928227', category:'Fantasy', year:1937, cover:'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg', status:'available', addedAt: now - 26*day },
    { id:'b5', title:'Rich Dad Poor Dad', author:'Robert Kiyosaki', isbn:'9781612680194', category:'Business', year:1997, cover:'https://covers.openlibrary.org/b/isbn/9781612680194-L.jpg', status:'available', addedAt: now - 21*day },
    { id:'b6', title:'Steve Jobs', author:'Walter Isaacson', isbn:'9781451648539', category:'Biography', year:2011, cover:'https://covers.openlibrary.org/b/isbn/9781451648539-L.jpg', status:'borrowed', addedAt: now - 17*day },
    { id:'b7', title:'A Brief History of Time', author:'Stephen Hawking', isbn:'9780553380163', category:'Science', year:1988, cover:'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg', status:'available', addedAt: now - 12*day },
    { id:'b8', title:'Clean Code', author:'Robert C. Martin', isbn:'9780132350884', category:'Technology', year:2008, cover:'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg', status:'available', addedAt: now - 8*day },
    { id:'b9', title:'The Alchemist', author:'Paulo Coelho', isbn:'9780062315007', category:'Fiction', year:1988, cover:'https://covers.openlibrary.org/b/isbn/9780062315007-L.jpg', status:'available', addedAt: now - 4*day },
    { id:'b10', title:'1984', author:'George Orwell', isbn:'9780451524935', category:'Fiction', year:1949, cover:'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg', status:'available', addedAt: now - 1*day }
  ];
}

function demoHistory(books){
  const now = Date.now();
  const day = 86400000;
  const h = [];
  const borrowedNow = books.filter(b => b.status === 'borrowed');
  borrowedNow.forEach((b, i) => {
    h.push({ id:'h-init-' + b.id, bookId:b.id, bookTitle:b.title, action:'borrowed', date: now - (i+2)*day, status:'borrowed' });
  });
  h.push({ id:'h-seed-1', bookId:'b5', bookTitle:'Rich Dad Poor Dad', action:'borrowed', date: now - 9*day, status:'returned' });
  h.push({ id:'h-seed-2', bookId:'b5', bookTitle:'Rich Dad Poor Dad', action:'returned', date: now - 6*day, status:'returned' });
  return h.sort((a,b) => b.date - a.date);
}

/* ---------- state ---------- */
let state = {
  books: [],
  history: [],
  theme: 'light',
  currentView: 'dashboard',
  search: '',
  filters: { category: 'all', status: 'all', sort: 'newest' }
};

/* ---------- persistence ---------- */
function loadState(){
  try{
    const rawBooks = localStorage.getItem(STORAGE_KEYS.books);
    const rawHistory = localStorage.getItem(STORAGE_KEYS.history);
    const rawTheme = localStorage.getItem(STORAGE_KEYS.theme);

    if(rawBooks){
      state.books = JSON.parse(rawBooks);
    } else {
      state.books = demoBooks();
      saveBooks();
    }

    if(rawHistory){
      state.history = JSON.parse(rawHistory);
    } else {
      state.history = demoHistory(state.books);
      saveHistory();
    }

    state.theme = rawTheme === 'dark' ? 'dark' : 'light';
  } catch(err){
    console.error('Failed to load library data, restoring demo set.', err);
    state.books = demoBooks();
    state.history = demoHistory(state.books);
    saveBooks(); saveHistory();
  }
}
function saveBooks(){ try{ localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(state.books)); }catch(e){ console.error(e); } }
function saveHistory(){ try{ localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history)); }catch(e){ console.error(e); } }
function saveTheme(){ try{ localStorage.setItem(STORAGE_KEYS.theme, state.theme); }catch(e){ console.error(e); } }

/* ---------- helpers ---------- */
function $(sel, ctx){ return (ctx||document).querySelector(sel); }
function $all(sel, ctx){ return Array.from((ctx||document).querySelectorAll(sel)); }
function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function formatDate(ts){
  return new Date(ts).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
}
function uid(prefix){ return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* ---------- toasts ---------- */
function showToast(message, type){
  const stack = $('#toastStack');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  toast.innerHTML = `<span class="toast-ico" aria-hidden="true">${type === 'error' ? '&#9888;' : '&#10003;'}</span><span>${escapeHtml(message)}</span>`;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3050);
}

/* ---------- derived data ---------- */
function getStats(){
  const total = state.books.length;
  const available = state.books.filter(b => b.status === 'available').length;
  const borrowed = total - available;
  const categories = new Set(state.books.map(b => b.category)).size;
  return { total, available, borrowed, categories };
}
function getCategoryCounts(){
  const counts = {};
  state.books.forEach(b => { counts[b.category] = (counts[b.category]||0) + 1; });
  return Object.entries(counts).sort((a,b) => b[1]-a[1]);
}
function filteredBooks(){
  const q = state.search.trim().toLowerCase();
  let list = state.books.filter(b => {
    const matchesQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q);
    const matchesCat = state.filters.category === 'all' || b.category === state.filters.category;
    const matchesStatus = state.filters.status === 'all' || b.status === state.filters.status;
    return matchesQ && matchesCat && matchesStatus;
  });
  switch(state.filters.sort){
    case 'oldest': list = list.slice().sort((a,b) => a.addedAt - b.addedAt); break;
    case 'az': list = list.slice().sort((a,b) => a.title.localeCompare(b.title)); break;
    case 'za': list = list.slice().sort((a,b) => b.title.localeCompare(a.title)); break;
    default: list = list.slice().sort((a,b) => b.addedAt - a.addedAt);
  }
  return list;
}

/* ---------- rendering: stat cards ---------- */
function renderStats(){
  const s = getStats();
  const cards = [
    { label:'Total books', value:s.total, icon:'&#128218;', accent:'var(--brass-500)', bg:'var(--brass-300)', fg:'var(--brass-700)', trend: s.total > 0 ? `+${state.history.filter(h=>h.action==='borrowed').length} activity` : 'No books yet', trendType: s.total>0?'up':'flat' },
    { label:'Available', value:s.available, icon:'&#128214;', accent:'var(--forest-500)', bg:'var(--forest-bg)', fg:'var(--forest-600)', trend: `${s.total? Math.round(s.available/s.total*100):0}% of library`, trendType:'up' },
    { label:'Borrowed', value:s.borrowed, icon:'&#129309;', accent:'var(--brick-500)', bg:'var(--brick-bg)', fg:'var(--brick-600)', trend: s.borrowed>0? 'Currently out' : 'All returned', trendType: s.borrowed>0?'flat':'up' },
    { label:'Categories', value:s.categories, icon:'&#127991;', accent:'var(--amber-500)', bg:'var(--amber-bg)', fg:'var(--amber-500)', trend:'Across your shelf', trendType:'flat' }
  ];
  $('#statsGrid').innerHTML = cards.map(c => `
    <div class="stat-card" style="--stat-accent:${c.accent}; --stat-bg:${c.bg}; --stat-fg:${c.fg};">
      <div class="stat-top">
        <span class="stat-ico">${c.icon}</span>
        <span class="stat-trend ${c.trendType}">${c.trend}</span>
      </div>
      <div class="stat-num">${c.value}</div>
      <div class="stat-label">${c.label}</div>
    </div>
  `).join('');

  $('#settingsStats').textContent = `${s.total} books · ${s.available} available · ${s.borrowed} borrowed · ${s.categories} categories.`;
}

/* ---------- rendering: category chart ---------- */
function renderCategoryChart(){
  const counts = getCategoryCounts();
  const max = counts.length ? counts[0][1] : 1;
  const el = $('#categoryChart');
  if(!counts.length){
    el.innerHTML = `<p class="empty-sub">Add a book to see category distribution.</p>`;
    return;
  }
  el.innerHTML = counts.map(([cat,count]) => `
    <div class="bar-row">
      <span class="bar-row-label">${escapeHtml(cat)}</span>
      <span class="bar-track"><span class="bar-fill" data-width="${(count/max*100).toFixed(0)}" style="background:linear-gradient(90deg, ${categoryColor(cat)}, ${categoryColor(cat)}aa)"></span></span>
      <span class="bar-row-count">${count}</span>
    </div>
  `).join('');
  requestAnimationFrame(() => {
    $all('.bar-fill', el).forEach(f => { f.style.width = f.dataset.width + '%'; });
  });
}

/* ---------- rendering: activity list ---------- */
function renderActivity(){
  const totalBorrowed = state.history.filter(h => h.action === 'borrowed').length;
  const totalReturned = state.history.filter(h => h.action === 'returned').length;
  const counts = getCategoryCounts();
  const popular = counts.length ? counts[0][0] : '—';
  const recent = state.books.slice().sort((a,b) => b.addedAt - a.addedAt)[0];

  const items = [
    { label:'Total borrowed', val: totalBorrowed },
    { label:'Total returned', val: totalReturned },
    { label:'Most popular category', val: popular },
    { label:'Recently added', val: recent ? recent.title : '—' }
  ];
  $('#activityList').innerHTML = items.map(i => `<li><span class="a-label">${escapeHtml(i.label)}</span><span class="a-val">${escapeHtml(String(i.val))}</span></li>`).join('');
}

/* ---------- book card ---------- */
function bookCardHtml(book){
  const color = categoryColor(book.category);
  const isBorrowed = book.status === 'borrowed';
  const initials = book.title.split(' ').filter(Boolean).slice(0,2).map(w => w[0]).join('').toUpperCase();
  const fallbackHtml = `<div class="cover-fallback" style="background:linear-gradient(155deg, ${color}, ${color}cc);"><span class="cf-icon" aria-hidden="true">&#128214;</span><span class="cf-title">${escapeHtml(book.title)}</span></div>`;

  const coverInner = book.cover
    ? `<img class="cover-img" src="${escapeHtml(book.cover)}" alt="Cover of ${escapeHtml(book.title)}" loading="lazy" onerror="this.outerHTML = window.__coverFallback('${book.id}')">`
    : fallbackHtml;

  return `
  <article class="book-card" data-id="${book.id}">
    <span class="spine" style="background:${color}"></span>
    <div class="cover-wrap">
      ${coverInner}
      <span class="status-chip ${book.status}"><span class="status-dot"></span>${isBorrowed ? 'Borrowed' : 'Available'}</span>
    </div>
    <div class="card-body">
      <h3 class="card-title">${escapeHtml(book.title)}</h3>
      <p class="card-author">${escapeHtml(book.author)}</p>
      <div class="card-meta">
        <span class="cat-badge">${escapeHtml(book.category)}</span>
        <span class="card-year">${book.year}</span>
      </div>
      <span class="card-isbn">ISBN ${escapeHtml(book.isbn)}</span>
      <div class="card-actions">
        ${isBorrowed
          ? `<button class="btn btn-ghost btn-return" data-id="${book.id}" type="button">Return book</button>`
          : `<button class="btn btn-primary btn-borrow" data-id="${book.id}" type="button">Borrow</button>`
        }
        <button class="btn icon-only-btn btn-delete" data-id="${book.id}" type="button" aria-label="Delete ${escapeHtml(book.title)}" title="Delete book">&#128465;</button>
      </div>
    </div>
  </article>`;
}
window.__coverFallback = function(bookId){
  const book = state.books.find(b => b.id === bookId);
  if(!book) return '';
  const color = categoryColor(book.category);
  return `<div class="cover-fallback" style="background:linear-gradient(155deg, ${color}, ${color}cc);"><span class="cf-icon" aria-hidden="true">&#128214;</span><span class="cf-title">${escapeHtml(book.title)}</span></div>`;
};

/* ---------- rendering: my books view ---------- */
function renderBooksGrid(){
  const list = filteredBooks();
  const grid = $('#booksGrid');
  const empty = $('#booksEmpty');
  $('#resultCount').textContent = `${list.length} book${list.length === 1 ? '' : 's'} found`;
  if(!list.length){
    grid.innerHTML = '';
    empty.hidden = false;
  } else {
    empty.hidden = true;
    grid.innerHTML = list.map(bookCardHtml).join('');
  }
}

/* ---------- rendering: dashboard recent ---------- */
function renderRecent(){
  const recent = state.books.slice().sort((a,b) => b.addedAt - a.addedAt).slice(0,5);
  $('#recentGrid').innerHTML = recent.map(bookCardHtml).join('') || `<p class="empty-sub">No books yet — add your first one.</p>`;
}

/* ---------- rendering: categories view ---------- */
function renderCategories(){
  const counts = getCategoryCounts();
  const grid = $('#categoryGrid');
  if(!counts.length){
    grid.innerHTML = `<div class="empty-state"><p class="empty-title">No categories yet</p><p class="empty-sub">Add a book to populate your shelves.</p></div>`;
    return;
  }
  grid.innerHTML = counts.map(([cat,count]) => `
    <div class="category-card" data-cat="${escapeHtml(cat)}" style="--cat-color:${categoryColor(cat)}" role="button" tabindex="0">
      <h3>${escapeHtml(cat)}</h3>
      <div class="cc-count">${count}</div>
      <div class="cc-label">book${count===1?'':'s'} on this shelf</div>
    </div>
  `).join('');
}

/* ---------- rendering: borrowed view ---------- */
function renderBorrowed(){
  const list = state.books.filter(b => b.status === 'borrowed');
  const grid = $('#borrowedGrid');
  const empty = $('#borrowedEmpty');
  if(!list.length){
    grid.innerHTML = '';
    empty.hidden = false;
  } else {
    empty.hidden = true;
    grid.innerHTML = list.map(bookCardHtml).join('');
  }
}

/* ---------- rendering: history view ---------- */
function renderHistory(){
  const body = $('#historyBody');
  const empty = $('#historyEmpty');
  const rows = state.history.slice().sort((a,b) => b.date - a.date);
  if(!rows.length){
    body.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  body.innerHTML = rows.map(h => `
    <tr>
      <td>${escapeHtml(h.bookTitle)}</td>
      <td>${h.action === 'borrowed' ? 'Borrowed' : 'Returned'}</td>
      <td class="hist-date">${formatDate(h.date)}</td>
      <td><span class="hist-badge ${h.status}"><span class="status-dot"></span>${h.status === 'returned' ? 'Returned' : 'Borrowed'}</span></td>
    </tr>
  `).join('');
}

/* ---------- greeting ---------- */
function renderGreeting(){
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  $('#greeting').innerHTML = `${part}, Admin <span aria-hidden="true">&#128075;</span>`;
}

/* ---------- master render ---------- */
function renderAll(){
  renderGreeting();
  renderStats();
  renderCategoryChart();
  renderActivity();
  renderRecent();
  renderBooksGrid();
  renderCategories();
  renderBorrowed();
  renderHistory();
}

/* ---------- view switching ---------- */
function switchView(view){
  state.currentView = view;
  $all('.view').forEach(v => { v.hidden = v.dataset.viewPanel !== view; });
  $all('.nav-item').forEach(n => { n.classList.toggle('active', n.dataset.view === view); });
  closeSidebarMobile();
  $('#content').scrollTo && window.scrollTo({ top:0, behavior:'smooth' });
}

/* ---------- borrow / return / delete ---------- */
function borrowBook(id){
  const book = state.books.find(b => b.id === id);
  if(!book || book.status === 'borrowed') return;
  book.status = 'borrowed';
  saveBooks();
  state.history.unshift({ id: uid('h'), bookId: book.id, bookTitle: book.title, action:'borrowed', date: Date.now(), status:'borrowed' });
  saveHistory();
  showToast(`"${book.title}" borrowed successfully`);
  renderAll();
}
function returnBook(id){
  const book = state.books.find(b => b.id === id);
  if(!book || book.status === 'available') return;
  book.status = 'available';
  saveBooks();
  state.history.unshift({ id: uid('h'), bookId: book.id, bookTitle: book.title, action:'returned', date: Date.now(), status:'returned' });
  state.history.forEach(h => { if(h.bookId === book.id && h.status === 'borrowed') h.status = 'returned'; });
  saveHistory();
  showToast(`"${book.title}" returned successfully`);
  renderAll();
}
function deleteBook(id){
  const book = state.books.find(b => b.id === id);
  if(!book) return;
  if(!confirm(`Delete "${book.title}" from your library? This cannot be undone.`)) return;
  state.books = state.books.filter(b => b.id !== id);
  saveBooks();
  showToast(`"${book.title}" deleted successfully`);
  renderAll();
}

/* ---------- add book modal ---------- */
function openModal(){
  $('#modalBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#fTitle').focus();
}
function closeModal(){
  $('#modalBackdrop').hidden = true;
  document.body.style.overflow = '';
  $('#addBookForm').reset();
  $all('.field-err').forEach(e => e.textContent = '');
  $all('.form-row input, .form-row select').forEach(e => e.classList.remove('invalid'));
}
function validateAndAddBook(e){
  e.preventDefault();
  const fields = {
    title: $('#fTitle'), author: $('#fAuthor'), isbn: $('#fIsbn'),
    year: $('#fYear'), category: $('#fCategory'), cover: $('#fCover')
  };
  let valid = true;
  const setErr = (input, msg) => {
    input.classList.toggle('invalid', !!msg);
    const errEl = $(`.field-err[data-for="${input.id}"]`);
    if(errEl) errEl.textContent = msg || '';
    if(msg) valid = false;
  };

  setErr(fields.title, fields.title.value.trim() ? '' : 'Title is required.');
  setErr(fields.author, fields.author.value.trim() ? '' : 'Author is required.');
  setErr(fields.isbn, fields.isbn.value.trim() ? '' : 'ISBN is required.');
  const yearNum = parseInt(fields.year.value, 10);
  setErr(fields.year, (fields.year.value && yearNum > 0 && yearNum <= 2026) ? '' : 'Enter a valid year.');
  setErr(fields.category, fields.category.value ? '' : 'Choose a category.');

  if(!valid) return;

  const newBook = {
    id: uid('b'),
    title: fields.title.value.trim(),
    author: fields.author.value.trim(),
    isbn: fields.isbn.value.trim(),
    category: fields.category.value,
    year: yearNum,
    cover: fields.cover.value.trim(),
    status: 'available',
    addedAt: Date.now()
  };
  state.books.unshift(newBook);
  saveBooks();
  showToast('Book added successfully');
  closeModal();
  renderAll();
}

/* ---------- sidebar (mobile) ---------- */
function openSidebarMobile(){
  $('#sidebar').classList.add('open');
  $('#sidebarOverlay').classList.add('show');
}
function closeSidebarMobile(){
  $('#sidebar').classList.remove('open');
  $('#sidebarOverlay').classList.remove('show');
}

/* ---------- dark mode ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', state.theme);
  document.body.setAttribute('data-theme', state.theme);
  $('#darkIcon').innerHTML = state.theme === 'dark' ? '&#9788;' : '&#9789;';
  $('#darkSwitch').checked = state.theme === 'dark';
}
function toggleTheme(){
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveTheme();
  applyTheme();
}

/* ---------- reset ---------- */
function resetLibrary(){
  if(!confirm('Reset your library to the original demo books? This clears all added books and history.')) return;
  state.books = demoBooks();
  state.history = demoHistory(state.books);
  saveBooks(); saveHistory();
  showToast('Library reset to demo data');
  renderAll();
}

/* ---------- event wiring ---------- */
function wireEvents(){
  $all('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  $all('a[data-view]').forEach(a => {
    a.addEventListener('click', (e) => { e.preventDefault(); switchView(a.dataset.view); $('#userChip').classList.remove('open'); });
  });

  $('#menuBtn').addEventListener('click', openSidebarMobile);
  $('#sidebarClose').addEventListener('click', closeSidebarMobile);
  $('#sidebarOverlay').addEventListener('click', closeSidebarMobile);

  $('#darkToggle').addEventListener('click', toggleTheme);
  $('#darkSwitch').addEventListener('change', toggleTheme);

  const userChip = $('#userChip');
  userChip.addEventListener('click', (e) => {
    if(e.target.closest('.user-dropdown')) return;
    userChip.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if(!userChip.contains(e.target)) userChip.classList.remove('open');
  });
  $('#ddReset').addEventListener('click', (e) => { e.preventDefault(); userChip.classList.remove('open'); resetLibrary(); });
  $('#resetBtn').addEventListener('click', resetLibrary);

  // search (top + books view stay in sync)
  const syncSearch = (val) => {
    state.search = val;
    $('#globalSearch').value = val;
    $('#booksSearch').value = val;
    renderBooksGrid();
  };
  $('#globalSearch').addEventListener('input', (e) => syncSearch(e.target.value));
  $('#booksSearch').addEventListener('input', (e) => syncSearch(e.target.value));
  $('#globalSearch').addEventListener('focus', () => switchView('mybooks'));

  $('#categoryFilter').addEventListener('change', (e) => { state.filters.category = e.target.value; renderBooksGrid(); });
  $('#statusFilter').addEventListener('change', (e) => { state.filters.status = e.target.value; renderBooksGrid(); });
  $('#sortFilter').addEventListener('change', (e) => { state.filters.sort = e.target.value; renderBooksGrid(); });

  // modal
  $('#addBookBtnTop').addEventListener('click', openModal);
  $('#addBookBtnBooks').addEventListener('click', openModal);
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalCancel').addEventListener('click', closeModal);
  $('#modalBackdrop').addEventListener('click', (e) => { if(e.target.id === 'modalBackdrop') closeModal(); });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape' && !$('#modalBackdrop').hidden) closeModal(); });
  $('#addBookForm').addEventListener('submit', validateAndAddBook);

  // delegated card actions (grids re-render, so delegate from content)
  $('#content').addEventListener('click', (e) => {
    const borrowBtn = e.target.closest('.btn-borrow');
    const returnBtn = e.target.closest('.btn-return');
    const deleteBtn = e.target.closest('.btn-delete');
    const catCard = e.target.closest('.category-card');
    if(borrowBtn) return borrowBook(borrowBtn.dataset.id);
    if(returnBtn) return returnBook(returnBtn.dataset.id);
    if(deleteBtn) return deleteBook(deleteBtn.dataset.id);
    if(catCard){
      state.filters.category = catCard.dataset.cat;
      $('#categoryFilter').value = catCard.dataset.cat;
      switchView('mybooks');
      renderBooksGrid();
    }
  });
  $('#content').addEventListener('keydown', (e) => {
    if(e.key === 'Enter' || e.key === ' '){
      const catCard = e.target.closest('.category-card');
      if(catCard){
        e.preventDefault();
        state.filters.category = catCard.dataset.cat;
        $('#categoryFilter').value = catCard.dataset.cat;
        switchView('mybooks');
        renderBooksGrid();
      }
    }
  });
}

/* ---------- init ---------- */
function init(){
  loadState();
  applyTheme();
  wireEvents();
  renderAll();
  switchView('dashboard');
}
document.addEventListener('DOMContentLoaded', init);
