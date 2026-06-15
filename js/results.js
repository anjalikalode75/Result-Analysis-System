// =========================================
// Results CRUD - per student, per semester
// =========================================
import { db } from './firebase-config.js';
import { requireAuth, logout } from './auth.js';
import { initTheme, toggleTheme, bindSidebar, toast } from './ui.js';
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

initTheme();
let resultsCache = [], studentsCache = [];

(async () => {
  const { profile } = await requireAuth('admin');
  document.getElementById('userName').textContent = profile.name;
  document.getElementById('userInitial').textContent = profile.name[0].toUpperCase();
  await loadAll();
})();

async function loadAll() {
  const [sSnap, rSnap] = await Promise.all([
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'results'))
  ]);
  studentsCache = sSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  resultsCache = rSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Populate student dropdown
  const sel = document.getElementById('studentSel');
  sel.innerHTML = '<option value="">-- Select Student --</option>' +
    studentsCache.map(s => `<option value="${s.id}">${s.rollNo} - ${s.name}</option>`).join('');
  render(resultsCache);
}

function render(list) {
  const tbody = document.getElementById('resultsBody');
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No results yet</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(r => {
    const stud = studentsCache.find(s => s.id === r.studentId);
    return `
      <tr>
        <td>${stud?.rollNo || '-'}</td>
        <td>${stud?.name || 'Unknown'}</td>
        <td>${r.semester}</td>
        <td>${r.total} / ${r.maxTotal}</td>
        <td><span class="badge ${r.status === 'Pass' ? 'pass' : 'fail'}">${r.status}</span></td>
        <td class="actions-cell">
          <button class="btn btn-sm" data-edit="${r.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-del="${r.id}">Delete</button>
        </td>
      </tr>`;
  }).join('');
  tbody.querySelectorAll('[data-edit]').forEach(b =>
    b.addEventListener('click', () => openModal(resultsCache.find(x => x.id === b.dataset.edit))));
  tbody.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => removeResult(b.dataset.del)));
}

const backdrop = document.getElementById('modalBackdrop');
const form = document.getElementById('resultForm');
const subjectsContainer = document.getElementById('subjectsContainer');

function addSubjectRow(name = '', marks = '', max = 100) {
  const div = document.createElement('div');
  div.className = 'subject-row';
  div.style.cssText = 'display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;margin-bottom:8px;';
  div.innerHTML = `
    <input placeholder="Subject" value="${name}" required>
    <input type="number" placeholder="Marks" value="${marks}" required min="0">
    <input type="number" placeholder="Max" value="${max}" required min="1">
    <button type="button" class="btn btn-sm btn-danger">X</button>`;
  div.querySelector('button').addEventListener('click', () => div.remove());
  subjectsContainer.appendChild(div);
}

function openModal(result = null) {
  form.reset();
  subjectsContainer.innerHTML = '';
  document.getElementById('modalTitle').textContent = result ? 'Edit Result' : 'Add Result';
  form.dataset.id = result?.id || '';
  if (result) {
    document.getElementById('studentSel').value = result.studentId;
    form.semester.value = result.semester;
    (result.subjects || []).forEach(s => addSubjectRow(s.name, s.marks, s.maxMarks));
  } else {
    addSubjectRow();
  }
  backdrop.classList.add('open');
}
function closeModal() { backdrop.classList.remove('open'); }

document.getElementById('addBtn').addEventListener('click', () => openModal());
document.getElementById('cancelBtn').addEventListener('click', closeModal);
document.getElementById('addSubjectBtn').addEventListener('click', () => addSubjectRow());
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const studentId = document.getElementById('studentSel').value;
  if (!studentId) return toast('Select a student', 'error');

  const rows = subjectsContainer.querySelectorAll('.subject-row');
  const subjects = []; let total = 0, maxTotal = 0; let pass = true;
  rows.forEach(r => {
    const inputs = r.querySelectorAll('input');
    const name = inputs[0].value.trim();
    const marks = Number(inputs[1].value);
    const max = Number(inputs[2].value);
    if (!name) return;
    subjects.push({ name, marks, maxMarks: max });
    total += marks; maxTotal += max;
    if (marks < max * 0.35) pass = false; // 35% per subject to pass
  });
  if (!subjects.length) return toast('Add at least one subject', 'error');

  const data = {
    studentId,
    semester: form.semester.value,
    subjects, total, maxTotal,
    percentage: Math.round((total / maxTotal) * 100),
    status: pass ? 'Pass' : 'Fail',
    updatedAt: new Date().toISOString()
  };

  try {
    if (form.dataset.id) {
      await updateDoc(doc(db, 'results', form.dataset.id), data);
      toast('Result updated', 'success');
    } else {
      await addDoc(collection(db, 'results'), { ...data, createdAt: new Date().toISOString() });
      toast('Result added', 'success');
    }
    closeModal();
    await loadAll();
  } catch (err) { toast(err.message, 'error'); }
});

async function removeResult(id) {
  if (!confirm('Delete this result?')) return;
  await deleteDoc(doc(db, 'results', id));
  toast('Deleted', 'success');
  await loadAll();
}

// Search
document.getElementById('searchInput').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  render(resultsCache.filter(r => {
    const s = studentsCache.find(x => x.id === r.studentId);
    return !q || (s && (s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q)));
  }));
});

document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('logoutBtn')?.addEventListener('click', logout);
bindSidebar();
