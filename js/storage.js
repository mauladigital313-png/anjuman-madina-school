'use strict';

let currentFontStep = Number(localStorage.getItem('anjuman_school_font_step') || '0');

function applyFontScale() {
  const html = document.documentElement;
  html.classList.remove('font-lg', 'font-xl');
  if (currentFontStep === 1) html.classList.add('font-lg');
  if (currentFontStep === 2) html.classList.add('font-xl');
  const btn = document.getElementById('fontToggleBtn');
  if (btn) btn.textContent = currentFontStep === 0 ? 'A+' : (currentFontStep === 1 ? 'A++' : 'A-');
}

function cycleFontScale() {
  currentFontStep = (currentFontStep + 1) % 3;
  localStorage.setItem('anjuman_school_font_step', String(currentFontStep));
  applyFontScale();
  const labels = ['सामान्य फ़ॉन्ट (Normal)', 'बड़ा फ़ॉन्ट (Large)', 'बहुत बड़ा फ़ॉन्ट (Extra Large)'];
  showToast(labels[currentFontStep], 'info');
}

function getHijriDateDisplay(dateObj = new Date()) {
  try {
    return new Intl.DateTimeFormat('hi-IN-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(dateObj) + ' हिजरी';
  } catch (e) {
    return '';
  }
}

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayDDMMYYYY() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function isoToDDMMYYYY(iso) {
  const p = String(iso || '').split('-');
  return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : getTodayDDMMYYYY();
}

function getSelectedDateDDMMYYYY() {
  const el = document.getElementById('attDateInput');
  return el && el.value ? isoToDDMMYYYY(el.value) : getTodayDDMMYYYY();
}

function getClassMeta(key) {
  return CLASSES.find((c) => c.key === key) || CLASSES[0];
}

function isStudentFlagged(st) {
  return Boolean((st.haziri && st.haziri.trim()) || (st.sabaq && st.sabaq.trim()) || (st.uniform && st.uniform.trim()));
}

// Exact polite gender-aware WhatsApp message matching their Google Sheet!
function buildStudentPaigham(st, classKey) {
  const meta = getClassMeta(classKey);
  const isGirl = meta.gender === 'girl';
  const childWord = isGirl ? 'आपकी बच्ची' : 'आपका बच्चा';
  const verbWas = isGirl ? 'थी' : 'था';
  const pronPoss = isGirl ? 'उसका' : 'उसका';
  const name = (st.name || '').trim();
  const school = (appState.settings && appState.settings.schoolName) || 'अंजुमन मदीना अरबी स्कूल';

  if (st.haziri === 'गैर हाज़िर') {
    return `अस्सलामू अलैकुम! आपको यह बताया जाता है कि ${childWord} *${name}* आज अंजुमन में गैर हाज़िर ${verbWas}। मेहरबानी करके रोज़ाना अंजुमन भेजने की फ़िक्र फ़रमाएँ।\n— ${school}`;
  }

  let parts = [`अस्सलामू अलैकुम! आपको यह बताया जाता है कि ${childWord} *${name}* आज अंजुमन में हाज़िर ${verbWas}।`];
  if (st.sabaq === 'कच्चा है') {
    parts.push(`${pronPoss} आज का सबक कच्चा है, घर पर थोड़ा ध्यान देने की गुज़ारिश है।`);
  } else if (st.sabaq === 'नहीं सुनाया') {
    parts.push(`उसने आज सबक याद नहीं किया / नहीं सुनाया है, घर पर मेहनत करवाएँ।`);
  }

  if (st.uniform === 'नहीं पहना') {
    parts.push(`उसने आज यूनिफॉर्म (सफ़ेद लिबास) नहीं पहना था।`);
  } else if (st.uniform === 'मखना नहीं पहना') {
    parts.push(`उसने आज मखना नहीं पहना था।`);
  } else if (st.uniform === 'टोपी नहीं पहनी') {
    parts.push(`उसने आज टोपी नहीं पहनी थी।`);
  }

  if (parts.length === 1) {
    parts.push(`माशाअल्लाह आज सबक और यूनिफॉर्म दोनों ठीक रहे।`);
  }
  parts.push(`— ${school}`);
  return parts.join(' ');
}

function checkEditAllowed(actionLabel = 'बदलाव') {
  if (appState.settings && appState.settings.viewOnlyMode) {
    showToast(`🔒 व्यू-ओनली मोड चालू है — ${actionLabel} करने के लिए सेटिंग्स में इसे बंद करें।`, 'error');
    return false;
  }
  return true;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const defaults = getDefaultSettings();
      const classes = {};
      CLASSES.forEach((c) => {
        classes[c.key] = Array.isArray(parsed.classes?.[c.key]) ? parsed.classes[c.key] : [];
      });
      appState = {
        classes,
        history: Array.isArray(parsed.history) ? parsed.history : [],
        sentToday: parsed.sentToday && typeof parsed.sentToday === 'object' ? parsed.sentToday : {},
        trash: Array.isArray(parsed.trash) ? parsed.trash : [],
        settings: {
          ...defaults,
          ...(parsed.settings || {}),
          pin: { ...defaults.pin, ...((parsed.settings && parsed.settings.pin) || {}) }
        }
      };
      if (DEFAULT_SHARED_SHEET_URL && !appState.settings.appsScriptUrl) {
        appState.settings.appsScriptUrl = DEFAULT_SHARED_SHEET_URL;
      }
      cleanExpiredTrash();
      return;
    }
  } catch (e) {
    console.warn('Load fallback:', e);
  }
  appState = buildDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {
    console.warn('Save error:', e);
  }
}

function cleanExpiredTrash() {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  appState.trash = (appState.trash || []).filter((t) => now - (t.deletedAt || 0) < sevenDaysMs);
}

function moveToTrash(classKey, student) {
  if (!Array.isArray(appState.trash)) appState.trash = [];
  const meta = getClassMeta(classKey);
  appState.trash.unshift({
    trashId: 'tr_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    classKey,
    label: `${student.name} (${meta.label})`,
    student,
    deletedAt: Date.now()
  });
  cleanExpiredTrash();
}

function restoreFromTrash(trashId) {
  if (!checkEditAllowed('रीस्टोर')) return;
  const idx = (appState.trash || []).findIndex((t) => t.trashId === trashId);
  if (idx === -1) return;
  const entry = appState.trash.splice(idx, 1)[0];
  if (!appState.classes[entry.classKey]) appState.classes[entry.classKey] = [];
  appState.classes[entry.classKey].push(entry.student);
  saveState();
  renderSyncTab();
  renderDashboard();
  showToast(`♻️ "${entry.label}" वापस क्लास में जुड़ गया!`, 'success');
}

function escapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const colors = {
    success: 'bg-emerald-800 text-white border-emerald-600',
    error: 'bg-red-700 text-white border-red-500',
    info: 'bg-gray-900 text-white border-gray-700'
  };
  const el = document.createElement('div');
  el.className = `toast-anim pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold ${colors[type] || colors.info}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

function openConfirmDialog(title, message, onAccept, acceptLabel = 'हाँ, पक्का करें') {
  document.getElementById('confirmDialogTitle').textContent = title;
  document.getElementById('confirmDialogMessage').textContent = message;
  document.getElementById('confirmDialogAcceptBtn').textContent = acceptLabel;
  pendingConfirmAction = onAccept;
  document.getElementById('confirmDialogModal').classList.remove('hidden');
}

function closeConfirmDialog() {
  document.getElementById('confirmDialogModal').classList.add('hidden');
  pendingConfirmAction = null;
}

function sendStudentWhatsApp(classKey, studentId) {
  const list = appState.classes[classKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  const msg = buildStudentPaigham(st, classKey);
  const phone = String(st.mobile || '').replace(/\D/g, '');
  const prefix = phone.length === 10 ? `91${phone}` : phone;

  // Mark as sent today
  const key = `${getSelectedDateDDMMYYYY()}|${studentId}`;
  if (!appState.sentToday) appState.sentToday = {};
  appState.sentToday[key] = true;
  if (typeof window._origSaveState === 'function') window._origSaveState();
  else saveState();

  if (activeTab === 'attendance') renderAttendanceList();
  if (activeTab === 'master') renderMasterReport();

  window.open(`https://wa.me/${prefix}?text=${encodeURIComponent(msg)}`, '_blank');
}
