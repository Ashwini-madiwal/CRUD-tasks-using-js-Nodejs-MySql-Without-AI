# Full-stack CRUD interview questions and answers

These questions use this project as the example: a browser form and directory,
JavaScript `fetch()` requests, a Node.js/Express API, and a MySQL database
accessed with `mysql2`.

## Architecture and HTTP

### 1. Describe the application's architecture.

The browser renders `index.html` and runs `script.js`. The browser sends
HTTP/JSON requests to routes in the Node.js/Express process in `server.js`.
Express validates each request and calls MySQL using the `mysql2/promise`
connection pool. MySQL stores the data and returns query results to Express.
Express returns JSON and an HTTP status to the browser. The browser then
updates the page without navigating away.

### 2. What is the difference between Node.js and Express?

Node.js is the JavaScript runtime that executes backend JavaScript outside the
browser. Express is a package running on Node.js that provides convenient
middleware, routing, request parsing, and response helpers. Express does not
replace Node; it runs on it.

### 3. What is an API endpoint in this application?

An endpoint is an HTTP method and URL handled by the backend. For example,
`GET /users` retrieves the directory, while `POST /register` creates a record.
The HTTP method communicates the operation; the URL identifies the resource or
action.

### 4. Why use different HTTP methods for CRUD?

`POST` creates a resource, `GET` reads it, `PUT` updates the selected user,
and `DELETE` removes it. Using conventional methods makes the API easier to
understand and lets clients and tools infer the intended operation. A `GET`
should not make database changes.

### 5. What is the difference between HTTP and JSON?

HTTP is the protocol used to send requests and responses. JSON is a format for
representing structured data in the HTTP body. `fetch()` sends HTTP; the
`Content-Type: application/json` header identifies a JSON request body, and
`JSON.stringify()` serializes a JavaScript object into JSON text.

### 6. What does `localhost:3000` mean?

`localhost` identifies the same computer that runs the browser, and `3000` is
the TCP port where this Node.js server listens. `http://` indicates the
transport protocol. The API only responds while the Node server is running.

### 7. Why is CORS used?

CORS (Cross-Origin Resource Sharing) is a browser-enforced policy. The project
uses the `cors` middleware to permit the optional local `file://` page to call
the API at `localhost:3000`. If the page and API are deployed on different
origins, the API must allow the intended website origin. A production app
should not use an unrestricted policy without a reason.

## Frontend behavior and validation

### 8. How is form data captured?

The HTML inputs have identifiers and form names. The submit handler reads their
`.value` properties and constructs a JavaScript object containing
`FirstName`, `LastName`, `emailId`, and, for registration, `password`.
`JSON.stringify()` serializes the object for the API request.

### 9. Why call `event.preventDefault()`?

Submitting an HTML form normally performs a browser navigation and sends
form-encoded data. The handler calls `preventDefault()` so it can validate and
send JSON with `fetch()` instead, keeping create and edit in the same page.

### 10. What does browser-side validation do?

Input attributes such as `required`, `type="email"`, `minlength`, and
`maxlength` provide immediate feedback before sending. `reportValidity()`
asks the browser to check these constraints. They improve the user experience,
but a client can bypass them, so they cannot replace server validation.

### 11. Why validate again on the backend?

The backend is the trust boundary. A user can send requests without this
frontend, change JavaScript, or invoke the API with a command-line client. The
backend must check types, required and trimmed values, maximum lengths, email
format, password length, and IDs before using data in a query.

### 12. How does the page avoid XSS when showing names?

It creates DOM elements and assigns submitted or database values with
`textContent`. This treats values as text rather than parsing them as HTML.
Using `innerHTML` with untrusted names or emails could turn markup into
executable content.

### 13. How are API errors displayed?

The shared `requestJson()` function catches a network failure, parses JSON,
checks `response.ok`, and throws a useful error when the request fails.
Event-handler `try/catch` blocks log the failure and update an accessible
status element. `finally` blocks re-enable buttons, including after errors.

### 14. Where does frontend state live?

The current form values live in HTML controls; the edit ID is held in the
JavaScript variable `editingUserId`; the rendered directory lives in the DOM.
The application does not persist users or passwords in browser storage.
MySQL is the durable source of truth, and the page reloads the list from
`GET /users`.

## Control flow and asynchronous JavaScript

### 15. Why use `async` and `await`?

Network and database operations take time. `await` makes the code read in
sequence while allowing the runtime to continue handling other work while an
operation is pending. The user interface does not have to block while waiting
for an API response.

### 16. How are conditions used in the CRUD flow?

Conditions validate request inputs and select behavior. For example, the
server returns early with HTTP 400 when data is invalid; the update route
chooses whether to update the password hash depending on whether a new
password was provided; and an empty database result returns HTTP 404. On the
frontend, an empty users array renders an empty-state row instead of looping
over records.

### 17. Where are loops used?

`renderUsers()` uses `for...of` to iterate over the array returned by
`GET /users`. Each iteration creates a table row and its cells. A
`DocumentFragment` collects the rows and appends them together to reduce
repeated DOM updates.

### 18. Why disable buttons while submitting?

Disabling the submit or refresh button prevents accidental repeated clicks
while a request is pending. A `finally` block restores the enabled state so
the control is not left disabled if the request fails.

## Backend and database

### 19. What does Express JSON middleware do?

`express.json({ limit: "16kb" })` reads JSON request bodies, parses them, and
sets `request.body`. It also limits body size. Malformed JSON is handled as
HTTP 400 and an oversized body as HTTP 413.

### 20. Why use parameterized SQL?

The backend calls `pool.execute(sql, values)` with `?` markers. MySQL receives
SQL structure and values separately, so a supplied name or email is treated as
data, not executable SQL. This mitigates SQL injection through value fields.

### 21. What is a connection pool?

A pool manages a set of reusable database connections. The server can execute
queries without opening a fresh TCP connection for every request. This
application configures a maximum of 10 connections and waits when those
connections are busy.

### 22. How does the schema prevent duplicate email addresses?

`emailId` is declared `UNIQUE` and `NOT NULL`. The backend normalizes emails to
lowercase and attempts the insert/update. MySQL enforces uniqueness even if
concurrent requests race; the Express error handler maps a duplicate-entry
error to HTTP 409.

### 23. What does `affectedRows` mean?

For `UPDATE` and `DELETE`, MySQL reports how many rows were changed or removed.
The API uses `affectedRows` to detect a missing user. For an update, zero
changed rows can also mean the row existed but already had those exact values,
so the route checks whether the ID exists before deciding to return 404.

### 24. How does password storage work?

The server generates a fresh random salt and derives a hash with Node.js
`scrypt` before inserting or changing the password. Only the salt and derived
hash are stored. API responses select only public columns and never return the
hash. In a real login flow, the submitted password would be re-derived using
the stored salt and verified with a constant-time comparison.

### 25. Is password hashing the same as HTTPS?

No. Hashing protects the database value if stored records are exposed; HTTPS
encrypts data while it travels between browser and server. This local project
uses HTTP and should only be used as a local learning app. A real deployment
must use HTTPS/TLS.

### 26. Which database operations implement CRUD?

Create uses `INSERT`, read uses `SELECT`, update uses `UPDATE`, and delete uses
`DELETE`. The `id` primary key identifies a specific record. See
[DATABASE.md](./DATABASE.md) for each query, its parameters, and schema details.

## Dependencies and operations

### 27. What is `package.json` for?

It describes the npm project: its package name, entry point, scripts, and
dependencies (`express`, `cors`, and `mysql2`). `npm install` uses it and
`package-lock.json` to install dependencies. `npm start` runs the declared
start script.

### 28. Why commit `package-lock.json`?

It records the exact dependency versions npm resolved, including transitive
dependencies. This makes team and deployment installs more reproducible.
Change dependencies through npm and commit the resulting manifest and lockfile
together.

### 29. What is checked by `npm test`?

The current test script runs `node --check` on `server.js` and `script.js`. It
detects JavaScript syntax errors; it does not exercise HTTP behavior or database
queries. A production project should add automated API and database tests.

### 30. What happens if MySQL is unavailable at startup?

`startServer()` checks the pool with `SELECT 1` before calling `app.listen()`.
If the query fails, it reports the connection error and sets a failing process
exit code. The browser cannot successfully use the API until both the MySQL
service and Node server are available.
