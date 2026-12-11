const API_URL = "http://127.0.0.1:8000";

const getToken = () => {
	return localStorage.getItem("watchuthink_token");
};

const getCurrentUser = () => {
	const savedUser = localStorage.getItem("watchuthink_user");
	return savedUser ? JSON.parse(savedUser) : null;
};

const apiRequest = async (endpoint, options = {}) => {
	const headers = {
		"Content-Type": "application/json",
		...(options.headers || {})
	};

	if (getToken()) {
		headers["Authorization"] = "Bearer " + getToken();
	}

	const response = await fetch(API_URL + endpoint, {
		...options,
		headers: headers
	});

	if (!response.ok) {
		let message = "Something went wrong.";
		try {
			const data = await response.json();
			message = data.detail || message;
		} catch (error) {
			message = "Server error. Please try again.";
		}
		throw new Error(message);
	}

	if (response.status === 204) {
		return null;
	}

	return response.json();
};

const logout = () => {
	localStorage.removeItem("watchuthink_token");
	localStorage.removeItem("watchuthink_user");
	window.location.href = "login.html";
};

document.addEventListener("DOMContentLoaded", () => {
	const logoutButton = document.getElementById("logoutButton");
	const navLogin = document.getElementById("navLogin");

	if (getToken() && logoutButton) {
		logoutButton.classList.remove("hidden");
		logoutButton.addEventListener("click", logout);
	}

	if (getToken() && navLogin) {
		navLogin.classList.add("hidden");
	}
});
