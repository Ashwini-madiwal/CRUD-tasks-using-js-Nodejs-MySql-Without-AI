# Database guide

This application uses MySQL for durable user data. The Node.js server connects
to it with the `mysql2/promise` package. The browser does not connect to MySQL:
all SQL runs on the backend in `server.js`.

## Connection settings

The connection pool reads configuration from environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `DB_HOST` | `localhost` | MySQL server host |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | empty string | MySQL user's password |
| `DB_NAME` | `crud-task` | Database/schema |

Set these variables in the shell that will run `node server.js`. Do not put
real database credentials in source code or commit them to Git. `.env` files
are ignored by `.gitignore`; this project does not currently load `.env`
automatically.

## Create the database and table

Run this setup SQL once in MySQL Workbench or a MySQL command-line client:

```sql
CREATE DATABASE IF NOT EXISTS `crud-task`;
USE `crud-task`;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    emailId VARCHAR(254) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
);
```

### Schema explained

| Column | SQL type / rule | Purpose |
| --- | --- | --- |
| `id` | `INT UNSIGNED`, primary key, auto-increment | Stable numeric identifier for each record |
| `FirstName` | `VARCHAR(100) NOT NULL` | Required first name |
| `LastName` | `VARCHAR(100) NOT NULL` | Required last name |
| `emailId` | `VARCHAR(254) NOT NULL UNIQUE` | Required normalized email; unique constraint prevents duplicate addresses |
| `password` | `VARCHAR(255) NOT NULL` | Salted scrypt hash, not the original password |

`NOT NULL` prevents omitted values at the database layer. The unique constraint
is authoritative even when two simultaneous requests both pass application
validation. The API translates MySQL's duplicate-entry error into HTTP 409.

The schema's column names preserve the project's existing capitalized
`FirstName` and `LastName` fields. SQL identifiers are not request data;
user-supplied values are bound separately.

## Queries used by the application

Every query below is executed by `pool.execute(sql, values)`. `?` markers are
bound to values by `mysql2`; never construct SQL by concatenating values
submitted by a user.

### Check database connectivity

At startup:

```sql
SELECT 1;
```

This is a minimal connectivity check. The server begins listening only if this
query succeeds. It does not create the schema or table; create them before
starting the application.

### Read all public user fields

```sql
SELECT id, FirstName, LastName, emailId
FROM users
ORDER BY id DESC;
```

This serves `GET /users`. The explicit column list intentionally excludes
`password`. `ORDER BY id DESC` displays newer records first.

### Read one user for editing

```sql
SELECT id, FirstName, LastName, emailId
FROM users
WHERE id = ?;
```

The route binds the parsed positive integer ID to the placeholder. If no row
matches, it returns HTTP 404. The password hash is not returned to the browser.

### Create a user

```sql
INSERT INTO users (FirstName, LastName, emailId, password)
VALUES (?, ?, ?, ?);
```

The server validates fields, normalizes the email to lowercase, hashes the
password with a fresh random salt, and binds those values. `mysql2` returns
`insertId`, which the API includes in the public response.

Example parameter mapping:

```js
const [result] = await pool.execute(
    "INSERT INTO users (FirstName, LastName, emailId, password) VALUES (?, ?, ?, ?)",
    [firstName, lastName, emailId, passwordHash]
);
```

The request's plaintext password is never used as a SQL value.

### Update user fields

When an edit does not include a new password:

```sql
UPDATE users
SET FirstName = ?, LastName = ?, emailId = ?
WHERE id = ?;
```

When the edit includes a new password, the backend hashes it and uses:

```sql
UPDATE users
SET FirstName = ?, LastName = ?, emailId = ?, password = ?
WHERE id = ?;
```

The first SQL statement deliberately leaves the existing password hash alone.
If the update affects zero rows, the application checks whether the ID exists:
an unknown ID returns HTTP 404; an existing record with unchanged values is
still a successful update.

### Delete a user

```sql
DELETE FROM users
WHERE id = ?;
```

The API binds the validated ID. If `affectedRows` is zero, there was no matching
record and the API returns HTTP 404. Otherwise it returns HTTP 200.

### Check whether an ID exists after a no-op update

```sql
SELECT id
FROM users
WHERE id = ?;
```

This distinguishes a valid update where values were unchanged from an update
that referenced an ID that does not exist.

## CRUD-to-query map

| CRUD action | HTTP request | SQL action |
| --- | --- | --- |
| Create | `POST /register` | `INSERT INTO users ...` |
| Read list | `GET /users` | `SELECT ... FROM users ORDER BY ...` |
| Read one | `GET /users/:id` | `SELECT ... WHERE id = ?` |
| Update | `PUT /users/:id` | `UPDATE ... WHERE id = ?` |
| Delete | `DELETE /users/:id` | `DELETE ... WHERE id = ?` |

## Check records manually

In MySQL Workbench, select the database and run:

```sql
USE `crud-task`;
SELECT id, FirstName, LastName, emailId, password
FROM users
ORDER BY id DESC;
```

The final query includes the hash only for database administration/learning.
Do not expose password hashes in an application API, browser page, logs, or
screenshots. To inspect records without even selecting the hash, use:

```sql
SELECT id, FirstName, LastName, emailId
FROM users
ORDER BY id DESC;
```

## Optional development cleanup

To delete one known test row, verify its ID or email first, then run a
parameterized delete from the application or a carefully targeted SQL command:

```sql
DELETE FROM users WHERE emailId = 'known-test-address@example.test';
```

This is permanent. Do not run broad deletes or drop the database if it contains
data you need.

## Password storage and connection safety

For each password, `server.js` creates a cryptographically random salt and
derives a 64-byte scrypt hash. The database stores a string containing the salt
and hash. Passwords cannot be recovered from that stored value; a real
authentication system would recompute a hash with the stored salt and compare
it in constant time.

The current app is a local learning project, not a complete authentication
system. In production, use HTTPS/TLS, restricted database privileges,
environment-based secrets, backups, rate limits, and carefully scoped CORS.
