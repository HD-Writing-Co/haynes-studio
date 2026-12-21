const serviceMenu = document.querySelector('#services');
document.addEventListener('click', event => {
  if (!serviceMenu.contains(event.target)) serviceMenu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && serviceMenu.open) {
    serviceMenu.open = false;
    serviceMenu.querySelector('summary').focus();
  }
});
document.querySelector('[data-year]').textContent = new Date().getFullYear();
const preview = document.querySelector('#template-frame');
if (preview) {
  const controls = document.querySelectorAll('[data-device]');
  controls.forEach(button => button.addEventListener('click', () => {
    preview.classList.toggle('mobile', button.dataset.device === 'mobile');
    controls.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
  }));
}
