// login.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const errorDiv = document.getElementById('loginError');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorDiv.textContent = '';

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const roleSelect = document.getElementById('roleSelect');
    const selectedRole = roleSelect ? roleSelect.value : '';

    if (!email || !password) {
      errorDiv.textContent = 'Please enter both email and password.';
      return;
    }

    submitBtn.disabled = true;
    const prevText = submitBtn.textContent;
    submitBtn.textContent = 'Signing in...';

    try {
      const response = await fetch('../api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: selectedRole })
      });

      let data = null;
      const text = await response.text();
      try { data = JSON.parse(text); } catch (e) { data = null; }

      if (!response.ok) {
        // Try to show server-provided message when available
        const serverMsg = data && data.message ? data.message : text || response.statusText;
        errorDiv.textContent = serverMsg || 'Login failed. Please try again.';
        return;
      }

      if (!data) {
        errorDiv.textContent = 'Invalid server response. Please contact the administrator.';
        return;
      }

      if (data.success) {
        const actualRole = (data.user && data.user.role) ? String(data.user.role).toLowerCase() : 'student';
        if (selectedRole && selectedRole.toLowerCase() !== actualRole) {
          errorDiv.textContent = 'Selected role does not match your account role.';
          return;
        }

        if (actualRole === 'teacher') window.location.href = 'teacher_dashboard.html';
        else if (actualRole === 'admin') window.location.href = 'admin_dashboard.html';
        else window.location.href = 'dashboard.html';
      } else {
        errorDiv.textContent = data.message || 'Invalid email or password.';
      }

    } catch (err) {
      console.error('Login error:', err);
      errorDiv.textContent = 'Network or server error. Please try again.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = prevText;
    }
  });
});