// Fortuna Dashboard global login gate. Client-side PIN is a convenience lock, not strong authentication.
const APP_LOGIN_PIN = '8880';
let appLoginValue = '';
function appLoginRender() {
  document.querySelectorAll('#appLoginDots .login-dot').forEach((dot, i) => dot.classList.toggle('on', i < appLoginValue.length));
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
    document.getElementById('appLoginGate')?.remove();
    document.body.classList.remove('app-locked');
    document.removeEventListener('keydown', appLoginKeyboard);
    return;
  }
  const error = document.getElementById('appLoginError');
  if (error) error.textContent = 'Password salah. Coba lagi.';
  appLoginValue = '';
  appLoginRender();
}
function appLoginKeyboard(event) {
  const gate = document.getElementById('appLoginGate');
  if (!gate) return;
  if (/^\d$/.test(event.key)) { appLoginKey(event.key); event.preventDefault(); }
  else if (event.key === 'Backspace') { appLoginKey('BACK'); event.preventDefault(); }
  else if (event.key === 'Escape') { appLoginKey('C'); event.preventDefault(); }
}
document.body.classList.add('app-locked');
document.addEventListener('keydown', appLoginKeyboard);
appLoginRender();
