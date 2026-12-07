(function () {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const daysSince = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso + 'T00:00:00')) / 864e5));
  const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const label = (v) => String(v).replace(/_/g, ' ');
  const semLabel = (s) => s.replace('SEM', 'Sem ');
  const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  // wrap cell contents so two-line cells stay together in the mobile card layout
  const wrapCells = (root) => $$('td[data-label]', root).forEach((td) => { const d = document.createElement('div'); d.className = 'v'; while (td.firstChild) d.appendChild(td.firstChild); td.appendChild(d); });
  const nextId = (prefix, list, key, pad) => {
    const max = list.reduce((m, x) => Math.max(m, parseInt(String(x[key]).slice(prefix.length), 10) || 0), 0);
    return prefix + String(max + 1).padStart(pad, '0');
  };

  const SPINES = ['#2f4bd8', '#2e7d5b', '#a8730d', '#b3402f', '#0e7490', '#6b4f9e', '#3f6b3a', '#9a4d7a', '#47607e', '#a06a2c', '#7a3b3b'];
  const catColor = (c) => SPINES[Math.max(0, ENUMS.category.indexOf(c)) % SPINES.length];

  const ICON = {
    dash: '<path d="M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z"/>',
    students: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 010 6.8M18 14.4c2 .7 3.5 2.5 3.5 5.6"/>',
    books: '<path d="M5 4h4v16H5zM10 4h4v16h-4zM15.2 5.6l3.8-1 3 14.6-3.8 1z"/>',
    issue: '<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 20h14"/>',
    ret: '<path d="M12 15V3m0 0L8 7m4-4l4 4M5 20h14"/>',
    records: '<path d="M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const icon = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

  /* ---------- validation (mirrors the Java rules) ---------- */
  const V = {
    studentId: (v) => (/^K\d{5}$/.test(v) ? '' : "Use a capital K followed by 5 digits, like K10009."),
    studentName: (v) => (/^[A-Za-z ]+$/.test(v.trim()) ? '' : 'Use letters and spaces only.'),
    mobile: (v) => (/^\d{10}$/.test(v) ? '' : 'Enter a 10-digit mobile number.'),
    email: (v) => (/^[^\s@]+@gmail\.com$/i.test(v) ? '' : 'Enter an email ending in @gmail.com.'),
    address: (v) => (/^[A-Za-z0-9,() ]+$/.test(v.trim()) ? '' : 'Use letters, numbers, spaces, commas and brackets only.'),
    bookId: (v) => (/^B\d{3}$/.test(v) ? '' : 'Use a capital B followed by 3 digits, like B011.'),
    title: (v) => (/^[A-Za-z ]+$/.test(v.trim()) ? '' : 'Use letters and spaces only.'),
    author: (v) => (/^[A-Za-z, ]+$/.test(v.trim()) ? '' : 'Use letters, spaces and commas only.'),
    isbn: (v) => (/^\d{13}$/.test(v) ? '' : 'Enter the 13-digit ISBN with no dashes.'),
    publisher: (v) => (/^[A-Za-z ]+$/.test(v.trim()) ? '' : 'Use letters and spaces only.'),
    year: (v) => { const n = Number(v); return /^\d{4}$/.test(v) && n <= new Date().getFullYear() ? '' : 'Enter a 4-digit year, no later than this year.'; },
    price: (v) => (Number(v) > 0 ? '' : 'Price must be more than 0.'),
    total: (v) => (/^\d+$/.test(v) && Number(v) > 0 ? '' : 'Enter a whole number greater than 0.'),
    count: (v) => (/^\d+$/.test(v) ? '' : 'Enter a whole number, 0 or more.'),
    qty: (v) => (/^\d+$/.test(v) && Number(v) > 0 ? '' : 'Enter a whole number greater than 0.'),
    required: (v) => (v ? '' : 'Choose an option.')
  };

  /* ---------- form engine ---------- */
  function fieldHTML(f, vals) {
    const id = 'f_' + f.name;
    const v = vals[f.name] ?? '';
    let control;
    if (f.type === 'select') {
      control = `<select id="${id}" name="${f.name}" ${f.readonly ? 'disabled' : ''}>${f.options.map((o) => `<option value="${esc(o.v)}" ${String(o.v) === String(v) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`;
    } else {
      control = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" ${f.readonly ? 'readonly' : ''}
        ${f.inputmode ? `inputmode="${f.inputmode}"` : ''} ${f.maxlength ? `maxlength="${f.maxlength}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} ${f.step ? `step="${f.step}"` : ''}
        ${f.list ? `list="dl_${f.name}"` : ''} autocomplete="off" aria-describedby="${id}_m">`;
    }
    const dl = f.list ? `<datalist id="dl_${f.name}">${f.list.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('')}</datalist>` : '';
    return `<div class="field ${f.full ? 'full' : ''}" data-field="${f.name}">
      <label for="${id}">${esc(f.label)}</label>${control}${dl}
      <div id="${id}_m">${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>
      ${f.lookup ? `<div class="lookup" data-lookup="${f.name}" aria-live="polite"></div>` : ''}
    </div>`;
  }

  function bindForm(root, fields, onSubmit, opts = {}) {
    const form = $('form', root);
    const get = () => Object.fromEntries(fields.map((f) => [f.name, (form.elements[f.name].value || '').trim()]));
    const setErr = (f, msg) => {
      const wrap = $(`[data-field="${f.name}"]`, form);
      wrap.classList.toggle('invalid', !!msg);
      const m = $(`#f_${f.name}_m`, wrap);
      m.innerHTML = msg ? `<span class="err">${esc(msg)}</span>` : (f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '');
      form.elements[f.name].setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    const check = (f, vals) => (f.readonly || !f.validate ? '' : f.validate(vals[f.name], vals) || '');
    const updateLookups = () => {
      const vals = get();
      fields.filter((f) => f.lookup).forEach((f) => {
        const box = $(`[data-lookup="${f.name}"]`, form);
        const r = vals[f.name] ? f.lookup(vals[f.name], vals) : null;
        box.className = 'lookup' + (r ? (r.ok ? ' ok' : ' bad') : '');
        box.textContent = r ? r.text : '';
      });
    };
    form.addEventListener('input', updateLookups);
    form.addEventListener('focusout', (e) => {
      const f = fields.find((x) => x.name === e.target.name);
      if (f && e.target.value !== '') setErr(f, check(f, get()));
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const vals = get();
      let first = null;
      fields.forEach((f) => {
        const msg = check(f, vals);
        setErr(f, msg);
        if (msg && !first) first = f;
      });
      if (first) { form.elements[first.name].focus(); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true;
      try {
        await onSubmit(vals);
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
    updateLookups();
    if (opts.focus !== false) { const first = form.querySelector('input:not([readonly]), select:not([disabled])'); if (first && opts.modal) first.focus(); }
  }

  /* ---------- modal & toast ---------- */
  let lastFocus = null;
  function openModal(title, bodyHTML) {
    lastFocus = document.activeElement;
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    return $('#modalBody');
  }
  function closeModal() {
    $('#modal').hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else closeNav(); }
  });
  function toast(msg, isError) {
    const t = document.createElement('div');
    t.className = 'toast' + (isError ? ' error' : '');
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), isError ? 6000 : 3500);
  }

  function formModal({ title, fields, values, submitLabel, onSubmit }) {
    const body = openModal(title, `<form novalidate><div class="form-grid">${fields.map((f) => fieldHTML(f, values)).join('')}</div>
      <div class="form-actions"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary" type="submit">${esc(submitLabel)}</button></div></form>`);
    $('[data-cancel]', body).addEventListener('click', closeModal);
    bindForm(body, fields, async (vals) => { await onSubmit(vals); closeModal(); }, { modal: true });
  }

  /* ---------- navigation ---------- */
  const ROUTES = [
    { id: 'dashboard', name: 'Dashboard', icon: 'dash' },
    { id: 'students', name: 'Students', icon: 'students', count: () => DB.students().length },
    { id: 'books', name: 'Books', icon: 'books', count: () => DB.books().length },
    { id: 'issue', name: 'Issue a book', icon: 'issue' },
    { id: 'return', name: 'Return a book', icon: 'ret' },
    { id: 'records', name: 'Records', icon: 'records', count: () => DB.issues().filter((i) => i.numberOfIssuedBook > 0).length }
  ];
  const openNav = () => { document.body.classList.add('nav-open'); $('#menuBtn').setAttribute('aria-expanded', 'true'); };
  function closeNav() { document.body.classList.remove('nav-open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }
  $('#menuBtn').addEventListener('click', () => (document.body.classList.contains('nav-open') ? closeNav() : openNav()));
  $('#scrim').addEventListener('click', closeNav);
  $('#resetBtn').addEventListener('click', () => {
    if (confirm('Replace all data with the demo data? This cannot be undone.')) { DB.reset(); render(); toast('Demo data restored'); }
  });

  function renderNav(active) {
    $('#nav').innerHTML = ROUTES.map((r) => `<a href="#/${r.id}" ${r.id === active ? 'aria-current="page"' : ''}>${icon(r.icon)}<span>${r.name}</span>${r.count ? `<span class="count">${r.count()}</span>` : ''}</a>`).join('');
  }

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    return { id: ROUTES.some((r) => r.id === path) ? path : 'dashboard', params: new URLSearchParams(qs || '') };
  }

  /* ---------- UI state kept between visits ---------- */
  const S = { students: { q: '', course: '' }, books: { q: '', cat: '', avail: '' }, records: { tab: 'issued', q: '' } };
  const view = $('#view');

  function pageHead(title, sub, actionsHTML) {
    return `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actionsHTML ? `<div class="actions">${actionsHTML}</div>` : ''}</div>`;
  }

  /* ================= Dashboard ================= */
  function viewDashboard() {
    const books = DB.books(), issues = DB.issues(), returns = DB.returns();
    const avail = books.reduce((s, b) => s + b.availableNumberOfCopiesOfBooks, 0);
    const total = books.reduce((s, b) => s + b.totalNumberOfCopiesOfBooks, 0);
    const out = issues.reduce((s, i) => s + i.numberOfIssuedBook, 0);
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

    const spines = books.map((b) => {
      const h = 80 + b.totalNumberOfCopiesOfBooks * 22;
      const pct = (b.availableNumberOfCopiesOfBooks / b.totalNumberOfCopiesOfBooks) * 100;
      return `<button class="spine" style="--c:${catColor(b.category)};height:${h}px" data-book="${b.bookId}" aria-label="${esc(b.bookTitle)}: ${b.availableNumberOfCopiesOfBooks} of ${b.totalNumberOfCopiesOfBooks} copies available" title="${esc(b.bookTitle)} · ${b.availableNumberOfCopiesOfBooks}/${b.totalNumberOfCopiesOfBooks} on shelf">
        <span class="fill" style="height:${pct}%"></span><span class="label">${esc(b.bookTitle)}</span></button>`;
    }).join('');

    const activity = [
      ...issues.map((i) => ({ kind: 'issue', date: i.dateOfIssueBook, id: i.issuedId, who: i.studentId, book: i.issueBookId, n: i.numberOfIssuedBook > 0 ? i.numberOfIssuedBook : null })),
      ...returns.map((r) => ({ kind: 'return', date: r.dateOfReturnBook, id: r.returnId, who: r.studentId, book: r.bookId, n: r.numberOfBookReturned }))
    ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id))).slice(0, 6);

    const feed = activity.map((a) => {
      const s = DB.student(a.who), b = DB.book(a.book);
      return `<li><span class="dot ${a.kind}"></span><div><div><strong>${esc(s ? s.studentName : a.who)}</strong> ${a.kind === 'issue' ? 'borrowed' : 'returned'} <strong>${esc(b ? b.bookTitle : a.book)}</strong></div><small>${a.id} · ${fmtDate(a.date)}</small></div></li>`;
    }).join('');

    const longest = issues.filter((i) => i.numberOfIssuedBook > 0).map((i) => ({ ...i, days: daysSince(i.dateOfIssueBook) })).sort((a, b) => b.days - a.days).slice(0, 5);
    const longestRows = longest.length ? longest.map((i) => {
      const s = DB.student(i.studentId), b = DB.book(i.issueBookId);
      return `<li><span class="badge ${i.days > 14 ? 'warn' : 'neutral'}" style="min-width:64px;text-align:center">${i.days} d</span><div style="flex:1"><strong>${esc(b ? b.bookTitle : i.issueBookId)}</strong><small>${esc(s ? s.studentName : i.studentId)} · ${i.issuedId}</small></div><a class="btn small" href="#/return?issue=${i.issuedId}">Return</a></li>`;
    }).join('') : `<li><div class="empty" style="width:100%;padding:20px">Nothing is out on loan right now.</div></li>`;

    view.innerHTML = pageHead('Library desk', today, `<a class="btn primary" href="#/issue">${icon('issue', 18)} Issue a book</a><a class="btn" href="#/return">${icon('ret', 18)} Return a book</a>`) + `
    <div class="stat-strip">
      <div class="stat"><b>${avail}</b><span>copies on the shelf <small>of ${total}</small></span></div>
      <div class="stat"><b>${out}</b><span>copies out on loan</span></div>
      <div class="stat"><b>${books.length}</b><span>titles in the catalogue</span></div>
      <div class="stat"><b>${DB.students().length}</b><span>registered students</span></div>
    </div>
    <section class="panel" aria-labelledby="shelfH">
      <div class="panel-head"><h2 id="shelfH">The shelf</h2><a class="btn small" href="#/books">Browse all books</a></div>
      <div class="shelf-wrap"><div class="shelf">${spines}</div></div>
      <div class="plank"></div>
      <div class="shelf-legend"><span><i></i>Taller spine = more copies owned</span><span><i class="out"></i>Hatched area = out on loan</span></div>
    </section>
    <div class="dash-grid">
      <section class="panel"><div class="panel-head"><h2>Recent activity</h2><a class="btn small" href="#/records">All records</a></div><ul class="feed">${feed}</ul></section>
      <section class="panel"><div class="panel-head"><h2>Out the longest</h2></div><ul class="feed">${longestRows}</ul></section>
    </div>`;

    view.onclick = (e) => {
      const sp = e.target.closest('.spine');
      if (sp) { S.books = { q: sp.dataset.book, cat: '', avail: '' }; location.hash = '#/books'; }
    };
  }

  /* ================= Students ================= */
  function studentFields(editing) {
    return [
      { name: 'studentId', label: 'Student ID', hint: 'K followed by 5 digits', validate: V.studentId, readonly: editing, maxlength: 6 },
      { name: 'studentName', label: 'Full name', validate: V.studentName, readonly: editing },
      { name: 'course', label: 'Course', type: 'select', options: ENUMS.course.map((c) => ({ v: c, l: c })) },
      { name: 'semester', label: 'Semester', type: 'select', options: ENUMS.semester.map((c) => ({ v: c, l: semLabel(c) })) },
      { name: 'gender', label: 'Gender', type: 'select', options: ENUMS.gender.map((c) => ({ v: c, l: c })), readonly: editing },
      { name: 'mobileNumber', label: 'Mobile number', validate: V.mobile, inputmode: 'numeric', maxlength: 10 },
      { name: 'email', label: 'Email', type: 'email', validate: V.email, full: true, hint: 'Must end with @gmail.com' },
      { name: 'address', label: 'Address', validate: V.address, full: true }
    ];
  }
  function viewStudents() {
    view.innerHTML = pageHead('Students', 'Everyone registered to borrow books.', `<button class="btn primary" id="addStudent">${icon('plus', 18)} Add student</button>`) + `
    <div class="toolbar">
      <div class="search">${icon('search', 18)}<input id="q" type="search" placeholder="Search by name, ID, email or mobile" aria-label="Search students" value="${esc(S.students.q)}"></div>
      <select id="course" aria-label="Filter by course"><option value="">All courses</option>${ENUMS.course.map((c) => `<option ${S.students.course === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
    </div><div id="list"></div>`;

    let list = () => {
      const q = S.students.q.toLowerCase();
      const rows = DB.students().filter((s) => (!S.students.course || s.course === S.students.course) &&
        (!q || [s.studentName, s.studentId, s.email, s.mobileNumber].some((x) => x.toLowerCase().includes(q))));
      $('#list').innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Course</th><th>Contact</th><th class="lo">Address</th><th>Joined</th><th></th></tr></thead><tbody>${rows.map((s) => `
        <tr><td class="primary"><div class="name-cell"><span class="avatar">${initials(s.studentName)}</span><div><strong>${esc(s.studentName)}</strong><span class="sub">${s.studentId} · ${s.gender}</span></div></div></td>
        <td data-label="Course"><span class="badge info">${s.course}</span> <span class="sub" style="display:inline">${semLabel(s.semester)}</span></td>
        <td data-label="Contact">${esc(s.mobileNumber)}<span class="sub">${esc(s.email)}</span></td>
        <td data-label="Address" class="lo">${esc(s.address)}</td>
        <td data-label="Joined">${fmtDate(s.dateOfAdded)}</td>
        <td class="actions-cell"><div class="row-actions"><button class="btn small" data-edit="${s.studentId}">Edit</button></div></td></tr>`).join('')}</tbody></table></div>`
        : `<div class="panel empty"><h3>No students match</h3><p>Try a different search, or add a new student.</p></div>`;
    };
    const _l = list; list = () => { _l(); wrapCells($('#list')); };
    list();
    $('#q').addEventListener('input', (e) => { S.students.q = e.target.value; list(); });
    $('#course').addEventListener('change', (e) => { S.students.course = e.target.value; list(); });
    $('#addStudent').addEventListener('click', () => formModal({
      title: 'Add student', fields: studentFields(false), submitLabel: 'Add student',
      values: { studentId: nextId('K', DB.students(), 'studentId', 5), course: 'BCA', semester: 'SEM1', gender: 'Male' },
      onSubmit: async (v) => { await DB.addStudent(v); toast('Student added'); render(); }
    }));
    view.onclick = (e) => {
      const b = e.target.closest('[data-edit]');
      if (!b) return;
      const s = DB.student(b.dataset.edit);
      formModal({
        title: 'Edit student', fields: studentFields(true), values: s, submitLabel: 'Save changes',
        onSubmit: async (v) => { await DB.updateStudent(s.studentId, { course: v.course, semester: v.semester, mobileNumber: v.mobileNumber, email: v.email, address: v.address }); toast('Student updated'); render(); }
      });
    };
  }

  /* ================= Books ================= */
  function bookFields(editing) {
    return [
      { name: 'bookId', label: 'Book ID', hint: 'B followed by 3 digits', validate: V.bookId, readonly: editing, maxlength: 4 },
      { name: 'isbmNumber', label: 'ISBN', hint: '13 digits', validate: V.isbn, readonly: editing, inputmode: 'numeric', maxlength: 13 },
      { name: 'bookTitle', label: 'Title', validate: V.title, full: true },
      { name: 'authorName', label: 'Author', validate: V.author, full: true, hint: 'Separate several authors with commas' },
      { name: 'category', label: 'Category', type: 'select', options: ENUMS.category.map((c) => ({ v: c, l: label(c) })), readonly: editing },
      { name: 'publisherName', label: 'Publisher', validate: V.publisher },
      { name: 'publishYear', label: 'Publish year', validate: V.year, inputmode: 'numeric', maxlength: 4 },
      { name: 'bookPrice', label: 'Price (₹)', type: 'number', validate: V.price, min: 0, step: '0.01', inputmode: 'decimal' },
      { name: 'totalNumberOfCopiesOfBooks', label: 'Total copies', type: 'number', validate: V.total, min: 1 },
      { name: 'availableNumberOfCopiesOfBooks', label: 'Available copies', type: 'number', min: 0,
        validate: (v, all) => V.count(v) || (Number(v) > Number(all.totalNumberOfCopiesOfBooks) ? 'Available copies cannot exceed total copies.' : '') }
    ];
  }
  const castBook = (v) => ({ ...v, publishYear: +v.publishYear, bookPrice: +v.bookPrice, totalNumberOfCopiesOfBooks: +v.totalNumberOfCopiesOfBooks, availableNumberOfCopiesOfBooks: +v.availableNumberOfCopiesOfBooks });

  function viewBooks() {
    view.innerHTML = pageHead('Books', 'The catalogue, with live copy counts.', `<button class="btn primary" id="addBook">${icon('plus', 18)} Add book</button>`) + `
    <div class="toolbar">
      <div class="search">${icon('search', 18)}<input id="q" type="search" placeholder="Search by title, author, ID or ISBN" aria-label="Search books" value="${esc(S.books.q)}"></div>
      <select id="cat" aria-label="Filter by category"><option value="">All categories</option>${ENUMS.category.map((c) => `<option value="${c}" ${S.books.cat === c ? 'selected' : ''}>${label(c)}</option>`).join('')}</select>
      <select id="avail" aria-label="Filter by availability"><option value="">Any availability</option><option value="in" ${S.books.avail === 'in' ? 'selected' : ''}>On the shelf</option><option value="out" ${S.books.avail === 'out' ? 'selected' : ''}>All copies out</option></select>
    </div><div id="list"></div>`;

    let list = () => {
      const q = S.books.q.toLowerCase();
      const rows = DB.books().filter((b) => (!S.books.cat || b.category === S.books.cat) &&
        (!S.books.avail || (S.books.avail === 'in' ? b.availableNumberOfCopiesOfBooks > 0 : b.availableNumberOfCopiesOfBooks === 0)) &&
        (!q || [b.bookTitle, b.authorName, b.bookId, b.isbmNumber].some((x) => x.toLowerCase().includes(q))));
      $('#list').innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Book</th><th>ID / ISBN</th><th class="lo">Category</th><th class="lo">Publisher</th><th class="num">Price</th><th>Copies</th><th></th></tr></thead><tbody>${rows.map((b) => {
        const a = b.availableNumberOfCopiesOfBooks, t = b.totalNumberOfCopiesOfBooks;
        const cls = a === 0 ? 'bad' : a <= t / 2 ? 'warn' : 'ok';
        return `<tr><td class="primary"><div class="name-cell"><span class="mini-spine" style="--c:${catColor(b.category)}"></span><div><strong>${esc(b.bookTitle)}</strong><span class="sub">${esc(b.authorName)}</span></div></div></td>
        <td data-label="ID / ISBN">${b.bookId}<span class="sub">${b.isbmNumber}</span></td>
        <td data-label="Category" class="lo">${label(b.category)}</td>
        <td data-label="Publisher" class="lo">${esc(b.publisherName)}<span class="sub">${b.publishYear}</span></td>
        <td data-label="Price" class="num">${money(b.bookPrice)}</td>
        <td data-label="Copies"><span class="badge ${cls}">${a} of ${t} available</span></td>
        <td class="actions-cell"><div class="row-actions"><button class="btn small" data-edit="${b.bookId}">Edit</button></div></td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="panel empty"><h3>No books match</h3><p>Try a different search or filter, or add a new book.</p></div>`;
    };
    const _l = list; list = () => { _l(); wrapCells($('#list')); };
    list();
    $('#q').addEventListener('input', (e) => { S.books.q = e.target.value; list(); });
    $('#cat').addEventListener('change', (e) => { S.books.cat = e.target.value; list(); });
    $('#avail').addEventListener('change', (e) => { S.books.avail = e.target.value; list(); });
    $('#addBook').addEventListener('click', () => formModal({
      title: 'Add book', fields: bookFields(false), submitLabel: 'Add book',
      values: { bookId: nextId('B', DB.books(), 'bookId', 3), category: 'Programming', totalNumberOfCopiesOfBooks: 1, availableNumberOfCopiesOfBooks: 1 },
      onSubmit: async (v) => { await DB.addBook(castBook(v)); toast('Book added'); render(); }
    }));
    view.onclick = (e) => {
      const btn = e.target.closest('[data-edit]');
      if (!btn) return;
      const b = DB.book(btn.dataset.edit);
      formModal({
        title: 'Edit book', fields: bookFields(true), values: b, submitLabel: 'Save changes',
        onSubmit: async (v) => { const c = castBook(v); await DB.updateBook(b.bookId, { bookTitle: c.bookTitle, authorName: c.authorName, publisherName: c.publisherName, publishYear: c.publishYear, bookPrice: c.bookPrice, totalNumberOfCopiesOfBooks: c.totalNumberOfCopiesOfBooks, availableNumberOfCopiesOfBooks: c.availableNumberOfCopiesOfBooks }); toast('Book updated'); render(); }
      });
    };
  }

  /* ================= Issue ================= */
  function viewIssue() {
    const fields = [
      { name: 'issuedId', label: 'Issue ID', hint: 'I followed by 3 digits', validate: (v) => (/^I\d{3}$/.test(v) ? (DB.issue(v) ? 'This issue ID is already used.' : '') : 'Use a capital I followed by 3 digits, like I006.'), maxlength: 4 },
      { name: 'studentId', label: 'Student ID', list: DB.students().map((s) => ({ v: s.studentId, l: s.studentName })), maxlength: 6,
        validate: (v) => V.studentId(v) || (DB.student(v) ? '' : 'No student has this ID.'),
        lookup: (v) => { const s = DB.student(v); return s ? { ok: true, text: `${s.studentName} · ${s.course} ${semLabel(s.semester)}` } : (v.length >= 6 ? { ok: false, text: 'No student has this ID.' } : null); } },
      { name: 'bookId', label: 'Book ID', list: DB.books().map((b) => ({ v: b.bookId, l: b.bookTitle })), maxlength: 4,
        validate: (v) => V.bookId(v) || (DB.book(v) ? '' : 'No book has this ID.'),
        lookup: (v) => { const b = DB.book(v); return b ? { ok: b.availableNumberOfCopiesOfBooks > 0, text: `${b.bookTitle} · ${b.availableNumberOfCopiesOfBooks} of ${b.totalNumberOfCopiesOfBooks} available` } : (v.length >= 4 ? { ok: false, text: 'No book has this ID.' } : null); } },
      { name: 'qty', label: 'Number of copies', type: 'number', min: 1, inputmode: 'numeric',
        validate: (v, all) => { const e = V.qty(v); if (e) return e; const b = DB.book(all.bookId); return b && Number(v) > b.availableNumberOfCopiesOfBooks ? `Only ${b.availableNumberOfCopiesOfBooks} copies are available.` : ''; } }
    ];
    view.innerHTML = pageHead('Issue a book', 'Lend copies to a student. Available copies drop straight away.') + `
    <div class="narrow"><div class="panel"><div class="panel-body" id="formBox"><form novalidate><div class="form-grid">${fields.map((f) => fieldHTML(f, { issuedId: nextId('I', DB.issues(), 'issuedId', 3), qty: 1 })).join('')}</div>
    <div class="form-actions"><button class="btn primary" type="submit">Issue book</button></div></form></div></div></div>`;
    bindForm($('#formBox'), fields, async (v) => {
      await DB.issueBook({ issuedId: v.issuedId, studentId: v.studentId, bookId: v.bookId, qty: Number(v.qty) });
      toast(`Issued ${v.qty} copy(ies) to ${DB.student(v.studentId).studentName}`);
      location.hash = '#/records';
    });
  }

  /* ================= Return ================= */
  function viewReturn(params) {
    const open = DB.issues().filter((i) => i.numberOfIssuedBook > 0);
    const pre = params.get('issue') || '';
    const fields = [
      { name: 'returnId', label: 'Return ID', hint: 'R followed by 3 digits', maxlength: 4,
        validate: (v) => (/^R\d{3}$/.test(v) ? (DB.returns().some((r) => r.returnId === v) ? 'This return ID is already used.' : '') : 'Use a capital R followed by 3 digits, like R003.') },
      { name: 'issuedId', label: 'Issue ID', maxlength: 4, hint: 'Pick from the books still out on loan',
        list: open.map((i) => ({ v: i.issuedId, l: `${(DB.student(i.studentId) || {}).studentName} · ${(DB.book(i.issueBookId) || {}).bookTitle}` })),
        validate: (v) => { if (!/^I\d{3}$/.test(v)) return 'Use a capital I followed by 3 digits, like I001.'; const i = DB.issue(v); if (!i) return 'No issue record has this ID.'; return i.numberOfIssuedBook > 0 ? '' : 'This issue has already been fully returned.'; },
        lookup: (v) => { const i = DB.issue(v); if (!i) return v.length >= 4 ? { ok: false, text: 'No issue record has this ID.' } : null; const s = DB.student(i.studentId), b = DB.book(i.issueBookId);
          return i.numberOfIssuedBook > 0 ? { ok: true, text: `${s ? s.studentName : i.studentId} has ${i.numberOfIssuedBook} copy(ies) of ${b ? b.bookTitle : i.issueBookId}` } : { ok: false, text: 'Already fully returned.' }; } },
      { name: 'qty', label: 'Copies returned', type: 'number', min: 1, inputmode: 'numeric',
        validate: (v, all) => { const e = V.qty(v); if (e) return e; const i = DB.issue(all.issuedId); return i && Number(v) > i.numberOfIssuedBook ? `Only ${i.numberOfIssuedBook} copy(ies) are outstanding on this issue.` : ''; } }
    ];
    view.innerHTML = pageHead('Return a book', 'Record copies coming back. Partial returns keep the issue open.') + `
    <div class="narrow"><div class="panel"><div class="panel-body" id="formBox"><form novalidate><div class="form-grid">${fields.map((f) => fieldHTML(f, { returnId: nextId('R', DB.returns(), 'returnId', 3), issuedId: pre, qty: (DB.issue(pre) || {}).numberOfIssuedBook || 1 })).join('')}</div>
    <div class="form-actions"><button class="btn primary" type="submit">Return book</button></div></form></div></div></div>`;
    bindForm($('#formBox'), fields, async (v) => {
      await DB.returnBook({ returnId: v.returnId, issuedId: v.issuedId, qty: Number(v.qty) });
      toast('Return recorded');
      S.records.tab = 'returned';
      location.hash = '#/records';
    });
  }

  /* ================= Records ================= */
  function viewRecords() {
    view.innerHTML = pageHead('Records', 'Every issue and return, newest first.') + `
    <div role="tablist" class="tabs"><button role="tab" data-tab="issued" aria-selected="${S.records.tab === 'issued'}">Issued</button><button role="tab" data-tab="returned" aria-selected="${S.records.tab === 'returned'}">Returned</button></div>
    <div class="toolbar"><div class="search">${icon('search', 18)}<input id="q" type="search" placeholder="Search by ID, student or book" aria-label="Search records" value="${esc(S.records.q)}"></div></div><div id="list"></div>`;

    let list = () => {
      const q = S.records.q.toLowerCase();
      const nm = (id) => (DB.student(id) || {}).studentName || id;
      const bt = (id) => (DB.book(id) || {}).bookTitle || id;
      let html;
      if (S.records.tab === 'issued') {
        const rows = DB.issues().filter((i) => !q || [i.issuedId, i.studentId, nm(i.studentId), i.issueBookId, bt(i.issueBookId)].some((x) => x.toLowerCase().includes(q)))
          .sort((a, b) => (a.dateOfIssueBook < b.dateOfIssueBook ? 1 : a.dateOfIssueBook > b.dateOfIssueBook ? -1 : b.issuedId.localeCompare(a.issuedId)));
        html = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Issue</th><th>Student</th><th>Book</th><th class="num">Copies out</th><th>Status</th><th>Issued on</th><th></th></tr></thead><tbody>${rows.map((i) => {
          const days = daysSince(i.dateOfIssueBook), isOut = i.numberOfIssuedBook > 0;
          return `<tr><td class="primary"><strong>${i.issuedId}</strong></td>
          <td data-label="Student">${esc(nm(i.studentId))}<span class="sub">${i.studentId}</span></td>
          <td data-label="Book">${esc(bt(i.issueBookId))}<span class="sub">${i.issueBookId}</span></td>
          <td data-label="Copies out" class="num">${i.numberOfIssuedBook}</td>
          <td data-label="Status">${isOut ? `<span class="badge ${days > 14 ? 'warn' : 'info'}">Out ${days} d</span>` : '<span class="badge ok">Returned</span>'}</td>
          <td data-label="Issued on">${fmtDate(i.dateOfIssueBook)}</td>
          <td class="actions-cell">${isOut ? `<div class="row-actions"><a class="btn small" href="#/return?issue=${i.issuedId}">Return</a></div>` : ''}</td></tr>`;
        }).join('')}</tbody></table></div>` : `<div class="panel empty"><h3>No issue records</h3><p>Issued books will show up here.</p><a class="btn primary" href="#/issue">Issue a book</a></div>`;
      } else {
        const rows = DB.returns().filter((r) => !q || [r.returnId, r.issuedId, r.studentId, nm(r.studentId), r.bookId, bt(r.bookId)].some((x) => x.toLowerCase().includes(q)))
          .sort((a, b) => (a.dateOfReturnBook < b.dateOfReturnBook ? 1 : a.dateOfReturnBook > b.dateOfReturnBook ? -1 : b.returnId.localeCompare(a.returnId)));
        html = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Return</th><th>Issue</th><th>Student</th><th>Book</th><th class="num">Copies</th><th>Returned on</th></tr></thead><tbody>${rows.map((r) => `
          <tr><td class="primary"><strong>${r.returnId}</strong></td><td data-label="Issue">${r.issuedId}</td>
          <td data-label="Student">${esc(nm(r.studentId))}<span class="sub">${r.studentId}</span></td>
          <td data-label="Book">${esc(bt(r.bookId))}<span class="sub">${r.bookId}</span></td>
          <td data-label="Copies" class="num">${r.numberOfBookReturned}</td><td data-label="Returned on">${fmtDate(r.dateOfReturnBook)}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="panel empty"><h3>No returns yet</h3><p>Returned books will show up here.</p><a class="btn primary" href="#/return">Return a book</a></div>`;
      }
      $('#list').innerHTML = html;
    };
    const _l = list; list = () => { _l(); wrapCells($('#list')); };
    list();
    $('#q').addEventListener('input', (e) => { S.records.q = e.target.value; list(); });
    $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
      S.records.tab = b.dataset.tab;
      $$('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      list();
    }));
  }

  /* ---------- router ---------- */
  const VIEWS = { dashboard: viewDashboard, students: viewStudents, books: viewBooks, issue: viewIssue, return: viewReturn, records: viewRecords };
  function render() {
    const { id, params } = parseHash();
    view.onclick = null;
    VIEWS[id](params);
    renderNav(id);
    document.title = (ROUTES.find((r) => r.id === id).name) + ' · Library Desk';
  }
  function showMode() {
    const api = DB.mode() === 'api';
    $('#resetBtn').hidden = api;
    $('.side-foot p').textContent = api ? 'Connected to the Hibernate database.' : 'Demo mode: data is saved in this browser only.';
  }
  window.addEventListener('hashchange', () => { closeNav(); if (!$('#modal').hidden) closeModal(); render(); window.scrollTo(0, 0); view.focus({ preventScroll: true }); });
  view.innerHTML = '<div class="empty"><h3>Connecting…</h3></div>';
  DB.init().then(() => { showMode(); render(); });
})();
