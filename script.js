const registrationForm = document.getElementById("RegId");
const registrationStatus = document.getElementById("registrationStatus");
const apiBase = window.location.protocol === "file:"
    ? "http://localhost:3000"
    : window.location.origin;

registrationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const userData = {
        FirstName: document.getElementById("FirstName").value,
        LastName: document.getElementById("LastName").value,
        emailId: document.getElementById("emailId").value,
        password: document.getElementById("password").value
    };

    const submitButton = registrationForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    registrationStatus.textContent = "Registering...";

    try {
        const response = await fetch(`${apiBase}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData)
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Registration failed.");
        }

        registrationStatus.textContent = result.message;
        registrationForm.reset();
    } catch (error) {
        console.error("Registration failed:", error);
        registrationStatus.textContent = error.message || "Could not reach the server.";
    } finally {
        submitButton.disabled = false;
    }
});
