// forgot_password.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('fpForm');
  const messageDiv = document.getElementById('fpMessage');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    messageDiv.textContent = '';
    const email = document.getElementById('fpEmail').value.trim();
    const newPassword = document.getElementById('fpNewPassword').value;
    try {
      const res = await fetch('../api/forgot_password.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newPassword })
      });
      const data = await res.json();
      if (data.success) {
        messageDiv.style.color = 'green';
        messageDiv.textContent = data.message;
        form.reset();
      } else {
        messageDiv.style.color = '#d32f2f';
        messageDiv.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      messageDiv.style.color = '#d32f2f';
      messageDiv.textContent = 'Failed to reset password.';
    }
  });
});