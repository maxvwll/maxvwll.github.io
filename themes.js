// Apenas Aplicar grava o tema. Toda outra forma de fechar restaura a escolha anterior.
(() => {
  const root = document.documentElement;
  const panel = document.querySelector('#preferences');
  const choices = [...panel.querySelectorAll('[data-theme-choice]')];
  const storageKey = 'maxvwll-theme';
  let saved = 'default';

  try {
    const stored = localStorage.getItem(storageKey);
    if (choices.some(button => button.dataset.themeChoice === stored)) saved = stored;
  } catch {
    // A preferência continua funcionando nesta aba sem armazenamento local.
  }

  function preview(theme) {
    root.dataset.theme = theme;
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    }
  }

  preview(saved);

  document.querySelector('#settings').onclick = () => {
    panel.returnValue = '';
    preview(saved);
    panel.showModal();
  };

  for (const button of choices) {
    button.onclick = () => preview(button.dataset.themeChoice);
  }

  panel.addEventListener('close', () => {
    if (panel.returnValue === 'apply') {
      saved = root.dataset.theme;
      try { localStorage.setItem(storageKey, saved); } catch {}
    }
    preview(saved);
  });

  // Clicar fora ou usar Esc equivale a cancelar.
  panel.onclick = event => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) panel.close('cancel');
  };
  window.addEventListener('hashchange', () => {
    if (panel.open) panel.close('cancel');
  });
  window.addEventListener('pagehide', () => {
    if (panel.open) panel.close('cancel');
    preview(saved);
  });
})();
