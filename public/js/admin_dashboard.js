// admin_dashboard.js

document.addEventListener('DOMContentLoaded', () => {
  const totalStudentsEl = document.getElementById('totalStudents');
  const recentAbsencesEl = document.getElementById('recentAbsences');
  const activityList = document.getElementById('activityList');
  const refreshBtn = document.getElementById('refreshBtn');
  const lastUpdated = document.getElementById('lastUpdated');

  async function load() {
    try {
      if (totalStudentsEl) totalStudentsEl.textContent = '...';
      if (recentAbsencesEl) recentAbsencesEl.textContent = '...';
      if (activityList) activityList.innerHTML = '<li>Loading…</li>';

      // Fetch students
      let students = [];
      try {
        const res = await fetch('students.json');
        if (res.ok) {
          const data = await res.json();
          students = Array.isArray(data.students) ? data.students : [];
        }
      } catch (e) {
        console.warn('students.json not available', e);
      }

      // Schedule
      let schedule = [];
      try {
        const res = await fetch('demo_schedule.json');
        if (res.ok) {
          const data = await res.json();
          schedule = Array.isArray(data.schedule) ? data.schedule : [];
        }
      } catch (e) {
        console.warn('demo_schedule.json not available', e);
      }

      // Attendance demo
      let attendance = [];
      try {
        const res = await fetch('demo_attendance.json');
        if (res.ok) {
          const data = await res.json();
          attendance = Array.isArray(data.attendance) ? data.attendance : [];
        }
      } catch (e) {
        console.warn('demo_attendance.json not available', e);
      }

      // Totals & derived data - simplified (no GPA chart / upcoming classes)
      const total = students.length;
      const absences = attendance.filter(a => (a.status || '') !== 'Present').length;

      if (totalStudentsEl) totalStudentsEl.textContent = total;
      if (recentAbsencesEl) recentAbsencesEl.textContent = absences;

      // Recent activity - show up to 6 students (latest items if array is ordered)
      if (activityList) {
        activityList.innerHTML = '';
        if (!students.length) {
          activityList.innerHTML = '<li>No student records available</li>';
        } else {
          students.slice(0,6).forEach(s => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${s.name || '—'}</strong> <small>${s.semester ? s.semester : ''} • GPA: ${s.gpa ?? '—'}</small>`;
            activityList.appendChild(li);
          });
        }
      }

      if (lastUpdated) lastUpdated.textContent = new Date().toLocaleString();
    } catch (err) {
      console.error(err);
      if (activityList) activityList.innerHTML = '<li class="error">Failed to load dashboard data</li>';
    }
  }

  if (refreshBtn) refreshBtn.addEventListener('click', load);

  load();
});