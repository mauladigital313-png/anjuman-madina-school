'use strict';

let enteredPin = '';

function isPinEnabled() {
  return Boolean(appState.settings.pin && appState.settings.pin.enabled && appState.settings.pin.code);
}

function renderPinSettingsUI() {
  const enabled = isPinEnabled();
  const badge = document.getElementById('pinSettingsBadge');
  const helper = document.getElementById('pinStatusHelperText');
  const toggleBtn = document.getElementById('pinToggleBtn');
  const knob = document.getElementById('pinToggleKnob');
  const headerLock = document.getElementById('headerQuickLockBtn');
  const settingsLockBtn = document.getElementById('btnLockAppNowSettings');

  if (badge) {
    badge.textContent = enabled ? 'चालू (ON)' : 'बंद (OFF)';
    badge.className = enabled
      ? 'px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800'
      : 'px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600';
  }
  if (helper) helper.textContent = enabled ? 'ऐप 4-अंकीय PIN से सुरक्षित है' : 'अभी PIN सेट नहीं है';
  if (toggleBtn && knob) {
    toggleBtn.setAttribute('aria-checked', String(enabled));
    toggleBtn.classList.toggle('bg-emerald-600', enabled);
    toggleBtn.classList.toggle('bg-gray-300', !enabled);
    knob.classList.toggle('translate-x-6', enabled);
    knob.classList.toggle('translate-x-0', !enabled);
  }
  if (headerLock) {
    headerLock.classList.toggle('hidden', !enabled);
    headerLock.classList.toggle('inline-flex', enabled);
  }
  if (settingsLockBtn) settingsLockBtn.classList.toggle('hidden', !enabled);

  const vo = Boolean(appState.settings && appState.settings.viewOnlyMode);
  const voBtn = document.getElementById('viewOnlyToggleBtn');
  const voKnob = document.getElementById('viewOnlyToggleKnob');
  const voStatus = document.getElementById('viewOnlyStatusText');
  if (voBtn && voKnob) {
    voBtn.setAttribute('aria-checked', String(vo));
    voBtn.classList.toggle('bg-amber-500', vo);
    voBtn.classList.toggle('bg-gray-300', !vo);
    voKnob.classList.toggle('translate-x-6', vo);
    voKnob.classList.toggle('translate-x-0', !vo);
  }
  if (voStatus) {
    voStatus.textContent = vo
      ? '🔒 चालू: अभी कोई हाज़िरी बदली या डिलीट नहीं हो सकती'
      : 'बंद: उस्ताद / उस्ताज़ा हाज़िरी लगा सकते हैं';
  }
}

function toggleViewOnlyMode() {
  appState.settings.viewOnlyMode = !appState.settings.viewOnlyMode;
  saveState();
  renderPinSettingsUI();
  showToast(appState.settings.viewOnlyMode ? '🔒 व्यू-ओनली मोड चालू हो गया।' : '🔓 व्यू-ओनली मोड बंद हो गया।', 'info');
}

function handlePinToggleClick() {
  if (isPinEnabled()) {
    appState.settings.pin.enabled = false;
    saveState();
    renderPinSettingsUI();
    showToast('PIN लॉक बंद कर दिया गया।', 'info');
  } else {
    openPinSetupModal();
  }
}

function openPinSetupModal() {
  document.getElementById('inputNewPin').value = '';
  document.getElementById('inputConfirmPin').value = '';
  document.getElementById('pinSetupError').textContent = '';
  document.getElementById('pinSetupModal').classList.remove('hidden');
}

function closePinSetupModal() {
  document.getElementById('pinSetupModal').classList.add('hidden');
}

function handlePinSetupSubmit(e) {
  e.preventDefault();
  const p1 = document.getElementById('inputNewPin').value.trim();
  const p2 = document.getElementById('inputConfirmPin').value.trim();
  const err = document.getElementById('pinSetupError');
  if (!/^\d{4}$/.test(p1)) { err.textContent = 'सिर्फ़ 4 अंकों का PIN लिखें।'; return; }
  if (p1 !== p2) { err.textContent = 'दोनों PIN एक जैसे नहीं हैं।'; return; }
  appState.settings.pin = { enabled: true, code: p1 };
  saveState();
  closePinSetupModal();
  renderPinSettingsUI();
  showToast('PIN लॉक चालू हो गया!', 'success');
}

function lockAppNow() {
  if (!isPinEnabled()) return;
  isAppLocked = true;
  enteredPin = '';
  updatePinDots();
  document.getElementById('pinErrorMsg').textContent = '';
  document.getElementById('lockScreenTitle').textContent = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  document.getElementById('pinLockScreen').classList.remove('hidden');
}

function updatePinDots() {
  document.querySelectorAll('#pinDotsRow .pin-dot').forEach((dot, idx) => {
    const filled = idx < enteredPin.length;
    dot.classList.toggle('bg-amber-300', filled);
    dot.classList.toggle('bg-transparent', !filled);
  });
}

function pinKeyPress(digit) {
  if (enteredPin.length >= 4) return;
  enteredPin += digit;
  updatePinDots();
  if (enteredPin.length === 4) {
    if (enteredPin === appState.settings.pin.code) {
      isAppLocked = false;
      document.getElementById('pinLockScreen').classList.add('hidden');
      enteredPin = '';
    } else {
      document.getElementById('pinErrorMsg').textContent = 'ग़लत PIN, दोबारा कोशिश करें।';
      enteredPin = '';
      setTimeout(updatePinDots, 250);
    }
  }
}

function pinBackspace() { enteredPin = enteredPin.slice(0, -1); updatePinDots(); }
function pinClearInput() { enteredPin = ''; updatePinDots(); }

function confirmForgotPinReset() {
  openConfirmDialog('PIN रीसेट करें?', 'क्या आप PIN लॉक हटाना चाहते हैं? (आपका सारा रिकॉर्ड सुरक्षित रहेगा।)', () => {
    appState.settings.pin = { enabled: false, code: '' };
    isAppLocked = false;
    document.getElementById('pinLockScreen').classList.add('hidden');
    saveState();
    renderPinSettingsUI();
    showToast('PIN लॉक हटा दिया गया।', 'info');
  }, 'हाँ, रीसेट करें');
}
