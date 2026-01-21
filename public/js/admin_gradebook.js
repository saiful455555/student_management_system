document.addEventListener('DOMContentLoaded', () => {
  const courseSelect = document.getElementById('courseSelect');
  const loadBtn = document.getElementById('loadBtn');
  const exportBtn = document.getElementById('exportCsv');
  const gradeBody = document.getElementById('gradeBody');
  const avgDisplay = document.getElementById('avgDisplay');

  // Load courses
  fetch('../api/courses.php')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        data.courses.forEach(course => {
          const opt = document.createElement('option');
          opt.value = course.id;
          opt.textContent = `${course.code} - ${course.name}`;
          courseSelect.appendChild(opt);
        });
      }
    })
    .catch(err => console.error(err));

  function loadGrades() {
    const courseId = courseSelect.value;
    if (!courseId) return;
    fetch(`../api/admin_gradebook.php?course_id=${courseId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load grades');
          return;
        }
        avgDisplay.textContent = `Average: ${data.average}`;
        gradeBody.innerHTML = '';
        data.grades.forEach(item => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${item.first_name} ${item.last_name}</td>
            <td>${item.grade !== null && item.grade !== undefined ? item.grade : ''}</td>
            <td>${item.feedback || ''}</td>
          `;
          gradeBody.appendChild(tr);
        });
      })
      .catch(err => {
        console.error(err);
        alert('Error loading grades');
      });
  }
  loadBtn.addEventListener('click', loadGrades);
  exportBtn.addEventListener('click', () => {
    const courseId = courseSelect.value;
    if (!courseId) return;
    window.location.href = `../api/admin_gradebook.php?course_id=${courseId}&export=csv`;
  });
});