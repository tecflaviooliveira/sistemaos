const eyeButton = () => `<button type="button" class="cash-eye" aria-label="Mostrar valor" title="Mostrar valor" aria-pressed="false">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="cash-slash" d="M3 3L21 21"/>
  </svg></button>`;
const maskText = (formatted, control=true) => `<span class="cash"><span class="cash-mask">R$ ••••</span><span class="cash-value">${safe(formatted)}</span>${control ? eyeButton() : ''}</span>`;
const cash = cents => maskText(money(cents));
const safeWithCash = text => safe(text).replace(/R\$\s*[\d.]+,\d{2}/g, value => maskText(value));
document.addEventListener('click', event => {
  const eye = event.target.closest('.cash-eye');
  if (!eye) return;
  event.preventDefault();
  event.stopPropagation();
  const box = eye.parentElement;
  const visible = box.classList.toggle('cash-open');
  eye.setAttribute('aria-pressed', String(visible));
  eye.title = visible ? 'Ocultar valor' : 'Mostrar valor';
  eye.setAttribute('aria-label', eye.title);
  const field = box.querySelector('input');
  if (field) {
    field.inert = !visible;
    if (visible) field.focus();
  }
}, true);
