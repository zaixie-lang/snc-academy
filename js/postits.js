/* 홈페이지 첫 화면 하단 포스트잇 후기 렌더러 (가로 1줄 겹침 + 확대 보기 + 가로 순환) */
(() => {
  const BRAND_LABELS = {
    main: 'S&C ACADEMY',
    nopigom: '노피곰',
    'english-pop': '잉글리시팝',
    'english-eye': '잉글리시아이',
    'kangdam-math': '강담수학',
    'haebub-reading': '강담독서',
    'kangdam-studycafe': '강담스터디카페'
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string' && text) node.textContent = text;
    return node;
  }

  function formatDateLabel(prefix, value) {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (!trimmed) return '';
    return `${prefix} ${trimmed.replace(/-/g, '.')}`;
  }

  function isSafeImageSrc(src) {
    if (typeof src !== 'string') return false;
    const trimmed = src.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('images/') && !trimmed.includes('..')) return true;
    try {
      const u = new URL(trimmed);
      return u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function computeLineClamp(content, hasImage) {
    const len = content.length;
    if (hasImage) return len > 45 ? 3 : 2;
    if (len <= 28) return 2;
    if (len <= 55) return 3;
    if (len <= 85) return 4;
    if (len <= 120) return 5;
    return 6;
  }

  function normalizeItem(item) {
    if (!item || typeof item !== 'object') return null;
    if (item.visible === false) return null;
    const brand = BRAND_LABELS[item.brand] ? item.brand : 'main';
    const rawType = item.type;
    const type = rawType === 'image' || rawType === 'mixed' ? rawType : 'text';
    const content = typeof item.content === 'string' ? item.content.trim() : '';
    const hasImage = (type === 'image' || type === 'mixed') && isSafeImageSrc(item.image);
    if (!content && !hasImage) return null;

    const receivedText =
      formatDateLabel('수신', item.receivedAt) || formatDateLabel('확인', item.confirmedAt);
    const author = typeof item.author === 'string' ? item.author.trim() : '';
    const source = typeof item.source === 'string' ? item.source.trim() : '';
    const edited = Boolean(item.edited);
    const seed = hashString(item.id || content);
    const fontVariant = String(seed % 4);
    const sizes = ['sm', 'md', 'lg'];
    const sizeVariant = sizes[(seed >>> 2) % 3];
    const tiltVariant = String((seed >>> 4) % 6);
    const lineClamp = String(computeLineClamp(content, hasImage));

    return {
      brand,
      brandLabel: BRAND_LABELS[brand],
      type,
      content,
      image: hasImage ? item.image.trim() : '',
      author,
      source,
      edited,
      receivedText,
      fontVariant,
      sizeVariant,
      tiltVariant,
      lineClamp,
      pinned: Boolean(item.pinned),
      isTest: Boolean(item.isTest)
    };
  }

  function appendMetaFooter(container, entry) {
    const hasAuthorOrSource = Boolean(entry.author || entry.source);
    const hasMetaLine = hasAuthorOrSource || entry.edited;
    const hasDates = Boolean(entry.receivedText);
    if (!hasMetaLine && !hasDates) return false;

    if (hasMetaLine) {
      const metaLine = el('div', 'postit-meta-line');
      if (entry.author) metaLine.append(el('span', 'postit-author', entry.author));
      if (entry.source) metaLine.append(el('span', 'postit-source', entry.source));
      if (entry.edited) metaLine.append(el('span', 'postit-edited', '발췌·수정'));
      container.append(metaLine);
    }

    if (hasDates) {
      const dates = el('div', 'postit-dates');
      dates.append(el('span', '', entry.receivedText));
      container.append(dates);
    }
    return true;
  }

  function createViewer() {
    const dialog = el('dialog', 'postit-viewer');
    dialog.setAttribute('aria-label', '포스트잇 후기 확대 보기');

    const header = el('div', 'postit-viewer-header');
    const badges = el('div', 'postit-viewer-badges');
    const brandBadge = el('span', 'postit-brand');
    const testBadge = el('span', 'postit-test-badge', '테스트 데이터');
    testBadge.hidden = true;
    badges.append(brandBadge, testBadge);

    const closeBtn = el('button', 'postit-viewer-close', '닫기 ×');
    closeBtn.type = 'button';
    header.append(badges, closeBtn);

    const img = el('img', 'postit-viewer-image');
    img.hidden = true;
    const contentEl = el('p', 'postit-viewer-content');

    const footer = el('div', 'postit-viewer-footer');
    footer.hidden = true;

    dialog.append(header, img, contentEl, footer);
    document.body.append(dialog);

    closeBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      img.removeAttribute('src');
      img.hidden = true;
    });

    return {
      open(entry) {
        dialog.dataset.brand = entry.brand;
        dialog.dataset.font = entry.fontVariant;
        brandBadge.textContent = entry.brandLabel;
        testBadge.hidden = !entry.isTest;

        if (entry.image) {
          img.src = entry.image;
          img.alt = entry.content || `${entry.brandLabel} 후기 이미지`;
          img.hidden = false;
        } else {
          img.removeAttribute('src');
          img.hidden = true;
        }

        contentEl.textContent = entry.content;
        contentEl.hidden = !entry.content;

        footer.replaceChildren();
        footer.hidden = !appendMetaFooter(footer, entry);

        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        }
      },
      isOpen() {
        return dialog.open;
      }
    };
  }

  function buildPostitCard(entry, onOpen, isClone) {
    const card = el('button', 'postit-note');
    card.type = 'button';
    card.dataset.brand = entry.brand;
    card.dataset.type = entry.type;
    card.dataset.font = entry.fontVariant;
    card.dataset.size = entry.sizeVariant;
    card.dataset.tilt = entry.tiltVariant;
    card.dataset.lines = entry.lineClamp;
    if (isClone) {
      card.setAttribute('aria-hidden', 'true');
      card.tabIndex = -1;
    }

    const top = el('div', 'postit-top');
    top.append(el('span', 'postit-brand', entry.brandLabel));
    if (entry.isTest) {
      top.append(el('span', 'postit-test-badge', '테스트 데이터'));
    }
    card.append(top);

    if (entry.image) {
      const imgWrap = el('div', 'postit-image-wrap');
      const img = el('img', 'postit-image');
      img.src = entry.image;
      img.alt = isClone ? '' : (entry.content || `${entry.brandLabel} 후기 이미지`);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => imgWrap.remove());
      imgWrap.append(img);
      card.append(imgWrap);
    }

    if (entry.content) {
      card.append(el('p', 'postit-content', entry.content));
    }

    const footer = el('div', 'postit-footer');
    if (appendMetaFooter(footer, entry)) {
      card.append(footer);
    }
    card.addEventListener('click', () => onOpen(entry));
    return card;
  }

  function setupCirculation(section, viewport, board, entries, viewer) {
    const prevBtn = el('button', 'postit-nav postit-nav-prev', '‹');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', '이전 포스트잇');
    prevBtn.hidden = true;

    const nextBtn = el('button', 'postit-nav postit-nav-next', '›');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', '다음 포스트잇');
    nextBtn.hidden = true;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let userPaused = reduceMotion;

    const toggleBtn = el('button', 'postit-toggle', userPaused ? '▶' : '⏸');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-label', userPaused ? '포스트잇 이동 재생' : '포스트잇 이동 일시정지');
    toggleBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    toggleBtn.hidden = entries.length <= 1;

    section.append(prevBtn, nextBtn, toggleBtn);

    let clones = [];
    let singleWidth = 0;
    let hoverPaused = false;
    let rafId = 0;
    let lastTs = 0;
    let scrollRemainder = 0;

    function updateToggleUi() {
      toggleBtn.textContent = userPaused ? '▶' : '⏸';
      toggleBtn.setAttribute('aria-label', userPaused ? '포스트잇 이동 재생' : '포스트잇 이동 일시정지');
      toggleBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    }

    toggleBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      updateToggleUi();
    });

    function syncOverflow() {
      clones.forEach((node) => node.remove());
      clones = [];
      viewport.classList.remove('is-overflowing');

      const naturalWidth = board.scrollWidth;
      const viewWidth = viewport.clientWidth;
      const canCirculate = entries.length > 1;
      const showArrows = naturalWidth > viewWidth + 6 && canCirculate;

      prevBtn.hidden = !showArrows;
      nextBtn.hidden = !showArrows;
      toggleBtn.hidden = !canCirculate;

      if (!canCirculate) {
        singleWidth = 0;
        viewport.scrollLeft = 0;
        return;
      }

      viewport.classList.add('is-overflowing');
      // Clone enough sets so the strip always fills the viewport seamlessly while scrolling left
      const repeatCount = naturalWidth <= viewWidth + 6 ? 2 : 1;
      const frag = document.createDocumentFragment();
      let firstClone = null;
      for (let r = 0; r < repeatCount; r += 1) {
        entries.forEach((entry, idx) => {
          const clone = buildPostitCard(entry, (item) => viewer.open(item), true);
          if (r === 0 && idx === 0) firstClone = clone;
          clones.push(clone);
          frag.append(clone);
        });
      }
      board.append(frag);
      singleWidth = firstClone && board.firstElementChild
        ? firstClone.offsetLeft - board.firstElementChild.offsetLeft
        : 0;
    }

    function stepBy(delta) {
      if (!singleWidth) return;
      let target = viewport.scrollLeft + delta;
      if (target < 0) {
        viewport.scrollLeft = singleWidth + viewport.scrollLeft;
        target = viewport.scrollLeft + delta;
      } else if (target >= singleWidth) {
        viewport.scrollLeft = viewport.scrollLeft - singleWidth;
        target = viewport.scrollLeft + delta;
      }
      viewport.scrollTo({
        left: target,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    }

    prevBtn.addEventListener('click', () => stepBy(-180));
    nextBtn.addEventListener('click', () => stepBy(180));

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(ts - lastTs, 64);
      lastTs = ts;

      if (!userPaused && !hoverPaused && !document.hidden && !viewer.isOpen() && singleWidth > 0) {
        scrollRemainder += dt * 0.025;
        const step = Math.floor(scrollRemainder);
        if (step >= 1) {
          scrollRemainder -= step;
          let nextLeft = viewport.scrollLeft + step;
          if (nextLeft >= singleWidth) {
            nextLeft -= singleWidth;
          }
          viewport.scrollLeft = nextLeft;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    let resumeTimer = 0;
    const pauseHover = () => {
      hoverPaused = true;
      clearTimeout(resumeTimer);
    };
    const resumeHover = (delay = 300) => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        hoverPaused = false;
      }, delay);
    };

    section.addEventListener('mouseenter', pauseHover);
    section.addEventListener('mouseleave', () => resumeHover(250));
    section.addEventListener('focusin', pauseHover);
    section.addEventListener('focusout', () => resumeHover(350));
    viewport.addEventListener('touchstart', pauseHover, { passive: true });
    viewport.addEventListener('touchend', () => resumeHover(2000), { passive: true });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(syncOverflow, 150);
    });

    syncOverflow();
    if (!rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  async function initPostits() {
    const section = document.getElementById('heroPostits');
    const board = document.getElementById('postitBoard');
    if (!section || !board) return;

    try {
      const res = await fetch('data/postits.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const rawItems = Array.isArray(data && data.items) ? data.items : [];
      const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
      const normalized = rawItems.map(normalizeItem).filter(Boolean);
      const realEntries = normalized.filter((item) => !item.isTest);
      const visibleEntries = realEntries.length ? realEntries : (isLocal ? normalized : []);
      const entries = [
        ...visibleEntries.filter((item) => item.pinned),
        ...visibleEntries.filter((item) => !item.pinned)
      ];
      if (!entries.length) return;

      const viewer = createViewer();
      const viewport = el('div', 'postit-viewport');
      board.parentNode.insertBefore(viewport, board);
      viewport.append(board);

      const frag = document.createDocumentFragment();
      entries.forEach((entry) => {
        frag.append(buildPostitCard(entry, (item) => viewer.open(item), false));
      });
      board.replaceChildren(frag);
      section.hidden = false;

      setupCirculation(section, viewport, board, entries, viewer);
    } catch {
      // Keep section hidden if postits.json cannot be loaded
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPostits);
  } else {
    initPostits();
  }
})();
