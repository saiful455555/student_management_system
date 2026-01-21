document.addEventListener('DOMContentLoaded', () => {
  const courseSelect = document.getElementById('courseSelect');
  const loadBtn = document.getElementById('loadReport');
  const reportBody = document.getElementById('reportBody');
  const avgGrade = document.getElementById('avgGrade');

  // Load courses for dropdown
  fetch('../api/teacher_courses.php')
    .then(res => res.json())
    .then(data => {
      if (!data.success) {
        alert(data.message || 'Failed to load courses');
        return;
      }
      data.courses.forEach(course => {
        const option = document.createElement('option');
        option.value = course.id;
        option.textContent = `${course.code} - ${course.name}`;
        courseSelect.appendChild(option);
      });
    })
    .catch(err => console.error(err));

  function loadReport() {
    const courseId = courseSelect.value;
    if (!courseId) return;
    fetch(`../api/teacher_reports.php?course_id=${courseId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load report');
          return;
        }
        avgGrade.textContent = `Average Grade: ${data.average_grade}`;
        reportBody.innerHTML = '';
        data.attendance_summary.forEach(item => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${item.first_name} ${item.last_name}</td>
            <td>${item.present_count}</td>
            <td>${item.absent_count}</td>
            <td>${item.excused_count}</td>
            <td>${item.total_classes}</td>
          `;
          reportBody.appendChild(tr);
        });
      })
      .catch(err => {
        console.error(err);
        alert('Error loading report');
      });
  }
  loadBtn.addEventListener('click', loadReport);
});