// attendance.js

document.addEventListener('DOMContentLoaded', () => {
  const attendanceTableBody = document.getElementById('attendanceTableBody');
  const attendanceMessage = document.getElementById('attendanceMessage');
  const logoutBtn = document.getElementById('logoutBtn');
  const loader = document.getElementById('loader');
  const noResults = document.getElementById('noResults');
  const statsDiv = document.getElementById('stats');
  const searchInput = document.getElementById('searchInput');
  const courseFilter = document.getElementById('courseFilter');
  const dateFilter = document.getElementById('dateFilter');
  const excuseModal = document.getElementById('excuseModal');
  const closeExcuseModal = document.getElementById('closeExcuseModal');
  const submitExcuseBtn = document.getElementById('submitExcuseBtn');
  const cancelExcuse = document.getElementById('cancelExcuse');
  const modalInfo = document.getElementById('modalInfo');
  const excuseText = document.getElementById('excuseText');

  let records = [];
  let filtered = [];
  let currentExcuseId = null;
  // whether the page is showing demo data instead of backend API
  let usedDemo = false;

  // Load attendance and initialize UI
  async function loadAttendance() {
    try {
      loader.classList.remove('hidden');

      let data = null;

      // Try fetching from backend API first; if that fails use demo data in public/
      try {
        const res = await fetch('../api/attendance.php');
        if (res.ok) {
          data = await res.json();
        } else {
          const demoRes = await fetch('demo_attendance.json');
          data = await demoRes.json();
          usedDemo = true;
        }
      } catch (err) {
        // network/CORS error, fallback to demo file
        try {
          const demoRes = await fetch('demo_attendance.json');
          data = await demoRes.json();
          usedDemo = true;
        } catch (e) {
          console.error('Failed to load demo attendance', e);
          throw e;
        }
      }

      if (data && data.success) {
        records = data.attendance;
        populateCourseFilter();
        applyFilters();
        computeStats();
        if (attendanceMessage) {
          if (usedDemo) {
            attendanceMessage.style.color = '#333';
            attendanceMessage.textContent = 'Showing demo attendance records (no backend).';
          } else {
            attendanceMessage.textContent = '';
          }
        }
      } else {
        if (attendanceMessage) attendanceMessage.textContent = data?.message || 'No attendance records available.';
      }
    } catch (err) {
      console.error(err);
      if (attendanceMessage) attendanceMessage.textContent = 'Failed to load attendance records.';
    } finally {
      loader.classList.add('hidden');
    }
  }

  function populateCourseFilter() {
    const courses = Array.from(new Set(records.map(r => r.course_name || '').filter(Boolean)));
    if (courseFilter) {
      courseFilter.innerHTML = '<option value="">All Courses</option>' + courses.map(c => `<option value="${c}">${c}</option>`).join('');
    }
  }

  function computeStats() {
    if (!records.length) { statsDiv.innerHTML = ''; return; }
    const total = records.length;
    const present = records.filter(r => r.status === 'Present').length;
    const percent = ((present / total) * 100).toFixed(0);
    const absent = total - present;
    statsDiv.innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${percent}%</div>
        <div class="stat-label">Attendance %</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${present}</div>
        <div class="stat-label">Present</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${absent}</div>
        <div class="stat-label">Absent</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${new Date().toLocaleDateString()}</div>
        <div class="stat-label">As of</div>
      </div>
    `;
  }

  function applyFilters() {
    const term = (searchInput?.value || '').toLowerCase();
    const course = courseFilter?.value || '';
    const date = dateFilter?.value || '';
    filtered = records.filter(r => {
      const name = (r.course_name || '').toLowerCase();
      const rd = r.date || '';
      const matchesTerm = term === '' || name.includes(term) || rd.includes(term);
      const matchesCourse = !course || r.course_name === course;
      const matchesDate = !date || rd === date;
      return matchesTerm && matchesCourse && matchesDate;
    });
    renderTable(filtered);
  }

  function renderTable(recordsToRender) {
    attendanceTableBody.innerHTML = '';
    if (!recordsToRender.length) {
      noResults.hidden = false;
      return;
    }
    noResults.hidden = true;

    recordsToRender.forEach(rec => {
      const tr = document.createElement('tr');
      const status = (rec.status || '').toLowerCase();
      const statusClass = status === 'present' ? 'present' : status === 'absent' ? 'absent' : status === 'excused' ? 'excused' : 'neutral';
      const statusHtml = `<span class="status-badge ${statusClass}">${rec.status || ''}</span>`;
      tr.innerHTML = `
        <td>${rec.date}</td>
        <td>${rec.course_name}</td>
        <td>${statusHtml}</td>
        <td>${rec.excuse || ''}</td>
        <td></td>
      `;
      if ((rec.status === 'Absent' || (rec.status === 'Excused' && !rec.excuse))) {
        const btn = document.createElement('button');
        btn.className = 'btn-excuse';
        btn.textContent = 'Submit Excuse';
        btn.addEventListener('click', () => openExcuseModal(rec));
        tr.lastElementChild.appendChild(btn);
      }
      attendanceTableBody.appendChild(tr);
    });
  }

  function openExcuseModal(rec) {
    currentExcuseId = rec.id;
    modalInfo.textContent = `${rec.date} — ${rec.course_name}`;
    excuseText.value = rec.excuse || '';
    excuseModal.classList.add('show');
  }

  function closeModal() {
    currentExcuseId = null;
    if (excuseModal) excuseModal.classList.remove('show');
  }

  if (closeExcuseModal) closeExcuseModal.addEventListener('click', closeModal);
  if (cancelExcuse) cancelExcuse.addEventListener('click', closeModal);
  if (excuseModal) excuseModal.addEventListener('click', (e) => { if (e.target === excuseModal) closeModal(); });

  if (submitExcuseBtn) submitExcuseBtn.addEventListener('click', async () => {
    const text = (excuseText.value || '').trim();
    if (!text) { if (attendanceMessage) { attendanceMessage.style.color = '#d32f2f'; attendanceMessage.textContent = 'Excuse cannot be empty.'; } return; }

    // If using demo data, update locally instead of hitting backend
    if (usedDemo) {
      const rec = records.find(r => r.id === currentExcuseId);
      if (rec) {
        rec.excuse = text;
        rec.status = 'Excused';
        if (attendanceMessage) { attendanceMessage.style.color = 'green'; attendanceMessage.textContent = 'Excuse recorded (demo mode).'; }
        closeModal();
        populateCourseFilter();
        applyFilters();
        computeStats();
        return;
      } else {
        if (attendanceMessage) { attendanceMessage.style.color = '#d32f2f'; attendanceMessage.textContent = 'Record not found.'; }
        return;
      }
    }

    try {
      const res = await fetch('../api/attendance.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceId: currentExcuseId, excuse: text })
      });
      const data = await res.json();
      if (data.success) {
        if (attendanceMessage) { attendanceMessage.style.color = 'green'; attendanceMessage.textContent = data.message; }
        closeModal();
        loadAttendance();
      } else {
        if (attendanceMessage) { attendanceMessage.style.color = '#d32f2f'; attendanceMessage.textContent = data.message; }
      }
    } catch (err) {
      console.error(err);
      if (attendanceMessage) { attendanceMessage.style.color = '#d32f2f'; attendanceMessage.textContent = 'Failed to submit excuse.'; }
    }
  });

  // Filters
  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (courseFilter) courseFilter.addEventListener('change', applyFilters);
  if (dateFilter) dateFilter.addEventListener('change', applyFilters);

  // Logout
  if (logoutBtn) logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });

  loadAttendance();
});