const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

// toggle forms
loginBtn.onclick = () => {
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");

    loginBtn.classList.add("active");
    signupBtn.classList.remove("active");
};

signupBtn.onclick = () => {
    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    signupBtn.classList.add("active");
    loginBtn.classList.remove("active");
};

//
// SIGNUP
//
signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("signupName").value;
    const email = document.getElementById("signupEmail").value;
    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const role = document.getElementById("role").value;

    if (password !== confirmPassword) {
        alert("Passwords do not match");
        return;
    }

    const data = {
        name,
        email,
        password,
        role
    };

    try {
        const res = await fetch("http://localhost:3000/user/signup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await res.json();
        alert(result.message);
        signupForm.reset();
        if (res.ok) {
            // 3. Dynamically route based on selected role
            if (role === "candidate") {
                window.location.href = "/candidate.html"; 
            } else if (role === "recruiter") {
                window.location.href = "/recruiterdashboard.html"; // Or whatever your recruiter file is named
            }
            
            signupForm.reset();
        }

    } catch (err) {
        console.log(err);
        alert("Signup failed");
    }
});

//
// LOGIN
//
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    const data = {
        email,
        password
    };

    try {
        const res = await fetch("http://localhost:3000/user/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await res.json();
        console.log("LOGIN RESPONSE:", result);

        // LOGIN FAILED
        if (!result.token) {
            alert(result.message || "Login failed");
            return;
        }

        // STORE AUTH DATA
        localStorage.setItem("token", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));

        alert("Login successful");

        const role = result.user.role;
        const isProfileComplete = result.profileComplete;

        if (role === "candidate") {
            console.log("Redirecting to candidate form...");
            if (isProfileComplete === false) {
                window.location.href = "/candidate.html";
            } else {
                window.location.href = "/candidatedashboard.html";
            }
        }
        else if (role === "recruiter") {
            window.location.href = "/recruiter.html";
        }
        else if (role === "admin") {
            window.location.href = "/admin.html";
        }
        else {
            window.location.href = "/";
        }

    } catch (err) {
        console.log(err);
        alert("Login failed");
    }
});
