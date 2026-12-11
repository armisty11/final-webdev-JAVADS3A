document.addEventListener("DOMContentLoaded", async () => {
	const usernameHeading = document.getElementById("profileUsername");
	const bioText = document.getElementById("bio");
	const bioInput = document.getElementById("newBio");
	const profileMessage = document.getElementById("profileMessage");
	const myPosts = document.getElementById("myPosts");

	if (!getToken()) {
		usernameHeading.textContent = "Login required";
		bioText.textContent = "Please log in to view your profile.";
		myPosts.innerHTML = '<a href="login.html">Go to Login</a>';
		return;
	}

	try {
		const profile = await apiRequest("/users/me");
		usernameHeading.textContent = profile.username;
		bioText.textContent = profile.bio || "Just a person with thoughts to share.";
		bioInput.value = profile.bio || "";

		const posts = await apiRequest("/users/me/posts");
		myPosts.innerHTML = "";

		if (posts.length === 0) {
			myPosts.textContent = "You haven't shared any posts yet.";
		} else {
			posts.forEach((post) => {
				const item = document.createElement("article");
				item.className = "post";
				const text = document.createElement("p");
				text.textContent = post.content;
				const date = document.createElement("small");
				date.textContent = new Date(post.created_at).toLocaleString();
				item.append(text, date);
				myPosts.appendChild(item);
			});
		}
	} catch (error) {
		profileMessage.textContent = error.message;
	}

	document.getElementById("bioForm").addEventListener("submit", async (event) => {
		event.preventDefault();

		try {
			const updated = await apiRequest("/users/me", {
				method: "PATCH",
				body: JSON.stringify({ bio: bioInput.value.trim() })
			});
			bioText.textContent = updated.bio || "Just a person with thoughts to share.";
			profileMessage.textContent = "Bio updated successfully!";
		} catch (error) {
			profileMessage.textContent = error.message;
		}
	});
});
