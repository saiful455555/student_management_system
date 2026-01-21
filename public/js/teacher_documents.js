document.addEventListener('DOMContentLoaded', () => {
  const docsBody = document.getElementById('docsBody');
  const searchInput = document.getElementById('searchInput');
  const courseFilter = document.getElementById('courseFilter');
  const refreshBtn = document.getElementById('refreshBtn');

n  let allDocs = [];
  let courses = [];
  let searchTimer = null;

n  async function loadTeacherCourses(){
    try{
      const res = await fetch('../api/teacher_courses.php');
      const data = await res.json();
      if (data && data.success && Array.isArray(data.courses)){
        courses = data.courses;
        courses.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.id; opt.textContent = c.name; courseFilter.appendChild(opt);
        });
      }
    }catch(e){ console.error('Could not load courses', e); }
  }

n  async function loadDocuments(){
    const params = new URLSearchParams();
    const term = (searchInput.value||'').trim();
    const courseId = (courseFilter.value||'').trim();
    if (term) params.set('search', term);
    if (courseId) params.set('course_id', courseId);

n    docsBody.innerHTML = '<tr><td colspan="7">Loading…</td></tr>';
    try{
      const res = await fetch('../api/teacher_documents.php?' + params.toString());
      const data = await res.json();
      if (!data.success){ docsBody.innerHTML = `<tr><td colspan="7">${data.message||'Failed to load'}</td></tr>`; return; }
      allDocs = data.documents || [];
      renderTable(allDocs);
    }catch(err){
      console.error(err);
      docsBody.innerHTML = '<tr><td colspan="7">Could not load documents</td></tr>';
    }
  }

n  function renderTable(list){
    docsBody.innerHTML = '';
    if (!list.length){ docsBody.innerHTML = '<tr><td colspan="7">No submissions found.</td></tr>'; return; }
    list.forEach(doc => {
      const tr = document.createElement('tr');
      const reviewed = parseInt(doc.reviewed) === 1;
      tr.innerHTML = `
        <td><a href="teacher_student_results.html?user_id=${doc.user_id}">${doc.first_name} ${doc.last_name}</a></td>
        <td>${doc.course_name || ''}</td>
        <td><a class="download-link" href="../uploads/${doc.path}" target="_blank">${doc.filename}</a></td>
        <td>${doc.description || ''}</td>
        <td class="muted">${doc.upload_date}</td>
        <td>${reviewed ? '<span class="badge-reviewed">Reviewed</span>' : '<span class="badge-pending">Pending</span>'}</td>
        <td></td>
      `;
      const reviewCell = tr.querySelector('td:last-child');
      const textarea = document.createElement('textarea'); textarea.className = 'review-text'; textarea.rows = 2; textarea.placeholder = 'Add review/comment'; textarea.value = doc.review_comment || '';
      const btn = document.createElement('button'); btn.textContent = reviewed ? 'Update' : 'Submit';
      btn.addEventListener('click', async () => {
        const comment = textarea.value.trim();
        btn.disabled = true; btn.textContent = 'Saving…';
        try{
          const res = await fetch('../api/teacher_documents.php', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ doc_id: parseInt(doc.id), comment })
          });
          const result = await res.json();
          if (result.success){
            await loadDocuments();
          } else {
            alert(result.message || 'Failed to save review');
          }
        }catch(e){ console.error(e); alert('Error saving review'); }
        btn.disabled = false; btn.textContent = reviewed ? 'Update' : 'Submit';
      });
      reviewCell.appendChild(textarea); reviewCell.appendChild(btn);
      docsBody.appendChild(tr);
    });
  }


n  // debounce search input -> call server-side filtered load
  searchInput.addEventListener('input', () => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { loadDocuments(); }, 300);
  });
  courseFilter.addEventListener('change', () => { loadDocuments(); });
  refreshBtn.addEventListener('click', () => { loadDocuments(); loadTeacherCourses(); });

  // Export / View JSON buttons
  const exportJsonBtn = document.getElementById('exportJsonBtn');
  const viewJsonBtn = document.getElementById('viewJsonBtn');
  const exportAllBtn = document.getElementById('exportAllBtn');
  const jsonModal = document.getElementById('jsonModal');
  const jsonContent = document.getElementById('jsonContent');
  const closeJsonModal = document.getElementById('closeJsonModal');
  const downloadJsonFromModal = document.getElementById('downloadJsonFromModal');

  function downloadJSON(filename, obj){
    try{
      const blob = new Blob([JSON.stringify(obj, null, 2)], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }catch(e){ console.error('Download failed', e); alert('Could not download JSON'); }
  }

  exportJsonBtn.addEventListener('click', () => {
    downloadJSON('teacher_documents_filtered_' + new Date().toISOString().slice(0,10) + '.json', allDocs);
  });

  viewJsonBtn.addEventListener('click', () => {
    jsonContent.textContent = JSON.stringify(allDocs, null, 2);
    jsonModal.style.display = 'flex';
  });

  closeJsonModal.addEventListener('click', () => { jsonModal.style.display = 'none'; });
  downloadJsonFromModal.addEventListener('click', () => {
    const content = jsonContent.textContent || '[]';
    try{
      const parsed = JSON.parse(content);
      downloadJSON('teacher_documents_preview_' + new Date().toISOString().slice(0,10) + '.json', parsed);
    }catch(e){ alert('Invalid JSON content'); }
  });

  exportAllBtn.addEventListener('click', async () => {
    try{
      exportAllBtn.disabled = true; exportAllBtn.textContent = 'Exporting…';
      const res = await fetch('../api/teacher_export.php');
      const data = await res.json();
      if (!data.success){ alert(data.message || 'Failed to fetch export'); exportAllBtn.disabled = false; exportAllBtn.textContent = 'Export All Data'; return; }
      downloadJSON('teacher_export_' + new Date().toISOString().slice(0,10) + '.json', data);
    }catch(e){ console.error(e); alert('Could not export teacher data'); }
    exportAllBtn.disabled = false; exportAllBtn.textContent = 'Export All Data';
  });

  // init
  (async function init(){ await loadTeacherCourses(); await loadDocuments(); })();
});