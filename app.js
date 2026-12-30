const STORAGE_KEY = 'glacian_book_digital_v1';
const ADMIN_EMAIL = 'glacianmarket@gmail.com';

function hashSecret(input) {
  let h = 2166136261;
  const text = String(input || '');
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const ADMIN_HASH = hashSecret('GunungGlobal12#');

function createInitialState() {
  return {
    authView: 'register',
    activeTab: 'store',
    adminTab: 'books',
    darkMode: true,
    session: null, // { name, email, role: 'customer' | 'admin' | 'guest' }
    users: [],
    books: [],
    reviews: [],
    selectedBookId: null,
    supabase: { url: '', anonKey: '' }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return { ...createInitialState(), ...parsed };
  } catch {
    return createInitialState();
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('Storage quota reached.');
  }
}

function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function isAdminSession() {
  return Boolean(state.session && state.session.role === 'admin');
}

function isBookPublished(book) {
  return Boolean(book && book.published !== false);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function safeCall(fnName, ...args) {
  const fn = window[fnName];
  if (typeof fn === 'function') {
    return fn(...args);
  }
  showToast('Action unavailable.');
  return undefined;
}

function applyTheme() {
  document.body.classList.toggle('theme-admin', isAdminSession());
  document.body.classList.toggle('theme-customer', !isAdminSession());
  document.body.classList.toggle('mode-light', !state.darkMode);
  document.body.classList.toggle('mode-dark', state.darkMode);
}

function renderTopbar() {
  const target = document.getElementById('topbarActions');
  if (!target) return;

  if (!state.session) {
    target.innerHTML = `
      <button class="btn" type="button" onclick="safeCall('toggleTheme')">${state.darkMode ? 'Light' : 'Dark'}</button>
    `;
    return;
  }

  target.innerHTML = `
    <span class="badge">${escapeHtml(state.session.name)} (${escapeHtml(state.session.role)})</span>
    ${isAdminSession() ? `<button class="btn" type="button" onclick="safeCall('setViewTab', 'admin')">Admin</button>` : ''}
    <button class="btn" type="button" onclick="safeCall('toggleTheme')">${state.darkMode ? 'Light' : 'Dark'}</button>
    <button class="btn btn-danger" type="button" onclick="safeCall('signOutAccount')">Sign Out</button>
  `;
}

function renderAuthGate() {
  const isRegister = state.authView === 'register';
  return `
    <section class="card auth-gate">
      <span class="badge">Account Entry</span>
      <h1 style="margin:10px 0 6px;">${isRegister ? 'Create Account' : 'Sign In'}</h1>
      <p class="muted">
        ${isRegister
          ? 'Register a customer account to enter the store.'
          : 'Sign in with your customer or authorized admin account.'}
      </p>

      <div class="tabs">
        <button class="btn ${isRegister ? 'btn-primary' : ''}" type="button" onclick="safeCall('setAuthView', 'register')">Register</button>
        <button class="btn ${!isRegister ? 'btn-primary' : ''}" type="button" onclick="safeCall('setAuthView', 'login')">Sign In</button>
      </div>

      <form onsubmit="event.preventDefault(); safeCall('${isRegister ? 'handleRegister' : 'handleSignIn'}');">
        ${isRegister ? `
          <div class="field">
            <label for="regName">Full Name</label>
            <input id="regName" class="input" type="text" required placeholder="Your name" />
          </div>
        ` : ''}
        <div class="field">
          <label for="authEmail">Email</label>
          <input id="authEmail" class="input" type="email" required placeholder="name@example.com" />
        </div>
        <div class="field">
          <label for="authPassword">Password</label>
          <div class="password-wrap">
            <input id="authPassword" class="input" type="password" required placeholder="Enter password" />
            <button class="eye-btn" type="button" onclick="togglePasswordVisibility('authPassword', this)">Show</button>
          </div>
        </div>
        <button class="btn btn-primary btn-block" type="submit">
          ${isRegister ? 'Create Account' : 'Sign In'}
        </button>
      </form>

      <hr style="border:0;border-top:1px solid var(--border);margin:16px 0;" />
      <button class="btn btn-block" type="button" onclick="safeCall('continueGuest')">Continue as Guest</button>
    </section>
  `;
}

function renderStore() {
  const visibleBooks = state.books.filter(isBookPublished);
  return `
    <section class="card">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h2 style="margin:0;">Featured Books</h2>
          <p class="muted" style="margin:4px 0 0;">${visibleBooks.length} published book(s)</p>
        </div>
        <div class="row">
          <button class="btn ${state.activeTab === 'store' ? 'btn-primary' : ''}" type="button" onclick="safeCall('setViewTab', 'store')">Store</button>
          ${isAdminSession() ? `
            <button class="btn ${state.activeTab === 'admin' ? 'btn-primary' : ''}" type="button" onclick="safeCall('setViewTab', 'admin')">Admin Panel</button>
          ` : ''}
        </div>
      </div>
    </section>

    ${visibleBooks.length === 0 ? `
      <section class="card">
        <p class="muted" style="margin:0;">No published books available yet.</p>
      </section>
    ` : `
      <section class="grid">
        ${visibleBooks.map((book) => {
          const count = state.reviews.filter((r) => r.bookId === book.id).length;
          return `
            <article class="card">
              <div class="badge">${escapeHtml(book.category || 'General')}</div>
              <h3 style="margin:10px 0 4px;">${escapeHtml(book.title)}</h3>
              <p class="muted" style="margin:0 0 10px;">${escapeHtml(book.author || 'Glacian Press')}</p>
              <p style="margin:0 0 14px;font-weight:700;">RM ${Number(book.price || 0).toFixed(2)}</p>
              <div class="row">
                <button class="btn btn-primary" type="button" onclick="safeCall('openBookDetail', '${book.id}')">Details & Reviews (${count})</button>
              </div>
            </article>
          `;
        }).join('')}
      </section>
    `}
  `;
}

function renderAdmin() {
  if (!isAdminSession()) {
    return renderStore();
  }

  return `
    <section class="card">
      <div class="row" style="justify-content:space-between;">
        <h2 style="margin:0;">Admin Console</h2>
        <div class="row">
          <button class="btn ${state.adminTab === 'books' ? 'btn-primary' : ''}" type="button" onclick="safeCall('setAdminTab', 'books')">Manage Books</button>
          <button class="btn ${state.adminTab === 'add' ? 'btn-primary' : ''}" type="button" onclick="safeCall('setAdminTab', 'add')">Add Book</button>
          <button class="btn ${state.adminTab === 'db' ? 'btn-primary' : ''}" type="button" onclick="safeCall('setAdminTab', 'db')">Supabase Config</button>
          <button class="btn" type="button" onclick="safeCall('setViewTab', 'store')">Back to Store</button>
        </div>
      </div>
    </section>

    ${state.adminTab === 'books' ? `
      <section class="card">
        <h3 style="margin-top:0;">Catalog (${state.books.length})</h3>
        ${state.books.length === 0 ? `<p class="muted">No books added yet.</p>` : state.books.map((book) => {
          const published = isBookPublished(book);
          return `
            <div class="review-item row" style="justify-content:space-between;">
              <div>
                <strong>${escapeHtml(book.title)}</strong>
                <span class="badge">${published ? 'Published' : 'Hidden'}</span>
                <div class="muted">RM ${Number(book.price || 0).toFixed(2)}</div>
              </div>
              <div class="row">
                <button class="btn" type="button" onclick="safeCall('toggleBookPublish', '${book.id}')">
                  ${published ? 'Hide' : 'Publish'}
                </button>
                <button class="btn btn-danger" type="button" onclick="safeCall('deleteBook', '${book.id}')">Delete</button>
              </div>
            </div>
          `;
        }).join('')}
      </section>
    ` : ''}

    ${state.adminTab === 'add' ? `
      <section class="card">
        <h3 style="margin-top:0;">Add New Book</h3>
        <form onsubmit="event.preventDefault(); safeCall('handleAddBook');">
          <div class="field">
            <label for="bookTitle">Title</label>
            <input id="bookTitle" class="input" type="text" required />
          </div>
          <div class="field">
            <label for="bookAuthor">Author</label>
            <input id="bookAuthor" class="input" type="text" required />
          </div>
          <div class="field">
            <label for="bookPrice">Price (MYR)</label>
            <input id="bookPrice" class="input" type="number" step="0.01" min="0" value="0" required />
          </div>
          <div class="field">
            <label for="bookDesc">Summary</label>
            <textarea id="bookDesc" class="textarea" rows="3"></textarea>
          </div>
          <button class="btn btn-primary" type="submit">Save Book</button>
        </form>
      </section>
    ` : ''}

    ${state.adminTab === 'db' ? `
      <section class="card">
        <h3 style="margin-top:0;">Supabase Storage Integration</h3>
        <div class="field">
          <label for="sbUrl">Supabase Project URL</label>
          <input id="sbUrl" class="input" type="url" value="${escapeHtml(state.supabase.url)}" placeholder="https://xxxx.supabase.co" />
        </div>
        <div class="field">
          <label for="sbKey">Supabase Anon Key</label>
          <input id="sbKey" class="input" type="text" value="${escapeHtml(state.supabase.anonKey)}" placeholder="public anon key" />
        </div>
        <button class="btn btn-primary" type="button" onclick="safeCall('saveSupabaseConfig')">Save Config</button>
      </section>
    ` : ''}
  `;
}

function render() {
  applyTheme();
  renderTopbar();

  const root = document.getElementById('appRoot');
  if (!root) return;

  if (!state.session) {
    root.innerHTML = renderAuthGate();
    return;
  }

  root.innerHTML = (state.activeTab === 'admin' && isAdminSession())
    ? renderAdmin()
    : renderStore();
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  if (btn) btn.textContent = isHidden ? 'Hide' : 'Show';
}

window.toggleTheme = () => {
  state.darkMode = !state.darkMode;
  saveState();
  render();
};

window.setAuthView = (view) => {
  state.authView = view === 'login' ? 'login' : 'register';
  render();
};

window.setViewTab = (tab) => {
  if (tab === 'admin' && !isAdminSession()) {
    showToast('Admin access required.');
    return;
  }
  state.activeTab = tab;
  render();
};

window.setAdminTab = (tab) => {
  if (!isAdminSession()) return;
  state.adminTab = tab;
  render();
};

window.handleRegister = () => {
  const name = document.getElementById('regName')?.value.trim() || '';
  const email = document.getElementById('authEmail')?.value.trim().toLowerCase() || '';
  const password = document.getElementById('authPassword')?.value || '';

  if (!name || !email || password.length < 6) {
    showToast('Complete all fields (min 6 chars).');
    return;
  }

  const hash = hashSecret(password);
  const existing = state.users.find((u) => u.email === email);
  if (existing) {
    showToast('Email already registered.');
    return;
  }

  const isAdminEmail = email === ADMIN_EMAIL && hash === ADMIN_HASH;
  const role = isAdminEmail ? 'admin' : 'customer';

  state.users.push({ name, email, hash, role });
  state.session = { name, email, role };
  state.activeTab = role === 'admin' ? 'admin' : 'store';
  saveState();
  render();
  showToast('Account created.');
};

window.handleSignIn = () => {
  const email = document.getElementById('authEmail')?.value.trim().toLowerCase() || '';
  const password = document.getElementById('authPassword')?.value || '';
  const hash = hashSecret(password);

  if (email === ADMIN_EMAIL && hash === ADMIN_HASH) {
    state.session = { name: 'Glacian Admin', email: ADMIN_EMAIL, role: 'admin' };
    state.activeTab = 'admin';
    saveState();
    render();
    showToast('Signed in as Admin.');
    return;
  }

  const user = state.users.find((u) => u.email === email && u.hash === hash);
  if (!user) {
    showToast('Invalid email or password.');
    return;
  }

  state.session = { name: user.name, email: user.email, role: user.role || 'customer' };
  state.activeTab = 'store';
  saveState();
  render();
  showToast('Signed in.');
};

window.continueGuest = () => {
  state.session = { name: 'Guest', email: '', role: 'guest' };
  state.activeTab = 'store';
  render();
};

window.signOutAccount = () => {
  state.session = null;
  state.activeTab = 'store';
  state.selectedBookId = null;
  closeModal();
  saveState();
  render();
};

window.handleAddBook = () => {
  if (!isAdminSession()) return;
  const title = document.getElementById('bookTitle')?.value.trim() || '';
  const author = document.getElementById('bookAuthor')?.value.trim() || '';
  const price = Number(document.getElementById('bookPrice')?.value || 0);
  const summary = document.getElementById('bookDesc')?.value.trim() || '';

  if (!title || !author) return;

  state.books.unshift({
    id: `book_${Date.now()}`,
    title,
    author,
    price: Number.isFinite(price) ? price : 0,
    summary,
    published: true
  });
  state.adminTab = 'books';
  saveState();
  render();
  showToast('Book saved.');
};

window.toggleBookPublish = (bookId) => {
  if (!isAdminSession()) return;
  const book = state.books.find((b) => b.id === bookId);
  if (!book) return;
  book.published = !isBookPublished(book);
  saveState();
  render();
  showToast(book.published ? 'Book published.' : 'Book hidden.');
};

window.deleteBook = (bookId) => {
  if (!isAdminSession()) return;
  state.books = state.books.filter((b) => b.id !== bookId);
  state.reviews = state.reviews.filter((r) => r.bookId !== bookId);
  saveState();
  render();
  showToast('Book deleted.');
};

window.saveSupabaseConfig = () => {
  if (!isAdminSession()) return;
  state.supabase.url = document.getElementById('sbUrl')?.value.trim() || '';
  state.supabase.anonKey = document.getElementById('sbKey')?.value.trim() || '';
  saveState();
  showToast('Supabase config saved.');
};

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  if (backdrop) backdrop.classList.add('hidden');
}

window.openBookDetail = (bookId) => {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) return;
  state.selectedBookId = bookId;

  const bookReviews = state.reviews.filter((r) => r.bookId === bookId);
  const reviewerName = state.session?.name || 'Guest';

  const card = document.getElementById('modalCard');
  const backdrop = document.getElementById('modalBackdrop');
  if (!card || !backdrop) return;

  card.innerHTML = `
    <div class="row" style="justify-content:space-between;">
      <h3 style="margin:0;">${escapeHtml(book.title)}</h3>
      <button class="btn" type="button" id="closeModalBtn">Close</button>
    </div>
    <p class="muted">${escapeHtml(book.author)} · RM ${Number(book.price || 0).toFixed(2)}</p>
    <p>${escapeHtml(book.summary || 'No summary.')}</p>

    <hr style="border:0;border-top:1px solid var(--border);margin:16px 0;" />
    <h4 style="margin:0 0 10px;">Ratings & Reviews (${bookReviews.length})</h4>

    <form onsubmit="event.preventDefault(); safeCall('submitReview', '${book.id}');">
      <div class="field">
        <label>Reviewer Name</label>
        <input class="input" type="text" value="${escapeHtml(reviewerName)}" readonly />
      </div>
      <div class="field">
        <label for="revRating">Rating</label>
        <select id="revRating" class="select">
          <option value="5">5 / 5</option>
          <option value="4">4 / 5</option>
          <option value="3">3 / 5</option>
          <option value="2">2 / 5</option>
          <option value="1">1 / 5</option>
        </select>
      </div>
      <div class="field">
        <label for="revText">Review</label>
        <textarea id="revText" class="textarea" rows="3" required placeholder="Write a short review..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" type="submit">Post Review</button>
    </form>

    ${bookReviews.map((rev) => {
      const canDelete = isAdminSession() || (state.session && state.session.email && rev.email === state.session.email);
      return `
        <div class="review-item">
          <div class="row" style="justify-content:space-between;">
            <strong>${escapeHtml(rev.author)} · ${Number(rev.rating)}/5</strong>
            ${canDelete ? `<button class="btn btn-danger" type="button" onclick="safeCall('deleteReview', '${rev.id}')">Delete</button>` : ''}
          </div>
          <p style="margin:6px 0 0;">${escapeHtml(rev.comment)}</p>
        </div>
      `;
    }).join('')}
  `;

  backdrop.classList.remove('hidden');
  document.getElementById('closeModalBtn')?.addEventListener('click', closeModal);
};

window.submitReview = (bookId) => {
  if (!state.session) return;
  const rating = Number(document.getElementById('revRating')?.value || 5);
  const comment = document.getElementById('revText')?.value.trim() || '';
  if (!comment) return;

  state.reviews.unshift({
    id: `rev_${Date.now()}`,
    bookId,
    author: state.session.name || 'Guest',
    email: state.session.email || '',
    rating,
    comment
  });
  saveState();
  window.openBookDetail(bookId);
  render();
  showToast('Review posted.');
};

window.deleteReview = (reviewId) => {
  const rev = state.reviews.find((r) => r.id === reviewId);
  if (!rev) return;
  const canDelete = isAdminSession() || (state.session && state.session.email && rev.email === state.session.email);
  if (!canDelete) {
    showToast('Cannot delete this review.');
    return;
  }

  state.reviews = state.reviews.filter((r) => r.id !== reviewId);
  saveState();
  if (state.selectedBookId) window.openBookDetail(state.selectedBookId);
  render();
  showToast('Review deleted.');
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  render();
});
