/*
 * Data layer. Field names mirror the Hibernate entities
 * (AddStudents, AddBooks, IssuedBooks, ReturnBooks).
 *
 * Two modes, chosen automatically by DB.init():
 *  - API mode:  the Java server (com.api.ApiServer) answers /api/all, so every
 *               read comes from a local copy of the database and every change
 *               is sent to Hibernate, then the copy is reloaded.
 *  - Demo mode: no server found, so sample data is kept in localStorage.
 * The UI only talks to `DB`; all changes return a Promise.
 */
(function () {
  const KEY = 'libraryDesk.v1';

  const ENUMS = {
    course: ['BCA', 'MCA', 'BTech', 'MTech', 'BCom', 'MCom'],
    semester: ['SEM1', 'SEM2', 'SEM3', 'SEM4', 'SEM5', 'SEM6', 'SEM7', 'SEM8'],
    gender: ['Male', 'Female', 'Other'],
    category: ['Biography', 'Real_Story', 'Programming', 'Coding', 'Science', 'Math', 'Poem',
      'Story', 'Comedy_Book', 'Motivation_Book', 'Social_Science']
  };

  const iso = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  function seed() {
    const S = (studentId, studentName, course, semester, gender, mobileNumber, email, address, ago) =>
      ({ studentId, studentName, course, semester, gender, mobileNumber, email, address, dateOfAdded: iso(ago) });
    const B = (bookId, bookTitle, authorName, isbmNumber, category, publisherName, publishYear, bookPrice,
               totalNumberOfCopiesOfBooks, availableNumberOfCopiesOfBooks, ago) =>
      ({ bookId, bookTitle, authorName, isbmNumber, category, publisherName, publishYear, bookPrice,
         totalNumberOfCopiesOfBooks, availableNumberOfCopiesOfBooks, dateOfAdded: iso(ago) });
    return {
      students: [
        S('K10001', 'Aarav Sharma', 'BCA', 'SEM3', 'Male', '9876543210', 'aarav.sharma@gmail.com', 'Sector 12, Noida', 90),
        S('K10002', 'Priya Verma', 'MCA', 'SEM1', 'Female', '9812345678', 'priya.verma@gmail.com', 'Civil Lines, Kanpur', 80),
        S('K10003', 'Rohan Gupta', 'BTech', 'SEM5', 'Male', '9988776655', 'rohan.gupta@gmail.com', 'MG Road, Lucknow', 70),
        S('K10004', 'Sneha Iyer', 'BCom', 'SEM2', 'Female', '9123456780', 'sneha.iyer@gmail.com', 'Anna Nagar, Chennai', 60),
        S('K10005', 'Imran Khan', 'MTech', 'SEM3', 'Male', '9090909090', 'imran.khan@gmail.com', 'Banjara Hills, Hyderabad', 45),
        S('K10006', 'Meera Nair', 'BCA', 'SEM6', 'Female', '9345678901', 'meera.nair@gmail.com', 'Kakkanad, Kochi', 30),
        S('K10007', 'Kabir Singh', 'MCom', 'SEM4', 'Other', '9456123780', 'kabir.singh@gmail.com', 'Model Town, Ludhiana', 12),
        S('K10008', 'Ananya Das', 'BTech', 'SEM7', 'Female', '9567890123', 'ananya.das@gmail.com', 'Salt Lake, Kolkata', 4)
      ],
      books: [
        B('B001', 'Clean Code', 'Robert Martin', '9780132350884', 'Programming', 'Prentice Hall', 2008, 450, 6, 3, 100),
        B('B002', 'Introduction to Algorithms', 'Thomas Cormen, Charles Leiserson', '9780262046305', 'Coding', 'MIT Press', 2022, 1250, 5, 3, 98),
        B('B003', 'A Brief History of Time', 'Stephen Hawking', '9780553380163', 'Science', 'Bantam Books', 1998, 399, 4, 3, 95),
        B('B004', 'Wings of Fire', 'APJ Abdul Kalam', '9788173711466', 'Biography', 'Universities Press', 1999, 280, 3, 3, 90),
        B('B005', 'Discrete Mathematics', 'Kenneth Rosen', '9781259676512', 'Math', 'McGraw Hill', 2017, 720, 4, 4, 85),
        B('B006', 'The Alchemist', 'Paulo Coelho', '9780062315007', 'Story', 'HarperOne', 2014, 299, 5, 5, 80),
        B('B007', 'Atomic Habits', 'James Clear', '9780735211292', 'Motivation_Book', 'Avery', 2018, 520, 3, 3, 70),
        B('B008', 'Gitanjali', 'Rabindranath Tagore', '9780486280202', 'Poem', 'Dover Publications', 2000, 150, 4, 4, 60),
        B('B009', 'Head First Java', 'Kathy Sierra, Bert Bates', '9780596009205', 'Programming', 'OReilly Media', 2005, 650, 6, 6, 40),
        B('B010', 'Sapiens', 'Yuval Harari', '9780062316097', 'Social_Science', 'Harper', 2015, 499, 2, 2, 10)
      ],
      issues: [
        { issuedId: 'I001', studentId: 'K10001', issueBookId: 'B001', numberOfIssuedBook: 2, statusOfBook: 'issued', dateOfIssueBook: iso(12) },
        { issuedId: 'I002', studentId: 'K10002', issueBookId: 'B003', numberOfIssuedBook: 1, statusOfBook: 'issued', dateOfIssueBook: iso(5) },
        { issuedId: 'I003', studentId: 'K10003', issueBookId: 'B001', numberOfIssuedBook: 1, statusOfBook: 'issued', dateOfIssueBook: iso(20) },
        { issuedId: 'I004', studentId: 'K10004', issueBookId: 'B005', numberOfIssuedBook: 0, statusOfBook: 'returned', dateOfIssueBook: iso(25) },
        { issuedId: 'I005', studentId: 'K10005', issueBookId: 'B002', numberOfIssuedBook: 2, statusOfBook: 'issued', dateOfIssueBook: iso(9) }
      ],
      returns: [
        { returnId: 'R001', issuedId: 'I004', studentId: 'K10004', bookId: 'B005', numberOfBookReturned: 1, statusOfBook: 'returned', dateOfReturnBook: iso(14) },
        { returnId: 'R002', issuedId: 'I005', studentId: 'K10005', bookId: 'B002', numberOfBookReturned: 1, statusOfBook: 'returned', dateOfReturnBook: iso(3) }
      ]
    };
  }

  let state;
  const MODE = { api: false, base: '' };

  function loadLocal() {
    try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
    if (!state || !state.students) { state = seed(); saveLocal(); }
  }
  function saveLocal() {
    if (MODE.api) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: stays in memory */ }
  }

  const today = () => new Date().toISOString().slice(0, 10);
  const find = (list, key, id) => list.find((x) => x[key] === id);

  /* ---------- API helpers ---------- */
  async function request(method, path, body, base) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let res;
    try {
      res = await fetch((base !== undefined ? base : MODE.base) + path, {
        method, signal: ctrl.signal,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('Cannot reach the server. Check that it is running.');
    } finally { clearTimeout(timer); }
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ').');
    return data;
  }
  async function pull() {
    const all = await request('GET', '/api/all');
    state = { students: all.students, books: all.books, issues: all.issues, returns: all.returns };
  }

  const DB = {
    /** Finds the Java server if there is one; otherwise falls back to demo mode. */
    async init() {
      const bases = [];
      if (/^https?:$/.test(location.protocol)) bases.push('');
      bases.push('http://localhost:8080');
      for (const base of bases) {
        try {
          await request('GET', '/api/ping', null, base);
          MODE.api = true; MODE.base = base;
          await pull();
          return;
        } catch (e) { /* try next */ }
      }
      MODE.api = false;
      loadLocal();
    },
    mode: () => (MODE.api ? 'api' : 'demo'),

    students: () => state.students.slice(),
    books: () => state.books.slice(),
    issues: () => state.issues.slice(),
    returns: () => state.returns.slice(),
    student: (id) => find(state.students, 'studentId', id),
    book: (id) => find(state.books, 'bookId', id),
    issue: (id) => find(state.issues, 'issuedId', id),

    async addStudent(s) {
      if (MODE.api) { await request('POST', '/api/students', s); return pull(); }
      if (this.student(s.studentId)) throw new Error('A student with this ID already exists.');
      if (state.students.some((x) => x.email.toLowerCase() === s.email.toLowerCase()))
        throw new Error('This email is already registered to another student.');
      state.students.push({ ...s, dateOfAdded: today() });
      saveLocal();
    },
    async updateStudent(id, patch) {
      if (MODE.api) { await request('PUT', '/api/students/' + encodeURIComponent(id), patch); return pull(); }
      const s = this.student(id);
      if (patch.email && state.students.some((x) => x !== s && x.email.toLowerCase() === patch.email.toLowerCase()))
        throw new Error('This email is already registered to another student.');
      Object.assign(s, patch);
      saveLocal();
    },
    async addBook(b) {
      if (MODE.api) { await request('POST', '/api/books', b); return pull(); }
      if (this.book(b.bookId)) throw new Error('A book with this ID already exists.');
      if (state.books.some((x) => x.isbmNumber === b.isbmNumber)) throw new Error('This ISBN is already in the catalogue.');
      state.books.push({ ...b, dateOfAdded: today() });
      saveLocal();
    },
    async updateBook(id, patch) {
      if (MODE.api) { await request('PUT', '/api/books/' + encodeURIComponent(id), patch); return pull(); }
      Object.assign(this.book(id), patch);
      saveLocal();
    },
    // Same rule as IssuedBooks.java: qty must not exceed available copies.
    async issueBook({ issuedId, studentId, bookId, qty }) {
      if (MODE.api) { await request('POST', '/api/issues', { issuedId, studentId, bookId, qty }); return pull(); }
      if (this.issue(issuedId)) throw new Error('This issue ID is already used.');
      const book = this.book(bookId);
      if (!this.student(studentId)) throw new Error('Student not found.');
      if (!book) throw new Error('Book not found.');
      if (qty > book.availableNumberOfCopiesOfBooks)
        throw new Error('Only ' + book.availableNumberOfCopiesOfBooks + ' copies are available.');
      book.availableNumberOfCopiesOfBooks -= qty;
      state.issues.push({ issuedId, studentId, issueBookId: bookId, numberOfIssuedBook: qty, statusOfBook: 'issued', dateOfIssueBook: today() });
      saveLocal();
    },
    // Same rule as ReturnBooks.java: partial returns keep status 'issued'.
    async returnBook({ returnId, issuedId, qty }) {
      if (MODE.api) { await request('POST', '/api/returns', { returnId, issuedId, qty }); return pull(); }
      if (state.returns.some((r) => r.returnId === returnId)) throw new Error('This return ID is already used.');
      const rec = this.issue(issuedId);
      if (!rec) throw new Error('Issue record not found.');
      if (rec.numberOfIssuedBook <= 0) throw new Error('This issue has already been fully returned.');
      if (qty > rec.numberOfIssuedBook) throw new Error('Only ' + rec.numberOfIssuedBook + ' book(s) are outstanding on this issue.');
      const book = this.book(rec.issueBookId);
      if (book) book.availableNumberOfCopiesOfBooks += qty;
      rec.numberOfIssuedBook -= qty;
      if (rec.numberOfIssuedBook === 0) rec.statusOfBook = 'returned';
      state.returns.push({ returnId, issuedId, studentId: rec.studentId, bookId: rec.issueBookId, numberOfBookReturned: qty, statusOfBook: 'returned', dateOfReturnBook: today() });
      saveLocal();
    },
    reset() { state = seed(); saveLocal(); }
  };

  window.DB = DB;
  window.ENUMS = ENUMS;
})();
