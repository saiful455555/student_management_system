// gradebook.js
document.addEventListener('DOMContentLoaded', () => {
  const gpaDiv = document.getElementById('gpa');
  const gradeTableBody = document.getElementById('gradeTableBody');
  const gradeMessage = document.getElementById('gradeMessage');
  const logoutBtn = document.getElementById('logoutBtn');
  const semesterSelect = document.getElementById('semesterSelect');
  async function loadGrades() {
    try {
      let url = '../api/gradebook.php';
      const selected = semesterSelect ? semesterSelect.value : '';
      if (selected && selected !== 'all') {
        url += `?semester=${encodeURIComponent(selected)}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        gpaDiv.textContent = `Your GPA: ${data.gpa}`;
        renderTable(data.grades);
      } else {
        gradeMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      gradeMessage.textContent = 'Could not load grades.';
    }
  }
  function renderTable(grades) {
    gradeTableBody.innerHTML = '';
    grades.forEach(g => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${g.course_name}</td>
        <td>${g.grade}</td>
        <td>${g.feedback || ''}</td>
      `;
      gradeTableBody.appendChild(tr);
    });
  }
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });
  // Populate semesters and load grades
  async function populateSemesters() {
    try {
      const res = await fetch('../api/gradebook.php?semesters=1');
      const data = await res.json();
      if (data.success) {
        // Add default option
        const defaultOpt = document.createElement('option');
        defaultOpt.value = 'all';
        defaultOpt.textContent = 'All Semesters';
        semesterSelect.appendChild(defaultOpt);
        data.semesters.forEach(sem => {
          const opt = document.createElement('option');
          opt.value = sem;
          opt.textContent = sem;
          semesterSelect.appendChild(opt);
        });
      }
    } catch (err) {
      console.error(err);
    }
  }
  if (semesterSelect) {
    populateSemesters().then(() => {
      loadGrades();
    });
    semesterSelect.addEventListener('change', () => {
      loadGrades();
    });
  } else {
    loadGrades();
  }
});