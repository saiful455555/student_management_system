document.addEventListener('DOMContentLoaded', () => {
  const tableBody = document.querySelector('#coursesTable tbody');

  const demoCourses = [
    { id: 1, code: 'CSC101', name: 'Programming', day_of_week: 'Monday', start_time: '09:00', end_time: '10:30', room: 'Room 101' },
    { id: 2, code: 'MAT201', name: 'Calculus', day_of_week: 'Tuesday', start_time: '11:00', end_time: '12:30', room: 'Room 212' },
    { id: 3, code: 'ENG101', name: 'English', day_of_week: 'Wednesday', start_time: '14:00', end_time: '15:30', room: 'Room 103' },
    { id: 4, code: 'PHY101', name: 'Physics', day_of_week: 'Thursday', start_time: '10:00', end_time: '11:30', room: 'Room 104' },
    { id: 5, code: 'HIS101', name: 'History', day_of_week: 'Friday', start_time: '13:00', end_time: '14:30', room: 'Room 105' }
  ];

  // UI elements
  const searchCourse = document.getElementById('searchCourse');
  const filterDay = document.getElementById('filterDay');
  const totalCoursesEl = document.getElementById('totalCourses');
  const todayClassesEl = document.getElementById('todayClasses');
  const pendingGradingEl = document.getElementById('pendingGrading');
  const upcomingCountEl = document.getElementById('upcomingCount');
  const upcomingList = document.getElementById('teacherUpcoming');
  const upcomingRefresh = document.getElementById('upcomingRefresh');
  const cardGrid = document.getElementById('cardGrid');
  const toggleView = document.getElementById('toggleView');
  const exportCsv = document.getElementById('exportCsv');
  const autoRefreshCheckbox = document.getElementById('autoRefresh');

  const courseModal = document.getElementById('courseModal');
  const closeCourseModal = document.getElementById('closeCourseModal');
  const courseModalTitle = document.getElementById('courseModalTitle');
  const courseModalSchedule = document.getElementById('courseModalSchedule');
  const courseModalRoom = document.getElementById('courseModalRoom');
  const courseModalDesc = document.getElementById('courseModalDesc');
  const openAttendance = document.getElementById('openAttendance');
  const openGradebook = document.getElementById('openGradebook');
  const openAnalytics = document.getElementById('openAnalytics');

  const logoutBtn = document.getElementById('logoutBtn');

  let courses = [];
  let filtered = [];
  let viewMode = localStorage.getItem('teacher.view') || 'table';
  let autoRefreshTimer = null;
  const AUTO_REFRESH_INTERVAL = 60 * 1000;

  function dayNameToIndex(name){
    const map = {
      Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3,
      Thursday: 4, Friday: 5, Saturday: 6
    };
    return map[name] ?? null;
  }

  function formatDateShort(d){
    const opts = { month:'short', day:'numeric' };
    return d.toLocaleDateString(undefined, opts);
  }

  function nextDateForDay(dayName, startTime){
    const idx = dayNameToIndex(dayName);
    if (idx === null) return null;

    const now = new Date();
    const result = new Date(now);

    // set to this week's desired day
    const diff = (idx - now.getDay() + 7) % 7;
    result.setDate(now.getDate() + diff);

    // set time
    const [hh, mm] = (startTime || '00:00').split(':').map(n => parseInt(n, 10));
    result.setHours(hh || 0, mm || 0, 0, 0);

    // if it's today but already passed, move to next week
    if (diff === 0 && result <= now) {
      result.setDate(result.getDate() + 7);
    }
    return result;
  }

  function setView(mode){
    viewMode = mode;
    localStorage.setItem('teacher.view', mode);

    const tableEl = document.getElementById('coursesTable');
    if (mode === 'cards'){
      if (tableEl) tableEl.style.display = 'none';
      if (cardGrid) cardGrid.classList.remove('hidden');
      if (toggleView) toggleView.textContent = 'Table';
    } else {
      if (tableEl) tableEl.style.display = '';
      if (cardGrid) cardGrid.classList.add('hidden');
      if (toggleView) toggleView.textContent = 'Cards';
    }
    renderCourses(filtered);
  }

  function renderCourses(list){
    if (viewMode === 'cards'){
      if (!cardGrid) return;
      cardGrid.innerHTML = '';
      if (!list.length){
        cardGrid.innerHTML = '<div class="message">No courses found.</div>';
        return;
      }

      list.forEach(course => {
        const card = document.createElement('div');
        card.className = 'course-card';
        card.innerHTML = `
          <div>
            <strong>${course.code} — ${course.name}</strong>
            <div class="meta">${course.day_of_week} ${course.start_time} - ${course.end_time}</div>
          </div>
          <div class="meta">Room: ${course.room || 'TBA'}</div>
          <div class="course-actions">
            <button class="action" data-id="${course.id}" data-action="attendance">Attendance</button>
            <button class="action" data-id="${course.id}" data-action="gradebook">Gradebook</button>
            <button class="action" data-id="${course.id}" data-action="analytics">Analytics</button>
            <button class="action" data-id="${course.id}" data-action="details">Details</button>
          </div>
        `;
        cardGrid.appendChild(card);
      });
      return;
    }

    // table mode
    if (!tableBody) return;
    tableBody.innerHTML = '';
    if (!list.length){
      tableBody.innerHTML = '<tr><td colspan="4">No courses found.</td></tr>';
      return;
    }

    list.forEach(course => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${course.code}</td>
        <td>${course.name}</td>
        <td>${course.day_of_week} ${course.start_time} - ${course.end_time}</td>
        <td>
          <button class="action" data-id="${course.id}" data-action="attendance">Attendance</button>
          <button class="action" data-id="${course.id}" data-action="gradebook">Gradebook</button>
          <button class="action" data-id="${course.id}" data-action="analytics">Analytics</button>
          <button class="action" data-id="${course.id}" data-action="details">Details</button>
        </td>
      `;
      tableBody.appendChild(tr);
    });
  }

  function applyFilters(){
    const term = (searchCourse?.value || '').toLowerCase().trim();
    const day = filterDay?.value || '';

    filtered = courses.filter(c => {
      const matchesTerm = !term ||
        (c.name || '').toLowerCase().includes(term) ||
        (c.code || '').toLowerCase().includes(term);

      const matchesDay = !day || c.day_of_week === day;
      return matchesTerm && matchesDay;
    });

    renderCourses(filtered);
    updateUpcomingList();
  }

  function computeStats(){
    if (totalCoursesEl) totalCoursesEl.textContent = courses.length;

    const now = new Date();
    const todayIdx = now.getDay();
    const todays = courses.filter(c => dayNameToIndex(c.day_of_week) === todayIdx);
    if (todayClassesEl) todayClassesEl.textContent = todays.length;

    // demo-ish number for pending grading (replace with API later)
    if (pendingGradingEl) pendingGradingEl.textContent =
      courses.length ? Math.min(12, Math.floor(courses.length * 0.4)) : 0;
  }

  function updateUpcomingList(){
    if (!upcomingList) return;

    const now = new Date();
    const base = (filtered.length ? filtered : courses);

    const items = base
      .map(c => {
        const next = nextDateForDay(c.day_of_week, c.start_time);
        const diffDays = next ? Math.floor((+next - +now) / (24 * 60 * 60 * 1000)) : null;
        return { ...c, next, diffDays };
      })
      .filter(i => i.next)
      .sort((a,b) => a.next - b.next)
      .slice(0, 6);

    if (upcomingCountEl) upcomingCountEl.textContent = String(items.length);

    upcomingList.innerHTML = items.length ? items.map(it => {
      let badgeClass = 'future';
      let badgeText = '';

      if (it.diffDays === 0){ badgeClass = 'today'; badgeText = 'Today'; }
      else if (it.diffDays === 1){ badgeClass = 'tomorrow'; badgeText = 'Tomorrow'; }
      else { badgeClass = 'future'; badgeText = `In ${it.diffDays}d`; }

      return `
        <li class="teacher-upcoming-item" data-id="${it.id}">
          <div>
            <strong>${it.name}</strong>
            <small>${it.day_of_week} • ${it.start_time} - ${it.end_time}</small>
          </div>
          <div>
            <span class="schedule-badge ${badgeClass}">${badgeText}</span>
          </div>
        </li>
      `;
    }).join('') : '<li>No upcoming classes</li>';

    // click handlers
    Array.from(document.querySelectorAll('.teacher-upcoming-item')).forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const course = courses.find(c => String(c.id) === String(id));
        if (course) showCourseModal(course);
      });
    });
  }

  function showCourseModal(course){
    if (!courseModal) return;
    courseModalTitle.textContent = `${course.code} — ${course.name}`;
    courseModalSchedule.textContent = `${course.day_of_week} ${course.start_time} - ${course.end_time}`;
    courseModalRoom.textContent = `Room: ${course.room || 'TBA'}`;
    courseModalDesc.textContent = course.description || '';

    openAttendance.href = `teacher_attendance.html?course_id=${course.id}`;
    openGradebook.href = `teacher_gradebook.html?course_id=${course.id}`;
    if (openAnalytics) openAnalytics.onclick = (e) => { e.preventDefault(); showAnalytics(course); };

    courseModal.classList.add('show');
  }

  function exportCoursesCSV(list){
    const rows = [['id','code','name','day','start','end','room']];
    (list.length ? list : courses).forEach(c => {
      rows.push([c.id, c.code, c.name, c.day_of_week, c.start_time, c.end_time, c.room || '']);
    });

    const csv = rows
      .map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'courses.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function setAutoRefresh(enabled){
    if (autoRefreshTimer) clearInterval(autoRefreshTimer);

    if (enabled){
      autoRefreshTimer = setInterval(updateUpcomingList, AUTO_REFRESH_INTERVAL);
      localStorage.setItem('teacher.autoRefresh', '1');
    } else {
      localStorage.removeItem('teacher.autoRefresh');
    }
  }

  // Actions (table)
  if (tableBody){
    tableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const course = courses.find(c => String(c.id) === String(id));
      if (!course) return;

      if (action === 'attendance') window.location.href = `teacher_attendance.html?course_id=${id}`;
      if (action === 'gradebook') window.location.href = `teacher_gradebook.html?course_id=${id}`;
      if (action === 'analytics') showAnalytics(course);
      if (action === 'details') showCourseModal(course);
    });
  }

  // Actions (cards)
  if (cardGrid){
    cardGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const course = courses.find(c => String(c.id) === String(id));
      if (!course) return;

      if (action === 'attendance') window.location.href = `teacher_attendance.html?course_id=${id}`;
      if (action === 'gradebook') window.location.href = `teacher_gradebook.html?course_id=${id}`;
      if (action === 'analytics') showAnalytics(course);
      if (action === 'details') showCourseModal(course);
    });
  }

  // Modal close / analytics modal logic
  if (closeCourseModal && courseModal){
    closeCourseModal.addEventListener('click', () => courseModal.classList.remove('show'));
    courseModal.addEventListener('click', (e) => {
      if (e.target === courseModal) courseModal.classList.remove('show');
    });

    // hook analytics link inside course modal
    if (openAnalytics) {
      openAnalytics.addEventListener('click', (e) => {
        e.preventDefault();
        const idPart = courseModalTitle.textContent || '';
        // find course by matching id from the link we set in showCourseModal
        const match = idPart.match(/\#?(\d+)/);
        // avoid relying on id in title; instead openAnalytics is wired in showCourseModal directly
      });
    }
  }

  // Analytics modal elements
  const analyticsModal = document.getElementById('analyticsModal');
  const analyticsTitle = document.getElementById('analyticsTitle');
  const analyticsSummary = document.getElementById('analyticsSummary');
  const analyticsBody = document.getElementById('analyticsBody');
  const analyticsStart = document.getElementById('analyticsStart');
  const analyticsEnd = document.getElementById('analyticsEnd');
  const analyticsRefresh = document.getElementById('analyticsRefresh');
  const analyticsExportCSV = document.getElementById('analyticsExportCSV');
  const analyticsExportJSON = document.getElementById('analyticsExportJSON');
  const analyticsChartEl = document.getElementById('analyticsChart');
  const closeAnalyticsModal = document.getElementById('closeAnalyticsModal');
  let analyticsChart = null;
  let currentAnalyticsCourse = null;

  function showAnalytics(course){
    if (!analyticsModal) return;
    currentAnalyticsCourse = course;
    analyticsTitle.textContent = `Attendance — ${course.code} ${course.name}`;

    // default date range: last 90 days
    const end = new Date();
    const start = new Date(); start.setDate(end.getDate() - 90);
    analyticsStart.value = start.toISOString().slice(0,10);
    analyticsEnd.value = end.toISOString().slice(0,10);

    fetchStats(course.id, analyticsStart.value, analyticsEnd.value);
    analyticsModal.style.display = 'flex';
  }

  async function fetchStats(courseId, startDate, endDate){
    if (!courseId) return;
    analyticsSummary.textContent = 'Loading…';
    analyticsBody.innerHTML = '';
    try{
      const params = new URLSearchParams({ course_id: courseId, start_date: startDate, end_date: endDate });
      const res = await fetch('../api/teacher_attendance_stats.php?' + params.toString());
      const data = await res.json();
      if (!data.success){ analyticsSummary.textContent = data.message || 'Failed to load'; return; }

      analyticsSummary.innerHTML = `From <strong>${data.start_date}</strong> to <strong>${data.end_date}</strong> — <strong>Total classes:</strong> ${data.total_classes} • <strong>Attendance rate:</strong> ${data.attendance_rate===null?'-':data.attendance_rate + '%'} `;

      if (Array.isArray(data.students) && data.students.length){
        analyticsBody.innerHTML = data.students.map(s => `<tr>
          <td>${s.first_name} ${s.last_name}</td>
          <td>${s.present_count}</td>
          <td>${s.absent_count}</td>
          <td>${s.excused_count}</td>
          <td>${s.total_records}</td>
          <td>${s.attendance_percent===null?'-':s.attendance_percent + '%'}</td>
        </tr>`).join('');

        // draw chart if Chart.js available
        if (window.Chart && analyticsChartEl){
          const labels = data.students.map(s => `${s.first_name} ${s.last_name}`);
          const vals = data.students.map(s => s.attendance_percent || 0);
          if (analyticsChart) analyticsChart.destroy();
          analyticsChart = new Chart(analyticsChartEl.getContext('2d'), {
            type: 'bar', data: { labels, datasets: [{ label: 'Attendance %', data: vals, backgroundColor: 'rgba(54,162,235,0.5)' }] },
            options: { responsive:true, scales:{ y:{ beginAtZero:true, max:100 } } }
          });
        }
      } else {
        analyticsBody.innerHTML = '<tr><td colspan="6">No attendance records in this range.</td></tr>';
        if (analyticsChart && analyticsChart.destroy) { analyticsChart.destroy(); analyticsChart = null; }
      }
    }catch(e){ console.error(e); analyticsSummary.textContent = 'Error loading analytics'; }
  }

  // analytics actions
  if (closeAnalyticsModal && analyticsModal){
    closeAnalyticsModal.addEventListener('click', () => { analyticsModal.style.display = 'none'; currentAnalyticsCourse = null; });
    analyticsModal.addEventListener('click', (e) => { if (e.target === analyticsModal) analyticsModal.style.display = 'none'; });
  }
  if (analyticsRefresh){ analyticsRefresh.addEventListener('click', () => { if (currentAnalyticsCourse) fetchStats(currentAnalyticsCourse.id, analyticsStart.value, analyticsEnd.value); }); }
  if (analyticsExportCSV){ analyticsExportCSV.addEventListener('click', () => {
    if (!currentAnalyticsCourse) return alert('No course selected');
    const params = new URLSearchParams({ course_id: currentAnalyticsCourse.id, start_date: analyticsStart.value, end_date: analyticsEnd.value, format: 'csv' });
    window.location = '../api/teacher_attendance_stats.php?' + params.toString();
  }); }
  if (analyticsExportJSON){ analyticsExportJSON.addEventListener('click', async () => {
    if (!currentAnalyticsCourse) return alert('No course selected');
    try{
      const params = new URLSearchParams({ course_id: currentAnalyticsCourse.id, start_date: analyticsStart.value, end_date: analyticsEnd.value });
      const res = await fetch('../api/teacher_attendance_stats.php?' + params.toString());
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `attendance_stats_${currentAnalyticsCourse.id}_${analyticsStart.value}_${analyticsEnd.value}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }catch(e){ console.error(e); alert('Export failed'); }
  }); }

  // ensure openAnalytics button inside the courseModal opens the right course analytics
  const openAnalyticsBtn = document.getElementById('openAnalytics');
  if (openAnalyticsBtn){ openAnalyticsBtn.addEventListener('click', (e) => { e.preventDefault(); // if modal open, try to find course by title text
    const title = courseModalTitle.textContent || '';
    // find course by matching code in title
    const codePart = title.split('—')[0]?.trim();
    const course = courses.find(c => (c.code && c.code === codePart) || (`${c.code} — ${c.name}`) === title);
    if (course) showAnalytics(course);
  }); }


  // filters
  if (searchCourse){
    searchCourse.addEventListener('input', (e) => {
      localStorage.setItem('teacher.search', e.target.value || '');
      applyFilters();
    });
  }
  if (filterDay){
    filterDay.addEventListener('change', (e) => {
      localStorage.setItem('teacher.filterDay', e.target.value || '');
      applyFilters();
    });
  }

  // export
  if (exportCsv){
    exportCsv.addEventListener('click', () => exportCoursesCSV(filtered.length ? filtered : courses));
  }

  // toggle
  if (toggleView){
    toggleView.addEventListener('click', () => {
      setView(viewMode === 'cards' ? 'table' : 'cards');
    });
  }

  // upcoming refresh
  if (upcomingRefresh){
    upcomingRefresh.addEventListener('click', updateUpcomingList);
  }

  // auto refresh
  if (autoRefreshCheckbox){
    const saved = !!localStorage.getItem('teacher.autoRefresh');
    autoRefreshCheckbox.checked = saved;
    autoRefreshCheckbox.addEventListener('change', (e) => setAutoRefresh(!!e.target.checked));
    if (saved) setAutoRefresh(true);
  }

  // logout (optional)
  if (logoutBtn){
    logoutBtn.addEventListener('click', async () => {
      try { await fetch('../api/logout.php'); } catch (e) {}
      window.location.href = 'login.html';
    });
  }

  async function loadCourses(){
    try {
      const res = await fetch('../api/teacher_courses.php');
      const data = await res.json();
      if (data && data.success && Array.isArray(data.courses)){
        courses = data.courses;
      } else {
        courses = demoCourses;
      }
    } catch (err) {
      console.error(err);
      courses = demoCourses;
    }

    filtered = [...courses];
    computeStats();
    applyFilters(); // renders + upcoming
  }

  // init UI state
  (function initUI(){
    if (searchCourse) searchCourse.value = localStorage.getItem('teacher.search') || '';
    if (filterDay) filterDay.value = localStorage.getItem('teacher.filterDay') || '';
    setView(viewMode);
  })();

  loadCourses();
});
