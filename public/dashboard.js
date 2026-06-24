document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const jobList = document.getElementById("jobList");

    // 1. Router Guard
    if (!token || !user || user.role !== "candidate") {
        alert("Unauthorized. Please log in first.");
        window.location.href = "/index.html";
        return;
    }

    // Logout handling
    document.getElementById("logoutBtn").onclick = () => {
        localStorage.clear();
        window.location.href = "/index.html";
    };

    // 2. Fetch Available Jobs from Backend
    try {
        const response = await fetch("/user/availablejobs", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const jobs = await response.json();

        if (jobs.length === 0) {
            jobList.innerHTML = "<p>No job openings available at the moment.</p>";
            return;
        }

        // 3. Render Job Cards dynamically
        jobList.innerHTML = jobs.map(job => `
            <div class="job-card">
                <h3>${job.title}</h3>
                <div class="company-name">🏢 ${job.company_name}</div>
                <div class="job-details">
                    <p><strong>Location:</strong> ${job.location || 'Remote'}</p>
                    <p><strong>Type:</strong> ${job.job_type}</p>
                    <p><strong>Exp Required:</strong> ${job.min_experience} Years</p>
                </div>
                <button class="apply-btn" onclick="applyForJob(${job.job_id}, this)">
                    Apply Now
                </button>
            </div>
        `).join("");

    } catch (err) {
        console.error(err);
        jobList.innerHTML = "<p style='color:red;'>Error loading job portal data.</p>";
    }
});

// 4. Handle Job Application Request
async function applyForJob(jobId, buttonElement) {
    const token = localStorage.getItem("token");

    try {
        buttonElement.disabled = true;
        buttonElement.textContent = "Applying...";

        const response = await fetch("/user/apply", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ jobId })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to apply");
        }

        alert("Application submitted successfully!");
        buttonElement.textContent = "Applied";
        buttonElement.style.backgroundColor = "#6c757d";

    } catch (err) {
        alert(err.message);
        buttonElement.disabled = false;
        buttonElement.textContent = "Apply Now";
    }
}