// documents.js
document.addEventListener('DOMContentLoaded', () => {
  const uploadForm = document.getElementById('uploadForm');
  const docMessage = document.getElementById('docMessage');
  const docTableBody = document.getElementById('docTableBody');
  const logoutBtn = document.getElementById('logoutBtn');
  async function loadDocuments() {
    try {
      const res = await fetch('../api/documents.php');
      const data = await res.json();
      if (data.success) {
        renderTable(data.documents);
      } else {
        docMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      docMessage.textContent = 'Could not load documents.';
    }
  }
  function renderTable(docs) {
    docTableBody.innerHTML = '';
    docs.forEach(doc => {
      const tr = document.createElement('tr');
      const link = `<a class="download-link" href="../uploads/${doc.path}" download>${doc.filename}</a>`;
      tr.innerHTML = `
        <td>${link}</td>
        <td>${doc.description || ''}</td>
        <td>${doc.upload_date}</td>
        <td><a class="download-link" href="../uploads/${doc.path}" download>Download</a></td>
      `;
      docTableBody.appendChild(tr);
    });
  }
  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    docMessage.textContent = '';
    const fileInput = document.getElementById('file');
    const description = document.getElementById('description').value;
    if (!fileInput.files.length) {
      docMessage.textContent = 'Please choose a file.';
      return;
    }
    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    formData.append('description', description);
    try {
      const res = await fetch('../api/documents.php', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        docMessage.style.color = 'green';
        docMessage.textContent = data.message;
        uploadForm.reset();
        loadDocuments();
      } else {
        docMessage.style.color = '#d32f2f';
        docMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      docMessage.style.color = '#d32f2f';
      docMessage.textContent = 'Upload failed.';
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
  loadDocuments();
});