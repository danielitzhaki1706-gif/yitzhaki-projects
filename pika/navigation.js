const el = id => document.getElementById(id);
for (const button of document.querySelectorAll('button[aria-label]')) {
  button.title = button.getAttribute('aria-label');
}

function options(open) {
  el('options').hidden = !open;
  el('settings').setAttribute('aria-expanded', String(open));
  if (open) el('dismiss').focus();
}
el('settings').onclick = () => options(el('options').hidden);
el('dismiss').onclick = () => {
  options(false);
  el('settings').focus();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !el('options').hidden) el('dismiss').click();
});
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#options, #settings')) options(false);
});
el('about').onclick = () => {
  options(false);
  el('info').showModal();
};
el('close-info').onclick = () => el('info').close();
el('retry').onclick = () => location.reload();

function unavailable() {
  options(false);
  for (const id of ['loading', 'viewport', 'bottom', 'settings', 'fit']) el(id).hidden = true;
  el('fallback').hidden = false;
  document.body.dataset.model = 'unavailable';
}

// Old image links also enter the single live study.
const url = new URL(location.href);
if (url.searchParams.has('view')) {
  url.searchParams.delete('view');
  history.replaceState(null, '', url);
}
el('loading').hidden = false;
el('viewport').hidden = false;
import('./model.js?v=1101')
  .then(({init}) => init(unavailable))
  .then(() => {
    if (!el('fallback').hidden) return;
    el('loading').hidden = true;
    el('settings').hidden = el('fit').hidden = el('bottom').hidden = false;
    document.body.dataset.model = 'ready';
  })
  .catch(error => {
    console.error('Material study', error);
    unavailable();
  });
