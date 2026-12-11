const createPostElement = (post) => {
	const article = document.createElement("article");
	article.className = "post";

	const heading = document.createElement("h3");
	heading.textContent = post.username;

	const content = document.createElement("p");
	content.textContent = post.content;

	const date = document.createElement("p");
	date.className = "post-date";
	date.textContent = new Date(post.created_at).toLocaleString();

	const actions = document.createElement("div");
	actions.className = "post-actions";

	const likeButton = document.createElement("button");
	likeButton.type = "button";
	likeButton.className = "secondary-button";
	likeButton.textContent = "♡ Like (" + post.like_count + ")";
	likeButton.addEventListener("click", async () => {
		try {
			await apiRequest("/posts/" + post.id + "/like", { method: "POST" });
			loadPosts();
		} catch (error) {
			alert(error.message);
		}
	});

	actions.appendChild(likeButton);
	article.append(heading, date, content, actions);

	const commentArea = document.createElement("div");
	commentArea.className = "comment-section";

	const commentHeading = document.createElement("h4");
	commentHeading.textContent = "Comments";

	const commentsList = document.createElement("div");
	commentsList.className = "comments";

	(post.comments || []).forEach((item) => {
		const comment = document.createElement("p");
		comment.className = "comment";
		comment.textContent = item.username + ": " + item.content;
		commentsList.appendChild(comment);
	});

	const commentInput = document.createElement("input");
	commentInput.type = "text";
	commentInput.maxLength = 500;
	commentInput.placeholder = "Write a comment...";

	const commentButton = document.createElement("button");
	commentButton.type = "button";
	commentButton.textContent = "Comment";
	commentButton.addEventListener("click", async () => {
		const content = commentInput.value.trim();

		if (!content) {
			alert("Please write a comment first.");
			return;
		}

		try {
			await apiRequest("/posts/" + post.id + "/comments", {
				method: "POST",
				body: JSON.stringify({ content })
			});
			loadPosts();
		} catch (error) {
			alert(error.message);
		}
	});

	commentArea.append(commentHeading, commentsList, commentInput, commentButton);
	article.appendChild(commentArea);

	return article;
};

const loadPosts = async () => {
	const postsContainer = document.getElementById("posts");
	postsContainer.textContent = "Loading posts...";

	try {
		const posts = await apiRequest("/posts");
		postsContainer.innerHTML = "";

		if (posts.length === 0) {
			postsContainer.textContent = "No posts yet. Be the first to share a thought!";
			return;
		}

		posts.forEach((post) => {
			postsContainer.appendChild(createPostElement(post));
		});
	} catch (error) {
		postsContainer.textContent = error.message + " Make sure the FastAPI server is running.";
	}
};

document.addEventListener("DOMContentLoaded", () => {
	const postForm = document.getElementById("postForm");
	const loginNotice = document.getElementById("loginNotice");
	const postContent = document.getElementById("postContent");
	const postMessage = document.getElementById("postMessage");
	const refreshButton = document.getElementById("refreshPosts");

	if (!getToken()) {
		postContent.disabled = true;
		postForm.querySelector("button").disabled = true;
		loginNotice.innerHTML = 'You need to <a href="login.html">log in</a> before publishing.';
	}

	postForm.addEventListener("submit", async (event) => {
		event.preventDefault();

		const content = postContent.value.trim();

		if (!content) {
			postMessage.textContent = "Please write something first.";
			return;
		}

		try {
			await apiRequest("/posts", {
				method: "POST",
				body: JSON.stringify({ content })
			});
			postContent.value = "";
			postMessage.textContent = "Your post has been published!";
			loadPosts();
		} catch (error) {
			postMessage.textContent = error.message;
		}
	});

	refreshButton.addEventListener("click", loadPosts);
	loadPosts();
});
