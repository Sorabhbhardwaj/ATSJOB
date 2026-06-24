document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const errorMessage = document.getElementById("error-message");

    // Route Guard: Kick out unauthorized users
    if (!token || !user || user.role !== "candidate") {
        alert("Unauthorized access. Please login first.");
        window.location.href = "/index.html"; 
        return;
    }

    const profileForm = document.getElementById("profileForm");

    profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorMessage.textContent = ""; 

        const title = document.getElementById("title").value;
        const skillsRaw = document.getElementById("skills").value;
        const bio = document.getElementById("bio").value;

        // Convert comma-separated string to an array of trimmed strings
        const skillsArray = skillsRaw.split(",")
            .map(skill => skill.trim())
            .filter(skill => skill.length > 0);

        try {
            const response = await fetch("/user/candidateprofile", { 
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}` 
                },
                body: JSON.stringify({
                    headline: title,
                    bio: bio,
                    skills: skillsArray
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to save profile");
            }

            alert("Profile saved successfully!");
            window.location.href = "/candidatedashboard.html"; 

        } catch (err) {
            console.error(err);
            errorMessage.textContent = err.message;
        }
    });
});