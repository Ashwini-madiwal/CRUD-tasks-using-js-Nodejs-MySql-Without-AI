const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const path = require("node:path");
const { randomBytes, scrypt } = require("node:crypto");
const { promisify } = require("node:util");

const app = express();
const scryptAsync = promisify(scrypt);
const port = Number(process.env.PORT) || 3000;
const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud-task",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.use(express.json({ limit: "16kb" }));
app.use(cors());

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

app.get("/script.js", (request, response) => {
    response.sendFile(path.join(__dirname, "script.js"));
});

function validateUser(body, requirePassword) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Request body must be a JSON object." };
    }

    const { FirstName, LastName, emailId, password } = body;
    if (typeof FirstName !== "string" || typeof LastName !== "string" ||
        typeof emailId !== "string") {
        return { error: "First name, last name, and email are required." };
    }

    const firstName = FirstName.trim();
    const lastName = LastName.trim();
    const normalizedEmail = emailId.trim().toLowerCase();
    if (!firstName || !lastName || !normalizedEmail) {
        return { error: "First name, last name, and email are required." };
    }
    if (firstName.length > 100 || lastName.length > 100 || normalizedEmail.length > 254) {
        return { error: "One or more fields exceed the allowed length." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { error: "Enter a valid email address." };
    }

    const user = { firstName, lastName, emailId: normalizedEmail };
    if (requirePassword || (password !== undefined && password !== "")) {
        if (typeof password !== "string" || password.length < 8 || password.length > 128) {
            return { error: "Password must be between 8 and 128 characters." };
        }
        user.password = password;
    } else if (password !== undefined && typeof password !== "string") {
        return { error: "Password must be text." };
    }

    return { user };
}

function parseUserId(value) {
    if (!/^[1-9]\d*$/.test(value)) {
        return null;
    }
    const id = Number(value);
    return Number.isSafeInteger(id) && id <= 4294967295 ? id : null;
}

async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const hash = await scryptAsync(password, salt, 64);
    return `${salt}:${hash.toString("hex")}`;
}

app.get("/users", async (request, response) => {
    const [users] = await pool.execute(
        "SELECT id, FirstName, LastName, emailId FROM users ORDER BY id DESC"
    );
    response.json(users);
});

app.get("/users/:id", async (request, response) => {
    const id = parseUserId(request.params.id);
    if (id === null) {
        return response.status(400).json({ message: "User ID must be a positive integer." });
    }

    const [users] = await pool.execute(
        "SELECT id, FirstName, LastName, emailId FROM users WHERE id = ?",
        [id]
    );
    if (users.length === 0) {
        return response.status(404).json({ message: "User not found." });
    }
    response.json(users[0]);
});

app.post("/register", async (request, response) => {
    const validation = validateUser(request.body, true);
    if (validation.error) {
        return response.status(400).json({ message: validation.error });
    }

    const { firstName, lastName, emailId, password } = validation.user;
    const passwordHash = await hashPassword(password);
    const [result] = await pool.execute(
        "INSERT INTO users (FirstName, LastName, emailId, password) VALUES (?, ?, ?, ?)",
        [firstName, lastName, emailId, passwordHash]
    );
    response.status(201).json({
        message: "User registered successfully.",
        user: { id: result.insertId, FirstName: firstName, LastName: lastName, emailId }
    });
});

app.put("/users/:id", async (request, response) => {
    const id = parseUserId(request.params.id);
    if (id === null) {
        return response.status(400).json({ message: "User ID must be a positive integer." });
    }

    const validation = validateUser(request.body, false);
    if (validation.error) {
        return response.status(400).json({ message: validation.error });
    }

    const { firstName, lastName, emailId, password } = validation.user;
    const values = [firstName, lastName, emailId];
    let updateSql =
        "UPDATE users SET FirstName = ?, LastName = ?, emailId = ? WHERE id = ?";
    if (password) {
        updateSql =
            "UPDATE users SET FirstName = ?, LastName = ?, emailId = ?, password = ? WHERE id = ?";
        values.push(await hashPassword(password));
    }
    values.push(id);

    const [result] = await pool.execute(updateSql, values);
    if (result.affectedRows === 0) {
        const [users] = await pool.execute("SELECT id FROM users WHERE id = ?", [id]);
        if (users.length === 0) {
            return response.status(404).json({ message: "User not found." });
        }
    }

    response.json({
        message: "User updated successfully.",
        user: { id, FirstName: firstName, LastName: lastName, emailId }
    });
});

app.delete("/users/:id", async (request, response) => {
    const id = parseUserId(request.params.id);
    if (id === null) {
        return response.status(400).json({ message: "User ID must be a positive integer." });
    }

    const [result] = await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
        return response.status(404).json({ message: "User not found." });
    }
    response.json({ message: "User deleted successfully." });
});

app.use((request, response) => {
    response.status(404).json({ message: "API endpoint not found." });
});

app.use((error, request, response, next) => {
    if (error.type === "entity.parse.failed") {
        return response.status(400).json({ message: "Request body must be valid JSON." });
    }
    if (error.type === "entity.too.large") {
        return response.status(413).json({ message: "Request body is too large." });
    }
    if (error.code === "ER_DUP_ENTRY") {
        return response.status(409).json({ message: "That email is already registered." });
    }

    console.error("Request failed:", error);
    response.status(500).json({ message: "Internal server error." });
});

async function startServer() {
    try {
        await pool.query("SELECT 1");
        console.log("Connected to MySQL.");
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    } catch (error) {
        console.error("Could not connect to MySQL:", error.message);
        await pool.end();
        process.exitCode = 1;
    }
}

startServer();
