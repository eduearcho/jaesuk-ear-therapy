// 조재숙의 이혈테라피 — 페이지 동작 (외부 라이브러리 없음)
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. 햄버거 메뉴 (휴대폰)
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // 2. 스크롤하면 메뉴 아래 그림자
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // 3. 이메일: 스팸 수집을 줄이려고 화면에서 조합
  const emailLink = document.querySelector('.js-email');
  if (emailLink) {
    const address = `${emailLink.dataset.user}@${emailLink.dataset.domain}`;
    emailLink.href = `mailto:${address}`;
    document.querySelectorAll('.js-email-text').forEach((el) => { el.textContent = address; });
  }

  // 4. 저작권 연도 자동
  document.querySelectorAll('.js-year').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // 5. 글자 타이핑 효과
  const typing = document.querySelector('.typing');
  if (typing && !reduceMotion) {
    const text = typing.dataset.text;
    typing.setAttribute('aria-label', text);
    typing.textContent = '';
    typing.classList.add('is-typing');
    let i = 0;
    const type = () => {
      typing.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(type, 70);
      else setTimeout(() => typing.classList.remove('is-typing'), 1600);
    };
    setTimeout(type, 400);
  }

  // 6. 숫자 올라가기
  const countUp = (el) => {
    const target = Number(el.dataset.target);
    const duration = 800;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  // 공통: 섹션으로 부드럽게 이동 (등장 애니메이션 전 위치가 아닌 원래 위치로 계산)
  const scrollToSection = (hash) => {
    const target = document.querySelector(hash);
    if (!target) return;
    let top = 0;
    for (let el = target; el; el = el.offsetParent) top += el.offsetTop;
    window.scrollTo({ top: top - header.offsetHeight - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', hash);
  };

  // 7. 플로팅 안내원: 아바타를 누르면 말풍선 메뉴 열기·닫기
  const guideBtn = document.querySelector('.guide-avatar');
  const guidePopup = document.getElementById('guide-popup');
  const setGuide = (open) => {
    guidePopup.hidden = !open;
    guideBtn.setAttribute('aria-expanded', String(open));
    guideBtn.setAttribute('aria-label', open ? '안내 메뉴 닫기' : '안내 메뉴 열기');
    if (open) guidePopup.querySelector('a').focus({ preventScroll: true });
  };
  guideBtn.addEventListener('click', () => setGuide(guidePopup.hidden));
  guidePopup.querySelector('.guide-close').addEventListener('click', () => {
    setGuide(false);
    guideBtn.focus();
  });
  // 메뉴를 누르면 해당 섹션으로 부드럽게 이동 후 닫기
  guidePopup.querySelectorAll('.guide-menu a').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToSection(link.getAttribute('href'));
      setGuide(false);
    });
  });
  // 바깥을 누르거나 Esc를 누르면 닫기
  document.addEventListener('click', (e) => {
    if (!guidePopup.hidden && !e.target.closest('.guide')) setGuide(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !guidePopup.hidden) { setGuide(false); guideBtn.focus(); }
  });

  // 8. 자세히 보기: data-detail 이 붙은 버튼을 누르면 같은 이름의 template 내용을 설명 창에 띄우기
  const dialog = document.getElementById('detail-dialog');
  const dialogBody = dialog.querySelector('.detail-body');
  const openDetail = (id) => {
    const tpl = document.getElementById(id);
    if (!tpl) return;
    dialogBody.replaceChildren(tpl.content.cloneNode(true));
    const title = dialogBody.querySelector('h3');
    if (title) {
      title.id = 'detail-title';
      dialog.setAttribute('aria-labelledby', 'detail-title');
    }
    setGuide(false);
    dialog.classList.remove('is-photo', 'is-album');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };
  document.querySelectorAll('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => openDetail(btn.dataset.detail));
  });

  // 활동 사진: 분야별 앨범 (숨겨 둔 .gallery-grid 목록에서 사진을 가져와요)
  const albumNames = {};
  let albumScroll = 0;
  document.querySelectorAll('.album-card').forEach((cardBtn) => {
    const cat = cardBtn.dataset.album;
    albumNames[cat] = cardBtn.dataset.name || cardBtn.querySelector('strong').textContent;
    cardBtn.querySelector('.album-count').textContent =
      document.querySelectorAll(`.gallery-grid li[data-cat="${cat}"]`).length;
    cardBtn.addEventListener('click', () => openAlbum(cat));
  });

  const openAlbum = (cat, scrollTo = 0) => {
    const items = document.querySelectorAll(`.gallery-grid li[data-cat="${cat}"] .gallery-item`);
    const label = document.createElement('p');
    label.className = 'detail-label';
    label.textContent = '활동 사진';
    const title = document.createElement('h3');
    title.id = 'detail-title';
    title.textContent = `${albumNames[cat]} · ${items.length}장`;
    const grid = document.createElement('div');
    grid.className = 'album-grid';
    items.forEach((item) => {
      const copy = item.cloneNode(true);
      copy.dataset.from = cat;
      grid.append(copy);
    });
    dialogBody.replaceChildren(label, title, grid);
    dialog.setAttribute('aria-labelledby', 'detail-title');
    dialog.classList.remove('is-photo');
    dialog.classList.add('is-album');
    setGuide(false);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = scrollTo;
  };

  // 사진을 설명 창에 크게 보여 주기 (앨범에서 왔으면 '앨범으로' 버튼)
  const showPhoto = (src, alt, captionText, fromAlbum) => {
    const nodes = [];
    if (fromAlbum) {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'detail-back';
      back.dataset.album = fromAlbum;
      back.textContent = `‹ ${albumNames[fromAlbum]} 앨범으로`;
      nodes.push(back);
    }
    const figure = document.createElement('figure');
    figure.className = 'detail-photo';
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    const caption = document.createElement('figcaption');
    caption.id = 'detail-title';
    caption.textContent = captionText;
    figure.append(img, caption);
    nodes.push(figure);
    dialogBody.replaceChildren(...nodes);
    dialog.setAttribute('aria-labelledby', 'detail-title');
    dialog.classList.remove('is-album');
    dialog.classList.add('is-photo');
    setGuide(false);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };
  dialog.querySelector('.detail-close').addEventListener('click', () => dialog.close());
  // 창 바깥(어두운 부분)을 누르면 닫기
  dialog.addEventListener('click', (e) => {
    const r = dialog.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (e.target === dialog && outside) dialog.close();
  });
  // 창 안의 버튼: 다른 설명·앨범 사진·앨범으로 돌아가기, "#섹션"이면 창을 닫고 이동
  dialogBody.addEventListener('click', (e) => {
    const next = e.target.closest('[data-detail]');
    if (next) { openDetail(next.dataset.detail); return; }
    const photo = e.target.closest('.gallery-item');
    if (photo) {
      albumScroll = dialog.scrollTop;
      showPhoto(photo.dataset.full, photo.querySelector('img').alt, photo.dataset.caption, photo.dataset.from);
      return;
    }
    const back = e.target.closest('[data-album]');
    if (back) { openAlbum(back.dataset.album, albumScroll); return; }
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    dialog.close();
    scrollToSection(link.getAttribute('href'));
  });

  // 영상이 화면에 보이는 동안 명함 버튼 숨기기 (영상 조작 버튼과 겹치지 않도록)
  const videoFrame = document.querySelector('.video-frame');
  if (videoFrame && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      document.body.classList.toggle('video-in-view', entry.isIntersecting);
    }, { threshold: 0.4 }).observe(videoFrame);
  }

  // 10. 나의 디지털 명함
  const cardFab = document.querySelector('.card-fab');
  const cardDialog = document.getElementById('bizcard-dialog');
  const card = cardDialog.dataset;
  const cardEmail = `${card.user}@${card.domain}`;
  const cardStatus = cardDialog.querySelector('.bizcard-status');
  const cardEmailLink = cardDialog.querySelector('.bizcard-email');
  cardEmailLink.href = `mailto:${cardEmail}`;
  cardEmailLink.textContent = cardEmail;

  let statusTimer;
  const showStatus = (msg) => {
    cardStatus.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { cardStatus.textContent = ''; }, 3500);
  };

  // QR코드 그리기 (js/vendor/qrcode.js 사용, 바깥에 흰 여백 2칸)
  const drawQR = (ctx, x, y, size) => {
    const qr = qrcode(0, 'M');
    qr.addData(card.url);
    qr.make();
    const n = qr.getModuleCount();
    const cell = size / (n + 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#1F2D27';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!qr.isDark(r, c)) continue;
        const px = Math.floor(x + (c + 2) * cell);
        const py = Math.floor(y + (r + 2) * cell);
        ctx.fillRect(px, py, Math.ceil(x + (c + 3) * cell) - px, Math.ceil(y + (r + 3) * cell) - py);
      }
    }
  };
  const qrCanvas = cardDialog.querySelector('.bizcard-qr canvas');
  let qrDrawn = false;

  const openCard = () => {
    setGuide(false);
    if (!qrDrawn) {
      drawQR(qrCanvas.getContext('2d'), 0, 0, qrCanvas.width);
      qrDrawn = true;
    }
    cardStatus.textContent = '';
    if (!cardDialog.open) cardDialog.showModal();
  };
  cardFab.addEventListener('click', openCard);
  cardDialog.querySelector('.bizcard-close').addEventListener('click', () => cardDialog.close());
  // 명함 전용 주소(/card → /#card)로 들어오면 명함을 바로 펼치고, 주소의 #card 는 지우기
  const openCardFromHash = () => {
    if (location.hash !== '#card') return;
    history.replaceState(null, '', location.pathname + location.search);
    openCard();
  };
  openCardFromHash();
  window.addEventListener('hashchange', openCardFromHash);
  cardDialog.addEventListener('click', (e) => {
    if (e.target !== cardDialog) return;
    const r = cardDialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cardDialog.close();
  });

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  // 명함을 이미지(PNG)로 그려서 저장
  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const renderCardImage = async () => {
    const FONT = '"Noto Sans KR", "Malgun Gothic", sans-serif';
    const allText = '조재숙의 이혈테라피 국제이혈건강관리협회 협회장 귀통역사 통합치유전문가 12년 현장 경험으로 차별화된 강의 및 건강상담 유튜브 QR코드를 찍으면 홈페이지로 연결돼요';
    await Promise.all(['900', '700', '500', '400'].map((w) => document.fonts.load(`${w} 16px "Noto Sans KR"`, allText).catch(() => {})));
    const photo = cardDialog.querySelector('.bizcard-person img');
    if (!photo.complete || !photo.naturalWidth) {
      await new Promise((resolve) => {
        photo.addEventListener('load', resolve, { once: true });
        photo.addEventListener('error', resolve, { once: true });
      });
    }

    const W = 360, H = 548, S = 3;
    const cv = document.createElement('canvas');
    cv.width = W * S;
    cv.height = H * S;
    const ctx = cv.getContext('2d');
    ctx.scale(S, S);

    // 바탕과 머리 부분
    roundRect(ctx, 0, 0, W, H, 22);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#FBF8F1';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, 170);
    g.addColorStop(0, '#2F6B4F');
    g.addColorStop(1, '#1F7A70');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 170);
    const glow = ctx.createRadialGradient(W * 0.92, 0, 0, W * 0.92, 0, 170);
    glow.addColorStop(0, 'rgba(233,180,76,0.35)');
    glow.addColorStop(1, 'rgba(233,180,76,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 170);
    ctx.fillStyle = '#E9B44C';
    ctx.fillRect(0, H - 6, W, 6);
    ctx.restore();

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#F5DFA8';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText('조재숙의 이혈테라피', 22, 36);

    // 얼굴 사진 (동그랗게)
    ctx.save();
    ctx.beginPath();
    ctx.arc(63, 106, 41, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photo, 22, 65, 82, 82);
    ctx.restore();
    ctx.strokeStyle = '#E9B44C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(63, 106, 41, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 28px ${FONT}`;
    ctx.fillText(card.name, 120, 98);
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`${card.org} ${card.title}`, 120, 122);
    ctx.globalAlpha = 0.9;
    ctx.font = `400 12px ${FONT}`;
    ctx.fillText('귀통역사 · 이혈테라피 통합치유전문가', 120, 142);
    ctx.globalAlpha = 1;

    // 한 줄 소개
    ctx.fillStyle = '#E9B44C';
    ctx.fillRect(22, 190, 3, 44);
    ctx.fillStyle = '#1F2D27';
    ctx.font = `500 14px ${FONT}`;
    ctx.fillText('12년 현장 경험으로 차별화된', 34, 207);
    ctx.fillText('이혈테라피 강의 및 건강상담', 34, 228);

    // 연락처
    const rows = [
      ['📞', '010.7321.7861'],
      ['✉️', cardEmail],
      ['📝', 'blog.naver.com/jaesuk68'],
      ['▶️', '유튜브 · 조재숙의 이혈테라피'],
    ];
    rows.forEach(([icon, text], i) => {
      const y = 268 + i * 32;
      ctx.font = `400 14px ${FONT}`;
      ctx.fillStyle = '#1F2D27';
      ctx.fillText(icon, 24, y);
      ctx.fillText(text, 52, y);
    });

    // QR코드 상자
    roundRect(ctx, 22, 392, W - 44, 128, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#DCE6DA';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawQR(ctx, 34, 404, 104);
    ctx.fillStyle = '#2F6B4F';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('QR코드를 찍으면', 154, 445);
    ctx.fillText('홈페이지로 연결돼요', 154, 466);
    ctx.fillStyle = '#55635C';
    ctx.font = `400 11px ${FONT}`;
    ctx.fillText('jaesuk-ear-therapy.netlify.app', 154, 490);

    return new Promise((resolve) => cv.toBlob(resolve, 'image/png'));
  };

  const saveBtn = cardDialog.querySelector('.js-card-save');
  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    try {
      const blob = await renderCardImage();
      downloadBlob(blob, `${card.name}_디지털명함.png`);
      showStatus('명함 이미지를 저장했어요.');
    } catch (err) {
      console.error('명함 이미지 저장 실패:', err);
      showStatus('이미지를 만들지 못했어요. 다시 눌러 주세요.');
    } finally {
      saveBtn.disabled = false;
    }
  });

  // 연락처 저장 (vCard .vcf 파일)
  cardDialog.querySelector('.js-card-vcf').addEventListener('click', () => {
    const tel = `+82-${card.tel.replace(/^0/, '')}`;
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${card.name.slice(0, 1)};${card.name.slice(1)};;;`,
      `FN:${card.name}`,
      `ORG:${card.org}`,
      `TITLE:${card.title}`,
      `TEL;TYPE=CELL,VOICE:${tel}`,
      `EMAIL;TYPE=INTERNET:${cardEmail}`,
      `URL:${card.url}`,
      `NOTE:블로그 ${card.blog}\\n유튜브 ${card.youtube}`,
      'END:VCARD',
    ].join('\r\n');
    downloadBlob(new Blob([vcf], { type: 'text/vcard;charset=utf-8' }), `${card.name}.vcf`);
    showStatus('연락처 파일을 저장했어요. 파일을 열면 연락처에 추가돼요.');
  });

  // 명함 링크 공유 (휴대폰은 공유 창, PC는 주소 복사)
  cardDialog.querySelector('.js-card-share').addEventListener('click', async () => {
    const data = { title: `${card.name} 디지털 명함`, text: `${card.org} ${card.title} ${card.name}`, url: card.cardUrl };
    try {
      if (navigator.share) {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(card.cardUrl);
        showStatus('명함 링크를 복사했어요.');
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') showStatus(`명함 링크: ${card.cardUrl}`);
    }
  });

  // 9. 스크롤하면 서서히 나타나기
  const revealItems = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      el.querySelectorAll('.count').forEach(countUp);
      setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
      observer.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  // 같은 줄의 카드는 살짝씩 시간차를 두고 등장
  document.querySelectorAll('.stats, .cards, .contact-buttons, .career-grid, .gallery-albums').forEach((group) => {
    group.querySelectorAll('.reveal').forEach((el, idx) => { el.style.transitionDelay = `${idx * 0.1}s`; });
  });
  revealItems.forEach((el) => observer.observe(el));
});
