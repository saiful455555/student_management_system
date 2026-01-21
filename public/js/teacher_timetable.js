document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('timetableBody');

  // Demo schedule used when the API is unavailable. Hard-coded to avoid file:// fetch issues.
  const demoSchedule = [
    { name: 'Programming', day_of_week: 'Monday', start_time: '09:00', end_time: '10:30', room: 'Room 101' },
    { name: 'Calculus', day_of_week: 'Tuesday', start_time: '11:00', end_time: '12:30', room: 'Room 102' },
    { name: 'English', day_of_week: 'Wednesday', start_time: '14:00', end_time: '15:30', room: 'Room 103' },
    { name: 'Data Structures', day_of_week: 'Thursday', start_time: '10:00', end_time: '11:30', room: 'Room 104' },
    { name: 'History', day_of_week: 'Friday', start_time: '13:00', end_time: '14:30', room: 'Room 105' }
  ];

  // Render the schedule rows
  function renderSchedule(schedule) {
    tbody.innerHTML = '';
    schedule.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.course_name}</td>
        <td>${item.day_of_week}</td>
        <td>${item.start_time}</td>
        <td>${item.end_time}</td>
        <td>${item.room || ''}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Load fallback demo schedule for teachers when API is unavailable or fails
  async function loadDemo() {
    // Map the hard-coded demoSchedule into the structure expected by the teacher timetable table
    const mapped = demoSchedule.map(item => ({
      course_name: item.name,
      day_of_week: item.day_of_week,
      start_time: item.start_time,
      end_time: item.end_time,
      room: item.room
    }));
    renderSchedule(mapped);
  }

  // Attempt to load the teacher timetable via API; fallback to demo on failure
  async function loadTimetable() {
    try {
      const response = await fetch('../api/teacher_timetable.php');
      const data = await response.json();
      if (data && data.success) {
        renderSchedule(data.schedule);
      } else {
        await loadDemo();
      }
    } catch (err) {
      console.error(err);
      await loadDemo();
    }
  }

  loadTimetable();
});