// profile.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('profileForm');
  const errorDiv = document.getElementById('profileError');
  const pName = document.getElementById('pfName');
  const pLName = document.getElementById('plName');
  const pEmail = document.getElementById('pEmail');
  const pAge = document.getElementById('pAge');
  const pBlood = document.getElementById('pBlood');
  const pDept = document.getElementById('pDept');
  const pAddress = document.getElementById('pAddress');
  const idName = document.getElementById('idName');
  const idEmail = document.getElementById('idEmail');
  const idDept = document.getElementById('idDepartment');
  const qrCode = document.getElementById('qrCode');
  const logoutBtn = document.getElementById('logoutBtn');

  // Profile photo elements
  const profilePhoto = document.getElementById('profilePhoto');
  const profilePhotoInput = document.getElementById('profilePhotoInput');
  const removePhotoBtn = document.getElementById('removePhotoBtn');
  const photoMsg = document.getElementById('photoMsg');
  // Password form
  const passwordForm = document.getElementById('passwordForm');
  const passwordError = document.getElementById('passwordError');

  async function loadProfile() {
    try {
      const res = await fetch('../api/profile.php');
      const data = await res.json();
      if (data.success) {
        const user = data.user;
        pName.value = user.first_name;
        pLName.value = user.last_name;
        pEmail.value = user.email;
        pAge.value = user.age;
        pBlood.value = user.blood_group;
        pDept.value = user.department;
        pAddress.value = user.address;
        // Populate ID card
        idName.textContent = `${user.first_name} ${user.last_name}`;
        idEmail.textContent = user.email;
        idDept.textContent = user.department;
        // Generate QR code based on user ID and email for demonstration
        const payload = encodeURIComponent(`ID:${user.id}|Email:${user.email}`);
        qrCode.src = `https://chart.googleapis.com/chart?chs=150x150&cht=qr&chl=${payload}`;

        // Load saved profile photo (local demo) if present
        try {
          const saved = localStorage.getItem('profileImage');
          if (saved && profilePhoto) profilePhoto.src = saved;
        } catch (e) {
          console.warn('Could not load saved profile photo', e);
        }
      } else {
        errorDiv.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      errorDiv.textContent = 'Failed to load profile.';
    }
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorDiv.textContent = '';
    const updated = {
      first_name: pName.value.trim(),
      last_name: pLName.value.trim(),
      age: pAge.value.trim(),
      blood_group: pBlood.value,
      department: pDept.value,
      address: pAddress.value.trim()
    };
    try {
      const res = await fetch('../api/profile.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      const data = await res.json();
      if (data.success) {
        alert('Profile updated');
        loadProfile();
      } else {
        errorDiv.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      errorDiv.textContent = 'Update failed';
    }
  });
  passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    passwordError.textContent = '';
    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    try {
      const res = await fetch('../api/change_password.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json();
      if (data.success) {
        alert('Password changed successfully');
        passwordForm.reset();
      } else {
        passwordError.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      passwordError.textContent = 'Could not change password';
    }
  });
  // Photo upload handler (demo: store preview in localStorage)
  if (profilePhotoInput) profilePhotoInput.addEventListener('change', (e) => {
    photoMsg.textContent = '';
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!/^image\/.+/.test(f.type)) { photoMsg.textContent = 'Please upload an image file.'; return; }
    if (f.size > 2 * 1024 * 1024) { photoMsg.textContent = 'Please select an image smaller than 2 MB.'; return; }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const dataUrl = reader.result;
        if (profilePhoto) profilePhoto.src = dataUrl;
        try { localStorage.setItem('profileImage', dataUrl); } catch (e) { console.warn('localStorage set failed', e); }
        photoMsg.textContent = 'Photo uploaded (preview).';
      } catch (e) {
        console.error(e);
        photoMsg.textContent = 'Failed to load photo.';
      }
    };
    reader.readAsDataURL(f);
  });

  if (removePhotoBtn) removePhotoBtn.addEventListener('click', () => {
    try {
      localStorage.removeItem('profileImage');
    } catch (e) { console.warn('localStorage remove failed', e); }
    if (profilePhoto) profilePhoto.src = '';
    photoMsg.textContent = 'Photo removed.';
  });

  // Logout logic
  if (logoutBtn) logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });
  loadProfile();
});