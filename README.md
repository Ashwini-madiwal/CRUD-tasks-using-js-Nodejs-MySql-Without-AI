# CRUD tasks using JavaScript, Node.js, and MySQL

## Setup

Run these commands from Git Bash:

```bash
cd "/d/Nighan2 Labs/CRUD-tasks-using-js-Nodejs-MySql-Without-AI"
npm install
```

Create the database and table in MySQL:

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

The app uses `localhost`, MySQL user `root`, an empty password, and database
`crud-task` by default. Set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`
environment variables if your MySQL configuration differs.

## Run

```bash
npm start
```

Open <http://localhost:3000>. The server must be able to connect to MySQL before
it starts listening. Registration passwords are stored as salted hashes.

## Retrieve users

Open <http://localhost:3000/users.html> to view registered users. The page sends
a `GET /users` request, and the API returns an array of user records as JSON.
Passwords are never included in the response. Use the page's **Refresh list**
button to request the list again.
