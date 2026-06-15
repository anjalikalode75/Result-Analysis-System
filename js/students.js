// =========================================
// Students CRUD
// =========================================
import { db } from './firebase-config.js';
import { requireAuth, logout } from './auth.js';
import { initTheme, toggleTheme, bindSidebar, toast } from './ui.js';
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

initTheme();
let cache = [];

(async () => {
  const { profile } = await requireAuth('admin');
  document.getElementById('userName').textContent = profile.name;
  document.getElementById('userInitial').textContent = profile.name[0].toUpperCase();
  await loadStudents();
})();

async function loadStudents() {
  const snap = await getDocs(collection(db, 'students'));
  cache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  render(cache);
}

function render(list) {
  const tbody = document.getElementById('studentsBody');
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No students yet</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(s => `
    <tr>
      <td>${s.rollNo}</td>
      <td>${s.name}</td>
      <td>${s.email}</td>
      <td>${s.course}</td>
      <td>${s.semester}</td>
      <td class="actions-cell">
        <button class="btn btn-sm" data-edit="${s.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-del="${s.id}">Delete</button>
      </td>
    </tr>
  `).join('');
  tbody.querySelectorAll('[data-edit]').forEach(b =>
    b.addEventListener('click', () => openModal(cache.find(x => x.id === b.dataset.edit))));
  tbody.querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => removeStudent(b.dataset.del)));
}

// Modal handling
const backdrop = document.getElementById('modalBackdrop');
const form = document.getElementById('studentForm');

function openModal(student = null) {
  form.reset();
  document.getElementById('modalTitle').textContent = student ? 'Edit Student' : 'Add Student';
  form.dataset.id = student?.id || '';
  if (student) {
    form.rollNo.value = student.rollNo;
    form.name.value = student.name;
    form.email.value = student.email;
    form.course.value = student.course;
    form.semester.value = student.semester;
  }
  backdrop.classList.add('open');
}
function closeModal() { backdrop.classList.remove('open'); }

document.getElementById('addBtn').addEventListener('click', () => openModal());
document.getElementById('cancelBtn').addEventListener('click', closeModal);
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = {
    rollNo: form.rollNo.value.trim(),
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    course: form.course.value.trim(),
    semester: form.semester.value.trim()
  };
  try {
    if (form.dataset.id) {
      await updateDoc(doc(db, 'students', form.dataset.id), data);
      toast('Student updated', 'success');
    } else {
      await addDoc(collection(db, 'students'), { ...data, createdAt: new Date().toISOString() });
      toast('Student added', 'success');
    }
    closeModal();
    await loadStudents();
  } catch (err) { toast(err.message, 'error'); }
});

async function removeStudent(id) {
  if (!confirm('Delete this student?')) return;
  try {
    await deleteDoc(doc(db, 'students', id));
    toast('Deleted', 'success');
    await loadStudents();
  } catch (err) { toast(err.message, 'error'); }
}

// Search + filter
document.getElementById('searchInput').addEventListener('input', (e) => filter());
document.getElementById('courseFilter').addEventListener('change', () => filter());
function filter() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const course = document.getElementById('courseFilter').value;
  render(cache.filter(s =>
    (!q || s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q)) &&
    (!course || s.course === course)
  ));
}

// CSV export
document.getElementById('exportBtn').addEventListener('click', () => {
  const headers = ['Roll No', 'Name', 'Email', 'Course', 'Semester'];
  const rows = cache.map(s => [s.rollNo, s.name, s.email, s.course, s.semester]);
  const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'students.csv'; a.click();
});

document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('logoutBtn')?.addEventListener('click', logout);
bindSidebar();
