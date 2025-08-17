// script.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = '';

    // basic validation
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      statusEl.textContent = 'Please fill all fields.';
      return;
    }
    if (message.length < 5) {
      statusEl.textContent = 'Message must be at least 5 characters.';
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = 'Sending...';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message })
      });
      const json = await res.json();
      if (!res.ok) {
        statusEl.textContent = json.error || 'Failed to send message.';
      } else {
        statusEl.textContent = 'Thanks! Message sent — you should receive email & SMS shortly.';
        form.reset();
      }
    } catch (err) {
      console.error(err);
      statusEl.textContent = 'Network error — try again later.';
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });
});
