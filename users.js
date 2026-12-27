const usersTableBody = document.getElementById("usersTableBody");
const usersStatus = document.getElementById("usersStatus");
const refreshUsersButton = document.getElementById("refreshUsers");
const apiBase = window.location.protocol === "file:"
    ? "http://localhost:3000"
    : window.location.origin;

async function loadUsers() {
    refreshUsersButton.disabled = true;
    usersStatus.textContent = "Loading users...";

    try {
        const response = await fetch(`${apiBase}/users`, { method: "GET" });
        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Could not load users.");
        }
        if (!Array.isArray(users)) {
            throw new Error("The server returned an invalid user list.");
        }

        usersTableBody.replaceChildren();
        if (users.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 4;
            cell.textContent = "No users found.";
            row.appendChild(cell);
            usersTableBody.appendChild(row);
            usersStatus.textContent = "No users found.";
            return;
        }

        const rows = document.createDocumentFragment();
        for (const user of users) {
            const row = document.createElement("tr");
            for (const value of [user.id, user.FirstName, user.LastName, user.emailId]) {
                const cell = document.createElement("td");
                cell.textContent = value == null ? "" : String(value);
                row.appendChild(cell);
            }
            rows.appendChild(row);
        }

        usersTableBody.appendChild(rows);
        usersStatus.textContent = `Loaded ${users.length} user(s).`;
    } catch (error) {
        console.error("Could not load users:", error);
        usersTableBody.replaceChildren();
        usersStatus.textContent = error.message || "Could not connect to the server.";
    } finally {
        refreshUsersButton.disabled = false;
    }
}

refreshUsersButton.addEventListener("click", loadUsers);
loadUsers();
