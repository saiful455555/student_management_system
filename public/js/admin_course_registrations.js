document.addEventListener('DOMContentLoaded', () => {
  const body = document.getElementById('enrollBody');
  function load() {
    fetch('../api/admin_course_registrations.php')
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load enrollments');
          return;
        }
        body.innerHTML = '';
        data.enrollments.forEach(en => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${en.first_name} ${en.last_name}</td>
            <td>${en.course_name}</td>
            <td>
              <button class="approve">Approve</button>
              <button class="reject">Reject</button>
            </td>
          `;
          const [approveBtn, rejectBtn] = tr.querySelectorAll('button');
          approveBtn.addEventListener('click', () => updateStatus(en.enrollment_id, 'approved'));
          rejectBtn.addEventListener('click', () => updateStatus(en.enrollment_id, 'rejected'));
          body.appendChild(tr);
        });
      })
      .catch(err => {
        console.error(err);
        alert('Error loading enrollments');
      });
  }
  function updateStatus(id, status) {
    fetch('../api/admin_course_registrations.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enrollment_id: parseInt(id), status })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          load();
        } else {
          alert(data.message || 'Update failed');
        }
      })
      .catch(err => {
        console.error(err);
        alert('Error updating');
      });
  }
  load();
});