(function () {
  // Shared site shell: language, responsive navigation, and footer year.
  const root = document.documentElement;
  const languageButton = document.querySelector('.language-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.site-nav');
  const year = document.querySelector('#year');
  const translatedElements = document.querySelectorAll('[data-en][data-zh]');
  const translatedLinks = document.querySelectorAll('[data-href-en][data-href-zh]');
  const languageOnlyElements = document.querySelectorAll('[data-language-only]');
  const page = document.body.dataset.page || 'about';
  const articleLanguage = document.body.dataset.articleLanguage;

  if (year) year.textContent = new Date().getFullYear();

  let language = articleLanguage || localStorage.getItem('profile-language') || 'en';

  function setLanguage(nextLanguage) {
    language = nextLanguage === 'zh' ? 'zh' : 'en';
    root.lang = language === 'zh' ? 'zh-CN' : 'en';
    translatedElements.forEach((element) => {
      element.textContent = element.dataset[language];
    });
    translatedLinks.forEach((link) => {
      link.setAttribute('href', link.dataset[`href${language === 'en' ? 'En' : 'Zh'}`]);
    });
    languageOnlyElements.forEach((element) => {
      element.hidden = element.dataset.languageOnly !== language;
    });
    languageButton.textContent = language === 'en' ? '中文' : 'EN';
    languageButton.setAttribute('aria-label', language === 'en' ? '切换为中文' : 'Switch to English');
    const titles = {
      home: {
        en: 'Writing — Jefferson Zhou',
        zh: '写作 — Jefferson Zhou'
      },
      about: {
        en: 'About — Jefferson Zhou',
        zh: '关于 — Jefferson Zhou'
      }
    };
    if (titles[page]) document.title = titles[page][language];
    localStorage.setItem('profile-language', language);
    window.dispatchEvent(new CustomEvent('languagechange', { detail: { language } }));
  }

  setLanguage(language);

  languageButton.addEventListener('click', () => {
    const nextLanguage = language === 'en' ? 'zh' : 'en';
    const counterpartUrl = document.body.dataset[nextLanguage === 'en' ? 'languageUrlEn' : 'languageUrlZh'];
    if (articleLanguage && counterpartUrl) {
      localStorage.setItem('profile-language', nextLanguage);
      window.location.href = counterpartUrl;
      return;
    }
    setLanguage(nextLanguage);
  });

  menuButton.addEventListener('click', () => {
    const isOpen = navigation.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });

  navigation.addEventListener('click', (event) => {
    if (event.target.matches('a')) {
      navigation.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
    }
  });

  const sections = document.querySelectorAll('main section[id], footer[id]');
  const navLinks = [...navigation.querySelectorAll('a')];
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;

      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${visible.target.id}`);
      });
    },
    { rootMargin: '-20% 0px -70% 0px', threshold: [0, 0.1, 0.25] }
  );

  sections.forEach((section) => observer.observe(section));

  // Blog home: topic filters.
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const blogRows = [...document.querySelectorAll('.blog-row[data-category]')];
  const blogYearGroups = [...document.querySelectorAll('.blog-year-group')];

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.dataset.filter;
      filterButtons.forEach((item) => item.classList.toggle('is-active', item === button));
      blogRows.forEach((row) => {
        const categories = row.dataset.category.split(' ');
        row.hidden = selected !== 'all' && !categories.includes(selected);
      });
      blogYearGroups.forEach((group) => {
        group.hidden = !group.querySelector('.blog-row:not([hidden])');
      });
    });
  });

  // The terminal stays in English when the surrounding page changes language.
  if (page === 'about') {
    // The orbit and the moving trace share one projection of the Lorenz attractor.
    const points = [];
    const step = 0.016;
    let x = 0.1, y = 0.2, z = 8;
    for (let i = 0; i < 3950; i++) {
      const a = x + step * 5 * (y - x);
      const b = y + step * 0.5 * (x * (28 - z) - y);
      const c = z + step * 0.5 * (x * y - 8 * z / 3);
      x += step * 10 * (b - a);
      y += step * (a * (28 - c) - b);
      z += step * (a * b - 8 * c / 3);
      if (i > 400) points.push((600 + 28 * (0.6 * x + 0.4 * y)).toFixed(1) + ',' + (692 - 13.4 * z).toFixed(1));
    }
    document.querySelector('#sky-curve').setAttribute('d', 'M' + points.join('L'));

    let scrollFrame = 0;
    const story = document.querySelector('#terminal-story');
    const storySteps = [...story.querySelectorAll('[data-terminal-step]')];
    const panel = story.querySelector('.about-panel');
    const terminal = story.querySelector('.story-terminal');
    const terminalOutput = terminal.querySelector('.terminal-output');
    const terminalStepCount = terminal.querySelector('.terminal-step-count');
    const terminalHint = terminal.querySelector('.terminal-hint');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeTerminalStep = -1;
    let typingTimer = 0;

    function renderTerminalStep(index) {
      window.clearTimeout(typingTimer);
      activeTerminalStep = index;
      const step = storySteps[index];
      const command = `$ ${step.dataset.terminalStep}\n\n`;
      const details = step.querySelector('template').content.cloneNode(true);
      storySteps.forEach((item) => item.classList.toggle('is-active', item === step));
      terminalStepCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(storySteps.length).padStart(2, '0')}`;
      terminalHint.hidden = index === storySteps.length - 1;
      terminalOutput.parentElement.scrollTop = 0;

      // Keep the formatted output and its links intact when typing finishes.
      const fullText = command + details.textContent;
      let length = 0;
      function typeNext() {
        if (reducedMotion.matches || length >= fullText.length) {
          terminalOutput.replaceChildren(command, details);
          terminalOutput.setAttribute('aria-busy', 'false');
          return;
        }
        length += length < command.length ? 1 : 3;
        terminalOutput.textContent = fullText.slice(0, length);
        typingTimer = window.setTimeout(typeNext, 12);
      }
      terminalOutput.setAttribute('aria-busy', 'true');
      typeNext();
    }

    function updateTerminalStory() {
      if (story.getBoundingClientRect().top > window.innerHeight) return;
      let nextStep = 0;
      const checkpoint = getComputedStyle(story).display === 'block'
        ? (panel.getBoundingClientRect().bottom + window.innerHeight) / 2
        : window.innerHeight * 0.46;
      storySteps.forEach((step, index) => {
        if (step.getBoundingClientRect().top <= checkpoint) nextStep = index;
      });
      if (story.getBoundingClientRect().bottom <= window.innerHeight + 1) nextStep = storySteps.length - 1;
      if (nextStep !== activeTerminalStep) renderTerminalStep(nextStep);
    }

    function updateAboutScroll() {
      scrollFrame = 0;
      updateTerminalStory();
    }
    function scheduleAboutScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateAboutScroll);
    }
    window.addEventListener('scroll', scheduleAboutScroll, { passive: true });
    window.addEventListener('resize', scheduleAboutScroll);
    window.addEventListener('languagechange', () => {
      if (activeTerminalStep > 0) {
        storySteps[activeTerminalStep].scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      scheduleAboutScroll();
    });
    updateAboutScroll();
  }

  // Both language versions share one English citation for the English canonical page.
  // The Chinese page supplies its exact English title in data-citation-en-title.
  if (page === 'article') {
    const articleContent = document.querySelector('.article-content');
    const articleFooter = articleContent?.querySelector('.article-end');
    const isChineseArticle = articleLanguage === 'zh' || document.querySelector('.article-page')?.lang.startsWith('zh');
    const title = isChineseArticle
      ? document.body.dataset.citationEnTitle
      : document.querySelector('.article-header h1')?.textContent.trim();
    const published = document.querySelector('.article-meta time[datetime]')?.getAttribute('datetime');
    const englishPage = document.body.dataset.citationUrl ||
      (isChineseArticle ? document.body.dataset.languageUrlEn : window.location.pathname);

    if (articleContent && articleFooter && title && englishPage && published && /^\d{4}-\d{2}-\d{2}$/.test(published)) {
      const [year, month] = published.split('-');
      const date = new Date(`${published}T00:00:00Z`);
      const readableDate = new Intl.DateTimeFormat('en-US', {
        year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
      }).format(date);
      const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(date);
      const canonicalPath = new URL(englishPage, window.location.href).pathname;
      const canonicalUrl = new URL(canonicalPath, 'https://jefferson-zhou.github.io').href;
      const slug = canonicalPath.split('/').pop().replace(/\.html$/, '').replace(/-en$/, '');
      const keySuffix = slug.split(/[^a-z0-9]+/i).map((word, index) =>
        index === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join('');
      const bibKey = `zhou${year}${keySuffix}`;
      const citationLead = `Zhou, Jefferson. “${title}.” Jefferson Zhou, ${readableDate}. `;
      const bibtex = `@misc{${bibKey},\n  author = {Zhou, Jefferson},\n  title = {${title}},\n  year = {${year}},\n  month = {${monthName}},\n  url = {${canonicalUrl}}\n}`;

      const section = document.createElement('section');
      section.className = 'article-citation';
      section.setAttribute('aria-labelledby', 'cite-this-article');
      section.innerHTML = '<h2 id="cite-this-article" data-outline></h2><p></p><blockquote><p></p></blockquote><div class="article-citation-format"><span>BibTeX</span><button type="button"></button></div><pre><code></code></pre>';
      section.querySelector('h2').textContent = 'Citation';
      section.querySelector(':scope > p').textContent = 'If this article is useful, please cite it in the following format.';
      const citationParagraph = section.querySelector('blockquote p');
      citationParagraph.append(document.createTextNode(citationLead));
      const citationLink = document.createElement('a');
      citationLink.href = canonicalUrl;
      citationLink.textContent = canonicalUrl;
      citationParagraph.append(citationLink);
      section.querySelector('code').textContent = bibtex;
      const copyButton = section.querySelector('button');
      copyButton.textContent = 'Copy BibTeX';
      copyButton.setAttribute('aria-label', 'Copy the BibTeX citation');
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(bibtex);
          copyButton.textContent = 'Copied';
          window.setTimeout(() => { copyButton.textContent = 'Copy BibTeX'; }, 1800);
        } catch {
          copyButton.textContent = 'Select to copy';
        }
      });
      articleFooter.before(section);
    }
  }

  // Article pages: generated outline, active section, and reading progress.
  const outlineToggle = document.querySelector('#outline-toggle');
  const outlinePanel = document.querySelector('#outline-panel');
  const outlineClose = document.querySelector('#outline-close');
  const outlineList = document.querySelector('#outline-list');
  const outlineCurrent = document.querySelector('#outline-current');
  const outlineTotal = document.querySelector('#outline-total');
  const readingProgress = document.querySelector('#reading-progress');

  if (outlineToggle && outlinePanel && outlineList) {
    const outlineControl = outlineToggle.closest('.outline-control');
    const articleContent = document.querySelector('.article-content');
    const desktopOutline = window.matchMedia('(min-width: 1100px)');
    // Keep the sidebar inside the article so it stops at the end of the text.
    if (outlineControl && articleContent) {
      const readingLayout = document.createElement('div');
      readingLayout.className = 'article-reading-layout';
      articleContent.before(readingLayout);
      readingLayout.append(outlineControl, articleContent);
    }

    // Retain each note next to its source in the DOM; only its visual position
    // moves into the right margin on wide screens. Citations keep their IDs.
    const marginNotes = [...articleContent.querySelectorAll('.article-note')].map((note) => {
      const context = note.previousElementSibling;
      const anchor = document.createElement('div');
      anchor.className = 'article-note-anchor';
      note.before(anchor);
      anchor.append(note);
      return { note, anchor, context };
    });
    const wideNotes = window.matchMedia('(min-width: 1280px)');
    let notesFrame;

    function positionMarginNotes() {
      let previousBottom = -Infinity;
      marginNotes.forEach(({ note, anchor, context }) => {
        if (!wideNotes.matches) {
          anchor.style.removeProperty('--note-offset');
          return;
        }
        const anchorTop = anchor.getBoundingClientRect().top;
        const contextTop = context ? context.getBoundingClientRect().top : anchorTop;
        const top = Math.max(contextTop, previousBottom + 24);
        anchor.style.setProperty('--note-offset', `${top - anchorTop}px`);
        previousBottom = top + note.offsetHeight;
      });
    }

    function scheduleMarginNotes() {
      cancelAnimationFrame(notesFrame);
      notesFrame = requestAnimationFrame(positionMarginNotes);
    }

    // Font loading, images, and expandable examples can change anchor heights.
    const notesResize = new ResizeObserver(scheduleMarginNotes);
    notesResize.observe(articleContent);
    marginNotes.forEach(({ note }) => notesResize.observe(note));
    articleContent.addEventListener('load', scheduleMarginNotes, true);
    articleContent.addEventListener('toggle', scheduleMarginNotes, true);
    window.addEventListener('resize', scheduleMarginNotes);
    wideNotes.addEventListener('change', scheduleMarginNotes);
    document.fonts.ready.then(scheduleMarginNotes);
    scheduleMarginNotes();
    const outlineSections = [...document.querySelectorAll('[data-outline][id]')];
    const outlineLinks = outlineSections.map((section) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#${section.id}`;
      link.textContent = section.textContent;
      const depth = Math.max(0, Number(section.tagName.slice(1)) - 2);
      item.dataset.depth = String(depth);
      if (depth > 0) item.classList.add('is-subsection');
      item.appendChild(link);
      outlineList.appendChild(item);
      return link;
    });

    outlineTotal.textContent = String(outlineSections.length);

    function setOutlineOpen(isOpen) {
      const visible = desktopOutline.matches || isOpen;
      outlinePanel.hidden = !visible;
      outlineToggle.setAttribute('aria-expanded', String(visible));
      if (isOpen && !desktopOutline.matches) outlineClose.focus();
    }

    desktopOutline.addEventListener('change', () => setOutlineOpen(false));
    setOutlineOpen(false);
    let previousActiveIndex = -1;

    function updateOutlineState() {
      let activeIndex = 0;
      const anchorOffset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      outlineSections.forEach((section, index) => {
        const headingOffset = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        if (section.getBoundingClientRect().top <= Math.max(180, anchorOffset + headingOffset + 2)) activeIndex = index;
      });

      outlineLinks.forEach((link, index) => {
        link.classList.toggle('is-active', index === activeIndex);
        if (index === activeIndex) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });

      outlineCurrent.textContent = String(activeIndex + 1);

      if (desktopOutline.matches && activeIndex !== previousActiveIndex) {
        const activeLink = outlineLinks[activeIndex];
        if (activeLink) {
          const panelRect = outlinePanel.getBoundingClientRect();
          const linkRect = activeLink.getBoundingClientRect();
          if (linkRect.bottom > panelRect.bottom) outlinePanel.scrollTop += linkRect.bottom - panelRect.bottom + 12;
          else if (linkRect.top < panelRect.top + 44) outlinePanel.scrollTop -= panelRect.top + 44 - linkRect.top;
        }
      }
      previousActiveIndex = activeIndex;

      if (readingProgress) {
        const available = document.documentElement.scrollHeight - window.innerHeight;
        const progress = available > 0 ? Math.min(1, Math.max(0, window.scrollY / available)) : 0;
        readingProgress.style.width = `${progress * 100}%`;
      }
    }

    outlineToggle.addEventListener('click', () => {
      setOutlineOpen(outlineToggle.getAttribute('aria-expanded') !== 'true');
    });

    outlineClose.addEventListener('click', () => {
      setOutlineOpen(false);
      outlineToggle.focus();
    });

    outlineLinks.forEach((link) => {
      link.addEventListener('click', () => setOutlineOpen(false));
    });

    document.addEventListener('click', (event) => {
      if (!desktopOutline.matches && !outlinePanel.hidden && !event.target.closest('.outline-control')) setOutlineOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !desktopOutline.matches && !outlinePanel.hidden) {
        setOutlineOpen(false);
        outlineToggle.focus();
      }
    });

    window.addEventListener('scroll', updateOutlineState, { passive: true });
    window.addEventListener('resize', updateOutlineState);
    window.addEventListener('languagechange', () => {
      outlineSections.forEach((section, index) => {
        outlineLinks[index].textContent = section.textContent;
      });
      outlineClose.setAttribute('aria-label', language === 'en' ? 'Close outline' : '关闭大纲');
    });

    updateOutlineState();
  }
})();
