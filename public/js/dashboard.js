// dashboard.js
document.addEventListener('DOMContentLoaded', () => {
  const cardGrid = document.getElementById('cardGrid');

  // ✅ separated inputs
  const searchNameInput = document.getElementById('searchNameInput');
  const searchSemesterInput = document.getElementById('searchSemesterInput');

  const sortSelect = document.getElementById('sortSelect');
  const filterSemester = document.getElementById('filterSemester');
  const statsDiv = document.getElementById('stats');
  const logoutBtn = document.getElementById('logoutBtn');

  let students = [];
  let filtered = [];

  // Modal refs
  const modal = document.getElementById('detailModal');
  const closeModalBtn = document.getElementById('closeModal');
  const modalName = document.getElementById('modalName');
  const modalEmail = document.getElementById('modalEmail');
  const modalSemester = document.getElementById('modalSemester');
  const modalGpa = document.getElementById('modalGpa');
  const modalCredits = document.getElementById('modalCredits');
  const coursesTableBody = document.querySelector('#coursesTable tbody');
  let chartInstance;

  async function loadStudents() {
    try {
      document.getElementById('loader').classList.remove('hidden');
      const res = await fetch('students.json');
      const data = await res.json();

      students = Array.isArray(data.students) ? data.students : [];
      filtered = [...students];

      fillSemesterDropdown(); 
      computeStats();
      renderCards();
    } catch (err) {
      console.error(err);
    } finally {
      document.getElementById('loader').classList.add('hidden');
    }
  }

 
  function semesterSortKey(semesterStr) {
    const s = (semesterStr || '').trim();
    const match = s.match(/^(Spring|Summer|Fall)\s+(\d{4})$/i);
    if (!match) return Number.MAX_SAFE_INTEGER;

    const term = match[1].toLowerCase();
    const year = Number(match[2]);

    const termOrder = term === 'spring' ? 1 : term === 'summer' ? 2 : term === 'fall' ? 3 : 9;
    return year * 10 + termOrder;
  }

  
  function fillSemesterDropdown() {
    // keep "All Semesters"
    filterSemester.innerHTML = `<option value="">All Semesters</option>`;

    const unique = Array.from(
      new Set(students.map(s => (s.semester || '').trim()).filter(Boolean))
    );

    unique.sort((a, b) => semesterSortKey(a) - semesterSortKey(b));

    unique.forEach(sem => {
      const opt = document.createElement('option');
      opt.value = sem;
      opt.textContent = sem;
      filterSemester.appendChild(opt);
    });
  }

  function computeStats() {
    if (!students.length) {
      statsDiv.innerHTML = '';
      return;
    }

    const gpas = students.map(s => Number(s.gpa) || 0);
    const avg = (gpas.reduce((a, b) => a + b, 0) / gpas.length).toFixed(2);
    const max = Math.max(...gpas).toFixed(2);

    const semesterCounts = students.reduce((acc, s) => {
      const sem = (s.semester || '').trim();
      if (!sem) return acc;
      acc[sem] = (acc[sem] || 0) + 1;
      return acc;
    }, {});

    const topSemester =
      Object.entries(semesterCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';

    // ✅ replace total students with completed semesters
    const completedSemesters = Object.keys(semesterCounts).length;

    statsDiv.innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${avg}</div>
        <div class="stat-label">Average GPA</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${max}</div>
        <div class="stat-label">Highest GPA</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${completedSemesters}</div>
        <div class="stat-label">Completed Semesters</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${topSemester}</div>
        <div class="stat-label">Top Semester</div>
      </div>
    `;
  }

  function renderCards() {
    cardGrid.innerHTML = '';
    const noResults = document.getElementById('noResults');

    if (!filtered.length) {
      noResults.hidden = false;
      return;
    }
    noResults.hidden = true;

    filtered.forEach(student => {
      const card = document.createElement('div');

      const gpaVal = Number(student.gpa) || 0;
      card.className = 'student-card' + (gpaVal > 3.5 ? ' highlight' : '');

      const gpaClass = gpaVal >= 3.5 ? 'good' : (gpaVal < 2.5 ? 'bad' : 'neutral');
      const totalCredits = (student.courses || []).reduce((sum, c) => sum + (Number(c.credits) || 0), 0);

      card.innerHTML = `
        <div class="card-top">
          <h3>${student.name || ''}</h3>
          <span class="gpa ${gpaClass}">${student.gpa ?? ''}</span>
        </div>
        <p class="muted">Email: ${student.email || ''}</p>
        <p class="muted">Semester: ${student.semester || ''}</p>
        <div class="card-footer">
          <small>${(student.courses || []).length} courses • ${totalCredits} credits</small>
        </div>
      `;

      card.addEventListener('click', () => showDetails(student));
      cardGrid.appendChild(card);
    });
  }

  // ✅ Your grade ranges (exact)
  function getLetterGrade(mark) {
    const g = Number(mark);
    if (!Number.isFinite(g)) return '-';

    if (g < 50) return 'F';
    if (g >= 50 && g < 60) return 'D';
    if (g >= 60 && g < 65) return 'D+';
    if (g >= 65 && g < 70) return 'C';
    if (g >= 70 && g < 75) return 'C+';
    if (g >= 75 && g < 80) return 'B';
    if (g >= 80 && g < 85) return 'B+';
    if (g >= 85 && g < 90) return 'A';
    if (g >= 90 && g <= 100) return 'A+';
    if (g > 100) return 'A+'; // safety
    return 'F';
  }

  // ✅ filters with separated inputs
  function applyFilters() {
    const nameTerm = (searchNameInput.value || '').trim().toLowerCase();
    const semesterTerm = (searchSemesterInput.value || '').trim().toLowerCase();
    const semesterSelected = filterSemester.value;

    filtered = students.filter(s => {
      const name = (s.name || '').toLowerCase();
      const sem = (s.semester || '').toLowerCase();

      const matchesName = nameTerm === '' || name.includes(nameTerm);
      const matchesSemesterSearch = semesterTerm === '' || sem.includes(semesterTerm);
      const matchesSemesterDropdown = semesterSelected === '' || (s.semester === semesterSelected);

      return matchesName && matchesSemesterSearch && matchesSemesterDropdown;
    });

    const sortBy = sortSelect.value;
    if (sortBy === 'name') {
      filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'gpa') {
      filtered.sort((a, b) => (Number(b.gpa) || 0) - (Number(a.gpa) || 0));
    }

    renderCards();
  }

  // events
  searchNameInput.addEventListener('input', applyFilters);
  searchSemesterInput.addEventListener('input', applyFilters);
  sortSelect.addEventListener('change', applyFilters);
  filterSemester.addEventListener('change', applyFilters);

  function showDetails(student) {
    modalName.textContent = student.name || '';
    modalEmail.textContent = `Email: ${student.email || ''}`;
    modalSemester.textContent = student.semester || '';
    modalGpa.textContent = student.gpa ?? '';

    const totalCredits = (student.courses || []).reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
    modalCredits.textContent = totalCredits;

    // table
    coursesTableBody.innerHTML = '';
    (student.courses || []).forEach(c => {
      const row = document.createElement('tr');
      const letter = getLetterGrade(c.grade);
      row.innerHTML = `
        <td>${c.code || ''}</td>
        <td>${c.name || ''}</td>
        <td>${c.grade ?? ''}</td>
        <td>${c.credits ?? ''}</td>
        <td>${letter}</td>
      `;
      coursesTableBody.appendChild(row);
    });

    // distribution
    const distribution = { 'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D+': 0, 'D': 0, 'F': 0 };

    (student.courses || []).forEach(c => {
      const letter = getLetterGrade(c.grade);
      if (letter === '-' ) return;
      distribution[letter] = (distribution[letter] || 0) + 1;
    });

    const ctx = document.getElementById('gradeChart').getContext('2d');
    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: Object.keys(distribution),
        datasets: [{
          label: 'Count',
          data: Object.values(distribution),
          backgroundColor: [
            '#2e7d32', // A+
            '#4caf50', // A
            '#1976d2', // B+
            '#2196f3', // B
            '#f9a825', // C+
            '#ffc107', // C
            '#ef6c00', // D+
            '#ff9800', // D
            '#e53935'  // F
          ]
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 } }
        }
      }
    });

    modal.classList.add('show');
  }

  closeModalBtn.addEventListener('click', () => modal.classList.remove('show'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('show');
  });

  // --- Upcoming schedule widgets and modal handlers ---
  const upcomingList = document.getElementById('upcomingSchedule');
  const upcomingRefresh = document.getElementById('upcomingRefresh');
  const classModal = document.getElementById('classModal');
  const closeClassModalBtn = document.getElementById('closeClassModal');
  const classModalName = document.getElementById('classModalName');
  const classModalWhen = document.getElementById('classModalWhen');
  const classModalRoom = document.getElementById('classModalRoom');
  const classModalDesc = document.getElementById('classModalDesc');

  let schedule = [];

  function dayNameToIndex(day){
    const map = { sunday:0, monday:1, tuesday:2, wednesday:3, thursday:4, friday:5, saturday:6 };
    return map[(day||'').toString().trim().toLowerCase()] ?? -1;
  }

  function nextDateForDay(dayName, timeStr){
    const idx = dayNameToIndex(dayName);
    if (idx === -1) return null;
    const now = new Date();
    const todayIdx = now.getDay();
    let daysAhead = (idx - todayIdx + 7) % 7;
    const [hh, mm] = (timeStr || '00:00').split(':').map(n => parseInt(n,10)||0);
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead, hh, mm, 0, 0);
    // if candidate earlier than now, move to next week
    if (candidate < now) candidate.setDate(candidate.getDate() + 7);
    return candidate;
  }

  function formatDateShort(d){
    try{
      return d.toLocaleString(undefined, {weekday:'short', month:'short', day:'numeric'});
    }catch(e){
      return d.toDateString();
    }
  }

  async function loadSchedule(){
    if (!upcomingList) return;
    upcomingList.innerHTML = '<li>Loading schedule…</li>';
    try{
      const res = await fetch('demo_schedule.json');
      const data = await res.json();
      schedule = Array.isArray(data) ? data : data.schedule || [];

      // compute next occurrence and sort by soonest
      const now = new Date();
      const items = schedule.map(s => {
        const next = nextDateForDay(s.day_of_week, s.start_time);
        const diffDays = next ? Math.floor((+next - +now)/(24*60*60*1000)) : null;
        return {...s, next, diffDays};
      }).filter(i => i.next).sort((a,b) => a.next - b.next);

      upcomingList.innerHTML = items.length ? items.map(it => {
        let badgeClass = 'future';
        let badgeText = '';
        if (it.diffDays === 0) { badgeClass='today'; badgeText='Today'; }
        else if (it.diffDays === 1) { badgeClass='tomorrow'; badgeText='Tomorrow'; }
        else if (it.diffDays > 1) { badgeClass='future'; badgeText=`In ${it.diffDays}d`; }
        const when = `${formatDateShort(it.next)} ${it.start_time} - ${it.end_time}`;
        return `
          <li class="upcoming-item" data-name="${(it.name||'').replace(/"/g,'&quot;')}" data-when="${when.replace(/"/g,'&quot;')}" data-room="${(it.room||'').replace(/"/g,'&quot;')}">
            <div>
              <strong>${it.name}</strong>
              <small>${it.day_of_week} • ${it.start_time} - ${it.end_time} • ${it.room}</small>
            </div>
            <div>
              <span class="schedule-badge ${badgeClass}">${badgeText}</span>
            </div>
          </li>`;
      }).join('') : '<li>No upcoming classes</li>';

      // attach click handlers
      Array.from(document.querySelectorAll('.upcoming-item')).forEach(el => {
        el.addEventListener('click', () => {
          const name = el.dataset.name || '';
          const when = el.dataset.when || '';
          const room = el.dataset.room || '';
          classModalName.textContent = name;
          classModalWhen.textContent = when;
          classModalRoom.textContent = 'Room: ' + room;
          classModalDesc.textContent = '';
          classModal.classList.add('show');
        });
      });

      // update stats now that we have schedule info
      if (typeof computeStats === 'function') computeStats();

    }catch(err){
      console.error(err);
      upcomingList.innerHTML = '<li>No schedule available</li>';
      if (typeof computeStats === 'function') computeStats();
    }
  }

  if (closeClassModalBtn){
    closeClassModalBtn.addEventListener('click', () => classModal.classList.remove('show'));
    classModal.addEventListener('click', (e) => { if (e.target === classModal) classModal.classList.remove('show'); });
  }

  if (upcomingRefresh) upcomingRefresh.addEventListener('click', loadSchedule);

  // Logout
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });

  // initial load
  loadStudents();
  loadSchedule();
});
