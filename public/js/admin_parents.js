document.addEventListener('DOMContentLoaded', () => {
  const studentSelect = document.getElementById('studentSelect');
  const addParentBtn = document.getElementById('addParentBtn');
  const parentName = document.getElementById('parentName');
  const parentEmail = document.getElementById('parentEmail');
  const parentPhone = document.getElementById('parentPhone');
  const parentsBody = document.getElementById('parentsBody');
  const editParentSection = document.getElementById('editParentSection');
  const editParentId = document.getElementById('editParentId');
  const editStudentSelect = document.getElementById('editStudentSelect');
  const editParentName = document.getElementById('editParentName');
  const editParentEmail = document.getElementById('editParentEmail');
  const editParentPhone = document.getElementById('editParentPhone');
  const saveParentBtn = document.getElementById('saveParentBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');

  function loadStudents() {
    fetch('../api/admin_users.php?role=student')
      .then(res => res.json())
      .then(data => {
        if (!data.success) return;
        data.users.forEach(u => {
          const opt1 = document.createElement('option');
          opt1.value = u.id;
          opt1.textContent = `${u.first_name} ${u.last_name}`;
          studentSelect.appendChild(opt1);
          const opt2 = document.createElement('option');
          opt2.value = u.id;
          opt2.textContent = `${u.first_name} ${u.last_name}`;
          editStudentSelect.appendChild(opt2);
        });
      })
      .catch(err => console.error(err));
  }

  function loadParents() {
    fetch('../api/admin_parents.php')
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load parents');
          return;
        }
        parentsBody.innerHTML = '';
        data.parents.forEach(p => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${p.first_name} ${p.last_name}</td>
            <td>${p.name}</td>
            <td>${p.email}</td>
            <td>${p.phone || ''}</td>
            <td>
              <button class="editBtn">Edit</button>
              <button class="deleteBtn">Delete</button>
            </td>
          `;
          const editBtn = tr.querySelector('.editBtn');
          const deleteBtn = tr.querySelector('.deleteBtn');
          editBtn.addEventListener('click', () => {
            editParentId.value = p.id;
            editStudentSelect.value = p.student_id;
            editParentName.value = p.name;
            editParentEmail.value = p.email;
            editParentPhone.value = p.phone || '';
            editParentSection.style.display = 'block';
          });
          deleteBtn.addEventListener('click', () => {
            if (confirm('Delete this parent?')) {
              fetch('../api/admin_parents.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'delete', parent_id: p.id })
              })
                .then(res => res.json())
                .then(result => {
                  if (result.success) {
                    loadParents();
                  } else {
                    alert(result.message || 'Delete failed');
                  }
                })
                .catch(err => {
                  console.error(err);
                  alert('Error deleting parent');
                });
            }
          });
          parentsBody.appendChild(tr);
        });
      })
      .catch(err => {
        console.error(err);
        alert('Error loading parents');
      });
  }

  addParentBtn.addEventListener('click', () => {
    const studentId = studentSelect.value;
    if (!studentId || !parentName.value || !parentEmail.value) {
      alert('Please fill in student, name and email');
      return;
    }
    fetch('../api/admin_parents.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'create',
        student_id: parseInt(studentId),
        name: parentName.value,
        email: parentEmail.value,
        phone: parentPhone.value
      })
    })
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          parentName.value = '';
          parentEmail.value = '';
          parentPhone.value = '';
          loadParents();
        } else {
          alert(result.message || 'Add failed');
        }
      })
      .catch(err => {
        console.error(err);
        alert('Error adding parent');
      });
  });

  saveParentBtn.addEventListener('click', () => {
    const id = editParentId.value;
    const data = {
      student_id: parseInt(editStudentSelect.value),
      name: editParentName.value,
      email: editParentEmail.value,
      phone: editParentPhone.value
    };
    fetch('../api/admin_parents.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'update', parent_id: parseInt(id), data })
    })
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          editParentSection.style.display = 'none';
          loadParents();
        } else {
          alert(result.message || 'Update failed');
        }
      })
      .catch(err => {
        console.error(err);
        alert('Error updating parent');
      });
  });

  cancelEditBtn.addEventListener('click', () => {
    editParentSection.style.display = 'none';
  });

  loadStudents();
  loadParents();
});