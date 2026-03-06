/**
 * Dashboard page logic
 */
const API_BASE = 'http://127.0.0.1:8000';
const token = localStorage.getItem('access_token');

// Redirect to login if not authenticated
if (!token) {
    window.location.href = 'login.html';
}

// DOM elements
const habitsGrid = document.getElementById('habitsGrid');
const totalHabitsEl = document.getElementById('totalHabits');
const completedTodayEl = document.getElementById('completedToday');
const completionRateEl = document.getElementById('completionRate');
const loadingOverlay = document.getElementById('loadingOverlay');
const modal = document.getElementById('addHabitModal');
const addHabitForm = document.getElementById('addHabitForm');
const addBtnText = document.getElementById('addBtnText');
const addBtnSpinner = document.getElementById('addBtnSpinner');
const addHabitSubmitBtn = document.getElementById('addHabitSubmitBtn');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');

// Auth header helper
function authHeaders() {
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };
}

// Loading
function setLoading(show) {
    loadingOverlay.classList.toggle('active', show);
}

function setAddLoading(loading) {
    if (loading) {
        addBtnText.style.display = 'none';
        addBtnSpinner.style.display = 'inline-block';
        addHabitSubmitBtn.disabled = true;
    } else {
        addBtnText.style.display = 'inline';
        addBtnSpinner.style.display = 'none';
        addHabitSubmitBtn.disabled = false;
    }
}

// ===== MODAL =====
function openModal() {
    modal.classList.add('active');
    document.getElementById('habitName').focus();
}

function closeModal() {
    modal.classList.remove('active');
    addHabitForm.reset();
}

document.getElementById('addHabitBtn').addEventListener('click', openModal);
document.getElementById('navAddHabit').addEventListener('click', openModal);
document.getElementById('closeModal').addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// ===== SIDEBAR MOBILE =====
mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('active');
});

sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('active');
});

// ===== LOGOUT =====
document.getElementById('navLogout').addEventListener('click', () => {
    localStorage.removeItem('access_token');
    Toast.info('Logged out successfully.');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 800);
});

// ===== HABIT ICONS =====
const habitIcons = ['💪', '📖', '🏃', '🧘', '💧', '🎯', '✍️', '🛌', '🥗', '🎸', '📝', '🚶'];
function randomIcon() {
    return habitIcons[Math.floor(Math.random() * habitIcons.length)];
}

// ===== RENDER HABITS =====
let completedSet = new Set(); // Track completed habits for current session

function renderHabits(habits) {
    const total = habits.length;
    const completed = completedSet.size;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    totalHabitsEl.textContent = total;
    completedTodayEl.textContent = completed;
    completionRateEl.textContent = `${rate}%`;

    if (total === 0) {
        habitsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h3>No habits yet</h3>
        <p>Add your first habit and start building consistency.</p>
        <button class="btn btn-primary" onclick="document.getElementById('addHabitBtn').click()">+ Add Habit</button>
      </div>
    `;
        return;
    }

    habitsGrid.innerHTML = habits
        .map((habit) => {
            const name = habit.habit_name || habit.name || habit;
            const id = habit.id || habit._id || name;
            const isCompleted = completedSet.has(id);
            return `
        <div class="habit-card" data-id="${id}">
          <div class="habit-info">
            <div class="habit-icon">${randomIcon()}</div>
            <div>
              <div class="habit-name">${escapeHtml(name)}</div>
              <div class="habit-streak">${isCompleted ? '✓ Completed today' : 'Tap to complete'}</div>
            </div>
          </div>
          <button class="btn-complete ${isCompleted ? 'completed' : ''}"
                  onclick="completeHabit('${escapeAttr(id)}', '${escapeAttr(name)}', this)"
                  ${isCompleted ? 'disabled' : ''}>
            ${isCompleted ? '✓ Done' : 'Complete'}
          </button>
        </div>
      `;
        })
        .join('');
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function escapeAttr(str) {
    return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ===== LOAD HABITS =====
let currentHabits = [];

async function loadHabits() {
    setLoading(true);
    try {
        const res = await fetch(`${API_BASE}/habits`, {
            headers: authHeaders(),
        });

        if (res.status === 401) {
            localStorage.removeItem('access_token');
            window.location.href = 'login.html';
            return;
        }

        const data = await res.json();
        currentHabits = Array.isArray(data) ? data : data.habits || [];
        renderHabits(currentHabits);
    } catch (err) {
        Toast.error('Failed to load habits. Please try again.');
    } finally {
        setLoading(false);
    }
}

// ===== ADD HABIT =====
addHabitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('habitName').value.trim();
    if (!name) {
        Toast.error('Please enter a habit name.');
        return;
    }

    setAddLoading(true);

    try {
        const res = await fetch(`${API_BASE}/habits/add-habit`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ habit_name: name }),
        });

        if (res.ok) {
            Toast.success(`"${name}" added to your habits!`);
            closeModal();
            await loadHabits();
        } else {
            const data = await res.json();
            Toast.error(data.detail || data.message || 'Failed to add habit.');
        }
    } catch (err) {
        Toast.error('Network error. Please check your connection.');
    } finally {
        setAddLoading(false);
    }
});

// ===== COMPLETE HABIT =====
async function completeHabit(id, name, btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = '…';

    try {
        const res = await fetch(`${API_BASE}/habits/complete`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ habit_name: name }),
        });

        if (res.ok) {
            completedSet.add(id);
            Toast.success(`"${name}" completed! 🎉`);
            renderHabits(currentHabits);
        } else {
            const data = await res.json();
            Toast.error(data.detail || data.message || 'Failed to complete habit.');
            btnEl.disabled = false;
            btnEl.textContent = 'Complete';
        }
    } catch (err) {
        Toast.error('Network error. Please try again.');
        btnEl.disabled = false;
        btnEl.textContent = 'Complete';
    }
}

// ===== INIT =====
loadHabits();
