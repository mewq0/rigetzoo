const form = document.querySelector('form');
form.addEventListener('submit', function(e) {
	const name = document.querySelector('input[name="name"]');
	const email = document.querySelector('input[name="email"]');
	if (!name.value || !email.value) {
		e.preventDefault();
		alert("Please fill in both fields.");
	}
});