/* adds the calm hover to every button, including the ones made later */
(() => {
  const SEL = '.tabs button,.nav nav a,.cta,.soft,.more,.chips button,.ideas button,.aipart,.again,.jn,#play,.x,.go,.edit,.ib,.big button,aside nav>*';
  let q = 0; const add = () => { q = 0; document.querySelectorAll(SEL).forEach(e => { if (!e.classList.contains('fx')) e.classList.add('fx'); }); };
  add(); new MutationObserver(m => { if (!q && m.some(x => [...x.addedNodes].some(n => n.nodeType === 1))) q = setTimeout(add, 60); }).observe(document.body, { childList: true, subtree: true });
})();
