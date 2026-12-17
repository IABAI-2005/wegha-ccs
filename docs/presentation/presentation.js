/* ==========================================================================
   WEGHA CCS · Breast Cancer NB Workspace — presentation controller
   Drives slide navigation, member profiles, interactive explorers, the live
   simulator (same equations as the notebook), the lightbox and the ambient
   background. No external dependencies.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const deck = $('#deck');
  const stage = $('#stage');
  const thanksSlide = $('.slide-thanks');
  const DATA = window.WEGHA_DATA || null;
  const FM = DATA && DATA.finalModel ? DATA.finalModel : null;

  /* ======================================================================
     TEAM — 10 members (order: team lead first, then workstreams)
     ====================================================================== */
  const MEMBERS = [
    {
      slot: '01', name: 'إسماعيل أحمد', en: 'Ismail Ahmed', id: '4241627',
      role: 'Team Lead & Integration', roleAr: 'قائد الفريق والتكامل', accent: '#35d7b7',
      photo: '../assets/team/ismail-ahmed.jpg',
      tags: ['Leadership', 'Integration', 'Release'],
      quote: '«النتيجة الجيدة لازم تكون أرقامها متطابقة مع النوتبوك وقابلة للتحقق.»',
      contributions: [
        'قيادة المشروع وتخطيط المهام ومتابعة المراحل، وتحديد الهدف ومعايير النجاح واعتماد بروتوكول التقييم.',
        'مراجعة الكود والمنهجية ومطابقة كل رقم في الواجهة والعرض مع مخرجات النوتبوك.',
        'إدارة التكامل بين مخرجات الأعضاء وتحويلها إلى مساحة عمل واحدة متماسكة.',
        'النشر على GitHub وGitHub Pages واعتماد التسليم النهائي.'
      ],
      metric: { value: '0.931', label: 'أفضل F1 للنموذج النهائي' },
      notes: 'إسماعيل أحمد هو قائد الفريق ومسؤول التكامل والنشر. قدّمه كنقطة الاتصال: من تخطيط المهام واعتماد بروتوكول التقييم، إلى مراجعة الكود ومطابقة أرقام الواجهة مع النوتبوك، ثم النشر على GitHub Pages واعتماد التسليم النهائي.'
    },
    {
      slot: '02', name: 'عمر طه', en: 'Omar Taha', id: '4241324',
      role: 'Data Engineering & Quality', roleAr: 'هندسة البيانات والجودة', accent: '#4cc9f0',
      photo: '../assets/team/omar-taha.jpg',
      tags: ['Data QA', 'Dataset Page', 'CSV Export'],
      quote: '«البيانات النظيفة تبدأ من 0 missing و0 duplicates.»',
      contributions: [
        'تحميل بيانات Breast Cancer Wisconsin (569 × 30) وتجهيز X و y لخط النمذجة.',
        'فحوصات الجودة: 0 قيم مفقودة، 0 صفوف مكررة، وتوزيع الفئات 357 حميد / 212 خبيث.',
        'بناء صفحة Dataset: جدول البيانات مع الفلترة والبحث وتصدير CSV.',
        'توليد إحصائيات البيانات (ضمن 9 ملفات CSV) وتغذية صفحات التقرير.'
      ],
      metric: { value: '569×30', label: 'مصفوفة كاملة بلا missing' },
      notes: 'عمر طه مسؤول هندسة البيانات والجودة. ابدأ بالأرقام: 569 صف × 30 عمود، 0 قيم مفقودة، 0 صفوف مكررة، 357 حميد / 212 خبيث. هو اللي جهّز X و y وبنى صفحة Dataset بالفلترة والبحث وتصدير CSV.'
    },
    {
      slot: '03', name: 'محمد خفاجي', en: 'Mohamed Khafagy', id: '4241567',
      role: 'EDA & Feature Analysis', roleAr: 'الاستكشاف وتحليل الخصائص', accent: '#f4c15a',
      photo: '../assets/team/mohamed-khafagy.jpg',
      tags: ["Cohen's d", 'Histograms', 'RMSD'],
      quote: '«الخاصية اللي بتفرّق فعلًا بتظهر أول حاجة في Cohen\'s d.»',
      contributions: [
        "تحليل Cohen's d لأقوى 10 خصائص — أعلاها worst concave points بقيمة 2.60.",
        'رسم Histograms قبل وبعد PowerTransformer لمقارنة توزيعات الخصائص.',
        'فحص RMSD: انخفاض من 0.0478 إلى 0.0229 بنسبة −52.1%.',
        'بناء صفحة Features: شرح كل خاصية طبيًا ومقارنة متوسطات الفئتين.'
      ],
      metric: { value: '2.60', label: "أعلى Cohen's d (worst concave points)" },
      notes: "محمد خفاجي مسؤول الاستكشاف وتحليل الخصائص. أقوى خاصية في Cohen's d هي worst concave points بقيمة 2.60، والتحويل قصّر RMSD من 0.0478 إلى 0.0229 بنسبة 52.1%. هو من أنتج Histograms وصفحة Features."
    },
    {
      slot: '04', name: 'محمد السيد', en: 'Mohamed Elsayed', id: '4241028',
      role: 'Gaussian NB Modeling', roleAr: 'نمذجة Gaussian Naive Bayes', accent: '#a58cff',
      photo: '../assets/team/mohamed-elsayed.jpg',
      tags: ['GaussianNB', 'Yeo–Johnson', 'From Scratch'],
      quote: '«Gaussian NB من الصفر — كل توقّع مجموع أدلة يمكن تفسيره.»',
      contributions: [
        'كتابة GaussianNB من الصفر داخل النوتبوك: fit وpredict_proba وتصدير المعاملات.',
        'دمج PowerTransformer (Yeo–Johnson) وتقدير λ و m و s من التدريب فقط.',
        'حساب log-likelihood لكل خاصية وLLR_k ثم تصدير finalModel إلى data.js.',
        'التحقق من P = sigmoid(log-odds) وأن الحالة 385 تعطي 0.5645.'
      ],
      metric: { value: '30', label: 'خاصية بمعاملات مصدّرة للمتصفح' },
      notes: 'محمد السيد مسؤول نمذجة Gaussian Naive Bayes من الصفر: fit وpredict_proba وتصدير المعاملات. دمج PowerTransformer Yeo–Johnson، والمخرجات النهائية كانت 30 خاصية بمعاملات تعمل في المتصفح بنفس معادلات النوتبوك.'
    },
    {
      slot: '05', name: 'محمد الجاويش', en: 'Mohamed Elgawiesh', id: '4241177',
      role: 'Validation & Metrics', roleAr: 'التحقق والمقاييس', accent: '#52e0a4',
      photo: '../assets/team/mohamed-elgawiesh.jpg',
      tags: ['10×5 CV', 'OOF', 'No Leakage'],
      quote: '«الشجرة مش محظوظة: 10 بذور × 5 طيّات، والاختبار ما اتلمسش.»',
      contributions: [
        'بناء بروتوكول تحقق متكرر: 10 بذور عشوائية × 5 طيّات StratifiedKFold.',
        'تقدير المحوّل والمعايرة واختيار العتبة من OOF log-odds داخل التدريب فقط.',
        'تطبيق القواعد الأربعة على التكوينات الثمانية وعرض النتائج Mean ± Std.',
        'استخراج Confusion counts لكل قاعدة وتغذية صفحة Evaluation.'
      ],
      metric: { value: '8', label: 'تكوين تقييم على الاختبار الخارجي' },
      notes: 'محمد الجاويش مسؤول التحقق والمقاييس. بروتوكول 10 بذور × 5 طيّات، والمعايرة والعتبة تُقدَّر داخل التدريب فقط من OOF log-odds. القواعد الأربعة أنتجت 8 تكوينات بـ Mean ± Std على الاختبار الخارجي.'
    },
    {
      slot: '06', name: 'محمد وجدي', en: 'Mohamed Wagde', id: '4241027',
      role: 'Calibration & Cost Analysis', roleAr: 'المعايرة وتحليل التكلفة', accent: '#ff6b82',
      photo: '../assets/team/mohamed-wagde.jpg',
      tags: ['Platt', 'Brier', 'Cost Table'],
      quote: '«الاحتمال لازم يكون صادقًا، والتكلفة لازم تكون واضحة.»',
      contributions: [
        'معايرة الاحتمالات (Platt scaling) وحساب ROC-AUC وPR-AUC وBrier خام ومعاير.',
        'خفض Brier لـ NB + power من 0.0493 إلى 0.0411 بعد المعايرة.',
        'اشتقاق العتبة t* = 1/(1+r) وبناء جدول التكلفة عند r = 1 و3 و5 و10.',
        'بناء صفحة Insights: منحنيات ROC/PR والمعايرة وجدول التكلفة.'
      ],
      metric: { value: '0.0411', label: 'Brier بعد المعايرة (NB + power)' },
      notes: 'محمد وجدي مسؤول المعايرة وتحليل التكلفة. بعد Platt نزل Brier لـ NB + power من 0.0493 إلى 0.0411، والعتبة t* = 1/(1+r) تعطي 0.50 و0.25 و0.167 و0.091 عند r = 1 و3 و5 و10.'
    },
    {
      slot: '07', name: 'فارس أحمد', en: 'Fares Ahmed', id: '4241131',
      role: 'Frontend & Interactive Visualization', roleAr: 'الواجهة والتصور التفاعلي', accent: '#4cc9f0',
      photo: '../assets/team/fares-ahmed.jpg',
      tags: ['SPA', 'Interactive', 'Simulator'],
      quote: '«الواجهة جزء من الشرح، مش مجرد شكل.»',
      contributions: [
        'تنفيذ واجهة WEGHA CCS Workspace الداكنة: 8 صفحات وتنقّل بالـ hash بدون build step.',
        'بناء الرسوم التفاعلية والـ lightbox ومستكشف مصفوفة الالتباس.',
        'تنفيذ المحاكي الحي لـ30 خاصية وربط computeModel بنفس معادلات النوتبوك.',
        'التجاوب والوصولية ودعم reduced-motion في كل الصفحات.'
      ],
      metric: { value: '8', label: 'صفحات تفاعلية بدون build step' },
      notes: 'فارس أحمد مسؤول الواجهة والتصور التفاعلي. نفّذ الـ Workspace الداكن بثماني صفحات، والرسوم التفاعلية والـ lightbox والمحاكي الحي، وربط computeModel في المتصفح بنفس معادلات النوتبوك بدون build step.'
    },
    {
      slot: '08', name: 'محمود الشافعي', en: 'Mahmoud Elshafey', id: '4241396',
      role: 'QA & Verification', roleAr: 'ضمان الجودة والتحقق', accent: '#f4c15a',
      photo: '../assets/team/mahmoud-elshafey.jpg',
      tags: ['Checklist', 'Cross-check', 'Edge Cases'],
      quote: '«أي رقم مش متحقق منه من النوتبوك… ميتعرضش.»',
      contributions: [
        'مطابقة كل رقم وادعاء في الواجهة والعرض مع جداول النوتبوك ومعاملات finalModel.',
        'التحقق من غياب التسريب: التحويل والمعايرة والعتبة تُقدَّر من التدريب فقط.',
        'اختبار الصفحات الثماني والتنقل والاختصارات والمحاكي وتصدير CSV.',
        'إعداد قائمة فحص القبول (Checklist) ومراجعة الحالات الطرفية قبل النشر.'
      ],
      metric: { value: '0', label: 'أخطاء Console بعد المراجعة' },
      notes: 'محمود الشافعي مسؤول ضمان الجودة والتحقق. دوره ابتكاري: مطابقة كل رقم في الواجهة والعرض مع النوتبوك، والتأكد من غياب التسريب، واختبار الصفحات الثماني والمفاتيح والتصدير. صفر أخطاء Console وكل ادعاء له مصدر.'
    },
    {
      slot: '09', name: 'عمر طلعت', en: 'Omar Talaat', id: '4241210',
      role: 'Reports, Exports & Documentation', roleAr: 'التقارير والتصدير والتوثيق', accent: '#35d7b7',
      photo: '../assets/team/omar-talaat.jpg',
      tags: ['PDF Report', '9 CSVs', 'Docs'],
      quote: '«التوثيق الجيد بيخلّي أي حد يقدر يعيد نفس النتيجة.»',
      contributions: [
        'بناء صفحة Reports وتوليد تقرير PDF من 13 صفحة قابلة للطباعة.',
        'تجهيز 9 ملفات CSV (بيانات، نتائج، تكلفة، مقارنة…) بترميز UTF-8.',
        'كتابة README وخطوات التشغيل وتوثيق بنية المشروع ومسارات الملفات.',
        'تنضيف النوتبوك (29 خلية · 0 تعليقات) مع الحفاظ على الملف الأصلي دون تعديل.'
      ],
      metric: { value: '13', label: 'صفحة في التقرير المطبوع' },
      notes: 'عمر طلعت مسؤول التقارير والتصدير والتوثيق. أنتج تقرير PDF من 13 صفحة، و9 ملفات CSV بترميز UTF-8، ووثّق README وطريقة التشغيل. أكد إن النوتبوك المنظف 29 خلية بدون تعليقات والملف الأصلي لم يُعدّل.'
    },
    {
      slot: '10', name: 'محمد أحمد', en: 'Mohamed Ahmed', id: '4231365',
      role: 'Benchmarking & Case Study 385', roleAr: 'المقارنة ودراسة الحالة 385', accent: '#a58cff',
      photo: '../assets/team/mohamed-ahmed.jpg',
      tags: ['Benchmark', 'Case 385', 'LLR Evidence'],
      quote: '«الشفافية تبدأ بمقارنة النموذج بمنافسيه، وتكتمل بتفسير كل قرار.»',
      contributions: [
        'مقارنة NB وNB + power مع Logistic Regression وSVM (RBF) على نفس البروتوكول.',
        'تحليل الحالة 385: log-odds = −0.5211 + 0.7805 = +0.2593 وP = 0.5645.',
        'استخراج أقوى 10 مساهمات LLR للحالة وربطها بصفحة Assessment.',
        'صياغة الرسالة النقدية: LR في الصدارة (F1 0.973) وNB يُعرض لأنه قابل للتفسير بالكامل.'
      ],
      metric: { value: '0.973', label: 'أعلى F1 مرجعي (LR)' },
      notes: 'محمد أحمد مسؤول المقارنة ودراسة الحالة. على نفس البروتوكول LR وصل F1 0.973 وSVM 0.969 مقابل 0.931 لـ NB + power، والشفافية هنا أهم من تجميل النتيجة. حلّل الحالة 385: log-odds +0.2593 وP = 0.5645 مع 10 أدلة.'
    }
  ];

  const memberSlides = [];

  function memberSlide(m) {
    const el = document.createElement('section');
    el.className = 'slide member-slide rtl';
    el.style.setProperty('--ac', m.accent);
    el.dataset.accent = m.accent;
    el.dataset.title = m.name + ' — ' + m.roleAr;
    el.dataset.section = 'MEMBER ' + m.slot + ' / ' + pad(MEMBERS.length);
    el.dataset.notes = m.notes;
    el.innerHTML =
      '<div class="m-ghost" aria-hidden="true">' + m.slot + '</div>' +
      '<div class="member-grid">' +
        '<div class="portrait-wrap">' +
          '<div class="portrait-frame">' +
            '<img src="' + m.photo + '" alt="' + m.name + ' — ' + m.role + '" loading="lazy" />' +
            '<span class="portrait-scan" aria-hidden="true"></span>' +
          '</div>' +
          '<div class="portrait-label"><span>MEMBER ' + m.slot + ' · ID ' + m.id + '</span><b>WEGHA CCS · TEAM PROFILE</b></div>' +
        '</div>' +
        '<div class="member-copy">' +
          '<div class="member-top reveal" style="--d:100ms">' +
            '<span class="m-kicker"><bdi dir="ltr"><b>' + m.slot + '</b> / ' + pad(MEMBERS.length) + '</bdi> · ' + m.roleAr + '</span>' +
            '<span class="m-fn">' + m.role + ' · ID ' + m.id + '</span>' +
          '</div>' +
          '<h1 class="m-name reveal" style="--d:180ms">' + m.name + '</h1>' +
          '<div class="m-en reveal" style="--d:240ms">' + m.en + '</div>' +
          '<div class="m-role reveal" style="--d:300ms">' + m.roleAr + '</div>' +
          '<p class="m-quote reveal" style="--d:360ms">' + m.quote + '</p>' +
          '<ul class="m-contrib">' +
            m.contributions.map((c, i) =>
              '<li class="reveal" style="--d:' + (430 + i * 70) + 'ms"><i>' + (i + 1) + '</i><span>' + c + '</span></li>'
            ).join('') +
          '</ul>' +
          '<div class="m-bottom reveal" style="--d:740ms">' +
            '<div class="m-tags">' + m.tags.map(t => '<span>' + t + '</span>').join('') + '</div>' +
            '<div class="m-metric"><b>' + m.metric.value + '</b><span>' + m.metric.label + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    return el;
  }

  function buildMembers() {
    MEMBERS.forEach(m => {
      const el = memberSlide(m);
      memberSlides.push(el);
      deck.insertBefore(el, thanksSlide);
    });
  }

  buildMembers();

  /* ======================================================================
     SLIDES + CHROME STATE
     ====================================================================== */
  const slides = $$('.slide', deck);
  const total = slides.length;
  let current = -1;

  slides.forEach(s => {
    if (s.dataset.accent) s.style.setProperty('--ac', s.dataset.accent);
  });

  const memberIndex = new Map();
  MEMBERS.forEach((m, i) => memberIndex.set(i, slides.indexOf(memberSlides[i])));

  function buildTeam() {
    const grid = $('#teamGrid');
    if (!grid) return;
    MEMBERS.forEach((m, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'team-card reveal';
      card.style.setProperty('--d', (90 + i * 45) + 'ms');
      card.style.setProperty('--ac', m.accent);
      card.dataset.member = String(i);
      card.setAttribute('aria-label', m.name + ' — ' + m.roleAr + ' — بطاقة ' + pad(memberIndex.get(i) + 1));
      card.innerHTML =
        '<span class="tc-slot">' + m.slot + '</span>' +
        '<span class="tc-id">ID ' + m.id + '</span>' +
        '<img src="' + m.photo + '" alt="' + m.name + '" loading="lazy" />' +
        '<strong>' + m.name + '</strong>' +
        '<span class="tc-en">' + m.en + '</span>' +
        '<span class="tc-role">' + m.roleAr + '</span>' +
        '<span class="tc-go">البطاقة ' + pad(memberIndex.get(i) + 1) + ' ←</span>';
      card.addEventListener('click', () => show(memberIndex.get(i), 'next'));
      grid.appendChild(card);
    });
  }

  function buildThanksTeam() {
    const wrap = $('#thanksTeam');
    if (!wrap) return;
    wrap.innerHTML = MEMBERS.map(m => '<span>' + m.name + '</span>').join('');
  }

  buildTeam();
  buildThanksTeam();

  /* ======================================================================
     NAVIGATION
     ====================================================================== */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count || '0');
    if (!isFinite(target) || target === 0 || reduce.matches) { el.textContent = String(target || 0); return; }
    const start = performance.now();
    const dur = 950;
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function updateNotes(slide) {
    const t = $('#notesTitle');
    const b = $('#notesBody');
    if (t) t.textContent = pad(current + 1) + ' · ' + (slide.dataset.title || '');
    if (b) b.textContent = slide.dataset.notes || 'لا توجد ملاحظات لهذه الشريحة.';
  }

  function updateOverview() {
    $$('.ov-card').forEach(card => {
      card.classList.toggle('current', Number(card.dataset.index) === current);
    });
  }

  function show(index, forcedDir) {
    index = clamp(index, 0, total - 1);
    if (index === current) { updateNotes(slides[current]); return; }
    const dir = forcedDir || (index >= current ? 'next' : 'prev');
    stage.dataset.dir = dir;

    const active = document.activeElement;
    if (active && active !== document.body && active.closest && active.closest('#deck') && typeof active.blur === 'function') {
      active.blur();
    }

    if (current >= 0) {
      const out = slides[current];
      out.classList.remove('is-active');
      out.classList.add(dir === 'next' ? 'is-out-next' : 'is-out-prev');
      window.setTimeout(() => out.classList.remove('is-out-next', 'is-out-prev'), 780);
    }

    current = index;
    const slide = slides[current];
    slide.classList.remove('is-out-next', 'is-out-prev');
    void slide.offsetWidth;
    slide.classList.add('is-active');

    const label = $('#sectionLabel');
    if (label) label.textContent = slide.dataset.section || '';
    const counter = $('#slideCounter');
    if (counter) counter.textContent = pad(current + 1) + ' / ' + pad(total);
    const bar = $('#progressBar');
    if (bar) bar.style.width = ((current + 1) / total * 100).toFixed(2) + '%';

    $$('[data-count]', slide).forEach(animateCount);

    ambient.setAccent(slide.dataset.accent || '#35d7b7');
    updateNotes(slide);
    updateOverview();

    try { history.replaceState(null, '', '#' + (current + 1)); } catch (e) { /* file:// */ }
  }

  function next() { if (current < total - 1) show(current + 1, 'next'); }
  function prev() { if (current > 0) show(current - 1, 'prev'); }

  /* ======================================================================
     OVERLAYS — overview grid, speaker notes, help, lightbox
     ====================================================================== */
  const overview = $('#overview');
  const notes = $('#notes');
  const help = $('#help');
  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');

  function buildOverview() {
    const grid = $('#ovGrid');
    if (!grid) return;
    grid.innerHTML = '';
    slides.forEach((slide, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ov-card';
      card.dataset.index = String(i);
      card.style.setProperty('--ac', slide.dataset.accent || '#35d7b7');
      card.innerHTML =
        '<span class="ov-num">' + pad(i + 1) + '</span>' +
        '<div class="ov-title">' + (slide.dataset.title || ('Slide ' + (i + 1))) + '</div>' +
        '<div class="ov-sec">' + (slide.dataset.section || '') + '</div>';
      card.addEventListener('click', () => { closeAll(); show(i, i >= current ? 'next' : 'prev'); });
      grid.appendChild(card);
    });
  }

  function closeAll() {
    [overview, notes, help].forEach(el => { if (el) el.classList.remove('open'); });
  }
  function openOverview() { closeAll(); if (overview) overview.classList.add('open'); updateOverview(); }
  function toggleOverview() { if (overview) overview.classList.contains('open') ? closeAll() : openOverview(); }
  function toggleNotes() {
    if (!notes) return;
    const open = notes.classList.contains('open');
    closeAll();
    if (!open) notes.classList.add('open');
  }
  function toggleHelp() {
    if (!help) return;
    const open = help.classList.contains('open');
    closeAll();
    if (!open) help.classList.add('open');
  }
  function toggleFull() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function openLightbox(src, cap) {
    if (!lightbox || !lbImg || !src) return;
    closeAll();
    lbImg.src = src;
    lbImg.alt = cap || '';
    lbImg.classList.toggle('on-paper', /(^|\/)fig_/.test(src));
    if (lbCap) lbCap.textContent = cap || '';
    lightbox.classList.add('open');
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
  }
  function initLightbox() {
    $$('[data-shot]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        openLightbox(btn.dataset.src, btn.dataset.cap || btn.getAttribute('aria-label') || '');
      });
    });
    const close = $('#lbClose');
    if (close) close.addEventListener('click', closeLightbox);
    if (lightbox) lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  }

  $$('#chrome [data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'notes') toggleNotes();
      else if (act === 'overview') toggleOverview();
      else if (act === 'full') toggleFull();
      else if (act === 'help') toggleHelp();
    });
  });
  $$('[data-close]').forEach(btn => btn.addEventListener('click', closeAll));
  $$('.overlay').forEach(ov => ov.addEventListener('click', e => { if (e.target === ov) closeAll(); }));
  document.addEventListener('fullscreenchange', () => window.setTimeout(fit, 80));

  /* ======================================================================
     KEYBOARD + TOUCH + HASH
     ====================================================================== */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('open')) { closeLightbox(); return; }
      closeAll();
      return;
    }
    if (lightbox && lightbox.classList.contains('open')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const t = e.target;
    if (t && t.closest) {
      const inField = t.closest('input, textarea, select, [contenteditable="true"]');
      if (inField && e.key !== ' ' && e.key !== 'Spacebar') return;
      const onControl = t.closest('button, a[href], summary');
      if (onControl && (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter')) return;
    }

    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Spacebar':
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); show(0, 'prev'); break;
      case 'End': e.preventDefault(); show(total - 1, 'next'); break;
      case 'o': case 'O': e.preventDefault(); toggleOverview(); break;
      case 'n': case 'N': e.preventDefault(); toggleNotes(); break;
      case 'f': case 'F': e.preventDefault(); toggleFull(); break;
      case '?': case 'h': case 'H': e.preventDefault(); toggleHelp(); break;
    }
  });

  let tx = 0, ty = 0, touching = false;
  document.addEventListener('touchstart', e => {
    touching = false;
    if (e.touches.length !== 1) return;
    if (e.target.closest && e.target.closest('input, .overlay.open, #notes, #lightbox')) return;
    touching = true;
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!touching) return;
    touching = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.35) { dx < 0 ? next() : prev(); }
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    const m = /^#(\d+)/.exec(location.hash);
    if (!m) return;
    const idx = clamp(Number(m[1]) - 1, 0, total - 1);
    if (idx !== current) show(idx, idx > current ? 'next' : 'prev');
  });

  /* ======================================================================
     STAGE SCALE + SPOTLIGHT + TILT
     ====================================================================== */
  const W = 1600, H = 900;
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = ((window.innerWidth - W * s) / 2) + 'px';
    stage.style.top = ((window.innerHeight - H * s) / 2) + 'px';
  }
  window.addEventListener('resize', fit);
  fit();

  if (!reduce.matches) {
    document.addEventListener('pointermove', e => {
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });

    $$('.portrait-frame').forEach(frame => {
      frame.addEventListener('mousemove', e => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        frame.style.transform = 'perspective(900px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)';
      });
      frame.addEventListener('mouseleave', () => { frame.style.transform = ''; });
    });
  }

  /* ======================================================================
     AMBIENT CANVAS
     ====================================================================== */
  const ambient = (function () {
    const canvas = $('#ambient');
    if (!canvas) return { setAccent() {} };
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, parts = [], rgb = [53, 215, 183], raf = 0;
    const pointer = { x: -9999, y: -9999 };

    function hexToRgb(hex) {
      const v = String(hex || '').replace('#', '');
      const n = v.length === 3 ? v.split('').map(c => c + c).join('') : v;
      return [parseInt(n.slice(0, 2), 16) || 53, parseInt(n.slice(2, 4), 16) || 215, parseInt(n.slice(4, 6), 16) || 183];
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(84, Math.max(30, Math.floor((w * h) / 24000)));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.5 + 0.5
      }));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      const c = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;
        const dxm = p.x - pointer.x, dym = p.y - pointer.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 120 && dm > 0.5) { p.x += (dxm / dm) * 0.4; p.y += (dym / dm) * 0.4; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = c + '0.55)';
        ctx.fill();
        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 128) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = c + ((1 - d / 128) * 0.16).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }
    window.addEventListener('resize', () => { if (!reduce.matches) resize(); });
    window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    if (!reduce.matches) {
      resize();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    }
    return {
      setAccent(hex) { try { rgb = hexToRgb(hex); } catch (e) { /* keep */ } }
    };
  })();

  /* ======================================================================
     EDA I — COHEN'S D EXPLORER
     ====================================================================== */
  const COHEN_DETAIL = {
    'worst concave points': {
      ar: 'عدد النقاط المقعّرة على محيط النواة — أسوأ قيمة مسجّلة. متوسط الخبيث 0.182 مقابل 0.074 للحميد (~2.45×)، وهو أقوى فرق منفرد بين الفئتين.',
      tag: 'شكل النواة · عدم الانتظام', benign: 0.0744, malignant: 0.1822, overall: 0.1146
    },
    'worst perimeter': {
      ar: 'أطول محيط سُجّل للنواة. متوسط الخبيث 141.4 مقابل 87.0 للحميد — نواة أكبر وأكثر عدم انتظامًا في الحالات الخبيثة.',
      tag: 'الحجم · المحيط', benign: 87.0059, malignant: 141.3703, overall: 107.2612
    },
    'mean concave points': {
      ar: 'متوسط عدد النقاط المقعّرة عبر نوى الصورة. الفارق نحو 3.4× لصالح الخبيث (0.088 مقابل 0.026)، ويظهر بوضوح في متوسط القياسات.',
      tag: 'شكل النواة · نقاط التقعّر', benign: 0.0257, malignant: 0.0880, overall: 0.0489
    },
    'worst radius': {
      ar: 'أكبر نصف قطر بين النوى في الصورة. الخبيث أكبر بحوالي 58% (21.13 مقابل 13.38) — توسّع واضح في حجم النواة.',
      tag: 'الحجم · نصف القطر', benign: 13.3798, malignant: 21.1348, overall: 16.2692
    },
    'mean perimeter': {
      ar: 'متوسط محيط النواة عبر كل نوى العينة. الفارق نحو 37 وحدة بين الفئتين (115.4 مقابل 78.1)، ومرتبط مباشرة بالحجم.',
      tag: 'الحجم · المحيط', benign: 78.0754, malignant: 115.3654, overall: 91.9690
    },
    'mean radius': {
      ar: 'متوسط نصف القطر. الخبيث أكبر بنحو 44% (17.46 مقابل 12.15)، وهو قياس أساسي في تقييم حجم النواة.',
      tag: 'الحجم · نصف القطر', benign: 12.1465, malignant: 17.4628, overall: 14.1273
    },
    'worst area': {
      ar: 'أكبر مساحة للنواة. الخبيث أكبر بحوالي 2.5× (1422 مقابل 559) — فرق ضخم لكنه مرتبط ببقية قياسات الحجم.',
      tag: 'الحجم · المساحة', benign: 558.8994, malignant: 1422.2863, overall: 880.5831
    },
    'mean concavity': {
      ar: 'متوسط شدة التقعّر في الكونتور. الخبيث أعلى بنحو 3.5× (0.161 مقابل 0.046) — حواف غير منتظمة أكثر.',
      tag: 'شكل النواة · التقعّر', benign: 0.0461, malignant: 0.1608, overall: 0.0888
    },
    'mean area': {
      ar: 'متوسط مساحة النواة. الخبيث يزيد عنها أكثر من الضعف (978 مقابل 463)، ما يعكس كبر حجم النواة الخبيثة.',
      tag: 'الحجم · المساحة', benign: 462.7902, malignant: 978.3764, overall: 654.8891
    },
    'worst concavity': {
      ar: 'أشد تقعّر مسجّل في الكونتور. يرتفع نحو 2.7× في الخبيث (0.451 مقابل 0.166) ويعبّر عن حواف غير منتظمة واختراق للنواة.',
      tag: 'شكل النواة · التقعّر', benign: 0.1662, malignant: 0.4506, overall: 0.2722
    }
  };

  function initFeatures() {
    const list = $('#cohenList');
    if (!list || !DATA || !DATA.eda || !Array.isArray(DATA.eda.cohen)) return;
    const items = DATA.eda.cohen;
    const maxD = Math.max.apply(null, items.map(c => Math.abs(c.d)).concat([1]));

    list.innerHTML = items.map((c, i) =>
      '<button type="button" class="cohen-item' + (i === 0 ? ' active' : '') + '" data-feat="' + i + '" aria-pressed="' + (i === 0) + '">' +
        '<span class="cohen-rank">' + pad(i + 1) + '</span>' +
        '<span class="cohen-main">' +
          '<span class="cohen-name">' + c.feature + '</span>' +
          '<span class="cohen-track"><i class="cohen-fill" style="--w:' + (Math.abs(c.d) / maxD).toFixed(3) + '"></i></span>' +
        '</span>' +
        '<span class="cohen-val">' + c.d.toFixed(2) + '</span>' +
      '</button>'
    ).join('');

    function select(i) {
      const c = items[i];
      if (!c) return;
      const meta = COHEN_DETAIL[c.feature] || {};
      const isWorst = /^worst /.test(c.feature);
      $$('.cohen-item', list).forEach(btn => {
        const on = Number(btn.dataset.feat) === i;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      const k = $('#fdKicker'); if (k) k.textContent = 'FEATURE ' + pad(i + 1) + ' · ' + (isWorst ? 'WORST' : 'MEAN') + ' · RANK ' + pad(i + 1) + '/10';
      const n = $('#fdName'); if (n) n.textContent = c.feature;
      const d = $('#fdD'); if (d) d.textContent = c.d.toFixed(2);
      const tags = $('#fdTags');
      if (tags) {
        tags.innerHTML =
          '<span class="pill ac">' + (isWorst ? 'أسوأ قيمة · Worst' : 'متوسط · Mean') + '</span>' +
          '<span class="pill">' + (meta.tag || 'شكل النواة') + '</span>' +
          '<span class="pill gold">الرتبة ' + pad(i + 1) + ' من 10</span>';
      }
      const desc = $('#fdDesc');
      if (desc) desc.textContent = meta.ar || ('قيمة Cohen\'s d = ' + c.d.toFixed(2) + ' تعني فرقًا قويًا بين توزيعي الحميد والخبيث.');
      const foot = $('#fdFoot');
      if (foot) {
        let html = '';
        if (typeof meta.benign === 'number' && typeof meta.malignant === 'number') {
          html += 'متوسط الحميد <b>' + meta.benign.toFixed(3) + '</b> · متوسط الخبيث <b>' + meta.malignant.toFixed(3) + '</b> · ';
        }
        html += 'القيمة الإجمالية ' + (typeof meta.overall === 'number' ? meta.overall.toFixed(4) : '—') +
          ' · d الدقيق ' + (typeof c.dExact === 'number' ? c.dExact.toFixed(3) : '—');
        foot.innerHTML = html;
      }
    }

    list.addEventListener('click', e => {
      const btn = e.target.closest('.cohen-item');
      if (btn) select(Number(btn.dataset.feat));
    });
    select(0);
  }

  /* ======================================================================
     CASE STUDY 385 — EVIDENCE + DETAIL
     ====================================================================== */
  function initCase() {
    const list = $('#caseEvList');
    if (!list || !DATA || !DATA.caseStudy) return;
    const top = DATA.caseStudy.topFeatures || [];
    if (!top.length) return;
    const maxAbs = Math.max.apply(null, top.map(t => Math.abs(t.evidence)).concat([0.001]));
    list.innerHTML = top.map((t, i) => {
      const neg = t.evidence < 0;
      return '<div class="ev-row reveal" style="--d:' + (120 + i * 45) + 'ms">' +
        '<span class="ev-name" title="' + t.feature + '">' + t.feature + '</span>' +
        '<div class="ev-track"><i class="ev-bar ' + (neg ? 'neg' : 'pos') + '" style="--w:' + (Math.abs(t.evidence) / maxAbs).toFixed(3) + '"></i></div>' +
        '<span class="ev-val ' + (neg ? 'neg' : 'pos') + '">' + (neg ? '−' : '+') + Math.abs(t.evidence).toFixed(3) + '</span>' +
      '</div>';
    }).join('');

    const gauge = document.querySelector('.prob-gauge .marker');
    if (gauge) gauge.style.left = (clamp(DATA.caseStudy.probUncalibrated, 0, 1) * 100).toFixed(2) + '%';
  }

  /* ======================================================================
     CONFUSION MATRIX EXPLORER
     ====================================================================== */
  const CM_META = {
    'threshold 0.5': {
      label: 'RULE · THRESHOLD 0.50',
      desc: 'العتبة الافتراضية: 16 حالة خبيثة فاتت النموذج مقابل 12 إنذارًا كاذبًا.',
      warn: function () { return '<b>FN = 16:</b> كل حالة خبيثة فائتة هي أخطر خطأ في هذا السياق. جرّب قاعدة recall ≥ 0.95 لتقليلها إلى 10.'; }
    },
    'best F1': {
      label: 'RULE · BEST F1',
      desc: 'قاعدة أفضل F1: تقلّل الإنذارات الكاذبة إلى 10 فقط، لكن الحالات الخبيثة الفائتة ترتفع إلى 20.',
      warn: function () { return '<b>FN = 20:</b> أقل إنذارات كاذبة (10) لكن أعلى حالات فائتة بين القواعد — توازن F1 لا يعني أعلى حساسية.'; }
    },
    'recall >= 0.90': {
      label: 'RULE · RECALL ≥ 0.90',
      desc: 'قاعدة الحساسية ≥ 0.90: أقل إنذارات كاذبة (8) وأعلى Precision، لكن 24 حالة خبيثة تفوت النموذج.',
      warn: function () { return '<b>FN = 24:</b> أعلى Precision (0.959) لكن ربع الحالات الخبيثة تقريبًا (24 من 212) فاتت النموذج — ليست القاعدة المفضّلة طبيًا.'; }
    },
    'recall >= 0.95': {
      label: 'RULE · RECALL ≥ 0.95',
      desc: 'قاعدة الحساسية ≥ 0.95: تقلّص الحالات الفائتة إلى 10 فقط، مقابل ارتفاع الإنذارات الكاذبة إلى 34.',
      warn: function () { return '<b>FN = 10:</b> أقل حالات خبيثة فائتة بين القواعد الأربعة (10 من 212)، لكن FP يرتفع إلى 34 — الحساسية العالية لها ثمن.'; }
    }
  };

  function initConfusion() {
    const map = DATA && DATA.confusion ? DATA.confusion.byRule : null;
    const tabs = $('#cmTabs');
    if (!map || !tabs) return;

    function select(rule) {
      const c = map[rule];
      const meta = CM_META[rule] || { label: rule, desc: '', warn: function () { return ''; } };
      if (!c) return;
      $$('.tab', tabs).forEach(b => b.classList.toggle('active', b.dataset.rule === rule));
      const set = (id, v) => { const el = $(id); if (el) el.textContent = String(v); };
      set('#cmTN', c.tn); set('#cmFP', c.fp); set('#cmFN', c.fn); set('#cmTP', c.tp);
      const prec = c.tp / (c.tp + c.fp);
      const rec = c.tp / (c.tp + c.fn);
      const spec = c.tn / (c.tn + c.fp);
      const err = c.fn + c.fp;
      set('#cmPrec', prec.toFixed(3));
      set('#cmRec', rec.toFixed(3));
      set('#cmSpec', spec.toFixed(3));
      set('#cmErr', err);
      const rEl = $('#cmRule'); if (rEl) rEl.textContent = meta.label;
      const dEl = $('#cmDesc'); if (dEl) dEl.textContent = meta.desc;
      const wEl = $('#cmWarn'); if (wEl) wEl.innerHTML = meta.warn();
    }

    tabs.addEventListener('click', e => {
      const b = e.target.closest('.tab');
      if (b) select(b.dataset.rule);
    });
    select('threshold 0.5');
  }

  /* ======================================================================
     COST-SENSITIVE DECISIONS
     ====================================================================== */
  const COST_INSIGHT = {
    1: '<b>r = 1:</b> الخطأان متكافئان، فالعتبة 0.50 منطقية. التكلفة الكلية 32 وحدة مقابل 20 حالة فائتة — توازن مباشر بين الحساسية والدقة.',
    3: '<b>r = 3:</b> العتبة تنزل إلى 0.25 فيقلّ الـ FN من 20 إلى 10، لكن الـ FP يرتفع من 12 إلى 33 والتكلفة الكلية تصبح 63 وحدة (3×10 + 33).',
    5: '<b>r = 5:</b> العتبة 0.167 تخفض الـ FN إلى 6 مقابل 46 إنذارًا كاذبًا؛ التكلفة 76 وحدة (5×6 + 46) — المقايضة تبدأ تكلّف أكثر.',
    10: '<b>r = 10:</b> العتبة 0.091 تخفض الـ FN إلى 5 فقط مقابل 59 إنذارًا كاذبًا؛ التكلفة 109 وحدات (10×5 + 59) — مقايضة واضحة لصالح الحساسية.'
  };
  const COST_NOTE = {
    1: 'r = 1 · تفويت الحالة = إنذار كاذب',
    3: 'r = 3 · تفويت الحالة = 3× إنذار كاذب',
    5: 'r = 5 · تفويت الحالة = 5× إنذار كاذب',
    10: 'r = 10 · تفويت الحالة = 10× إنذار كاذب'
  };

  function initCost() {
    const rows = DATA && Array.isArray(DATA.cost) ? DATA.cost : null;
    const tabs = $('#costTabs');
    if (!rows || !tabs) return;
    const maxCostUnits = 59; // tallest tradeoff bar (FP at r = 10) maps to 56px, leaving headroom for its value label under the r label

    function paintColumns() {
      $$('#tradeoffCols .tr-col').forEach((col, j) => {
        const c = rows[j];
        if (!c) return;
        const fnBar = $('.tr-bar.fn', col);
        const fpBar = $('.tr-bar.fp', col);
        if (fnBar) {
          fnBar.style.height = Math.max(4, Math.round(c.fn * 56 / maxCostUnits)) + 'px';
          const b = $('b', fnBar); if (b) b.textContent = String(c.fn);
        }
        if (fpBar) {
          fpBar.style.height = Math.max(4, Math.round(c.fp * 56 / maxCostUnits)) + 'px';
          const b = $('b', fpBar); if (b) b.textContent = String(c.fp);
        }
      });
    }

    function select(i) {
      const c = rows[i];
      if (!c) return;
      $$('.cost-card', tabs).forEach(btn => btn.classList.toggle('active', Number(btn.dataset.cost) === i));
      $$('#tradeoffCols .tr-col').forEach(col => col.classList.toggle('active', Number(col.dataset.cost) === i));
      const total = c.cost;
      const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
      set('#costNote', COST_NOTE[c.r] || ('r = ' + c.r));
      const eq = $('#costEq');
      if (eq) eq.innerHTML = 'C = ' + c.r + '×FN + 1×FP = ' + c.r + '×<b>' + c.fn + '</b> + 1×<b>' + c.fp + '</b>';
      const tot = $('#costTotal');
      if (tot) tot.innerHTML = total + '<small>cost units</small>';
      set('#costFN', String(c.fn));
      set('#costFP', String(c.fp));
      set('#costRec', Number(c.recall).toFixed(3));
      const ins = $('#costInsight');
      if (ins) ins.innerHTML = COST_INSIGHT[c.r] || ('<b>r = ' + c.r + ':</b> العتبة ' + Number(c.threshold).toFixed(3) + ' — التكلفة الكلية ' + total + ' وحدة.');
    }

    tabs.addEventListener('click', e => {
      const b = e.target.closest('.cost-card');
      if (b) select(Number(b.dataset.cost));
    });
    const cols = $('#tradeoffCols');
    if (cols) cols.addEventListener('click', e => {
      const col = e.target.closest('.tr-col');
      if (col) select(Number(col.dataset.cost));
    });
    paintColumns();
    select(0);
  }

  /* ======================================================================
     LIVE SIMULATOR — final NB + power model, same equations as the notebook
     ====================================================================== */
  function yjTransform(values) {
    const out = new Array(values.length);
    for (let k = 0; k < values.length; k++) {
      let x = Number(values[k]);
      if (!Number.isFinite(x)) x = 0;
      const lam = FM.lambdas[k];
      let t;
      if (x >= 0) {
        t = Math.abs(lam) < 1e-12 ? Math.log(x + 1) : (Math.pow(x + 1, lam) - 1) / lam;
      } else {
        t = Math.abs(lam - 2) < 1e-12 ? -Math.log(-x + 1) : -(Math.pow(-x + 1, 2 - lam) - 1) / (2 - lam);
      }
      out[k] = (t - FM.scalerMean[k]) / FM.scalerScale[k];
    }
    return out;
  }

  function computeModel(values) {
    const z = yjTransform(values);
    const ev = new Array(z.length);
    let logOdds = FM.logPrior[1] - FM.logPrior[0];
    for (let k = 0; k < z.length; k++) {
      const v1 = FM.var1[k], v0 = FM.var0[k];
      const ll1 = -0.5 * (Math.log(2 * Math.PI * v1) + Math.pow(z[k] - FM.mu1[k], 2) / v1);
      const ll0 = -0.5 * (Math.log(2 * Math.PI * v0) + Math.pow(z[k] - FM.mu0[k], 2) / v0);
      ev[k] = ll1 - ll0;
      logOdds += ev[k];
    }
    const p = 1 / (1 + Math.exp(-clamp(logOdds, -500, 500)));
    return { p: p, logOdds: logOdds, evidence: ev };
  }

  const SIM_FEATURES = [
    { idx: 0, name: 'mean radius', ar: 'متوسط نصف القطر', min: 6.981, max: 28.11, step: 0.01, dec: 2 },
    { idx: 1, name: 'mean texture', ar: 'متوسط النسيج', min: 9.71, max: 39.28, step: 0.01, dec: 2 },
    { idx: 5, name: 'mean compactness', ar: 'متوسط التماسك', min: 0.019, max: 0.345, step: 0.001, dec: 3 },
    { idx: 7, name: 'mean concave points', ar: 'متوسط نقاط التقعّر', min: 0, max: 0.201, step: 0.001, dec: 3 },
    { idx: 20, name: 'worst radius', ar: 'أسوأ نصف قطر', min: 7.93, max: 36.04, step: 0.01, dec: 2 },
    { idx: 21, name: 'worst texture', ar: 'أسوأ نسيج', min: 12.02, max: 49.54, step: 0.01, dec: 2 },
    { idx: 25, name: 'worst compactness', ar: 'أسوأ تماسك', min: 0.027, max: 1.058, step: 0.001, dec: 3 },
    { idx: 27, name: 'worst concave points', ar: 'أسوأ نقاط التقعّر', min: 0, max: 0.291, step: 0.001, dec: 3 }
  ];
  const PRESET_BENIGN = [12.1465, 17.9148, 0.0801, 0.0257, 13.3798, 23.5151, 0.1827, 0.0744];
  const PRESET_MALIGNANT = [17.4628, 21.6049, 0.1452, 0.0880, 21.1348, 29.3182, 0.3748, 0.1822];

  function initSim() {
    const sliders = $('#simSliders');
    const evidenceEl = $('#simEvidence');
    if (!sliders || !FM || !DATA || !DATA.caseStudy || !Array.isArray(DATA.caseStudy.featureValues)) return;
    if (DATA.caseStudy.featureValues.length !== FM.columns.length) return;

    let values = DATA.caseStudy.featureValues.map(Number);

    sliders.innerHTML = SIM_FEATURES.map((f, i) => {
      const v = clamp(values[f.idx], f.min, f.max);
      return '<div class="sl">' +
        '<div class="sl-top">' +
          '<label class="sl-name" for="sim_' + i + '">' + f.ar + '<small>' + f.name + '</small></label>' +
          '<span class="sl-val" id="simVal_' + i + '">' + v.toFixed(f.dec) + '</span>' +
        '</div>' +
        '<input id="sim_' + i + '" data-i="' + i + '" type="range" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + v + '" aria-label="' + f.name + '" />' +
      '</div>';
    }).join('');

    function render() {
      const res = computeModel(values);
      const p = res.p, lo = res.logOdds;
      const high = p >= 0.5;

      const pEl = $('#simP');
      if (pEl) { pEl.textContent = p.toFixed(3); pEl.classList.toggle('high', high); }
      const fill = $('#simFill');
      if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
      const loEl = $('#simLogOdds');
      if (loEl) loEl.textContent = (lo >= 0 ? '+' : '−') + Math.abs(lo).toFixed(4);
      const cls = $('#simClass');
      if (cls) cls.textContent = high ? 'Malignant' : 'Benign';
      const badge = $('#simBadge');
      if (badge) {
        badge.classList.toggle('high', high);
        if (high) badge.textContent = 'توقع الخبيث — ' + (p >= 0.7 ? 'فوق العتبة بفارق واضح' : 'فوق العتبة بقليل');
        else badge.textContent = 'توقع الحميد — ' + (p <= 0.3 ? 'تحت العتبة بفارق واضح' : 'تحت العتبة بقليل');
      }

      if (evidenceEl) {
        const order = res.evidence
          .map((v, k) => ({ v: v, name: FM.columns[k] }))
          .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
          .slice(0, 8);
        const maxAbs = Math.max.apply(null, order.map(o => Math.abs(o.v)).concat([0.5]));
        const scale = Math.max(2.5, maxAbs);
        evidenceEl.innerHTML = order.map(o => {
          const neg = o.v < 0;
          const w = Math.min(50, Math.abs(o.v) / scale * 50);
          const txt = (neg ? '−' : '+') + Math.abs(o.v).toFixed(2);
          return '<div class="sim-ev">' +
            '<span title="' + o.name + '">' + o.name + '</span>' +
            '<div class="bar"><i class="' + (neg ? 'neg' : 'pos') + '" style="width:' + w.toFixed(1) + '%"></i></div>' +
            '<b class="' + (neg ? 'neg' : 'pos') + '">' + txt + '</b>' +
          '</div>';
        }).join('');
      }
    }

    function syncSliders() {
      SIM_FEATURES.forEach((f, i) => {
        const inp = $('#sim_' + i);
        if (inp) inp.value = values[f.idx];
        const out = $('#simVal_' + i);
        if (out) out.textContent = Number(values[f.idx]).toFixed(f.dec);
      });
    }

    sliders.addEventListener('input', e => {
      const inp = e.target.closest ? e.target.closest('input[type="range"]') : null;
      if (!inp) return;
      const i = Number(inp.dataset.i);
      const f = SIM_FEATURES[i];
      if (!f) return;
      values[f.idx] = Number(inp.value);
      const out = $('#simVal_' + i);
      if (out) out.textContent = Number(inp.value).toFixed(f.dec);
      $$('#simPresets .preset').forEach(b => b.classList.remove('active'));
      render();
    });

    $('#simPresets').addEventListener('click', e => {
      const btn = e.target.closest('.preset');
      if (!btn) return;
      const base = DATA.caseStudy.featureValues.map(Number);
      const key = btn.dataset.preset;
      if (key === 'benign' || key === 'malignant') {
        const arr = key === 'benign' ? PRESET_BENIGN : PRESET_MALIGNANT;
        SIM_FEATURES.forEach((f, i) => { base[f.idx] = arr[i]; });
      }
      values = base;
      syncSliders();
      $$('#simPresets .preset').forEach(b => b.classList.toggle('active', b === btn));
      render();
    });

    render();
  }

  /* ======================================================================
     INIT
     ====================================================================== */
  buildOverview();
  initFeatures();
  initCase();
  initConfusion();
  initCost();
  initSim();
  initLightbox();

  const fromHash = /^#(\d+)/.exec(location.hash);
  const startIndex = fromHash ? clamp(Number(fromHash[1]) - 1, 0, total - 1) : 0;
  show(startIndex, 'next');
})();
