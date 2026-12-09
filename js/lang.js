'use strict';

let currentLang = localStorage.getItem('anjuman_school_lang') || 'dev';

const ROMAN_MAP = [
  ['अंजुमन मदीना अरबी स्कूल', 'Anjuman Madina Arabic School'],
  ['ख़ुलासा', 'Khulasa'],
  ['हाज़िरी', 'Haziri'],
  ['मास्टर रिपोर्ट', 'Master Report'],
  ['पुराना रिकॉर्ड', 'Purana Record'],
  ['सेटिंग्स', 'Settings'],
  ['कुल बच्चे', 'Kul Bacche'],
  ['हाज़िर', 'Hazir'],
  ['गैर हाज़िर', 'Gair Hazir'],
  ['सबक बाकी / कच्चा', 'Sabaq Baqi / Kaccha'],
  ['यूनिफॉर्म कमी', 'Uniform Kami'],
  ['नया बच्चा जोड़ें', 'Naya Baccha Jodein'],
  ['आर्काइव में सेव करें', 'Archive mein Save Karein'],
  ['नया दिन (रीसेट)', 'Naya Din (Reset)'],
  ['लाइव ऑटो-सिंक (Google Sheets)', 'Live Auto-Sync (Google Sheets)'],
  ['अभी रिकॉर्ड ताज़ा करें', 'Abhi Record Taza Karein'],
  ['WhatsApp रिपोर्ट', 'WhatsApp Report'],
  ['प्रिंट / PDF रिपोर्ट', 'Print / PDF Report'],
  ['सभी', 'Sabhi']
];

function toggleAppLanguage() {
  currentLang = currentLang === 'dev' ? 'rom' : 'dev';
  localStorage.setItem('anjuman_school_lang', currentLang);
  applyLanguage();
  showToast(currentLang === 'rom' ? 'Roman Urdu (Hinglish) chalu ho gayi!' : 'देवनागरी उर्दू चालू हो गई!', 'info');
}

function applyLanguage() {
  const btn = document.getElementById('langToggleBtn');
  if (btn) btn.textContent = currentLang === 'dev' ? '🌐 Roman' : '🌐 देवनागरी';

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const parentTag = node.parentElement ? node.parentElement.tagName : '';
    if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'OPTION') continue;
    let txt = node.nodeValue;
    for (const [dev, rom] of ROMAN_MAP) {
      if (currentLang === 'rom' && txt.includes(dev)) txt = txt.replace(dev, rom);
      else if (currentLang === 'dev' && txt.includes(rom)) txt = txt.replace(rom, dev);
    }
    if (txt !== node.nodeValue) node.nodeValue = txt;
  }
}
