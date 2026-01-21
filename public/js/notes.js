// Fetch and display course notes. Falls back to demo data if API call fails.
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('notesContainer');
  // Demo notes array in case backend isn't available
  const demoNotes = [
    {
      title: 'Demo Programming Lecture 1',
      content: 'Introduction to variables, data types and basic I/O operations.',
      uploaded_at: '2024-08-18 10:00:00'
    },
    {
      title: 'Demo Calculus Chapter 2',
      content: 'Continuity, limits and intermediate value theorem.',
      uploaded_at: '2024-08-19 11:30:00'
    },
    {
      title: 'Demo English Composition Tips',
      content: 'How to structure an essay with a clear introduction, body and conclusion.',
      uploaded_at: '2024-08-20 12:45:00'
    }
  ];

  function renderNotes(notes) {
    container.innerHTML = '';
    notes.forEach(note => {
      const div = document.createElement('div');
      div.className = 'note';
      const title = document.createElement('h3');
      title.textContent = note.title;
      const content = document.createElement('p');
      // Show a snippet of the content (first 150 characters)
      const snippet = note.content.length > 150 ? note.content.substring(0, 147) + '...' : note.content;
      content.textContent = snippet;
      const date = document.createElement('p');
      date.className = 'date';
      const dateObj = new Date(note.uploaded_at);
      date.textContent = `Uploaded on ${dateObj.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}`;
      div.appendChild(title);
      div.appendChild(content);
      div.appendChild(date);
      container.appendChild(div);
    });
  }

  fetch('../api/course_notes.php')
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(data => {
      if (data.success && Array.isArray(data.notes)) {
        renderNotes(data.notes);
      } else {
        renderNotes(demoNotes);
      }
    })
    .catch(() => {
      renderNotes(demoNotes);
    });
});