'use strict';

let isPullingFromCloud = false;
let isPushingToCloud = false;
let autoPushTimer = null;
let pendingSyncClassKey = null;

function getActiveSyncUrl() {
  const saved = (appState.settings && appState.settings.appsScriptUrl || '').trim();
  if (saved) return saved;
  if (typeof DEFAULT_SHARED_SHEET_URL === 'string' && DEFAULT_SHARED_SHEET_URL.trim()) {
    appState.settings.appsScriptUrl = DEFAULT_SHARED_SHEET_URL.trim();
    return appState.settings.appsScriptUrl;
  }
  return '';
}

function setLiveSyncBadge(statusText, dotColorClass) {
  const txt = document.getElementById('syncStatusText');
  const dot = document.getElementById('syncDot');
  if (txt) txt.textContent = statusText;
  if (dot) dot.className = `w-2 h-2 rounded-full ${dotColorClass}`;
}

function updateHeaderAndSyncUI() {
  const h = document.getElementById('headerSchoolName');
  if (h) h.textContent = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  const hasUrl = Boolean(getActiveSyncUrl());
  setLiveSyncBadge(hasUrl ? 'लाइव सिंक चालू' : 'ऑफ़लाइन सेव', hasUrl ? 'bg-emerald-300' : 'bg-amber-400');
  const lastTxt = document.getElementById('lastSyncTimeText');
  if (lastTxt) {
    lastTxt.textContent = appState.settings.lastSynced ? `अंतिम सिंक: ${appState.settings.lastSynced}` : 'अंतिम सिंक: अभी नहीं';
  }
  renderPinSettingsUI();
}

function renderSyncTab() {
  document.getElementById('settingTeacherName').value = appState.settings.teacherName || '';
  document.getElementById('settingSchoolName').value = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  document.getElementById('settingSchoolAddress').value = appState.settings.schoolAddress || '';
  renderPinSettingsUI();
  renderTrashList();
  updateHeaderAndSyncUI();
}

function renderTrashList() {
  cleanExpiredTrash();
  const container = document.getElementById('trashListContainer');
  const badge = document.getElementById('trashCountBadge');
  const items = appState.trash || [];
  if (badge) badge.textContent = items.length;
  if (!container) return;
  if (items.length === 0) {
    container.innerHTML = `<p class="text-xs text-gray-500 text-center py-4 border border-dashed border-gray-200 rounded-xl">अभी कोई हटाया गया बच्चा नहीं है।</p>`;
    return;
  }
  container.innerHTML = items.map((t) => `
    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
      <div class="min-w-0">
        <p class="text-xs font-bold text-gray-800 truncate">${escapeHtml(t.label)}</p>
        <p class="text-[11px] text-gray-500">हटाया गया: ${new Date(t.deletedAt).toLocaleDateString('hi-IN')}</p>
      </div>
      <button onclick="restoreFromTrash('${escapeHtml(t.trashId)}')" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 cursor-pointer">♻️ वापस लाएं</button>
    </div>
  `).join('');
}

function saveSchoolSettings() {
  if (!checkEditAllowed('सेटिंग्स सेव')) return;
  appState.settings.teacherName = document.getElementById('settingTeacherName').value.trim();
  appState.settings.schoolName = document.getElementById('settingSchoolName').value.trim() || 'अंजुमन मदीना अरबी स्कूल';
  appState.settings.schoolAddress = document.getElementById('settingSchoolAddress').value.trim();
  saveState();
  updateHeaderAndSyncUI();
  showToast('सेटिंग्स सेव हो गईं!', 'success');
}

function scheduleClassSync(classKey) {
  if (isPullingFromCloud) return;
  const url = getActiveSyncUrl();
  if (!url) return;
  pendingSyncClassKey = classKey || activeClassKey;
  clearTimeout(autoPushTimer);
  setLiveSyncBadge('सिंक हो रहा है...', 'bg-amber-300 animate-pulse');
  autoPushTimer = setTimeout(() => silentPushClassToSheet(pendingSyncClassKey), 1400);
}

async function silentPushClassToSheet(classKey) {
  const url = getActiveSyncUrl();
  if (!url || isPushingToCloud || !classKey) return;
  isPushingToCloud = true;
  const payload = JSON.stringify({
    action: 'syncClass',
    classKey,
    dateDisplay: getSelectedDateDDMMYYYY(),
    students: appState.classes[classKey] || []
  });
  try {
    await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload });
    appState.settings.lastSynced = new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
    setLiveSyncBadge('लाइव सिंक चालू', 'bg-emerald-300');
    const lastTxt = document.getElementById('lastSyncTimeText');
    if (lastTxt) lastTxt.textContent = `अंतिम सिंक: ${appState.settings.lastSynced}`;
  } catch (e) {
    setLiveSyncBadge('ऑफ़लाइन सेव', 'bg-amber-400');
  } finally {
    isPushingToCloud = false;
  }
}

async function pushArchiveToSheet(classKey, records) {
  const url = getActiveSyncUrl();
  if (!url) return false;
  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'archiveClass', classKey, records })
    });
    return true;
  } catch (e) {
    return false;
  }
}

async function silentPullFromGoogleSheet(showMsg = false) {
  const url = getActiveSyncUrl();
  if (!url || isPullingFromCloud || isPushingToCloud) {
    if (showMsg && !url) showToast('js/config.js में Google Sheet URL पेस्ट करें।', 'info');
    return;
  }
  const editOpen = !document.getElementById('editStudentModal')?.classList.contains('hidden');
  const addOpen = !document.getElementById('addStudentModal')?.classList.contains('hidden');
  if (!showMsg && (editOpen || addOpen)) return;

  isPullingFromCloud = true;
  if (showMsg) setLiveSyncBadge('ताज़ा हो रहा है...', 'bg-amber-300 animate-pulse');
  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}action=getAll`, { method: 'GET' });
    if (!res.ok) return;
    const json = await res.json();
    if (json.status !== 'ok' || !json.data) return;

    if (json.data.classes) {
      CLASSES.forEach((c) => {
        if (Array.isArray(json.data.classes[c.key]) && json.data.classes[c.key].length > 0) {
          appState.classes[c.key] = json.data.classes[c.key];
        }
      });
    }
    if (Array.isArray(json.data.history)) {
      appState.history = json.data.history;
    }

    appState.settings.lastSynced = new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
    saveState();

    if (activeTab === 'dashboard') renderDashboard();
    if (activeTab === 'attendance') renderAttendanceList();
    if (activeTab === 'master') renderMasterReport();
    if (activeTab === 'history') renderHistoryList();
    updateHeaderAndSyncUI();
    setLiveSyncBadge('लाइव सिंक चालू', 'bg-emerald-300');
    if (showMsg) showToast('सभी 4 क्लास का रिकॉर्ड ताज़ा हो गया!', 'success');
  } catch (err) {
    if (showMsg) showToast('इंटरनेट चेक करें, सिंक नहीं हो सका।', 'error');
  } finally {
    isPullingFromCloud = false;
  }
}

// ==================== CSV & JSON BACKUP ====================
function csvEscape(val) {
  const s = String(val === undefined || val === null ? '' : val);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportTodayMasterCSV() {
  const headers = ['तारीख़', 'क्लास', 'बच्चे का नाम', 'हाज़िरी', 'सबक', 'यूनिफॉर्म', 'मोबाइल नंबर'];
  const rows = [];
  const dt = getSelectedDateDDMMYYYY();
  CLASSES.forEach((c) => {
    (appState.classes[c.key] || []).forEach((st) => {
      rows.push([dt, c.label, st.name, st.haziri || 'हाज़िर', st.sabaq || 'ठीक', st.uniform || 'ठीक', st.mobile || '']);
    });
  });
  downloadFile('\uFEFF' + [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\r\n'), `Anjuman_Haziri_${dt}.csv`, 'text/csv;charset=utf-8;');
  showToast('आज की हाज़िरी CSV डाउनलोड हो गई!', 'success');
}

function downloadFullBackupJSON() {
  downloadFile(JSON.stringify(appState, null, 2), `Anjuman_School_Backup_${getTodayISO()}.json`, 'application/json;charset=utf-8;');
  showToast('पूरा JSON बैकअप डाउनलोड हो गया!', 'success');
}

function restoreFullBackupJSON(event) {
  if (!checkEditAllowed('रीस्टोर')) { event.target.value = ''; return; }
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || !parsed.classes) { showToast('अमान्य बैकअप फ़ाइल।', 'error'); return; }
      openConfirmDialog('बैकअप रीस्टोर करें?', 'क्या आप यह बैकअप रीस्टोर करना चाहते हैं?', () => {
        appState = { ...buildDefaultState(), ...parsed };
        saveState();
        renderDashboard();
        renderSyncTab();
        showToast('बैकअप सफलतापूर्वक रीस्टोर हो गया!', 'success');
      }, 'हाँ, रीस्टोर करें');
    } catch (err) {
      showToast('बैकअप फ़ाइल पढ़ने में त्रुटि हुई।', 'error');
    }
  };
  reader.readAsText(file, 'UTF-8');
}
