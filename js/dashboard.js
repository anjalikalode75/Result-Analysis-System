// =========================================
// Dashboard - Stats + Charts
// =========================================
import { db } from './firebase-config.js';
import { requireAuth, logout } from './auth.js';
import { initTheme, toggleTheme, bindSidebar } from './ui.js';
import {
  collection, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

initTheme();

(async () => {
  const { profile } = await requireAuth('admin');
  document.getElementById('userName').textContent = profile.name;
  document.getElementById('userInitial').textContent = profile.name[0].toUpperCase();

  // Fetch students
  const studentsSnap = await getDocs(collection(db, 'students'));
  const students = studentsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Fetch results
  const resultsSnap = await getDocs(collection(db, 'results'));
  const results = resultsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Unique subjects (collect from all results)
  const subjects = new Set();
  let passCount = 0, failCount = 0;
  results.forEach(r => {
    (r.subjects || []).forEach(s => subjects.add(s.name));
    if (r.status === 'Pass') passCount++; else failCount++;
  });

  // Render stat cards
  document.getElementById('stTotal').textContent = students.length;
  document.getElementById('stSubjects').textContent = subjects.size;
  const total = passCount + failCount;
  const passPct = total ? Math.round((passCount / total) * 100) : 0;
  document.getElementById('stPass').textContent = passPct + '%';
  document.getElementById('stFail').textContent = failCount;

  // Chart: Pass vs Fail (pie)
  drawPie('passChart', [
    { label: 'Pass', value: passCount, color: '#10b981' },
    { label: 'Fail', value: failCount, color: '#ef4444' }
  ]);

  // Chart: Average marks per subject (bar)
  const subjectStats = {};
  results.forEach(r => (r.subjects || []).forEach(s => {
    if (!subjectStats[s.name]) subjectStats[s.name] = { total: 0, count: 0 };
    subjectStats[s.name].total += Number(s.marks) || 0;
    subjectStats[s.name].count += 1;
  }));
  const barData = Object.entries(subjectStats).map(([name, v]) => ({
    label: name, value: Math.round(v.total / v.count)
  }));
  drawBar('subjectChart', barData);
})();

// ---- Tiny vanilla Canvas Pie Chart ----
function drawPie(id, data) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const total = data.reduce((a, b) => a + b.value, 0) || 1;
  const cx = canvas.width / 2, cy = canvas.height / 2;
  const r = Math.min(cx, cy) - 20;
  let start = -Math.PI / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  data.forEach(d => {
    const angle = (d.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = d.color;
    ctx.fill();
    start += angle;
  });
  // Legend
  let ly = 20;
  data.forEach(d => {
    ctx.fillStyle = d.color;
    ctx.fillRect(10, ly, 14, 14);
    ctx.fillStyle = getComputedStyle(document.body).color;
    ctx.font = '13px Segoe UI';
    ctx.fillText(`${d.label}: ${d.value}`, 30, ly + 12);
    ly += 22;
  });
}

// ---- Tiny vanilla Canvas Bar Chart ----
function drawBar(id, data) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!data.length) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px Segoe UI';
    ctx.fillText('No data yet', 20, 30);
    return;
  }
  const padding = 40;
  const W = canvas.width, H = canvas.height;
  const max = Math.max(...data.map(d => d.value), 100);
  const barW = (W - padding * 2) / data.length - 10;
  data.forEach((d, i) => {
    const x = padding + i * (barW + 10);
    const h = ((H - padding * 2) * d.value) / max;
    const y = H - padding - h;
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#6366f1');
    grad.addColorStop(1, '#ec4899');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, barW, h);
    ctx.fillStyle = getComputedStyle(document.body).color;
    ctx.font = '11px Segoe UI';
    ctx.fillText(d.label.substring(0, 8), x, H - padding + 14);
    ctx.fillText(d.value, x + 2, y - 4);
  });
}

// Bindings
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('logoutBtn')?.addEventListener('click', logout);
bindSidebar();
