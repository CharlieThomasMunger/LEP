(() => {
  document.documentElement.classList.add('has-js');
  const lang = document.documentElement.lang.slice(0, 2);
  const labels = {
    zh: {contents:'本文目录',contact:'与修印先生聊聊 →',table:'左右滑动查看完整表格',tableName:'文章对比表'},
    en: {contents:'IN THIS ARTICLE',contact:'Speak with James Liu →',table:'Scroll sideways to view the full table',tableName:'Article comparison table'},
    fr: {contents:'DANS CET ARTICLE',contact:'Échanger avec James Liu →',table:'Faites défiler pour voir le tableau complet',tableName:'Tableau comparatif'}
  }[lang] || {contents:'IN THIS ARTICLE',contact:'Contact LEP →',table:'Scroll to view',tableName:'Comparison table'};
  const toggle = document.querySelector('.menu-toggle'), nav = document.querySelector('nav.main');
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      toggle.setAttribute('aria-expanded','false'); nav.classList.remove('is-open'); toggle.focus();
    }
  });
  const body = document.querySelector('.article-body');
  const first = body?.firstElementChild;
  if (first?.tagName === 'P' && /^(作者[：:]|By James Liu|Par James Liu)/.test(first.textContent.trim())) {
    first.hidden = true; first.classList.add('byline-duplicate');
  }
  const toc = document.querySelector('.article-toc');
  const headings = [...(body?.querySelectorAll('h2') || [])];
  if (toc && headings.length >= 3) {
    const details = document.createElement('details'), summary = document.createElement('summary'), list = document.createElement('ol');
    summary.textContent = labels.contents; details.open = window.innerWidth > 1000;
    headings.forEach((h, i) => {
      if (!h.id) h.id = 'section-' + (i + 1);
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent; li.append(a); list.append(li);
      a.addEventListener('click', () => { if (window.innerWidth <= 1000) details.open = false; });
    });
    details.append(summary,list); toc.append(details); toc.hidden = false;
    const contact = document.createElement('a');contact.href='#contact-lep';contact.className='toc-contact';contact.textContent=labels.contact;toc.append(contact);
    const media = matchMedia('(min-width:1001px)'); media.addEventListener('change', e => {details.open=e.matches;});
  }
  document.querySelectorAll('article.node table,.prose table').forEach(table => {
    if (table.parentElement.classList.contains('table-scroll')) return;
    const wrapper = document.createElement('div'), hint = document.createElement('div');
    wrapper.className='table-scroll';wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label',labels.tableName);
    hint.className='table-hint';hint.textContent=labels.table;
    table.before(hint,wrapper);wrapper.append(table);
    const update=()=>{const wide=wrapper.scrollWidth>wrapper.clientWidth+2;hint.classList.toggle('is-visible',wide);if(wide)wrapper.tabIndex=0;else wrapper.removeAttribute('tabindex');};
    new ResizeObserver(update).observe(wrapper);update();
  });
  document.querySelectorAll('.article-photo img').forEach(img=>{
    const update=()=>{if(img.naturalHeight>img.naturalWidth*1.1)img.closest('figure').classList.add('portrait');};
    if(img.complete)update();else img.addEventListener('load',update,{once:true});
  });
})();

// Copy only when requested; nothing is sent or stored by this page.
(() => {
  const lang = document.documentElement.lang.slice(0, 2);
  const wechatArticle = '已复制，请打开微信 → 添加朋友 → 粘贴，验证消息可填文章代号';
  const wechatFooter = '微信号已复制，请在微信添加朋友。';
  const emailOk = lang === 'zh' ? '邮箱已复制' : lang === 'fr' ? 'Adresse e-mail copiée' : 'Email address copied';
  const manual = lang === 'zh' ? '请长按或手动复制选中的文字。' : lang === 'fr' ? 'Sélectionnez le texte et copiez-le.' : 'Select the text and copy it.';

  function copyViaExec(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.width = '1px';
    area.style.height = '1px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    try { area.setSelectionRange(0, area.value.length); } catch (err) {}
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {}
    return copyViaExec(text);
  }

  document.querySelectorAll('[data-lep-copy]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const section = button.closest('.lep-article-contact, .lep-sticky, .lep-contact');
      if (!section) return;
      const kind = button.dataset.lepCopy;
      const source = section.querySelector(kind === 'wechat' ? '.lep-wechat-id' : kind === 'email' ? '.lep-email-address' : '.lep-brief-text');
      const status = section.querySelector('.lep-copy-status');
      if (!source || !status) return;
      const value = Array.from(source.childNodes).map(node => node.nodeName === 'BR' ? '\n' : node.textContent).join('').trim();
      const intent = section.dataset.intent ? '\n本次希望 LEP 协助：' + section.dataset.intent : '';
      const text = value + (kind === 'brief' ? intent + '\n我正在看的文章：' + document.title + '\n' + location.origin + location.pathname : '');
      const copied = await copyText(text);
      if (copied) {
        if (kind === 'wechat') status.textContent = section.matches('.lep-article-contact, .lep-sticky') ? wechatArticle : wechatFooter;
        else if (kind === 'email') status.textContent = emailOk;
        else status.textContent = '提纲已复制，补充情况后可发给修印先生。';
      } else {
        const details = section.querySelector('details');
        if (kind === 'brief' && details) details.open = true;
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = manual;
      }
    });
  });

  document.addEventListener('click', event => {
    const el = event.target.closest('[data-lep-channel]');
    if (!el || !window._hmt || typeof window._hmt.push !== 'function') return;
    window._hmt.push(['_trackEvent', 'contact', el.getAttribute('data-lep-channel'), el.getAttribute('data-lep-source') || '']);
  });
})();

(() => {
  const sticky = document.querySelector('.lep-sticky');
  if (!sticky) return;
  const toggle = sticky.querySelector('.lep-sticky-toggle');
  const closeBtn = sticky.querySelector('.lep-sticky-close');
  const end = document.querySelector('[data-lep-contact="end"]');
  const key = 'lepContactStickyClosed';
  let closed = false;
  try { closed = sessionStorage.getItem(key) === '1'; } catch (err) {}
  let endVisible = false;
  const mobile = window.matchMedia('(max-width: 760px)');

  function pastThreshold() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return false;
    return window.scrollY / max >= 0.25;
  }

  function update() {
    const show = !closed && mobile.matches && pastThreshold() && !endVisible;
    sticky.classList.toggle('is-shown', show);
    document.body.style.paddingBottom = show ? sticky.offsetHeight + 'px' : '';
  }

  if (end && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      endVisible = entries.some(entry => entry.isIntersecting);
      update();
    }, {threshold: 0}).observe(end);
  }

  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = sticky.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      update();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      closed = true;
      try { sessionStorage.setItem(key, '1'); } catch (err) {}
      sticky.classList.remove('is-open', 'is-shown');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      document.body.style.paddingBottom = '';
    });
  }

  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update);
  update();
})();
