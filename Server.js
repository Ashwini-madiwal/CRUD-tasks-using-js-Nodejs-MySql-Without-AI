const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("node:path");
const { randomBytes, scrypt } = require("node:crypto");
const { promisify } = require("node:util");

const app = express();
const scryptAsync = promisify(scrypt);
const port = Number(process.env.PORT) || 3000;
const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud-task"
});

app.use(express.json());
app.use(cors());

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

app.get("/script.js", (request, response) => {
    response.sendFile(path.join(__dirname, "script.js"));
});

app.get("/users.html", (request, response) => {
    response.sendFile(path.join(__dirname, "users.html"));
});

app.get("/users.js", (request, response) => {
    response.sendFile(path.join(__dirname, "users.js"));
});

app.get("/users", (request, response) => {
    const selectSql =
        "SELECT id, FirstName, LastName, emailId FROM users ORDER BY id DESC";

    db.query(selectSql, (error, users) => {
        if (error) {
            console.error("Could not retrieve users:", error);
            return response.status(500).json({ message: "Could not retrieve users." });
        }

        response.status(200).json(users);
    });
});

app.post("/register", async (request, response) => {
    const { FirstName, LastName, emailId, password } = request.body || {};
    const values = [FirstName, LastName, emailId, password];

    if (values.some((value) => typeof value !== "string" || value.trim() === "")) {
        return response.status(400).json({
            message: "First name, last name, email, and password are required."
        });
    }

    const firstName = FirstName.trim();
    const lastName = LastName.trim();
    const normalizedEmail = emailId.trim();

    if (firstName.length > 100 || lastName.length > 100 ||
        normalizedEmail.length > 254 || password.length > 128) {
        return response.status(400).json({
            message: "One or more fields exceed the allowed length."
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return response.status(400).json({ message: "Enter a valid email address." });
    }

    let passwordHash;
    try {
        const salt = randomBytes(16).toString("hex");
        const hash = await scryptAsync(password, salt, 64);
        passwordHash = `${salt}:${hash.toString("hex")}`;
    } catch (error) {
        console.error("Could not hash the registration password:", error);
        return response.status(500).json({ message: "Could not register user." });
    }

    const insertSql =
        "INSERT INTO users (FirstName, LastName, emailId, password) VALUES (?, ?, ?, ?)";

    db.query(insertSql, [firstName, lastName, normalizedEmail, passwordHash], (error) => {
        if (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return response.status(409).json({ message: "That email is already registered." });
            }

            console.error("Could not register user:", error);
            return response.status(500).json({ message: "Could not register user." });
        }

        response.status(201).json({ message: "User registered successfully." });
    });
});

app.use((error, request, response, next) => {
    if (error.type === "entity.parse.failed") {
        return response.status(400).json({ message: "Request body must be valid JSON." });
    }

    console.error("Request failed:", error);
    response.status(500).json({ message: "Internal server error." });
});

db.connect((error) => {
    if (error) {
        console.error("Could not connect to MySQL:", error.message);
        db.destroy();
        process.exitCode = 1;
        return;
    }

    console.log("Connected to MySQL.");
    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
});
