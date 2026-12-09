'use strict';

function switchTab(tabId) {
  activeTab = tabId;
  document.querySelectorAll('.tab-panel').forEach((el) => {
    el.classList.toggle('hidden', el.id !== `tab-${tabId}`);
  });

  document.querySelectorAll('.desktop-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle('border-amber-400', isActive);
    btn.classList.toggle('text-amber-300', isActive);
    btn.classList.toggle('bg-white/10', isActive);
    btn.classList.toggle('border-transparent', !isActive);
    btn.classList.toggle('text-emerald-100/80', !isActive);
  });

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle('text-sky-900', isActive);
    btn.classList.toggle('bg-sky-50', isActive);
    btn.classList.toggle('text-gray-500', !isActive);
  });

  if (tabId === 'dashboard') renderDashboard();
  if (tabId === 'attendance') { renderClassPills(); renderAttendanceList(); }
  if (tabId === 'master') renderMasterReport();
  if (tabId === 'history') renderHistoryList();
  if (tabId === 'sync') renderSyncTab();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('keydown', (e) => {
  if (!isAppLocked) return;
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pinKeyPress(e.key); }
  else if (e.key === 'Backspace') { e.preventDefault(); pinBackspace(); }
  else if (e.key === 'Escape') { e.preventDefault(); pinClearInput(); }
});

window.addEventListener('DOMContentLoaded', () => {
  const acceptBtn = document.getElementById('confirmDialogAcceptBtn');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      const fn = pendingConfirmAction;
      closeConfirmDialog();
      if (typeof fn === 'function') fn();
    });
  }

  loadState();

  const attDate = document.getElementById('attDateInput');
  if (attDate) attDate.value = getTodayISO();

  const hijriEl = document.getElementById('headerHijriDate');
  if (hijriEl) {
    const h = getHijriDateDisplay();
    hijriEl.textContent = h ? `🌙 ${h}` : getTodayDDMMYYYY();
  }

  applyFontScale();
  setAttFilter('all');
  setHistViewMode('summary');
  updateHeaderAndSyncUI();
  switchTab('dashboard');
  if (typeof applyLanguage === 'function' && currentLang === 'rom') applyLanguage();

  registerPwaServiceWorker();
  updatePwaInstallUI();
  if (isPinEnabled()) lockAppNow();

  setTimeout(() => {
    if (typeof silentPullFromGoogleSheet === 'function') silentPullFromGoogleSheet(false);
  }, 800);

  setInterval(() => {
    if (document.visibilityState === 'visible' && typeof silentPullFromGoogleSheet === 'function') {
      silentPullFromGoogleSheet(false);
    }
  }, 30000);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && typeof silentPullFromGoogleSheet === 'function') {
    silentPullFromGoogleSheet(false);
  }
});

let deferredInstallPrompt = null;
function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updatePwaInstallUI() {
  const headerBtn = document.getElementById('pwaInstallBtn');
  const settingsBtn = document.getElementById('pwaSettingsInstallBtn');
  const statusText = document.getElementById('pwaInstallStatusText');
  if (isRunningStandalone()) {
    if (headerBtn) { headerBtn.classList.add('hidden'); headerBtn.classList.remove('inline-flex'); }
    if (settingsBtn) settingsBtn.classList.add('hidden');
    if (statusText) statusText.textContent = '✅ यह ऐप आपके फ़ोन में इंस्टॉल हो चुका है।';
    return;
  }
  if (deferredInstallPrompt) {
    if (headerBtn) { headerBtn.classList.remove('hidden'); headerBtn.classList.add('inline-flex'); }
    if (settingsBtn) settingsBtn.classList.remove('hidden');
    if (statusText) statusText.textContent = 'ऐप इंस्टॉल के लिए तैयार है! नीचे बटन दबाकर इंस्टॉल करें।';
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updatePwaInstallUI();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updatePwaInstallUI();
  showToast('अंजुमन हाज़िरी ऐप इंस्टॉल हो गया! 🎉', 'success');
});

async function triggerPwaInstall() {
  if (isRunningStandalone()) { showToast('यह ऐप पहले से इंस्टॉल है!', 'info'); return; }
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    updatePwaInstallUI();
  } else {
    showToast('Chrome मेनू (⋮) → "Install app" या "Add to Home screen" चुनें।', 'info');
  }
}

function registerPwaServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const proto = window.location.protocol;
  if (proto === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW skipped:', err));
  }
}
