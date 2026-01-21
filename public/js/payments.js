// payments.js
document.addEventListener('DOMContentLoaded', () => {
  const balanceDiv = document.getElementById('balance');
  const paymentTableBody = document.getElementById('paymentTableBody');
  const paymentForm = document.getElementById('paymentForm');
  const paymentMessage = document.getElementById('paymentMessage');
  const logoutBtn = document.getElementById('logoutBtn');
  async function loadPayments() {
    try {
      const res = await fetch('../api/payments.php');
      const data = await res.json();
      if (data.success) {
        balanceDiv.textContent = `Outstanding Balance: $${data.balance.toFixed(2)}`;
        renderTable(data.payments);
      } else {
        paymentMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      paymentMessage.textContent = 'Failed to load payment info.';
    }
  }
  function renderTable(payments) {
    paymentTableBody.innerHTML = '';
    payments.forEach(p => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.date}</td>
        <td>$${parseFloat(p.amount).toFixed(2)}</td>
        <td>${p.method}</td>
        <td>${p.status}</td>
      `;
      paymentTableBody.appendChild(tr);
    });
  }
  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    paymentMessage.textContent = '';
    const amount = parseFloat(document.getElementById('amount').value);
    const method = document.getElementById('method').value;
    if (amount <= 0) {
      paymentMessage.textContent = 'Amount must be greater than zero.';
      return;
    }
    try {
      const res = await fetch('../api/payments.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, method })
      });
      const data = await res.json();
      if (data.success) {
        paymentMessage.style.color = 'green';
        paymentMessage.textContent = data.message;
        paymentForm.reset();
        loadPayments();
      } else {
        paymentMessage.style.color = '#d32f2f';
        paymentMessage.textContent = data.message;
      }
    } catch (err) {
      console.error(err);
      paymentMessage.style.color = '#d32f2f';
      paymentMessage.textContent = 'Payment failed.';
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
  loadPayments();
});