// Fortuna Dashboard access gate: Order Baru stays public; other tabs require PIN 8880 per page session.
const APP_LOGIN_PIN = '8880';
let appLoginValue = '';
let appLoginUnlocked = false;
let appLoginPendingTab = '';
function appLoginRender() {
  document.querySelectorAll('#appLoginDots .login-dot').forEach((dot, i) => dot.classList.toggle('on', i < appLoginValue.length));
}
function appLoginRequest(tab) {
  if (appLoginUnlocked) return false;
  appLoginPendingTab = tab;
  appLoginValue = '';
  const gate = document.getElementById('appLoginGate');
  const error = document.getElementById('appLoginError');
  if (error) error.textContent = '';
  if (gate) gate.style.display = 'flex';
  appLoginRender();
  return true;
}
function appLoginKey(key) {
  const error = document.getElementById('appLoginError');
  if (key === 'C') appLoginValue = '';
  else if (key === 'BACK') appLoginValue = appLoginValue.slice(0, -1);
  else if (/^\d$/.test(key) && appLoginValue.length < 4) appLoginValue += key;
  if (error) error.textContent = '';
  appLoginRender();
  if (appLoginValue.length === 4) appLoginSubmit();
}
function appLoginSubmit() {
  if (appLoginValue === APP_LOGIN_PIN) {
    appLoginUnlocked = true;
    const gate = document.getElementById('appLoginGate');
    if (gate) gate.style.display = 'none';
    document.removeEventListener('keydown', appLoginKeyboard);
    const target = appLoginPendingTab || 'ops';
    appLoginPendingTab = '';
    if (typeof finUnlocked !== 'undefined') finUnlocked = true;
    if (target === 'ops-list') { showTab('ops'); showOpsView('list'); }
    else showTab(target);
    return;
  }
  const error = document.getElementById('appLoginError');
  if (error) error.textContent = 'Password salah. Coba lagi.';
  appLoginValue = '';
  appLoginRender();
}
function appLoginKeyboard(event) {
  const gate = document.getElementById('appLoginGate');
  if (!gate || gate.style.display === 'none') return;
  if (/^\d$/.test(event.key)) { appLoginKey(event.key); event.preventDefault(); }
  else if (event.key === 'Backspace') { appLoginKey('BACK'); event.preventDefault(); }
  else if (event.key === 'Escape') { appLoginKey('C'); event.preventDefault(); }
}
const appLoginGate = document.getElementById('appLoginGate');
if (appLoginGate) appLoginGate.style.display = 'none';
document.addEventListener('keydown', appLoginKeyboard);
appLoginRender();
