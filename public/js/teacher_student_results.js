document.addEventListener('DOMContentLoaded', () => {
  const studentSearch = document.getElementById('studentSearch');
  const searchBtn = document.getElementById('searchBtn');
  const searchResults = document.getElementById('searchResults');
  const studentArea = document.getElementById('studentArea');
  const studentName = document.getElementById('studentName');
  const studentGrades = document.getElementById('studentGrades');
  const semesterFilter = document.getElementById('semesterFilter');
  const refreshStudent = document.getElementById('refreshStudent');
  const saveAll = document.getElementById('saveAll');
  const gpaDisplay = document.getElementById('gpaDisplay');

  let lastSelectedStudent = null;
  let teacherCourses = [];

  async function searchStudents(term){
    if (!term) { searchResults.innerHTML = '<div class="muted">Enter a name or email to search</div>'; return; }
    searchResults.innerHTML = 'Searching...';
    try{
      const res = await fetch(`../api/teacher_students.php?search=${encodeURIComponent(term)}`);
      const data = await res.json();
      if (!data.success) { searchResults.innerHTML = '<div class="muted">No results</div>'; return; }
      if (!data.users.length) { searchResults.innerHTML = '<div class="muted">No students found</div>'; return; }
      searchResults.innerHTML = data.users.map(u => `<div class="result-item" data-id="${u.id}" style="padding:8px;border-radius:6px;border:1px solid #eef3ff;margin-bottom:6px;cursor:pointer">${u.first_name} ${u.last_name} • ${u.email}</div>`).join('');
      Array.from(searchResults.querySelectorAll('.result-item')).forEach(el => el.addEventListener('click', () => {
        const id = el.dataset.id; selectStudent(id);
      }));
    }catch(err){ console.error(err); searchResults.innerHTML = '<div class="muted">Search failed</div>'; }
  }

  async function loadTeacherCourses(){
    try{
      const res = await fetch('../api/teacher_courses.php');
      const data = await res.json();
      if (data.success) teacherCourses = (data.courses || []).map(c => String(c.id));
    }catch(e){ console.error(e); }
  }

  async function selectStudent(id){
    lastSelectedStudent = id;
    studentArea.classList.remove('hidden');
    searchResults.innerHTML = '';
    studentName.textContent = 'Loading student...';
    studentGrades.innerHTML = '';
    semesterFilter.innerHTML = '<option value="">All</option>';
    try{
      const res = await fetch(`../api/teacher_student_results.php?user_id=${id}`);
      const data = await res.json();
      if (!data.success) { alert(data.message||'Failed to load results'); return; }
      const grades = data.grades || [];
      const nameParts = grades[0] ? '' : '';
      studentName.textContent = `Student ID: ${id}`;
      // Fill semesters
      (data.semesters || []).forEach(s => {
        const opt = document.createElement('option'); opt.value = s; opt.textContent = s; semesterFilter.appendChild(opt);
      });
      renderGrades(grades);
      gpaDisplay.textContent = `GPA: ${data.gpa ?? '-'}`;
    }catch(err){ console.error(err); alert('Error loading student results'); }
  }

  function renderGrades(grades){
    studentGrades.innerHTML = '';
    if (!grades.length) { studentGrades.innerHTML = '<tr><td colspan="5">No grades found.</td></tr>'; return; }
    grades.forEach(g => {
      const tr = document.createElement('tr');
      const canEdit = g.course_id && teacherCourses.includes(String(g.course_id));
      tr.dataset.courseId = g.course_id || '';
      tr.innerHTML = `
        <td>${g.course_name}</td>
        <td>${g.semester}</td>
        <td>${ canEdit ? `<input type="number" min="0" max="100" step="0.01" class="gradeInput" value="${g.grade ?? ''}" />` : (g.grade ?? '-') }</td>
        <td>${ canEdit ? `<textarea class="feedbackInput" rows="2">${g.feedback ?? ''}</textarea>` : (g.feedback ?? '') }</td>
        <td>${ canEdit ? `<button class="saveBtn action" data-course-id="${g.course_id}">Save</button>` : '' }</td>
      `;
      studentGrades.appendChild(tr);
    });
  }

  semesterFilter.addEventListener('change', async () => {
    if (!lastSelectedStudent) return;
    const sem = semesterFilter.value;
    try{
      const res = await fetch(`../api/teacher_student_results.php?user_id=${lastSelectedStudent}${sem ? '&semester='+encodeURIComponent(sem):''}`);
      const data = await res.json();
      if (!data.success) return;
      renderGrades(data.grades || []);
      gpaDisplay.textContent = `GPA: ${data.gpa ?? '-'}`;
    }catch(e){ console.error(e); }
  });

  refreshStudent.addEventListener('click', () => { if (lastSelectedStudent) selectStudent(lastSelectedStudent); });

  // Save single grade
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.saveBtn');
    if (!btn) return;
    const courseId = btn.dataset.courseId;
    const row = btn.closest('tr');
    const gradeInput = row.querySelector('.gradeInput');
    const feedbackInput = row.querySelector('.feedbackInput');
    const gradeVal = gradeInput && gradeInput.value !== '' ? parseFloat(gradeInput.value) : null;
    const feedback = feedbackInput ? feedbackInput.value : '';
    if (!lastSelectedStudent || !courseId) return alert('Missing data');

    fetch('../api/teacher_gradebook.php', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ course_id: parseInt(courseId), user_id: parseInt(lastSelectedStudent), grade: gradeVal, feedback })
    }).then(res => res.json()).then(data => {
      if (!data.success) return alert(data.message || 'Save failed');
      alert('Saved');
      selectStudent(lastSelectedStudent);
    }).catch(err => { console.error(err); alert('Save failed'); });
  });

  // Save All button
  saveAll.addEventListener('click', async () => {
    if (!lastSelectedStudent) return;
    const rows = Array.from(studentGrades.querySelectorAll('tr'));
    const promises = rows.map(row => {
      const courseId = row.dataset.courseId; if (!courseId) return Promise.resolve({success:true});
      const gradeInput = row.querySelector('.gradeInput');
      const feedbackInput = row.querySelector('.feedbackInput');
      const gradeVal = gradeInput && gradeInput.value !== '' ? parseFloat(gradeInput.value) : null;
      const feedback = feedbackInput ? feedbackInput.value : '';
      return fetch('../api/teacher_gradebook.php', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ course_id: parseInt(courseId), user_id: parseInt(lastSelectedStudent), grade: gradeVal, feedback })
      }).then(r => r.json());
    });
    try{
      const results = await Promise.all(promises);
      const failed = results.find(r => !r.success);
      if (failed) alert(failed.message || 'Some saves failed'); else alert('All saved');
      if (!failed) selectStudent(lastSelectedStudent);
    }catch(e){ console.error(e); alert('Save failed'); }
  });

  searchBtn.addEventListener('click', () => searchStudents(studentSearch.value));
  studentSearch.addEventListener('keydown', (e) => { if (e.key === 'Enter') searchStudents(studentSearch.value); });

  // load teacher courses to determine edit permissions
  loadTeacherCourses();
});