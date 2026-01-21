// courses.js
document.addEventListener('DOMContentLoaded', () => {
  const courseTableBody = document.getElementById('courseTableBody');
  const courseForm = document.getElementById('courseForm');
  const courseMessage = document.getElementById('courseMessage');
  const logoutBtn = document.getElementById('logoutBtn');
  const registeredTableBody = document.getElementById('registeredTableBody');
  const registeredMessage = document.getElementById('registeredMessage');

  async function loadCourses() {
    try {
      const res = await fetch('../api/courses.php');
      const data = await res.json();
      if (data.success) {
        populateTable(data.courses);
      }
    } catch (err) {
      console.error(err);
    }
  }
  function populateTable(courses) {
    courseTableBody.innerHTML = '';
    courses.forEach(course => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="checkbox" value="${course.id}"/></td>
        <td>${course.code}</td>
        <td>${course.name}</td>
        <td>${course.credits}</td>
        <td>${course.day_of_week}</td>
        <td>${course.start_time} - ${course.end_time}</td>
        <td>${course.room || ''}</td>
      `;
      courseTableBody.appendChild(tr);
    });
  }

  // Load the user's currently registered courses
  async function loadRegisteredCourses() {
    try {
      const res = await fetch('../api/courses.php?enrolled=1');
      const data = await res.json();
      if (data.success) {
        renderRegisteredTable(data.courses);
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Render the registered courses table with drop buttons
  function renderRegisteredTable(courses) {
    registeredTableBody.innerHTML = '';
    courses.forEach(course => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${course.code}</td>
        <td>${course.name}</td>
        <td>${course.credits}</td>
        <td>${course.day_of_week}</td>
        <td>${course.start_time} - ${course.end_time}</td>
        <td>${course.room || ''}</td>
        <td><button class="drop-btn" data-course-id="${course.id}">Drop</button></td>
      `;
      registeredTableBody.appendChild(tr);
    });
    // Attach drop handlers
    registeredTableBody.querySelectorAll('.drop-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const courseId = e.target.getAttribute('data-course-id');
        await dropCourse(parseInt(courseId));
      });
    });
  }

  // Drop a course via DELETE request
  async function dropCourse(courseId) {
    registeredMessage.textContent = '';
    try {
      const res = await fetch('../api/courses.php', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId })
      });
      const data = await res.json();
      if (data.success) {
        registeredMessage.style.color = 'green';
        registeredMessage.textContent = data.message;
        // refresh course lists
        await loadCourses();
        await loadRegisteredCourses();
      } else {
        registeredMessage.style.color = '#d32f2f';
        registeredMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      registeredMessage.style.color = '#d32f2f';
      registeredMessage.textContent = 'An error occurred. Please try again.';
    }
  }
  courseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    courseMessage.textContent = '';
    const checked = Array.from(courseTableBody.querySelectorAll('input[type="checkbox"]:checked'));
    if (!checked.length) {
      courseMessage.textContent = 'Please select at least one course.';
      return;
    }
    const courseIds = checked.map(cb => parseInt(cb.value));
    try {
      const res = await fetch('../api/courses.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseIds })
      });
      const data = await res.json();
      if (data.success) {
        courseMessage.style.color = 'green';
        courseMessage.textContent = data.message;
        // refresh both available and registered courses after registration
        await loadCourses();
        await loadRegisteredCourses();
      } else {
        courseMessage.style.color = '#d32f2f';
        courseMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      courseMessage.style.color = '#d32f2f';
      courseMessage.textContent = 'An error occurred. Please try again.';
    }
  });
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('../api/logout.php');
    } catch (err) {
      console.error(err);
    }
    window.location.href = 'login.html';
  });
  // Initial load of courses and registered courses
  loadCourses();
  loadRegisteredCourses();
});