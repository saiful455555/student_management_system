// Fetch and display notices in the table. Falls back to demo data if API call fails.
document.addEventListener('DOMContentLoaded', () => {
  const tableBody = document.querySelector('#noticesTable tbody');

  // Demo notices in case the backend is unavailable
  const demoNotices = [
    {
      title: 'Demo Orientation',
      description: 'Welcome to the demo orientation. Stay tuned for updates.',
      created_at: '2024-08-15 09:00:00'
    },
    {
      title: 'Demo Faculty Meeting',
      description: 'Monthly demo faculty meeting will be held next Monday.',
      created_at: '2024-08-20 12:00:00'
    },
    {
      title: 'Maintenance Notice',
      description: 'The system will be under maintenance this weekend.',
      created_at: '2024-08-22 14:30:00'
    }
  ];

  function populateTable(notices) {
    tableBody.innerHTML = '';
    notices.forEach(notice => {
      const tr = document.createElement('tr');
      const titleTd = document.createElement('td');
      const descTd = document.createElement('td');
      const dateTd = document.createElement('td');
      titleTd.textContent = notice.title;
      descTd.textContent = notice.description;
      // Format date nicely (YYYY-MM-DD)
      const date = new Date(notice.created_at);
      dateTd.textContent = date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      tr.appendChild(titleTd);
      tr.appendChild(descTd);
      tr.appendChild(dateTd);
      tableBody.appendChild(tr);
    });
  }

  // Try fetching notices from backend
  fetch('../api/notices.php')
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(data => {
      if (data.success && Array.isArray(data.notices)) {
        populateTable(data.notices);
      } else {
        populateTable(demoNotices);
      }
    })
    .catch(() => {
      // On error use demo data
      populateTable(demoNotices);
    });
});