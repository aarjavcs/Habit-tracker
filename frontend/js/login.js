/**
 * Login page logic
 */
const API_BASE = 'http://127.0.0.1:8000';

const form = document.getElementById('loginForm');
const btnText = document.getElementById('btnText');
const btnSpinner = document.getElementById('btnSpinner');
const submitBtn = document.getElementById('submitBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

function setLoading(loading) {
    if (loading) {
        btnText.style.display = 'none';
        btnSpinner.style.display = 'inline-block';
        submitBtn.disabled = true;
        loadingOverlay.classList.add('active');
    } else {
        btnText.style.display = 'inline';
        btnSpinner.style.display = 'none';
        submitBtn.disabled = false;
        loadingOverlay.classList.remove('active');
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        Toast.error('Please fill in all fields.');
        return;
    }

    setLoading(true);

    try {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (res.ok) {
            // Save JWT token
            localStorage.setItem('access_token', data.access_token);
            Toast.success('Login successful! Redirecting…');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            Toast.error(data.detail || data.message || 'Invalid credentials. Please try again.');
        }
    } catch (err) {
        Toast.error('Network error. Please check your connection.');
    } finally {
        setLoading(false);
    }
});
