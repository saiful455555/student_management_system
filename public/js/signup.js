// signup.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('signupForm');
  const errorMsg = document.getElementById('errorMsg');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg.textContent = '';
    const data = {
      first_name: document.getElementById('fname').value.trim(),
      last_name: document.getElementById('lname').value.trim(),
      email: document.getElementById('email').value.trim(),
      age: document.getElementById('age').value.trim(),
      blood_group: document.getElementById('bloodGroup').value,
      department: document.getElementById('department').value,
      address: document.getElementById('address').value.trim(),
      password: document.getElementById('password').value,
      // include role selected during signup; default to student if selector not found
      role: document.getElementById('roleSelectSignup') ? document.getElementById('roleSelectSignup').value : 'student'
    };
    const confirmPwd = document.getElementById('confirm').value;
    if (data.password !== confirmPwd) {
      errorMsg.textContent = 'Passwords do not match';
      return;
    }
    try {
      const response = await fetch('../api/register.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (result.success) {
        alert('Registration successful. Please login.');
        window.location.href = 'login.html';
      } else {
        errorMsg.textContent = result.message;
      }
    } catch (err) {
      console.error(err);
      errorMsg.textContent = 'An error occurred. Please try again.';
    }
  });
});