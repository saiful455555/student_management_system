// timetable.js
document.addEventListener('DOMContentLoaded', () => {
  const timetableBody = document.getElementById('timetableBody');
  const timetableMessage = document.getElementById('timetableMessage');
  const logoutBtn = document.getElementById('logoutBtn');

  // Demo schedule to display when API is unavailable. These values are hard-coded to avoid
  // cross-origin restrictions when loading the page locally via file://. You can update
  // or extend this array to showcase additional courses or times.
  const demoSchedule = [
    { name: 'Programming', day_of_week: 'Monday', start_time: '09:00', end_time: '10:30', room: 'Room 101' },
    { name: 'Calculus', day_of_week: 'Tuesday', start_time: '11:00', end_time: '12:30', room: 'Room 102' },
    { name: 'English', day_of_week: 'Wednesday', start_time: '14:00', end_time: '15:30', room: 'Room 103' },
    { name: 'Data Structures', day_of_week: 'Thursday', start_time: '10:00', end_time: '11:30', room: 'Room 104' },
    { name: 'History', day_of_week: 'Friday', start_time: '13:00', end_time: '14:30', room: 'Room 105' }
  ];

  // Render the timetable rows
  function renderTable(schedule) {
    timetableBody.innerHTML = '';
    schedule.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.name || item.course_name}</td>
        <td>${item.day_of_week}</td>
        <td>${item.start_time}</td>
        <td>${item.end_time}</td>
        <td>${item.room || ''}</td>
      `;
      timetableBody.appendChild(tr);
    });
  }

  // Load fallback demo schedule when API is unavailable or fails
  async function loadDemo() {
    // Render the predefined demo schedule. Since this is a local page loaded via file://,
    // we avoid fetching a separate JSON file due to browser security restrictions.
    renderTable(demoSchedule);
    timetableMessage.style.color = '#004080';
    timetableMessage.textContent = 'Showing demo timetable';
  }

  // Attempt to load the timetable via the API; fallback to demo on failure
  async function loadTimetable() {
    try {
      const res = await fetch('../api/timetable.php');
      const data = await res.json();
      if (data && data.success) {
        renderTable(data.schedule);
      } else {
        // If API returns an error message, show it and fallback
        timetableMessage.textContent = data && data.message ? data.message : '';
        await loadDemo();
      }
    } catch (err) {
      console.error(err);
      await loadDemo();
    }
  }

  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });

  loadTimetable();
});