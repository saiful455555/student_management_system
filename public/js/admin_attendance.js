document.addEventListener('DOMContentLoaded', () => {
  const courseSelect = document.getElementById('courseSelect');
  const loadBtn = document.getElementById('loadBtn');
  const attendanceBody = document.getElementById('attendanceBody');

  // Populate courses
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

  function renderSummary(summary) {
    attendanceBody.innerHTML = '';
    summary.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.first_name} ${item.last_name}</td>
        <td>${item.present_count}</td>
        <td>${item.absent_count}</td>
        <td>${item.excused_count}</td>
        <td>${item.total_classes}</td>
      `;
      attendanceBody.appendChild(tr);
    });
  }

  loadBtn.addEventListener('click', () => {
    const courseId = courseSelect.value;
    if (courseId) {
      fetch(`../api/admin_attendance.php?course_id=${courseId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            renderSummary(data.summary);
          } else {
            alert(data.message || 'Failed to load report');
          }
        })
        .catch(err => {
          console.error(err);
          alert('Error loading report');
        });
    } else {
      // Load all courses
      fetch('../api/admin_attendance.php')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            attendanceBody.innerHTML = '';
            data.reports.forEach(report => {
              // Insert a header row for each course
              const headerRow = document.createElement('tr');
              headerRow.innerHTML = `<th colspan="5" style="background:#eaf2ff">Course: ${report.course_name}</th>`;
              attendanceBody.appendChild(headerRow);
              report.summary.forEach(item => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                  <td>${item.first_name} ${item.last_name}</td>
                  <td>${item.present_count}</td>
                  <td>${item.absent_count}</td>
                  <td>${item.excused_count}</td>
                  <td>${item.total_classes}</td>
                `;
                attendanceBody.appendChild(tr);
              });
            });
          } else {
            alert(data.message || 'Failed to load reports');
          }
        })
        .catch(err => {
          console.error(err);
          alert('Error loading reports');
        });
    }
  });
});