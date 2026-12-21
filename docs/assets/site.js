for (const section of document.querySelectorAll('.switch')) {
  const controls = section.querySelector('.choices');
  const buttons = [...controls.querySelectorAll('button')];
  const panels = [...section.querySelectorAll('[data-panel]')];
  if (!panels.length || panels.length !== buttons.length) continue;
  function select(index) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)));
    panels.forEach((p, i) => { p.hidden = index !== i; });
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => select(index)));
  select(0);
  controls.hidden = false;
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  const text = button.parentElement.querySelector('p');
  const status = button.nextElementSibling;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      status.textContent = '已复制，可粘贴到 Codex';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(text);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '请手动复制选中的文字';
    }
  });
}
