const userForm = document.getElementById("userForm");
const formTitle = document.getElementById("form-title");
const formStatus = document.getElementById("formStatus");
const listStatus = document.getElementById("listStatus");
const userCount = document.getElementById("userCount");
const usersTableBody = document.getElementById("usersTableBody");
const refreshUsersButton = document.getElementById("refreshUsers");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");
const passwordInput = document.getElementById("password");
const passwordHint = document.getElementById("passwordHint");
const apiBase = window.location.protocol === "file:"
    ? "http://localhost:3000"
    : window.location.origin;
let editingUserId = null;

function setStatus(element, message, kind) {
    element.textContent = message;
    element.dataset.kind = kind || "";
}

async function requestJson(url, options) {
    let response;
    try {
        response = await fetch(`${apiBase}${url}`, options);
    } catch (error) {
        throw new Error(
            `Cannot connect to the API at ${apiBase}. Start the backend with "node server.js" and confirm MySQL is running. (${error.message})`
        );
    }
    let result;
    try {
        result = await response.json();
    } catch (error) {
        throw new Error(response.ok
            ? "The server returned an invalid response."
            : `The request failed (${response.status}).`);
    }

    if (!response.ok) {
        throw new Error(result && result.message
            ? result.message
            : `The request failed (${response.status}).`);
    }
    return result;
}

function renderUsers(users) {
    usersTableBody.replaceChildren();
    userCount.textContent = `${users.length} ${users.length === 1 ? "person" : "people"}`;

    if (users.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 3;
        cell.className = "empty-cell";
        cell.textContent = "No users yet. Add the first person using the form.";
        row.appendChild(cell);
        usersTableBody.appendChild(row);
        return;
    }

    const rows = document.createDocumentFragment();
    for (const user of users) {
        const row = document.createElement("tr");
        const name = document.createElement("td");
        name.className = "name-cell";
        name.textContent = `${user.FirstName} ${user.LastName}`;
        const email = document.createElement("td");
        email.textContent = user.emailId;

        const actions = document.createElement("td");
        const actionGroup = document.createElement("div");
        actionGroup.className = "actions";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "button button-secondary button-small";
        editButton.dataset.action = "edit";
        editButton.dataset.id = String(user.id);
        editButton.textContent = "Edit";
        editButton.setAttribute("aria-label", `Edit ${user.FirstName} ${user.LastName}`);
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button button-danger button-small";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = String(user.id);
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute("aria-label", `Delete ${user.FirstName} ${user.LastName}`);
        actionGroup.append(editButton, deleteButton);
        actions.appendChild(actionGroup);
        row.append(name, email, actions);
        rows.appendChild(row);
    }
    usersTableBody.appendChild(rows);
}

async function loadUsers() {
    refreshUsersButton.disabled = true;
    setStatus(listStatus, "Loading users...", "");
    try {
        const users = await requestJson("/users");
        if (!Array.isArray(users)) {
            throw new Error("The server returned an invalid user list.");
        }
        renderUsers(users);
        setStatus(listStatus, "", "");
        return true;
    } catch (error) {
        console.error("Could not load users:", error);
        usersTableBody.replaceChildren();
        userCount.textContent = "Unavailable";
        setStatus(listStatus, error.message || "Could not connect to the server.", "error");
        return false;
    } finally {
        refreshUsersButton.disabled = false;
    }
}

function setEditing(user) {
    editingUserId = user.id;
    userForm.elements.FirstName.value = user.FirstName;
    userForm.elements.LastName.value = user.LastName;
    userForm.elements.emailId.value = user.emailId;
    passwordInput.value = "";
    passwordInput.required = false;
    passwordInput.placeholder = "Leave blank to keep current password";
    passwordHint.textContent = "Leave blank to keep the current password, or enter a new one.";
    formTitle.textContent = "Edit person";
    submitButton.textContent = "Save changes";
    cancelEditButton.hidden = false;
    setStatus(formStatus, `Editing ${user.FirstName} ${user.LastName}.`, "");
    userForm.elements.FirstName.focus();
}

function resetForm() {
    editingUserId = null;
    userForm.reset();
    passwordInput.required = true;
    passwordInput.placeholder = "At least 8 characters";
    passwordHint.textContent = "Password is securely hashed and never shown in the directory.";
    formTitle.textContent = "Add a person";
    submitButton.textContent = "Create user";
    cancelEditButton.hidden = true;
    setStatus(formStatus, "", "");
}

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
    if (editingUserId !== null && user.password === "") {
        delete user.password;
    }

    submitButton.disabled = true;
    cancelEditButton.disabled = true;
    setStatus(formStatus, editingUserId === null ? "Creating user..." : "Saving changes...", "");
    try {
        const isEditing = editingUserId !== null;
        const url = isEditing ? `/users/${editingUserId}` : "/register";
        const result = await requestJson(url, {
            method: isEditing ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(user)
        });
        resetForm();
        setStatus(formStatus, result.message || "User saved successfully.", "success");
        await loadUsers();
    } catch (error) {
        console.error("Could not save user:", error);
        setStatus(formStatus, error.message || "Could not save user.", "error");
    } finally {
        submitButton.disabled = false;
        cancelEditButton.disabled = false;
    }
});

usersTableBody.addEventListener("click", async (event) => {
    if (!(event.target instanceof Element)) {
        return;
    }
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const id = button.dataset.id;
    if (button.dataset.action === "edit") {
        try {
            const user = await requestJson(`/users/${id}`);
            setEditing(user);
        } catch (error) {
            console.error("Could not load user:", error);
            setStatus(listStatus, error.message || "Could not load user.", "error");
        }
        return;
    }

    if (button.dataset.action === "delete" &&
        window.confirm("Delete this user? This action cannot be undone.")) {
        button.disabled = true;
        setStatus(listStatus, "Deleting user...", "");
        try {
            const result = await requestJson(`/users/${id}`, { method: "DELETE" });
            if (editingUserId !== null && String(editingUserId) === id) {
                resetForm();
            }
            if (await loadUsers()) {
                setStatus(listStatus, result.message || "User deleted successfully.", "success");
            }
        } catch (error) {
            console.error("Could not delete user:", error);
            setStatus(listStatus, error.message || "Could not delete user.", "error");
        } finally {
            button.disabled = false;
        }
    }
});

refreshUsersButton.addEventListener("click", loadUsers);
cancelEditButton.addEventListener("click", resetForm);
loadUsers();
