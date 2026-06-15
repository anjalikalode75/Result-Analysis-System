// =========================================
// Analytics - Detailed Result Analysis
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

  const [sSnap, rSnap] = await Promise.all([
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'results'))
  ]);
  const students = sSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const results = rSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (!results.length) {
    document.getElementById('analyticsRoot').innerHTML =
      '<p style="color:var(--muted)">No results uploaded yet.</p>';
    return;
  }

  // Aggregate by subject
  const subj = {};
  let allMarks = [];
  results.forEach(r => (r.subjects || []).forEach(s => {
    if (!subj[s.name]) subj[s.name] = { total: 0, count: 0, pass: 0, fail: 0, high: 0, low: 999 };
    subj[s.name].total += s.marks;
    subj[s.name].count++;
    subj[s.name].high = Math.max(subj[s.name].high, s.marks);
    subj[s.name].low = Math.min(subj[s.name].low, s.marks);
    if (s.marks >= s.maxMarks * 0.35) subj[s.name].pass++; else subj[s.name].fail++;
    allMarks.push(s.marks);
  }));

  // Overall stats
  const overallPass = results.filter(r => r.status === 'Pass').length;
  const overallPct = Math.round((overallPass / results.length) * 100);
  const avg = Math.round(allMarks.reduce((a, b) => a + b, 0) / allMarks.length);
  const high = Math.max(...allMarks);
  const low = Math.min(...allMarks);

  document.getElementById('overallPass').textContent = overallPct + '%';
  document.getElementById('avgMarks').textContent = avg;
  document.getElementById('highMarks').textContent = high;
  document.getElementById('lowMarks').textContent = low;

  // Subject table
  document.getElementById('subjectTable').innerHTML = Object.entries(subj).map(([name, v]) => {
    const avgM = Math.round(v.total / v.count);
    const passP = Math.round((v.pass / v.count) * 100);
    return `<tr>
      <td>${name}</td>
      <td>${avgM}</td>
      <td>${v.high}</td>
      <td>${v.low}</td>
      <td>${passP}%</td>
    </tr>`;
  }).join('');

  // Top performers
  const ranked = results
    .map(r => ({ ...r, student: students.find(s => s.id === r.studentId) }))
    .filter(r => r.student)
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5);
  document.getElementById('topPerformers').innerHTML = ranked.map((r, i) => `
    <tr>
      <td>#${i + 1}</td>
      <td>${r.student.name}</td>
      <td>${r.student.rollNo}</td>
      <td>${r.percentage}%</td>
    </tr>`).join('');

  // Failed list
  const failed = results.filter(r => r.status === 'Fail')
    .map(r => ({ ...r, student: students.find(s => s.id === r.studentId) }));
  document.getElementById('failedList').innerHTML = failed.length ? failed.map(r => `
    <tr>
      <td>${r.student?.rollNo || '-'}</td>
      <td>${r.student?.name || 'Unknown'}</td>
      <td>${r.semester}</td>
      <td>${r.percentage}%</td>
    </tr>`).join('') : `<tr><td colspan="4" style="text-align:center;color:var(--muted)">No failures 🎉</td></tr>`;

  // Grade distribution
  const grades = { 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 };
  results.forEach(r => grades[gradeOf(r.percentage)]++);
  drawBar('gradeChart', Object.entries(grades).map(([k, v]) => ({ label: k, value: v })));
})();

function gradeOf(p) {
  if (p >= 90) return 'A+';
  if (p >= 80) return 'A';
  if (p >= 70) return 'B';
  if (p >= 60) return 'C';
  if (p >= 35) return 'D';
  return 'F';
}

function drawBar(id, data) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const padding = 40, W = canvas.width, H = canvas.height;
  const max = Math.max(...data.map(d => d.value), 1);
  const barW = (W - padding * 2) / data.length - 10;
  data.forEach((d, i) => {
    const x = padding + i * (barW + 10);
    const h = ((H - padding * 2) * d.value) / max;
    const y = H - padding - h;
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#6366f1'); grad.addColorStop(1, '#ec4899');
    ctx.fillStyle = grad; ctx.fillRect(x, y, barW, h);
    ctx.fillStyle = getComputedStyle(document.body).color;
    ctx.font = '12px Segoe UI';
    ctx.fillText(d.label, x + barW / 2 - 8, H - padding + 14);
    ctx.fillText(d.value, x + barW / 2 - 4, y - 4);
  });
}

// Print
document.getElementById('printBtn').addEventListener('click', () => window.print());

document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('logoutBtn')?.addEventListener('click', logout);
bindSidebar();
