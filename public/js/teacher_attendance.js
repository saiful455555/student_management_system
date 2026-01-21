document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const courseId = params.get('course_id');
  const datePicker = document.getElementById('datePicker');
  const loadBtn = document.getElementById('loadBtn');
  const attendanceBody = document.getElementById('attendanceBody');
  const saveBtn = document.getElementById('saveBtn');
  const courseTitle = document.getElementById('courseTitle');

  if (!courseId) {
    alert('Course ID missing');
    return;
  }
  // Set date to today
  const today = new Date().toISOString().split('T')[0];
  datePicker.value = today;

  async function loadAttendance() {
    const date = datePicker.value;
    // Try API first, fallback to demo file or local demo storage
    try {
      const res = await fetch(`../api/teacher_attendance.php?course_id=${courseId}&date=${date}`);
      const data = await res.json();
      if (data && data.success && Array.isArray(data.attendance)) {
        renderAttendanceRows(data.attendance);
        return;
      }
      throw new Error('API returned no data');
    } catch (err) {
      console.warn('API attendance failed, using demo/local data', err);
      // Check localStorage first (saved demo records)
      const localKey = `demo_teacher_attendance_${courseId}_${date}`;
      const localStr = localStorage.getItem(localKey);
      if (localStr) {
        try {
          const localRecords = JSON.parse(localStr);
          renderAttendanceRows(localRecords);
          return;
        } catch (e) {
          console.error('Failed to parse local demo attendance', e);
        }
      }

      // Load demo file
      try {
        const dres = await fetch('demo_teacher_attendance.json');
        const djson = await dres.json();
        const items = (djson.attendance || []).filter(r => String(r.course_id) === String(courseId) && r.date === date);
        if (items.length) {
          renderAttendanceRows(items);
          return;
        }
        attendanceBody.innerHTML = '<tr><td colspan="3">No attendance records for this date</td></tr>';
      } catch (e) {
        console.error('Failed to load demo attendance', e);
        attendanceBody.innerHTML = '<tr><td colspan="3">No attendance records</td></tr>';
      }
    }
  }

  function renderAttendanceRows(list){
    attendanceBody.innerHTML = '';
    if (!Array.isArray(list) || !list.length) {
      attendanceBody.innerHTML = '<tr><td colspan="3">No attendance records</td></tr>';
      return;
    }
    list.forEach(item => {
      const tr = document.createElement('tr');
      tr.dataset.userId = item.user_id;
      tr.innerHTML = `
        <td>${item.first_name} ${item.last_name}</td>
        <td>
          <select class="statusSelect">
            <option value="Present" ${item.status === 'Present' ? 'selected' : ''}>Present</option>
            <option value="Absent" ${item.status === 'Absent' ? 'selected' : ''}>Absent</option>
            <option value="Excused" ${item.status === 'Excused' ? 'selected' : ''}>Excused</option>
          </select>
        </td>
        <td><input type="text" class="excuseInput" value="${item.excuse || ''}" /></td>
      `;
      attendanceBody.appendChild(tr);
    });
  }

  loadBtn.addEventListener('click', loadAttendance);
  loadAttendance();

  saveBtn.addEventListener('click', async () => {
    const date = datePicker.value;
    const rows = Array.from(attendanceBody.querySelectorAll('tr'));
    const recordsMap = {};
    const recordsArr = rows.map(row => {
      const userId = row.dataset.userId;
      const status = row.querySelector('.statusSelect').value;
      const excuse = row.querySelector('.excuseInput').value;
      recordsMap[userId] = { status, excuse };
      return { user_id: parseInt(userId), status, excuse, first_name: row.cells[0].textContent.split(' ')[0] || '', last_name: row.cells[0].textContent.split(' ').slice(1).join(' ') || '' };
    });

    try {
      const res = await fetch('../api/teacher_attendance.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: parseInt(courseId), date, records: recordsMap })
      });
      const data = await res.json();
      if (data.success) {
        alert('Attendance saved');
        return;
      }
      throw new Error('API save failed');
    } catch (err) {
      console.warn('Save failed, storing locally for demo', err);
      // Save to localStorage as fallback per course+date
      const key = `demo_teacher_attendance_${courseId}_${date}`;
      try {
        localStorage.setItem(key, JSON.stringify(recordsArr));
        alert('Saved locally (demo mode)');
      } catch (e) {
        console.error('Local save failed', e);
        alert('Save failed');
      }
    }
  });
});