package com.api;

import com.entities.AddBooks;
import com.entities.AddStudents;
import com.entities.IssuedBooks;
import com.entities.ReturnBooks;
import com.google.gson.JsonObject;
import org.hibernate.Session;
import org.hibernate.SessionFactory;
import org.hibernate.Transaction;

import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

/**
 * All database work, using the same Hibernate entities and the same HQL
 * statements as the console program (MainMethods, IssuedBooks, ReturnBooks...).
 * Every write runs in one transaction and is rolled back on any error.
 */
public class LibraryService {
    private final SessionFactory factory;

    public LibraryService(SessionFactory factory) {
        this.factory = factory;
    }

    /** Runs work inside a transaction. */
    private <T> T inTransaction(Function<Session, T> work) {
        Session session = factory.openSession();
        Transaction tx = null;
        try {
            tx = session.beginTransaction();
            T result = work.apply(session);
            tx.commit();
            return result;
        } catch (RuntimeException ex) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw ex;
        } finally {
            session.close();
        }
    }

    // ================= reads =================
    public List<AddStudents> students() {
        return inTransaction(s -> s.createQuery("from AddStudents order by studentId", AddStudents.class).list());
    }

    public List<AddBooks> books() {
        return inTransaction(s -> s.createQuery("from AddBooks order by bookId", AddBooks.class).list());
    }

    public List<IssuedBooks> issues() {
        return inTransaction(s -> s.createQuery("from IssuedBooks order by issuedId", IssuedBooks.class).list());
    }

    public List<ReturnBooks> returns() {
        return inTransaction(s -> s.createQuery("from ReturnBooks order by returnId", ReturnBooks.class).list());
    }

    public Map<String, Object> everything() {
        Map<String, Object> all = new HashMap<>();
        all.put("students", students());
        all.put("books", books());
        all.put("issues", issues());
        all.put("returns", returns());
        return all;
    }

    // ================= students =================
    public AddStudents addStudent(JsonObject b) {
        String id = Validators.studentId(Validators.str(b, "studentId"));
        String name = Validators.studentName(Validators.str(b, "studentName"));
        AddStudents.Course course = Validators.enumValue(AddStudents.Course.class, b, "course", "course");
        AddStudents.Semester sem = Validators.enumValue(AddStudents.Semester.class, b, "semester", "semester");
        AddStudents.Gender gender = Validators.enumValue(AddStudents.Gender.class, b, "gender", "gender");
        String mobile = Validators.mobile(Validators.str(b, "mobileNumber"));
        String email = Validators.email(Validators.str(b, "email"));
        String address = Validators.address(Validators.str(b, "address"));

        return inTransaction(s -> {
            if (s.get(AddStudents.class, id) != null) {
                throw ApiException.conflict("A student with this ID already exists.");
            }
            if (emailTaken(s, email, null)) {
                throw ApiException.conflict("This email is already registered to another student.");
            }
            AddStudents st = new AddStudents();
            st.setStudentId(id);
            st.setStudentName(name);
            st.setCourse(course);
            st.setSemester(sem);
            st.setGender(gender);
            st.setMobileNumber(mobile);
            st.setEmail(email);
            st.setAddress(address);
            st.setDateOfAdded(new Date());
            s.save(st);
            return st;
        });
    }

    /** Same fields as the console "Update Student" menu: course, semester, mobile, email, address. */
    public AddStudents updateStudent(String id, JsonObject b) {
        return inTransaction(s -> {
            AddStudents st = s.get(AddStudents.class, id);
            if (st == null) {
                throw ApiException.notFound("Student not found.");
            }
            if (b.has("course")) {
                st.setCourse(Validators.enumValue(AddStudents.Course.class, b, "course", "course"));
            }
            if (b.has("semester")) {
                st.setSemester(Validators.enumValue(AddStudents.Semester.class, b, "semester", "semester"));
            }
            if (b.has("mobileNumber")) {
                st.setMobileNumber(Validators.mobile(Validators.str(b, "mobileNumber")));
            }
            if (b.has("email")) {
                String email = Validators.email(Validators.str(b, "email"));
                if (emailTaken(s, email, id)) {
                    throw ApiException.conflict("This email is already registered to another student.");
                }
                st.setEmail(email);
            }
            if (b.has("address")) {
                st.setAddress(Validators.address(Validators.str(b, "address")));
            }
            return st;
        });
    }

    private boolean emailTaken(Session s, String email, String exceptStudentId) {
        String hql = "select count(st) from AddStudents st where lower(st.email) = :e"
                + (exceptStudentId == null ? "" : " and st.studentId <> :id");
        org.hibernate.query.Query<Long> q = s.createQuery(hql, Long.class).setParameter("e", email.toLowerCase());
        if (exceptStudentId != null) {
            q.setParameter("id", exceptStudentId);
        }
        Long n = q.uniqueResult();
        return n != null && n > 0;
    }

    // ================= books =================
    public AddBooks addBook(JsonObject b) {
        String id = Validators.bookId(Validators.str(b, "bookId"));
        String title = Validators.bookTitle(Validators.str(b, "bookTitle"));
        String author = Validators.authorName(Validators.str(b, "authorName"));
        String isbn = Validators.isbn(Validators.str(b, "isbmNumber"));
        AddBooks.Category category = Validators.enumValue(AddBooks.Category.class, b, "category", "category");
        String publisher = Validators.publisher(Validators.str(b, "publisherName"));
        int year = Validators.publishYear(Validators.integer(b, "publishYear", "Publish year"));
        double price = Validators.price(Validators.decimal(b, "bookPrice", "Price"));
        int total = Validators.integer(b, "totalNumberOfCopiesOfBooks", "Total copies");
        int available = Validators.integer(b, "availableNumberOfCopiesOfBooks", "Available copies");
        Validators.copies(total, available);

        return inTransaction(s -> {
            if (s.get(AddBooks.class, id) != null) {
                throw ApiException.conflict("A book with this ID already exists.");
            }
            Long same = s.createQuery("select count(bk) from AddBooks bk where bk.isbmNumber = :i", Long.class)
                    .setParameter("i", isbn).uniqueResult();
            if (same != null && same > 0) {
                throw ApiException.conflict("This ISBN is already in the catalogue.");
            }
            AddBooks bk = new AddBooks();
            bk.setBookId(id);
            bk.setBookTitle(title);
            bk.setAuthorName(author);
            bk.setIsbmNumber(isbn);
            bk.setCategory(category);
            bk.setPublisherName(publisher);
            bk.setPublishYear(year);
            bk.setBookPrice(price);
            bk.setTotalNumberOfCopiesOfBooks(total);
            bk.setAvailableNumberOfCopiesOfBooks(available);
            bk.setDateOfAdded(new Date());
            s.save(bk);
            return bk;
        });
    }

    /** Same fields as the console "Update Book" menu: title, author, publisher, year, price, total, available. */
    public AddBooks updateBook(String id, JsonObject b) {
        return inTransaction(s -> {
            AddBooks bk = s.get(AddBooks.class, id);
            if (bk == null) {
                throw ApiException.notFound("Book not found.");
            }
            if (b.has("bookTitle")) {
                bk.setBookTitle(Validators.bookTitle(Validators.str(b, "bookTitle")));
            }
            if (b.has("authorName")) {
                bk.setAuthorName(Validators.authorName(Validators.str(b, "authorName")));
            }
            if (b.has("publisherName")) {
                bk.setPublisherName(Validators.publisher(Validators.str(b, "publisherName")));
            }
            if (b.has("publishYear")) {
                bk.setPublishYear(Validators.publishYear(Validators.integer(b, "publishYear", "Publish year")));
            }
            if (b.has("bookPrice")) {
                bk.setBookPrice(Validators.price(Validators.decimal(b, "bookPrice", "Price")));
            }
            int total = b.has("totalNumberOfCopiesOfBooks")
                    ? Validators.integer(b, "totalNumberOfCopiesOfBooks", "Total copies") : bk.getTotalNumberOfCopiesOfBooks();
            int available = b.has("availableNumberOfCopiesOfBooks")
                    ? Validators.integer(b, "availableNumberOfCopiesOfBooks", "Available copies") : bk.getAvailableNumberOfCopiesOfBooks();
            Validators.copies(total, available);
            bk.setTotalNumberOfCopiesOfBooks(total);
            bk.setAvailableNumberOfCopiesOfBooks(available);
            return bk;
        });
    }

    // ================= issue =================
    public IssuedBooks issueBook(JsonObject b) {
        String issuedId = Validators.issuedId(Validators.str(b, "issuedId"));
        String studentId = Validators.studentId(Validators.str(b, "studentId"));
        String bookId = Validators.bookId(Validators.str(b, "bookId"));
        int qty = Validators.quantity(Validators.integer(b, "qty", "Number of books"));

        return inTransaction(s -> {
            if (s.get(IssuedBooks.class, issuedId) != null) {
                throw ApiException.conflict("This issue ID is already used.");
            }
            if (s.get(AddStudents.class, studentId) == null) {
                throw ApiException.notFound("Student not found with ID: " + studentId);
            }
            AddBooks book = s.get(AddBooks.class, bookId);
            if (book == null) {
                throw ApiException.notFound("Book not found with ID: " + bookId);
            }
            // identical to IssuedBooks.java: only succeeds while enough copies are available
            int rowsUpdated = s.createQuery(
                            "UPDATE AddBooks " +
                                    "SET availableNumberOfCopiesOfBooks = availableNumberOfCopiesOfBooks - :issuedCount " +
                                    "WHERE bookId = :id AND availableNumberOfCopiesOfBooks >= :issuedCount")
                    .setParameter("issuedCount", qty)
                    .setParameter("id", bookId)
                    .executeUpdate();
            if (rowsUpdated == 0) {
                throw ApiException.conflict("Not enough copies available. Only "
                        + book.getAvailableNumberOfCopiesOfBooks() + " available.");
            }
            IssuedBooks rec = new IssuedBooks();
            rec.setIssuedId(issuedId);
            rec.setStudentId(studentId);
            rec.setIssueBookId(bookId);
            rec.setNumberOfIssuedBook(qty);
            rec.setStatusOfBook("issued");
            rec.setDateOfIssueBook(new Date());
            s.save(rec);
            return rec;
        });
    }

    // ================= return =================
    public ReturnBooks returnBook(JsonObject b) {
        String returnId = Validators.returnId(Validators.str(b, "returnId"));
        String issuedId = Validators.issuedId(Validators.str(b, "issuedId"));
        int qty = Validators.quantity(Validators.integer(b, "qty", "Number of books"));

        return inTransaction(s -> {
            if (s.get(ReturnBooks.class, returnId) != null) {
                throw ApiException.conflict("This return ID is already used.");
            }
            IssuedBooks issued = s.get(IssuedBooks.class, issuedId);
            if (issued == null) {
                throw ApiException.notFound("No issued record found with ID: " + issuedId);
            }
            if (issued.getNumberOfIssuedBook() <= 0) {
                throw ApiException.conflict("This issued record has already been fully returned.");
            }
            if (qty > issued.getNumberOfIssuedBook()) {
                throw ApiException.conflict("Cannot return " + qty + " book(s); only "
                        + issued.getNumberOfIssuedBook() + " book(s) are recorded as issued under this id.");
            }
            // identical to ReturnBooks.java
            s.createQuery("UPDATE AddBooks " +
                            "SET availableNumberOfCopiesOfBooks = availableNumberOfCopiesOfBooks + :returnedCount " +
                            "WHERE bookId = :id")
                    .setParameter("returnedCount", qty)
                    .setParameter("id", issued.getIssueBookId())
                    .executeUpdate();
            int remaining = issued.getNumberOfIssuedBook() - qty;
            if (remaining > 0) {
                issued.setNumberOfIssuedBook(remaining);
            } else {
                issued.setNumberOfIssuedBook(0);
                issued.setStatusOfBook("returned");
            }
            ReturnBooks rec = new ReturnBooks();
            rec.setReturnId(returnId);
            rec.setIssuedId(issuedId);
            rec.setStudentId(issued.getStudentId());
            rec.setBookId(issued.getIssueBookId());
            rec.setNumberOfBookReturned(qty);
            rec.setStatusOfBook("returned");
            rec.setDateOfReturnBook(new Date());
            s.save(rec);
            return rec;
        });
    }
}
