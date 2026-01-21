document.addEventListener('DOMContentLoaded', () => {
  const summaryBody = document.getElementById('summaryBody');
  const detailsSection = document.getElementById('detailsSection');
  const detailName = document.getElementById('detailName');
  const historyBody = document.getElementById('historyBody');
  const detailOutstanding = document.getElementById('detailOutstanding');
  const backBtn = document.getElementById('backBtn');

  function loadSummary() {
    fetch('../api/admin_payments.php')
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load summary');
          return;
        }
        summaryBody.innerHTML = '';
        data.summary.forEach(item => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${item.first_name} ${item.last_name}</td>
            <td>${item.total_paid}</td>
            <td>${item.outstanding_balance}</td>
            <td><button data-user="${item.user_id}" data-name="${item.first_name} ${item.last_name}">View</button></td>
          `;
          const btn = tr.querySelector('button');
          btn.addEventListener('click', () => {
            loadDetails(btn.dataset.user, btn.dataset.name);
          });
          summaryBody.appendChild(tr);
        });
      })
      .catch(err => {
        console.error(err);
        alert('Error loading summary');
      });
  }

  function loadDetails(userId, name) {
    fetch(`../api/admin_payments.php?user_id=${userId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success) {
          alert(data.message || 'Failed to load details');
          return;
        }
        detailName.textContent = name;
        historyBody.innerHTML = '';
        data.payments.forEach(p => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${p.amount}</td>
            <td>${p.date}</td>
            <td>${p.method}</td>
            <td>${p.status}</td>
          `;
          historyBody.appendChild(tr);
        });
        detailOutstanding.textContent = `Outstanding Balance: ${data.outstanding}`;
        detailsSection.style.display = 'block';
        summaryBody.parentElement.style.display = 'none';
      })
      .catch(err => {
        console.error(err);
        alert('Error loading details');
      });
  }

  backBtn.addEventListener('click', () => {
    detailsSection.style.display = 'none';
    summaryBody.parentElement.style.display = 'table';
  });

  loadSummary();
});