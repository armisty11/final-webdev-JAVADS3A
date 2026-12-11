document.addEventListener("DOMContentLoaded", () => {
	const loginForm = document.getElementById("loginForm");
	const signupForm = document.getElementById("signupForm");

	if (signupForm) {
		signupForm.addEventListener("submit", async (event) => {
			event.preventDefault();

			const username = document.getElementById("username").value.trim();
			const password = document.getElementById("password").value;
			const confirmPassword = document.getElementById("confirmPassword").value;
			const message = document.getElementById("message");

			if (password !== confirmPassword) {
				message.textContent = "Passwords do not match.";
				return;
			}

			try {
				await apiRequest("/auth/register", {
					method: "POST",
					body: JSON.stringify({ username, password })
				});
				message.textContent = "Account created! You can now log in.";
				signupForm.reset();
			} catch (error) {
				message.textContent = error.message;
			}
		});
	}

	if (loginForm) {
		loginForm.addEventListener("submit", async (event) => {
			event.preventDefault();

			const username = document.getElementById("username").value.trim();
			const password = document.getElementById("password").value;
			const message = document.getElementById("message");

			try {
				const result = await apiRequest("/auth/login", {
					method: "POST",
					body: JSON.stringify({ username, password })
				});

				localStorage.setItem("watchuthink_token", result.access_token);
				localStorage.setItem("watchuthink_user", JSON.stringify(result.user));
				window.location.href = "feed.html";
			} catch (error) {
				message.textContent = error.message;
			}
		});
	}
});
