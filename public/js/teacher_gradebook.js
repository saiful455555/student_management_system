document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const courseId = params.get('course_id');
  const gradesBody = document.getElementById('gradesBody');
  const saveBtn = document.getElementById('saveGrades');
  const averageDisplay = document.getElementById('averageDisplay');
  if (!courseId) {
    alert('Course ID missing');
    return;
  }

  function loadGrades() {
    fetch(`../api/teacher_gradebook.php?course_id=${courseId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load grades');
          return;
        }
        gradesBody.innerHTML = '';
        data.grades.forEach(item => {
          const tr = document.createElement('tr');
          tr.dataset.userId = item.user_id;
          const gradeVal = item.grade !== null && item.grade !== undefined ? item.grade : '';
          tr.innerHTML = `
            <td>${item.first_name} ${item.last_name}</td>
            <td><input type="number" min="0" max="100" step="0.01" class="gradeInput" value="${gradeVal}" /></td>
            <td><textarea class="feedbackInput" rows="2">${item.feedback || ''}</textarea></td>
          `;
          gradesBody.appendChild(tr);
        });
        averageDisplay.textContent = `Course Average: ${data.average}`;
      })
      .catch(err => {
        console.error(err);
        alert('Error loading grades');
      });
  }
  loadGrades();

  saveBtn.addEventListener('click', () => {
    const promises = [];
    gradesBody.querySelectorAll('tr').forEach(row => {
      const userId = row.dataset.userId;
      const grade = row.querySelector('.gradeInput').value;
      const feedback = row.querySelector('.feedbackInput').value;
      promises.push(fetch('../api/teacher_gradebook.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          course_id: parseInt(courseId),
          user_id: parseInt(userId),
          grade: grade === '' ? null : parseFloat(grade),
          feedback
        })
      }).then(res => res.json()));
    });
    Promise.all(promises).then(results => {
      // If any failed, show message
      const failed = results.find(r => !r.success);
      if (failed) {
        alert(failed.message || 'Some grades failed to save');
      } else {
        alert('Grades saved successfully');
        loadGrades();
      }
    }).catch(err => {
      console.error(err);
      alert('Error saving grades');
    });
  });
});