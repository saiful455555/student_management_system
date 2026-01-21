document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const usersBody = document.getElementById('usersBody');
  const editSection = document.getElementById('editSection');
  const editUserId = document.getElementById('editUserId');
  const editFirstName = document.getElementById('editFirstName');
  const editLastName = document.getElementById('editLastName');
  const editEmail = document.getElementById('editEmail');
  const editAge = document.getElementById('editAge');
  const editBlood = document.getElementById('editBlood');
  const editDept = document.getElementById('editDept');
  const editAddress = document.getElementById('editAddress');
  const editRole = document.getElementById('editRole');
  const saveUserBtn = document.getElementById('saveUserBtn');

  function renderResults(users) {
    usersBody.innerHTML = '';
    users.forEach(user => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${user.first_name} ${user.last_name}</td>
        <td>${user.email}</td>
        <td>${user.role}</td>
      `;
      tr.addEventListener('click', () => {
        editUserId.value = user.id;
        editFirstName.value = user.first_name;
        editLastName.value = user.last_name;
        editEmail.value = user.email;
        editAge.value = user.age || '';
        editBlood.value = user.blood_group || '';
        editDept.value = user.department || '';
        editAddress.value = user.address || '';
        editRole.value = user.role;
        editSection.style.display = 'block';
      });
      usersBody.appendChild(tr);
    });
  }

  searchBtn.addEventListener('click', () => {
    const term = searchInput.value.trim();
    if (!term) return;
    fetch(`../api/admin_users.php?search=${encodeURIComponent(term)}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          renderResults(data.users);
        } else {
          alert(data.message || 'Search failed');
        }
      })
      .catch(err => {
        console.error(err);
        alert('Error searching');
      });
  });

  saveUserBtn.addEventListener('click', () => {
    const userId = editUserId.value;
    const data = {
      first_name: editFirstName.value,
      last_name: editLastName.value,
      email: editEmail.value,
      age: editAge.value,
      blood_group: editBlood.value,
      department: editDept.value,
      address: editAddress.value,
      role: editRole.value
    };
    fetch('../api/admin_users.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: parseInt(userId), data })
    })
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          alert('User updated');
          editSection.style.display = 'none';
          // Refresh search results
          searchBtn.click();
        } else {
          alert(result.message || 'Update failed');
        }
      })
      .catch(err => {
        console.error(err);
        alert('Error saving user');
      });
  });
});