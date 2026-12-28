# User Directory: HTML, JavaScript, Node.js, Express, and MySQL

This project is a single-page CRUD (Create, Read, Update, Delete) application.
The registration form and user directory live in `index.html`; browser code in
`script.js` calls JSON API routes in `server.js`; the Express server uses
`mysql2` to read and write records in MySQL.

## Project files and where code runs

| File | Role | Runs where |
| --- | --- | --- |
| `index.html` | Form, directory table, layout and browser-native input constraints | Web browser |
| `script.js` | Form events, client-side requests, response handling, and DOM rendering | Web browser |
| `server.js` | Express app, API routes, server-side validation, hashing, and SQL calls | Node.js process |
| `package.json` | Project metadata, dependencies, and npm scripts | Read by npm/Node.js tooling |
| `package-lock.json` | Exact dependency tree selected by npm | Read by npm |
| `README.md` | Setup and application walkthrough | Documentation |
| `DATABASE.md` | Schema, SQL explanations, and database operations | Documentation |
| `INTERVIEW_QUESTIONS.md` | Project-based full-stack interview questions and answers | Documentation |

The browser does not connect directly to MySQL. The browser sends HTTP requests
to the Node.js/Express backend; the backend runs SQL through `mysql2` and sends
an HTTP response to the browser.

## Requirements

- Node.js 18 or newer
- MySQL 8 or a compatible MySQL server
- npm (installed with Node.js)

## Setup and run

Run commands from the **outer project folder**: the directory that contains
`package.json`, `server.js`, `index.html`, and `script.js`. Do not run them from
the similarly named nested directory.

### Git Bash

```bash
cd "/d/Nighan2 Labs/CRUD-tasks-using-js-Nodejs-MySql-Without-AI"
npm install
```

### Windows PowerShell

```powershell
Set-Location "D:\Nighan2 Labs\CRUD-tasks-using-js-Nodejs-MySql-Without-AI"
npm.cmd install
```

Create the schema and table using the instructions in [DATABASE.md](./DATABASE.md).
Then configure MySQL credentials if the local defaults do not match your
installation. In PowerShell, for example:

```powershell
$env:DB_HOST = "localhost"
$env:DB_USER = "root"
$env:DB_PASSWORD = "your-mysql-password"
$env:DB_NAME = "crud-task"
$env:PORT = "3000"
```

In Git Bash, the equivalent is:

```bash
export DB_HOST=localhost
export DB_USER=root
export DB_PASSWORD='your-mysql-password'
export DB_NAME=crud-task
export PORT=3000
```

Start the backend from the project directory:

```bash
node server.js
```

Or, after dependencies are installed:

```bash
npm start
```

The server first checks that it can connect to MySQL. When the terminal prints
`Connected to MySQL.` and `Server running at http://localhost:3000`, open
<http://localhost:3000> in a browser. Keep the server process running while
using the application. Press Ctrl+C in that terminal to stop it.

The preferred way to open the app is through the Node server. The page also
supports opening the local `index.html` file directly: its sibling `script.js`
is loaded from disk and its API requests go to `http://localhost:3000`. That
workflow requires the server to be running and uses the configured CORS
middleware.

## What `package.json` does

`package.json` is the project manifest. npm reads it to learn the package name,
the entry point, scripts, and external packages this application needs. Its
relevant parts are:

```json
{
  "main": "server.js",
  "scripts": {
    "test": "node --check server.js && node --check script.js",
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

- **express** creates the HTTP server, parses JSON, registers routes, and
  sends responses.
- **cors** adds Cross-Origin Resource Sharing headers. The project enables
  CORS to support the optional `file://` page workflow. In a deployed app,
  restrict allowed origins to the actual website instead of allowing every
  origin.
- **mysql2** is the Node.js MySQL client. The application uses its promise API
  and a connection pool.
- `npm install` uses the manifest and lockfile to install packages into
  `node_modules/`.
- `npm start` runs the `start` script; here it is equivalent to `node
  server.js`.
- `npm test` performs JavaScript syntax checks. It is not a full automated
  integration test suite.
- `package-lock.json` records exact resolved dependency versions so installs
  are reproducible. Commit it with `package.json`; do not hand-edit it.

## How information moves through the application

1. **Capture in HTML:** Each form input has a `name`, `id`, and appropriate
   `type`. For example, an email input uses `type="email"`; the password uses
   `type="password"`. `required`, `maxlength`, and `minlength` provide quick
   browser checks and improve the form experience.
2. **Check in the browser:** On submit, `script.js` calls
   `event.preventDefault()` to prevent a page reload or native form submission.
   `reportValidity()` triggers browser constraint validation. The script then
   reads the named form controls and builds a JavaScript object.
3. **Serialize and send:** `JSON.stringify()` serializes that object as JSON.
   The browser uses `fetch()` with an HTTP method (`POST`, `PUT`, or `DELETE`),
   a URL, and, for create/update, the `Content-Type: application/json` header.
4. **Parse in Express:** `express.json({ limit: "16kb" })` parses JSON request
   bodies and makes the result available as `request.body`. Invalid JSON
   receives HTTP 400; an oversized JSON request receives HTTP 413.
5. **Validate again on the backend:** `validateUser()` verifies the body shape,
   types, non-empty trimmed values, maximum lengths, email format, and password
   rules. This is required even if the browser has already validated: clients
   can bypass browser checks and call the API directly.
6. **Access MySQL:** The route uses `pool.execute()` with `?` placeholders for
   values. Registration hashes the password before inserting it. The SQL
   database enforces its unique email constraint as a final safeguard.
7. **Return a result:** Express serializes a JSON response and sets an HTTP
   status. The browser checks the status and response body. On success it
   updates its in-memory DOM view; on failure it displays a message. The
   password is not kept in localStorage/sessionStorage and is not included in
   user-list or single-user responses.

### Frontend capture and browser validation

An excerpt from `index.html`:

```html
<form id="userForm" method="post">
    <input id="FirstName" name="FirstName" type="text"
           maxlength="100" required>
    <input id="emailId" name="emailId" type="email"
           maxlength="254" required>
    <input id="password" name="password" type="password"
           minlength="8" maxlength="128" required>
    <button id="submitButton" type="submit">Create user</button>
</form>
```

An excerpt from the submit handler in `script.js`:

```js
userForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!userForm.reportValidity()) {
        return;
    }

    const user = {
        FirstName: userForm.elements.FirstName.value,
        LastName: userForm.elements.LastName.value,
        emailId: userForm.elements.emailId.value,
        password: passwordInput.value
    };

    const result = await requestJson("/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user)
    });
});
```

`reportValidity()` checks the constraints declared in HTML. These checks are
helpful, but they are not a security boundary. The server independently
validates every value before database access.

### Frontend to backend: HTTP and JSON

The application uses HTTP, the request/response protocol between the browser
and server. When served by Node, the URL is
`http://localhost:3000`: `http` is the protocol, `localhost` is this computer,
and `3000` is the server port. When the page is opened as a local file, its
origin is `file://`, and `script.js` instead targets
`http://localhost:3000`.

The `requestJson()` helper sends the request, parses the JSON response, checks
`response.ok`, and turns network or API errors into visible messages:

```js
async function requestJson(url, options) {
    let response;
    try {
        response = await fetch(`${apiBase}${url}`, options);
    } catch (error) {
        throw new Error(`Cannot connect to the API at ${apiBase}.`);
    }

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.message || `Request failed (${response.status}).`);
    }
    return result;
}
```

Here, JSON is the data format, HTTP is the transport protocol, and `fetch()` is
the browser API that sends HTTP requests. The browser never opens a MySQL
connection.

### Express, Node.js, and where the server runs

`server.js` is a backend program executed by Node.js, not code that runs in the
browser. Express registers the HTTP routes and middleware:

```js
app.use(express.json({ limit: "16kb" }));
app.use(cors());

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

app.get("/script.js", (request, response) => {
    response.sendFile(path.join(__dirname, "script.js"));
});
```

The `/` route serves the initial page; `/script.js` serves the browser
JavaScript. Express also mounts the CRUD API routes described below. The
Node.js process listens on port 3000 after a successful MySQL connection.

### Backend validation and password hashing

The backend normalizes the email address, checks field values and sizes, and
rejects malformed or incomplete data before a query runs. For example:

```js
const firstName = FirstName.trim();
const normalizedEmail = emailId.trim().toLowerCase();

if (!firstName || !lastName || !normalizedEmail) {
    return { error: "First name, last name, and email are required." };
}
if (firstName.length > 100 || lastName.length > 100 ||
    normalizedEmail.length > 254) {
    return { error: "One or more fields exceed the allowed length." };
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { error: "Enter a valid email address." };
}
```

Passwords are sent transiently in the create request, then the backend derives
a salted scrypt hash before writing to MySQL. The original password should
never be saved to a database or logged. A production deployment must use
HTTPS/TLS so credentials are encrypted while in transit; hashing at rest does
not encrypt the network connection.

### Database calls, conditions, and loops

The backend uses `mysql2/promise`'s connection pool. A representative insert:

```js
const [result] = await pool.execute(
    "INSERT INTO users (FirstName, LastName, emailId, password) VALUES (?, ?, ?, ?)",
    [firstName, lastName, emailId, passwordHash]
);
```

Each `?` is bound to a value from the second argument. Parameterized queries
keep submitted values separate from SQL syntax, preventing values from being
interpreted as SQL commands.

Control flow handles both normal and exceptional cases:

- `if` conditions reject invalid data early and return a specific HTTP status
  (for example 400 for invalid input, 404 for a missing ID, or 409 for a
  duplicate email).
- In update mode, an `if (password)` branch selects an SQL statement that
  replaces the hash only when a new password was provided. Blank password on
  edit means keep the existing hash.
- `for...of` in `renderUsers()` iterates through returned records and creates
  one safe table row at a time. An empty-array `if` branch displays the
  empty-state message instead.
- `try/catch/finally` in the browser shows errors and re-enables buttons even
  after a failed request.
- `async`/`await` lets network and database operations complete without
  blocking the browser or Node event loop while each operation is pending.

Example frontend loop:

```js
for (const user of users) {
    const row = document.createElement("tr");
    // Create cells and set their textContent from this user.
    rows.appendChild(row);
}
```

User-provided values are assigned with `textContent`, not interpolated into
`innerHTML`, to avoid treating names or email as HTML markup.

## API routes and HTTP responses

| Method | Path | Action | Successful response |
| --- | --- | --- | --- |
| `GET` | `/users` | List users | `200`, JSON array |
| `GET` | `/users/:id` | Read one user's editable public fields | `200`, JSON object |
| `POST` | `/register` | Create user and password hash | `201`, JSON message and public user |
| `PUT` | `/users/:id` | Update name/email and optionally password | `200`, JSON message and public user |
| `DELETE` | `/users/:id` | Delete user | `200`, JSON message |

`:id` is a positive integer. Passwords are deliberately omitted from both
`GET` results and all mutation responses. Typical error responses are JSON:

| Status | Meaning |
| --- | --- |
| `400` | Invalid field, ID, or JSON body |
| `404` | Unknown API route or user ID |
| `409` | Email already exists |
| `413` | Request JSON exceeds the configured size limit |
| `500` | Unexpected server or database error |

The browser checks `response.ok`; a response with an error status is not shown
as a successful operation.

## Database documentation

See [DATABASE.md](./DATABASE.md) for the schema, each SQL operation, query
parameters, and safe database setup/reset guidance.

## Interview preparation

See [INTERVIEW_QUESTIONS.md](./INTERVIEW_QUESTIONS.md) for full-stack
questions and sample answers based on this implementation.

## Verification

Run the syntax checks:

```bash
npm test
```

On Windows PowerShell, if script execution policy blocks `npm.ps1`, use:

```powershell
npm.cmd test
```

This checks JavaScript syntax only. A complete manual CRUD check requires the
MySQL service and database to be available, then testing create, refresh/list,
edit (with and without changing password), and delete in the browser.
