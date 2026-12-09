'use strict';

function renderClassPills() {
  const box = document.getElementById('classPillsContainer');
  if (!box) return;
  box.innerHTML = CLASSES.map((c) => {
    const active = c.key === activeClassKey;
    const count = (appState.classes[c.key] || []).length;
    return `
      <button onclick="selectClass('${c.key}')"
        class="px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition cursor-pointer ${active ? 'bg-sky-900 text-amber-300 shadow-sm' : 'bg-sky-50 text-sky-900 hover:bg-emerald-100'}">
        ${escapeHtml(c.label)} <span class="opacity-80">(${count})</span>
      </button>
    `;
  }).join('');
}

function selectClass(key) {
  activeClassKey = key;
  renderClassPills();
  renderAttendanceList();
}

function setAttFilter(f) {
  attFilter = f;
  document.querySelectorAll('.att-filter-btn').forEach((btn) => {
    const active = btn.dataset.filter === f;
    btn.className = `att-filter-btn px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${active ? 'bg-emerald-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`;
  });
  renderAttendanceList();
}

function toggleStudentHaziri(studentId) {
  if (!checkEditAllowed('हाज़िरी बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.haziri = st.haziri === 'गैर हाज़िर' ? '' : 'गैर हाज़िर';
  if (st.haziri === 'गैर हाज़िर') {
    st.sabaq = '';
    st.uniform = '';
  }
  saveState();
  scheduleClassSync(activeClassKey);
  renderAttendanceList();
}

function setStudentSabaq(studentId, val) {
  if (!checkEditAllowed('सबक बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.sabaq = st.sabaq === val ? '' : val;
  if (st.sabaq) st.haziri = '';
  saveState();
  scheduleClassSync(activeClassKey);
  renderAttendanceList();
}

function setStudentUniform(studentId, val) {
  if (!checkEditAllowed('यूनिफॉर्म बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.uniform = st.uniform === val ? '' : val;
  if (st.uniform) st.haziri = '';
  saveState();
  scheduleClassSync(activeClassKey);
  renderAttendanceList();
}

function quickAddStudentPhone(studentId) {
  if (!checkEditAllowed('मोबाइल नंबर जोड़ना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  const input = window.prompt(`${st.name} का 10 अंकों का मोबाइल नंबर लिखें:`, st.mobile || '');
  if (input === null) return;
  const cleaned = String(input).replace(/\D/g, '').slice(0, 12);
  if (cleaned.length < 10) { showToast('कृपया सही 10 अंकों का नंबर लिखें।', 'error'); return; }
  st.mobile = cleaned;
  saveState();
  scheduleClassSync(activeClassKey);
  renderAttendanceList();
  showToast(`📞 ${st.name} का नंबर सेव हो गया!`, 'success');
}

function renderAttendanceList() {
  const meta = getClassMeta(activeClassKey);
  const list = appState.classes[activeClassKey] || [];
  const dt = getSelectedDateDDMMYYYY();

  let present = 0, absent = 0, issues = 0;
  list.forEach((st) => {
    if (st.haziri === 'गैर हाज़िर') absent++;
    else present++;
    if ((st.sabaq && st.sabaq.trim()) || (st.uniform && st.uniform.trim())) issues++;
  });

  document.getElementById('attStatTotal').textContent = list.length;
  document.getElementById('attStatPresent').textContent = present;
  document.getElementById('attStatAbsent').textContent = absent;
  document.getElementById('attStatIssues').textContent = issues;

  const q = (document.getElementById('attSearchInput')?.value || '').trim().toLowerCase();
  const filtered = list.filter((st) => {
    const isAbs = st.haziri === 'गैर हाज़िर';
    const hasIss = Boolean((st.sabaq && st.sabaq.trim()) || (st.uniform && st.uniform.trim()));
    if (attFilter === 'present' && isAbs) return false;
    if (attFilter === 'absent' && !isAbs) return false;
    if (attFilter === 'issue' && !hasIss) return false;
    if (!q) return true;
    return String(st.name).toLowerCase().includes(q) || String(st.mobile || '').includes(q);
  });

  const container = document.getElementById('attendanceListContainer');
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-8 text-center border border-dashed border-emerald-200 text-gray-500 text-sm space-y-2">
        <p>${list.length === 0 ? 'इस क्लास में अभी कोई बच्चा लोड नहीं हुआ है। Google Sheet लिंक करें या "+ नया बच्चा जोड़ें" दबाएं।' : 'इस फ़िल्टर में कोई बच्चा नहीं मिला।'}</p>
      </div>`;
    return;
  }

  const extraUniformOpt = meta.gender === 'girl' ? 'मखना नहीं पहना' : 'टोपी नहीं पहनी';

  container.innerHTML = filtered.map((st, idx) => {
    const safeId = escapeHtml(st.id);
    const isAbs = st.haziri === 'गैर हाज़िर';
    const flagged = isStudentFlagged(st);
    const cleanPhone = String(st.mobile || '').replace(/\D/g, '');
    const hasPhone = cleanPhone.length >= 10;
    const isSent = Boolean(appState.sentToday && appState.sentToday[`${dt}|${st.id}`]);

    const borderClass = isAbs
      ? 'border-red-300 bg-red-50/35'
      : flagged
        ? 'border-amber-300 bg-amber-50/35'
        : 'border-emerald-200 bg-white';

    return `
      <div class="app-card rounded-2xl p-3.5 border ${borderClass} shadow-sm space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900">#${st.sr || (idx + 1)}</span>
              <h4 class="text-sm font-extrabold text-gray-900 truncate">${escapeHtml(st.name)}</h4>
            </div>
            <div class="flex items-center flex-wrap gap-1.5 mt-1 text-[11px]">
              ${hasPhone
                ? `<a href="tel:${escapeHtml(cleanPhone)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold">📞 ${escapeHtml(cleanPhone)}</a>`
                : `<button onclick="quickAddStudentPhone('${safeId}')" class="px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer">+ 📞 नंबर जोड़ें</button>`}
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button onclick="sendStudentWhatsApp('${activeClassKey}', '${safeId}')"
              class="px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${flagged ? 'bg-green-600 hover:bg-green-700 text-white shadow-sm' : 'bg-green-50 hover:bg-green-100 text-green-800 border border-green-200'}"
              title="WhatsApp पैगाम भेजें">
              ${isSent ? '✓ भेजा' : '📲 WA'}
            </button>
            <button onclick="openEditStudentModal('${safeId}')" class="px-2 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold cursor-pointer" title="एडिट">✏️</button>
          </div>
        </div>

        <!-- 1-Tap Controls: Haziri, Sabaq, Uniform -->
        <div class="space-y-2 pt-1.5 border-t border-gray-100">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold text-gray-600">हाज़िरी:</span>
            <button onclick="toggleStudentHaziri('${safeId}')"
              class="px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${isAbs ? 'bg-red-600 text-white' : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'}">
              ${isAbs ? '❌ गैर हाज़िर' : '✅ हाज़िर'}
            </button>
          </div>

          ${!isAbs ? `
          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="text-[11px] font-bold text-gray-600">सबक:</span>
            <div class="flex items-center gap-1">
              <button onclick="setStudentSabaq('${safeId}', 'कच्चा है')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.sabaq === 'कच्चा है' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-amber-100'}">कच्चा है</button>
              <button onclick="setStudentSabaq('${safeId}', 'नहीं सुनाया')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.sabaq === 'नहीं सुनाया' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-red-100'}">नहीं सुनाया</button>
            </div>
          </div>

          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="text-[11px] font-bold text-gray-600">यूनिफॉर्म:</span>
            <div class="flex items-center gap-1">
              <button onclick="setStudentUniform('${safeId}', 'नहीं पहना')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.uniform === 'नहीं पहना' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-amber-100'}">नहीं पहना</button>
              <button onclick="setStudentUniform('${safeId}', '${extraUniformOpt}')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.uniform === extraUniformOpt ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-amber-100'}">${extraUniformOpt}</button>
            </div>
          </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function archiveCurrentClassToday() {
  if (!checkEditAllowed('आर्काइव सेव')) return;
  const meta = getClassMeta(activeClassKey);
  const dt = getSelectedDateDDMMYYYY();
  const flagged = (appState.classes[activeClassKey] || []).filter(isStudentFlagged);

  if (flagged.length === 0) {
    showToast('इस क्लास में आज कोई गैर हाज़िर या कमी दर्ज नहीं है।', 'info');
    return;
  }

  const records = flagged.map((st) => ({
    id: `${activeClassKey}_arc_${Date.now()}_${st.id}`,
    classKey: activeClassKey,
    className: meta.label,
    date: dt,
    name: st.name,
    haziri: st.haziri || '',
    sabaq: st.sabaq || '',
    uniform: st.uniform || '',
    paigham: buildStudentPaigham(st, activeClassKey),
    mobile: st.mobile || ''
  }));

  // Save locally (deduped)
  const existingSet = new Set((appState.history || []).map((h) => `${h.date}|${h.classKey}|${String(h.name).toLowerCase()}`));
  records.forEach((r) => {
    const k = `${r.date}|${r.classKey}|${String(r.name).toLowerCase()}`;
    if (!existingSet.has(k)) appState.history.unshift(r);
  });
  saveState();

  await pushArchiveToSheet(activeClassKey, records);
  showToast(`💾 ${records.length} रिकॉर्ड "पुराना रिकॉर्ड - ${meta.label}" में सेव हो गए!`, 'success');
}

function confirmResetClassToday() {
  if (!checkEditAllowed('नया दिन रीसेट')) return;
  const meta = getClassMeta(activeClassKey);
  openConfirmDialog(
    `${meta.label} — नया दिन शुरू करें?`,
    'क्या आप इस क्लास की आज की हाज़िरी, सबक और यूनिफॉर्म निशान साफ़ करना चाहते हैं? (कृपया पहले "आर्काइव में सेव करें" दबा लें।)',
    () => {
      (appState.classes[activeClassKey] || []).forEach((st) => {
        st.haziri = '';
        st.sabaq = '';
        st.uniform = '';
      });
      saveState();
      scheduleClassSync(activeClassKey);
      renderAttendanceList();
      showToast(`${meta.label} नए दिन के लिए साफ़ हो गई!`, 'success');
    },
    'हाँ, साफ़ करें'
  );
}

// ==================== ADD / EDIT STUDENT MODALS ====================
function openAddStudentModal() {
  if (!checkEditAllowed('नया बच्चा जोड़ना')) return;
  const meta = getClassMeta(activeClassKey);
  document.getElementById('addStudentClassBadge').textContent = meta.label;
  document.getElementById('newStudentName').value = '';
  document.getElementById('newStudentMobile').value = '';
  document.getElementById('addStudentModal').classList.remove('hidden');
}

function closeAddStudentModal() { document.getElementById('addStudentModal').classList.add('hidden'); }

function saveNewStudent(e) {
  e.preventDefault();
  const name = document.getElementById('newStudentName').value.trim();
  const mobile = document.getElementById('newStudentMobile').value.replace(/\D/g, '');
  if (!name) return;
  const list = appState.classes[activeClassKey] || [];
  list.push({
    id: `${activeClassKey}_st_${Date.now()}`,
    sr: list.length + 1,
    name,
    date: getSelectedDateDDMMYYYY(),
    haziri: '',
    sabaq: '',
    uniform: '',
    mobile
  });
  appState.classes[activeClassKey] = list;
  saveState();
  scheduleClassSync(activeClassKey);
  closeAddStudentModal();
  renderClassPills();
  renderAttendanceList();
  showToast(`${name} को क्लास में जोड़ दिया गया!`, 'success');
}

function openEditStudentModal(studentId) {
  if (!checkEditAllowed('बच्चा एडिट')) return;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === studentId);
  if (!st) return;
  document.getElementById('editStudentId').value = st.id;
  document.getElementById('editStudentName').value = st.name || '';
  document.getElementById('editStudentMobile').value = st.mobile || '';
  document.getElementById('editStudentModal').classList.remove('hidden');
}

function closeEditStudentModal() { document.getElementById('editStudentModal').classList.add('hidden'); }

function saveEditedStudent(e) {
  e.preventDefault();
  const id = document.getElementById('editStudentId').value;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === id);
  if (!st) return;
  st.name = document.getElementById('editStudentName').value.trim();
  st.mobile = document.getElementById('editStudentMobile').value.replace(/\D/g, '');
  saveState();
  scheduleClassSync(activeClassKey);
  closeEditStudentModal();
  renderAttendanceList();
  showToast('बच्चे की जानकारी अपडेट हो गई!', 'success');
}

function confirmDeleteCurrentStudent() {
  if (!checkEditAllowed('बच्चा हटाना')) return;
  const id = document.getElementById('editStudentId').value;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === id);
  if (!st) return;
  openConfirmDialog('बच्चे का नाम हटाएं?', 'यह नाम 7 दिन तक सेटिंग्स के बैकअप में सुरक्षित रहेगा। क्या हटाएं?', () => {
    moveToTrash(activeClassKey, st);
    appState.classes[activeClassKey] = list.filter((x) => x.id !== id);
    saveState();
    closeEditStudentModal();
    renderClassPills();
    renderAttendanceList();
    showToast('नाम हटाया गया (7 दिन तक वापस ला सकते हैं)।', 'info');
  }, 'हाँ, हटाएं');
}
