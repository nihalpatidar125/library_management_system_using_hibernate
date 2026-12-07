HEAD
# Library Management System (Hibernate + MySQL) with web frontend

Your original Java/Hibernate code is unchanged (`com.entities`, `com.Exception`, `library.cfg.xml`).
Two things were added:

- `Library_Management_System/src/main/java/com/api/` - a small web server that uses the same
  entities and the same HQL (issue / return stock updates) and exposes a JSON API under `/api`.
- `frontend/` - the web UI (HTML/CSS/JS), served by that same server.

## Run the web version

1. Start MySQL and create the database once (tables are created by Hibernate `hbm2ddl=update`):
   `CREATE DATABASE librarymanagement;`
   Check username/password in `Library_Management_System/src/main/resources/library.cfg.xml`.
2. In a terminal:
   
   cd Library_Management_System
   mvn compile exec:java
   
3. Open http://localhost:8080

(Use another port with `mvn compile exec:java -Dport=9090`.)

## Run the original console version

```
cd Library_Management_System
mvn compile exec:java -Dexec.mainClass=com.entities.MainMethods


## API

| Method | Path | Does |
|---|---|---|
| GET | `/api/all` | students, books, issues, returns |
| GET/POST | `/api/students` | list / add student |
| PUT | `/api/students/{id}` | update course, semester, mobile, email, address |
| GET/POST | `/api/books` | list / add book |
| PUT | `/api/books/{id}` | update title, author, publisher, year, price, total, available |
| GET/POST | `/api/issues` | list / issue book `{issuedId, studentId, bookId, qty}` |
| GET/POST | `/api/returns` | list / return book `{returnId, issuedId, qty}` |

Errors come back as `{"error": "message"}`. Validation rules are the same as in the console classes.

## Frontend without the server

Opening `frontend/index.html` directly (no server running) switches to demo mode with sample data
kept in the browser. The sidebar says which mode is active.

# library_management_system_using_hibernate
**Library Management System**: a console app to manage a library's books and students. Built with Java 17, Hibernate, MySQL and Maven. You can add and update students and books. You can also issue and return books, with available copies updated automatically. To run it, set up `library.cfg.xml` and start `MainMethods.java`.
ed37d3ab3524957aeb65d2b5d1cb87474552c002
