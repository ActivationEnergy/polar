/* 书探极地 · Reader Controls (Original Toggle, Night Mode, Font Scale, Width Slider, Feed Density, Home Tabs, Hover Outline) */
(function () {
  const root = document.documentElement;

  // Keep plain image links available when the browser has no dialog support.
  let viewer = document.querySelector(".foreword .photo-viewer");
  const photoLinks = document.querySelectorAll(".foreword .article-figure a, .article-figure a[data-plate]");
  if (!viewer && photoLinks.length && typeof HTMLDialogElement !== "undefined") {
    viewer = document.createElement("dialog");
    viewer.className = "photo-viewer plate-viewer";
    viewer.setAttribute("aria-label", "查看插图原尺寸");
    viewer.innerHTML = '<form method="dialog"><button type="button" data-fit-photo></button>' +
      '<button type="submit" autofocus>关闭 ×</button></form>';
    document.body.append(viewer);
  }
  if (viewer && viewer.showModal) {
    const full = document.createElement("img");
    const fit = viewer.querySelector("[data-fit-photo]");
    function showWholePhoto(whole) {
      viewer.classList.toggle("fit-photo", whole);
      fit.textContent = whole ? "放大细看" : "查看全图";
      viewer.scrollTo(0, 0);
    }
    fit.addEventListener("click", () => showWholePhoto(!viewer.classList.contains("fit-photo")));
    photoLinks.forEach((link) => {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", (event) => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        full.alt = link.querySelector("img").alt;
        full.src = link.href;
        viewer.append(full);
        viewer.showModal();
        showWholePhoto(link.hasAttribute("data-plate"));
      });
    });
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer || event.target === full) viewer.close();
    });
  }

  // The SVG stays still until its #play group is targeted. PNG is the offline fallback.
  document.querySelectorAll('.article-figure img[src$="-motion.svg"]').forEach((img) => {
    const motion = img.getAttribute("src");
    if (!motion || /^(?:https?:)?\/\//.test(motion)) return;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "ctrl-btn diagram-toggle";
    function show(playing) {
      const src = playing ? motion + "#play" : motion;
      if (img.getAttribute("src") !== src) img.src = src;
      toggle.textContent = playing ? "切回静图" : "播放图解";
      toggle.setAttribute("aria-pressed", String(playing));
    }
    img.addEventListener("error", () => {
      toggle.remove();
      img.style.aspectRatio = "auto";
      img.src = motion.replace(/\.svg$/, ".png");
    }, { once: true });
    toggle.addEventListener("click", () => show(toggle.getAttribute("aria-pressed") !== "true"));
    show(false);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      img.insertAdjacentElement("afterend", toggle);
    }
  });
  const KEY_EN = root.getAttribute("data-en-key");
  const KEY_MODE = "polar.mode";
  const KEY_FONT_STEP = "polar.fontStep";
  const KEY_WIDTH = "contentWidth";
  const KEY_FEED_DENSITY = "polar.feedDensity";
  const KEY_OUTLINE_PINNED = "polar.outlinePinned";

  const MIN_FONT_STEP = -2;
  const MAX_FONT_STEP = 4;
  const DEFAULT_WIDTH_REM = 56;
  const MIN_WIDTH_REM = 40;
  const MAX_WIDTH_REM = 90;

  function applyShowEn(show) {
    root.setAttribute("data-show-en", show ? "true" : "false");
    document.querySelectorAll("[data-toggle-en]").forEach((btn) => {
      const label = btn.querySelector("[data-en-label]");
      if (label) {
        label.textContent = show ? "隐藏原文" : "显示原文";
      }
      btn.setAttribute("aria-pressed", show ? "true" : "false");
    });
  }

  function applyMode(mode) {
    root.setAttribute("data-mode", mode);
    document.querySelectorAll("[data-toggle-mode]").forEach((btn) => {
      btn.textContent = mode === "dark" ? "淡色" : "深色";
    });
  }

  function applyFontStep(step) {
    const clamped = Math.max(MIN_FONT_STEP, Math.min(MAX_FONT_STEP, step));
    const scale = 1 + clamped * 0.1;
    const pct = Math.round(scale * 100);
    root.style.setProperty("--font-scale", scale.toFixed(2));
    document.querySelectorAll("[data-font-step]").forEach((btn) => {
      const delta = parseInt(btn.getAttribute("data-font-step") || "0", 10);
      if (delta < 0) {
        btn.disabled = clamped <= MIN_FONT_STEP;
        btn.title = "缩小字号（当前 " + pct + "%）";
      } else if (delta > 0) {
        btn.disabled = clamped >= MAX_FONT_STEP;
        btn.title = "放大字号（当前 " + pct + "%）";
      }
    });
    try { localStorage.setItem(KEY_FONT_STEP, String(clamped)); } catch (_) {}
    if (typeof layoutSidenotes === "function") requestAnimationFrame(layoutSidenotes);
    return clamped;
  }

  /* ---- Feed Density (titles / compact) & Per-Item Summary Expand ---- */
  function refreshSummaryToggles() {
    const density = root.getAttribute("data-feed-density") || "compact";
    document.querySelectorAll(".feed-item").forEach((item) => {
      const summary = item.querySelector(".feed-item-summary");
      const toggle = item.querySelector("[data-toggle-summary]");
      if (!summary || !toggle) return;
      if (density !== "compact") {
        toggle.hidden = true;
        return;
      }
      if (item.classList.contains("summary-expanded")) {
        toggle.hidden = false;
        toggle.textContent = "收起";
        toggle.setAttribute("aria-expanded", "true");
        return;
      }
      const isClamped = summary.scrollHeight > summary.clientHeight + 2;
      toggle.hidden = !isClamped;
      toggle.textContent = "展开";
      toggle.setAttribute("aria-expanded", "false");
    });
  }

  function applyFeedDensity(density) {
    const valid = density === "titles" ? "titles" : "compact";
    root.setAttribute("data-feed-density", valid);
    document.querySelectorAll("[data-feed-density-btn]").forEach((btn) => {
      const active = btn.getAttribute("data-feed-density-btn") === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (valid !== "compact") {
      document.querySelectorAll(".feed-item.summary-expanded").forEach((el) => {
        el.classList.remove("summary-expanded");
      });
    }
    try { localStorage.setItem(KEY_FEED_DENSITY, valid); } catch (_) {}
    requestAnimationFrame(refreshSummaryToggles);
    return valid;
  }

  /* ---- Width Slider Dropdown ---- */
  const widthToggle = document.getElementById("content-width-toggle");
  const widthDropdown = document.getElementById("content-width-dropdown");
  const widthRange = document.getElementById("content-width-range");
  const widthValue = document.getElementById("content-width-value");
  const widthReset = document.getElementById("content-width-reset");
  let savedAnchor = null;
  let widthRaf = null;

  function clampWidth(val) {
    return Math.min(MAX_WIDTH_REM, Math.max(MIN_WIDTH_REM, Math.round(val)));
  }

  function syncWidthUI(remVal) {
    const clamped = clampWidth(remVal);
    if (widthRange) widthRange.value = String(clamped);
    if (widthValue) {
      widthValue.value = clamped + "rem";
      widthValue.textContent = clamped + "rem";
    }
    return clamped;
  }

  function freezeDropdown(menu) {
    if (!menu || savedAnchor) return;
    const rect = menu.getBoundingClientRect();
    const clampedLeft = Math.max(12, Math.min(window.innerWidth - rect.width - 12, rect.left));
    savedAnchor = { parent: menu.parentNode, nextSibling: menu.nextSibling };
    document.body.appendChild(menu);
    menu.style.position = "fixed";
    menu.style.top = rect.top + "px";
    menu.style.left = clampedLeft + "px";
    menu.style.right = "auto";
    menu.style.bottom = "auto";
    menu.style.width = rect.width + "px";
  }

  function releaseDropdown(menu) {
    if (!menu) return;
    menu.removeAttribute("style");
    if (savedAnchor && savedAnchor.parent) {
      savedAnchor.parent.insertBefore(menu, savedAnchor.nextSibling);
    }
    savedAnchor = null;
  }

  function openWidthDropdown() {
    if (!widthToggle || !widthDropdown) return;
    widthDropdown.hidden = false;
    freezeDropdown(widthDropdown);
    widthToggle.setAttribute("aria-expanded", "true");
  }

  function closeWidthDropdown(restoreFocus) {
    if (!widthToggle || !widthDropdown || widthDropdown.hidden) return;
    widthDropdown.hidden = true;
    releaseDropdown(widthDropdown);
    widthToggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) widthToggle.focus();
  }

  /* ---- Floating Outline (Upper-Right Hover-to-Open Minimap Rail + Click-to-Pin) ---- */
  const outlineEl = document.getElementById("floating-outline");
  const outlineFab = document.getElementById("outline-fab");
  const readerToc = document.querySelector("[data-open-toc]");
  const outlinePanel = document.getElementById("outline-panel");
  const outlineBody = outlineEl ? outlineEl.querySelector("[data-outline-body]") : null;
  const outlineFilter = outlineEl ? outlineEl.querySelector("[data-outline-filter]") : null;
  const outlineCollapseAllBtn = outlineEl ? outlineEl.querySelector("[data-outline-collapse-all]") : null;
  const outlinePinBtn = outlineEl ? outlineEl.querySelector("[data-outline-pin]") : null;
  const outlineProgressBadge = outlineEl ? outlineEl.querySelector("[data-outline-progress]") : null;
  const outlineScrollPct = outlineEl ? outlineEl.querySelector("[data-outline-scroll-pct]") : null;
  const initialFabMeta = outlineProgressBadge ? outlineProgressBadge.textContent : "";

  const supportsHover = Boolean(
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
  let outlinePinned = false;
  let hoverCloseTimer = null;
  let spyObserver = null;

  try {
    if (localStorage.getItem(KEY_OUTLINE_PINNED) === "true") {
      outlinePinned = true;
    }
  } catch (_) {}

  function activeOutlineScope() {
    if (!outlineEl) return null;
    const activePane = outlineEl.querySelector(".outline-tab-pane:not([hidden])");
    return activePane || outlineBody || outlineEl;
  }

  function computeDockMode() {
    if (!outlineEl) return "floating";
    if (root.getAttribute("data-sidenotes") === "active") return "floating";
    const main = document.querySelector("main.container, main.container-wide");
    if (!main) return "floating";
    const rect = main.getBoundingClientRect();
    const freeRight = root.clientWidth - rect.right;
    // A wide reading column can leave no margin even on a desktop.
    if (readerToc && freeRight < 80) return "toolbar";
    if (window.innerWidth < 1120) return "floating";
    return freeRight >= 336 ? "docked" : "floating";
  }

  function scrollCurrentOutlineItemIntoView() {
    const scope = activeOutlineScope();
    if (!scope || !outlineBody) return;
    const target = scope.querySelector(".outline-link.is-current, .outline-link.is-active, .outline-group-link.is-active");
    if (!target) return;
    const bodyRect = outlineBody.getBoundingClientRect();
    const itemRect = target.getBoundingClientRect();
    if (itemRect.top < bodyRect.top + 16 || itemRect.bottom > bodyRect.bottom - 16) {
      target.scrollIntoView({ block: "center", behavior: "auto" });
    }
  }

  function syncPinUI() {
    if (!outlineEl) return;
    outlineEl.setAttribute("data-outline-pinned", outlinePinned ? "true" : "false");
    if (outlinePinBtn) {
      outlinePinBtn.setAttribute("aria-pressed", outlinePinned ? "true" : "false");
      outlinePinBtn.textContent = outlinePinned ? "已固定" : "固定";
    }
  }

  function clearHoverCloseTimer() {
    if (hoverCloseTimer !== null) {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    }
  }

  function setOutlineExpanded(expanded) {
    if (!outlineEl) return;
    clearHoverCloseTimer();
    const state = expanded ? "expanded" : "collapsed";
    outlineEl.setAttribute("data-outline-state", state);
    if (outlineFab) {
      outlineFab.setAttribute("aria-expanded", expanded ? "true" : "false");
    }
    if (readerToc) readerToc.setAttribute("aria-expanded", String(expanded));
    if (expanded) {
      requestAnimationFrame(scrollCurrentOutlineItemIntoView);
    }
  }

  function setOutlinePinned(pinned) {
    if (outlineEl && outlineEl.dataset.outlineDock === "toolbar") {
      setOutlineExpanded(pinned);
      return;
    }
    outlinePinned = Boolean(pinned);
    try { localStorage.setItem(KEY_OUTLINE_PINNED, outlinePinned ? "true" : "false"); } catch (_) {}
    syncPinUI();
    setOutlineExpanded(outlinePinned);
    if (typeof layoutSidenotes === "function") requestAnimationFrame(layoutSidenotes);
  }

  function scheduleHoverClose() {
    if (!supportsHover || outlinePinned) return;
    if (outlineFilter && document.activeElement === outlineFilter) return;
    clearHoverCloseTimer();
    hoverCloseTimer = setTimeout(() => {
      if (!outlinePinned && (!outlineFilter || document.activeElement !== outlineFilter)) {
        setOutlineExpanded(false);
      }
    }, 220);
  }

  function syncOutlineDock() {
    if (!outlineEl) return;
    const dock = computeDockMode();
    const changed = outlineEl.dataset.outlineDock !== dock;
    outlineEl.setAttribute("data-outline-dock", dock);
    if (dock === "toolbar") {
      // A phone's on-screen keyboard resizes the viewport while searching.
      // Keep the panel open then, but never carry a pinned rail into the text.
      outlinePinned = false;
      if (changed) setOutlineExpanded(false);
      syncPinUI();
      return;
    }
    syncPinUI();
    if (outlinePinned) {
      setOutlineExpanded(true);
    } else if (!supportsHover) {
      setOutlineExpanded(false);
    }
  }

  function syncCollapseAllLabel() {
    if (!outlineCollapseAllBtn) return;
    const scope = activeOutlineScope();
    if (!scope) return;
    const groups = Array.from(scope.querySelectorAll("details.outline-group"));
    const anyOpen = groups.some((g) => g.open);
    outlineCollapseAllBtn.textContent = anyOpen ? "全折" : "全展";
  }

  function filterOutline(query) {
    const scope = activeOutlineScope();
    if (!scope) return;
    const q = (query || "").trim().toLowerCase();
    const foreword = scope.querySelector(".outline-foreword");
    if (foreword) foreword.hidden = !!q && !("书探极地 专栏总序 " + foreword.textContent).includes(q);
    const groups = scope.querySelectorAll("details.outline-group");
    if (!groups.length) return;
    groups.forEach((group) => {
      const gKey = group.getAttribute("data-outline-group") || "";
      const items = group.querySelectorAll("li[data-outline-item]");
      if (!q) {
        group.hidden = false;
        items.forEach((li) => { li.hidden = false; });
        return;
      }
      const groupMatched = gKey.includes(q);
      let anyItemMatched = false;
      items.forEach((li) => {
        const iKey = li.getAttribute("data-outline-item") || "";
        const show = groupMatched || iKey.includes(q);
        li.hidden = !show;
        if (show) anyItemMatched = true;
      });
      const showGroup = groupMatched || anyItemMatched;
      group.hidden = !showGroup;
      if (showGroup) group.open = true;
    });
    syncCollapseAllLabel();
  }

  function updateRailActive(indexZeroBased, totalItems) {
    if (!outlineEl) return;
    const bars = Array.from(outlineEl.querySelectorAll(".outline-rail-bar"));
    if (!bars.length) return;
    const clampedIdx = totalItems <= 1
      ? 0
      : Math.max(0, Math.min(bars.length - 1, Math.round((indexZeroBased / (totalItems - 1)) * (bars.length - 1))));
    bars.forEach((bar, i) => bar.classList.toggle("is-active", i === clampedIdx));
  }

  function rebuildRailBars(count) {
    if (!outlineEl) return;
    const rail = outlineEl.querySelector(".outline-rail");
    if (!rail) return;
    const total = Math.max(3, Math.min(24, count || 6));
    rail.innerHTML = "";
    for (let i = 0; i < total; i += 1) {
      const bar = document.createElement("span");
      bar.className = "outline-rail-bar" + (i === 0 ? " is-active" : "");
      bar.setAttribute("data-rail-idx", String(i));
      rail.appendChild(bar);
    }
  }

  function bindScrollSpy() {
    if (!outlineEl) return;
    if (spyObserver) {
      spyObserver.disconnect();
      spyObserver = null;
    }
    const scope = activeOutlineScope();
    if (!scope) return;

    const anchorLinks = Array.from(scope.querySelectorAll("a[data-outline-anchor]"));
    if (!anchorLinks.length || typeof IntersectionObserver === "undefined") {
      const groups = Array.from(scope.querySelectorAll("details.outline-group"));
      const curGroupIdx = groups.findIndex((g) => g.querySelector(".outline-link.is-current"));
      if (curGroupIdx >= 0) {
        updateRailActive(curGroupIdx, groups.length);
      }
      return;
    }

    const idToLink = new Map();
    const targets = [];
    anchorLinks.forEach((a, idx) => {
      const id = a.getAttribute("data-outline-anchor");
      if (!id) return;
      const el = document.getElementById(id);
      if (el) {
        idToLink.set(id, { link: a, index: idx + 1 });
        targets.push(el);
      }
    });
    if (!targets.length) return;

    let activeId = null;
    function setActive(id) {
      if (!id || id === activeId) return;
      activeId = id;
      anchorLinks.forEach((a) => a.classList.remove("is-active"));
      const rec = idToLink.get(id);
      if (!rec) return;
      rec.link.classList.add("is-active");
      updateRailActive(rec.index - 1, targets.length);
      if (outlineProgressBadge) {
        outlineProgressBadge.textContent = rec.index + "/" + targets.length;
      }
    }

    spyObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: "-14% 0px -72% 0px", threshold: 0 }
    );
    targets.forEach((el) => spyObserver.observe(el));
    if (outlineProgressBadge && !activeId) {
      outlineProgressBadge.textContent = "1/" + targets.length;
    }
  }

  function initScrollProgress() {
    if (!outlineEl) return;
    let scrollRaf = null;
    function updateScrollPct() {
      scrollRaf = null;
      if (!outlineScrollPct) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.max(0, Math.min(100, Math.round((window.scrollY / docHeight) * 100))) : 100;
      outlineScrollPct.textContent = "浏览进度 " + pct + "%";
    }
    window.addEventListener("scroll", () => {
      if (scrollRaf === null) scrollRaf = requestAnimationFrame(updateScrollPct);
    }, { passive: true });
    updateScrollPct();
  }

  /* ---- Home Parallel Tabs (《南极》 | 极地考据) ---- */
  function activateHomeTab(tabId, updateHash) {
    const tabBtns = Array.from(document.querySelectorAll("[data-home-tab]"));
    const tabPanels = Array.from(document.querySelectorAll("[data-home-panel]"));
    if (!tabBtns.length || !tabPanels.length) return;
    const valid = tabBtns.some((b) => b.getAttribute("data-home-tab") === tabId);
    if (!valid) return;

    tabBtns.forEach((btn) => {
      const isAct = btn.getAttribute("data-home-tab") === tabId;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-selected", isAct ? "true" : "false");
    });
    tabPanels.forEach((panel) => {
      panel.hidden = panel.getAttribute("data-home-panel") !== tabId;
    });

    if (outlineEl) {
      const panes = Array.from(outlineEl.querySelectorAll("[data-outline-tab]"));
      panes.forEach((pane) => {
        pane.hidden = pane.getAttribute("data-outline-tab") !== tabId;
      });
      if (outlineFilter) {
        outlineFilter.value = "";
        filterOutline("");
      }
      const scope = activeOutlineScope();
      const count = scope ? scope.querySelectorAll("details.outline-group").length : 6;
      rebuildRailBars(count);
      syncCollapseAllLabel();
      bindScrollSpy();
    }

    if (updateHash && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, "", "#tab-" + tabId);
      } catch (_) {}
    }
    requestAnimationFrame(refreshSummaryToggles);
  }

  /* ---- Restore saved preferences ---- */
  let showEn = true;
  let mode = "light";
  let fontStep = 0;
  let savedWidthRem = DEFAULT_WIDTH_REM;
  let feedDensity = "compact";

  try {
    if (KEY_EN && localStorage.getItem(KEY_EN) === "false") showEn = false;
    const savedMode = localStorage.getItem(KEY_MODE);
    if (savedMode === "dark" || savedMode === "light") {
      mode = savedMode;
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      mode = "dark";
    }
    const rawStep = localStorage.getItem(KEY_FONT_STEP);
    if (rawStep !== null) {
      const parsed = parseInt(rawStep, 10);
      if (!Number.isNaN(parsed)) fontStep = parsed;
    }
    const rawWidth = parseInt(localStorage.getItem(KEY_WIDTH) || "", 10);
    if (Number.isInteger(rawWidth) && rawWidth >= MIN_WIDTH_REM && rawWidth <= MAX_WIDTH_REM) {
      savedWidthRem = rawWidth;
      root.style.setProperty("--page-w", savedWidthRem + "rem");
    }
    const savedDensity = localStorage.getItem(KEY_FEED_DENSITY);
    if (savedDensity === "titles" || savedDensity === "compact") {
      feedDensity = savedDensity;
    }
  } catch (_) {}

  applyShowEn(showEn);
  applyMode(mode);
  fontStep = applyFontStep(fontStep);
  syncWidthUI(savedWidthRem);
  applyFeedDensity(feedDensity);

  // Restore home tab from URL hash if present (e.g. #tab-notes)
  if (window.location.hash && window.location.hash.startsWith("#tab-")) {
    activateHomeTab(window.location.hash.slice(5), false);
  }

  syncOutlineDock();
  syncCollapseAllLabel();
  initScrollProgress();
  bindScrollSpy();
  if (initialFabMeta && outlineProgressBadge && !outlineProgressBadge.textContent) {
    outlineProgressBadge.textContent = initialFabMeta;
  }

  /* ---- Hover-to-open wiring on desktop pointers ---- */
  if (outlineEl && supportsHover) {
    if (outlineFab) {
      outlineFab.addEventListener("mouseenter", () => {
        clearHoverCloseTimer();
        setOutlineExpanded(true);
      });
      outlineFab.addEventListener("mouseleave", scheduleHoverClose);
    }
    if (outlinePanel) {
      outlinePanel.addEventListener("mouseenter", () => {
        clearHoverCloseTimer();
        setOutlineExpanded(true);
      });
      outlinePanel.addEventListener("mouseleave", scheduleHoverClose);
    }
  }

  if (outlineFilter) {
    outlineFilter.addEventListener("input", () => filterOutline(outlineFilter.value));
    outlineFilter.addEventListener("focus", () => {
      clearHoverCloseTimer();
      setOutlineExpanded(true);
    });
    outlineFilter.addEventListener("blur", scheduleHoverClose);
  }

  if (widthRange) {
    let pendingRem = savedWidthRem;
    widthRange.addEventListener("input", () => {
      pendingRem = syncWidthUI(Number(widthRange.value));
      if (widthRaf === null) {
        widthRaf = requestAnimationFrame(() => {
          root.style.setProperty("--page-w", pendingRem + "rem");
          try { localStorage.setItem(KEY_WIDTH, String(pendingRem)); } catch (_) {}
          if (typeof layoutSidenotes === "function") layoutSidenotes();
          syncOutlineDock();
          refreshSummaryToggles();
          widthRaf = null;
        });
      }
    });
  }

  if (widthReset) {
    widthReset.addEventListener("click", () => {
      if (widthRaf !== null) {
        cancelAnimationFrame(widthRaf);
        widthRaf = null;
      }
      try { localStorage.removeItem(KEY_WIDTH); } catch (_) {}
      root.style.removeProperty("--page-w");
      syncWidthUI(DEFAULT_WIDTH_REM);
      if (typeof layoutSidenotes === "function") layoutSidenotes();
      syncOutlineDock();
      refreshSummaryToggles();
    });
  }

  function toggleEn() {
    if (!KEY_EN) return;
    showEn = !showEn;
    applyShowEn(showEn);
    try { localStorage.setItem(KEY_EN, showEn ? "true" : "false"); } catch (_) {}
    if (typeof layoutSidenotes === "function") requestAnimationFrame(layoutSidenotes);
  }

  function toggleMode() {
    mode = mode === "dark" ? "light" : "dark";
    applyMode(mode);
    try { localStorage.setItem(KEY_MODE, mode); } catch (_) {}
  }

  document.addEventListener("click", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const widthBtn = target.closest("#content-width-toggle");
    if (widthBtn) {
      e.stopPropagation();
      if (widthDropdown && widthDropdown.hidden) {
        openWidthDropdown();
      } else {
        closeWidthDropdown(false);
      }
      return;
    }

    if (!target.closest("#content-width-dropdown")) {
      closeWidthDropdown(false);
    }

    const homeTab = target.closest("[data-home-tab]");
    if (homeTab) {
      const tabId = homeTab.getAttribute("data-home-tab");
      if (tabId) activateHomeTab(tabId, true);
      return;
    }

    const toggleChaptersBtn = target.closest("[data-home-toggle-chapters]");
    if (toggleChaptersBtn) {
      const bookId = toggleChaptersBtn.getAttribute("data-home-toggle-chapters");
      const panel = bookId ? document.getElementById("panel-" + bookId) : null;
      if (panel) {
        const chapters = Array.from(panel.querySelectorAll("details.home-chapter"));
        const anyOpen = chapters.some((c) => c.open);
        chapters.forEach((c) => { c.open = !anyOpen; });
        toggleChaptersBtn.textContent = anyOpen ? "展开全部章" : "折叠全部章";
        requestAnimationFrame(refreshSummaryToggles);
      }
      return;
    }

    const densityBtn = target.closest("[data-feed-density-btn]");
    if (densityBtn) {
      const next = densityBtn.getAttribute("data-feed-density-btn");
      if (next) applyFeedDensity(next);
      return;
    }

    const summaryToggle = target.closest("[data-toggle-summary]");
    if (summaryToggle) {
      const item = summaryToggle.closest(".feed-item");
      if (item) {
        const expanded = item.classList.toggle("summary-expanded");
        summaryToggle.textContent = expanded ? "收起" : "展开";
        summaryToggle.setAttribute("aria-expanded", expanded ? "true" : "false");
      }
      return;
    }

    const enBtn = target.closest("[data-toggle-en]");
    if (enBtn) { toggleEn(); return; }

    const modeBtn = target.closest("[data-toggle-mode]");
    if (modeBtn) { toggleMode(); return; }

    const sizeBtn = target.closest("[data-font-step]");
    if (sizeBtn) {
      const delta = parseInt(sizeBtn.getAttribute("data-font-step") || "0", 10);
      if (!Number.isNaN(delta) && delta !== 0) {
        fontStep = applyFontStep(fontStep + delta);
        requestAnimationFrame(refreshSummaryToggles);
      }
      return;
    }

    const pinBtn = target.closest("[data-outline-pin]");
    if (pinBtn && outlineEl) {
      setOutlinePinned(!outlinePinned);
      return;
    }

    const outlineToggle = target.closest("[data-outline-toggle]");
    if (outlineToggle && outlineEl) {
      if (supportsHover) {
        // Desktop click on rail pins/unpins the outline
        setOutlinePinned(!outlinePinned);
      } else {
        const isExpanded = outlineEl.getAttribute("data-outline-state") === "expanded";
        setOutlineExpanded(!isExpanded);
      }
      return;
    }

    if (readerToc && readerToc.contains(target) && outlineEl) {
      setOutlinePinned(outlineEl.dataset.outlineState !== "expanded");
      return;
    }

    const collapseAll = target.closest("[data-outline-collapse-all]");
    if (collapseAll && outlineEl) {
      const scope = activeOutlineScope();
      if (scope) {
        const groups = Array.from(scope.querySelectorAll("details.outline-group"));
        const anyOpen = groups.some((g) => g.open);
        groups.forEach((g) => { g.open = !anyOpen; });
        syncCollapseAllLabel();
      }
      return;
    }

    const topBtn = target.closest("[data-scroll-top]");
    if (topBtn) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const anchorLink = target.closest("#floating-outline a[href^='#']");
    if (anchorLink && outlineEl) {
      const hrefId = anchorLink.getAttribute("href").slice(1);
      const targetEl = hrefId ? document.getElementById(hrefId) : null;
      if (targetEl instanceof HTMLDetailsElement && !targetEl.open) {
        targetEl.open = true;
      }
      if (!outlinePinned && (readerToc || window.innerWidth <= 640)) {
        setOutlineExpanded(false);
      }
      return;
    }

    if (
      outlineEl &&
      outlineEl.getAttribute("data-outline-state") === "expanded" &&
      !outlinePinned &&
      !target.closest("#floating-outline")
    ) {
      setOutlineExpanded(false);
    }
  });

  if (outlineEl) {
    outlineEl.querySelectorAll(".outline-group-link").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.stopPropagation();
        const grp = a.closest("details.outline-group");
        if (grp && !grp.open) {
          grp.open = true;
          syncCollapseAllLabel();
        }
        const hrefId = (a.getAttribute("href") || "").slice(1);
        const targetEl = hrefId ? document.getElementById(hrefId) : null;
        if (targetEl instanceof HTMLDetailsElement && !targetEl.open) {
          targetEl.open = true;
        }
        if (!outlinePinned && window.innerWidth <= 640) {
          setOutlineExpanded(false);
        }
      });
    });
    outlineEl.addEventListener("toggle", (e) => {
      if (e.target instanceof HTMLDetailsElement && e.target.classList.contains("outline-group")) {
        syncCollapseAllLabel();
      }
    }, true);
  }

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") {
      if (e.key === "Escape") {
        closeWidthDropdown(true);
        if (outlineFilter && e.target === outlineFilter) {
          if (outlineFilter.value) {
            outlineFilter.value = "";
            filterOutline("");
          } else {
            outlineFilter.blur();
            setOutlinePinned(false);
          }
        }
      }
      return;
    }
    if ((e.key === "e" || e.key === "E") && document.querySelector("[data-toggle-en]")) {
      toggleEn();
    } else if ((e.key === "o" || e.key === "O") && outlineEl) {
      setOutlinePinned(outlineEl.dataset.outlineState !== "expanded");
    } else if (e.key === "Escape") {
      closeWidthDropdown(true);
      if (outlineEl && outlineEl.getAttribute("data-outline-state") === "expanded") {
        setOutlinePinned(false);
      }
    }
  });

  /* ---- Scheme B: Margin Sidenotes (Wide) + Popover Footnotes (Narrow/Pinned Outline) ---- */
  const sidenoteLayer = document.querySelector("[data-sidenote-layer]");
  const fnRefs = Array.from(document.querySelectorAll(".fn-ref[data-fn]"));
  const fnPops = new Map();
  const fnSidenotes = new Map();
  const supportsCssAnchor = Boolean(
    window.CSS && typeof CSS.supports === "function" && CSS.supports("position-area: block-end")
  );
  let fnCloseTimer = null;
  let fnPinnedId = null;

  function setFnHighlight(fnId, active) {
    const btn = document.getElementById("ref-fn-" + fnId);
    const card = fnSidenotes.get(fnId);
    if (btn) btn.classList.toggle("is-active", active);
    if (card) card.classList.toggle("is-highlighted", active);
  }

  function closeAllFnPopovers(exceptId) {
    fnPops.forEach((pop, id) => {
      if (id !== exceptId && typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
        pop.hidePopover();
      }
    });
  }

  function positionFnPopoverFallback(btn, pop) {
    if (supportsCssAnchor) return;
    const rect = btn.getBoundingClientRect();
    const pad = 12;
    pop.style.position = "fixed";
    pop.style.margin = "0";
    pop.style.inset = "auto";
    const popW = pop.offsetWidth;
    const popH = pop.offsetHeight || 160;
    const left = Math.min(Math.max(pad, rect.left - 12), window.innerWidth - popW - pad);
    let top = rect.bottom + 8;
    if (top + popH > window.innerHeight - pad && rect.top - popH - 8 > pad) {
      top = rect.top - popH - 8;
    }
    pop.style.left = left + "px";
    pop.style.top = Math.max(pad, Math.min(top, window.innerHeight - popH - pad)) + "px";
  }

  function layoutSidenotes() {
    if (!sidenoteLayer || !fnRefs.length) {
      root.removeAttribute("data-sidenotes");
      return;
    }
    const container = document.querySelector("main.container");
    const bodyEl = sidenoteLayer.parentElement;
    if (!container || !bodyEl) {
      root.removeAttribute("data-sidenotes");
      return;
    }
    const remPx = parseFloat(getComputedStyle(root).fontSize) || 16;
    const contentW = container.getBoundingClientRect().width;
    const sidenotePx = 15.5 * remPx;
    const gapPx = 2 * remPx;
    const rightReserve = 60;
    const leftReserve = 24;
    const canShow =
      !outlinePinned &&
      window.innerWidth >= contentW + gapPx + sidenotePx + rightReserve + leftReserve;

    if (canShow) {
      root.setAttribute("data-sidenotes", "active");
      closeAllFnPopovers(null);
      fnPinnedId = null;
      const bodyRect = bodyEl.getBoundingClientRect();
      let minNextTop = 0;
      fnRefs.forEach((btn) => {
        const id = btn.getAttribute("data-fn");
        const card = id ? fnSidenotes.get(id) : null;
        if (!card) return;
        const btnRect = btn.getBoundingClientRect();
        const desiredTop = Math.max(0, btnRect.top - bodyRect.top - 4);
        const top = Math.max(desiredTop, minNextTop);
        card.style.top = top + "px";
        minNextTop = top + card.offsetHeight + 14;
      });
    } else {
      root.removeAttribute("data-sidenotes");
    }
  }

  if (fnRefs.length) {
    document.querySelectorAll("[data-sidenote-for]").forEach((card) => {
      const id = card.getAttribute("data-sidenote-for");
      if (!id) return;
      fnSidenotes.set(id, card);
      card.addEventListener("mouseenter", () => setFnHighlight(id, true));
      card.addEventListener("mouseleave", () => setFnHighlight(id, false));
    });

    fnRefs.forEach((btn) => {
      const id = btn.getAttribute("data-fn");
      if (!id) return;
      const pop = document.getElementById("pop-fn-" + id);
      if (pop) {
        fnPops.set(id, pop);
        if (supportsCssAnchor) {
          const anchorName = "--fn-anchor-" + id;
          btn.style.anchorName = anchorName;
          pop.style.positionAnchor = anchorName;
          pop.classList.add("use-css-anchor");
        }
        pop.addEventListener("mouseenter", () => {
          if (fnCloseTimer !== null) { clearTimeout(fnCloseTimer); fnCloseTimer = null; }
        });
        pop.addEventListener("mouseleave", () => {
          if (fnPinnedId === id) return;
          fnCloseTimer = setTimeout(() => {
            if (fnPinnedId !== id && typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
              pop.hidePopover();
            }
          }, 180);
        });
        pop.querySelectorAll("[data-fn-close]").forEach((closeBtn) => {
          closeBtn.addEventListener("click", () => {
            fnPinnedId = null;
            if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
              pop.hidePopover();
            }
          });
        });
        pop.querySelectorAll("[data-jump-endnote]").forEach((a) => {
          a.addEventListener("click", () => {
            fnPinnedId = null;
            if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
              pop.hidePopover();
            }
          });
        });
      }

      btn.addEventListener("mouseenter", () => {
        setFnHighlight(id, true);
        if (!supportsHover || root.getAttribute("data-sidenotes") === "active" || !pop) return;
        if (fnCloseTimer !== null) { clearTimeout(fnCloseTimer); fnCloseTimer = null; }
        closeAllFnPopovers(id);
        if (typeof pop.showPopover === "function" && !pop.matches(":popover-open")) {
          pop.showPopover();
          positionFnPopoverFallback(btn, pop);
        }
      });

      btn.addEventListener("mouseleave", () => {
        setFnHighlight(id, false);
        if (!pop || fnPinnedId === id) return;
        fnCloseTimer = setTimeout(() => {
          if (fnPinnedId !== id && typeof pop.hidePopover === "function" && pop.matches(":popover-open")) {
            pop.hidePopover();
          }
        }, 180);
      });

      btn.addEventListener("focus", () => setFnHighlight(id, true));
      btn.addEventListener("blur", () => setFnHighlight(id, false));

      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        if (root.getAttribute("data-sidenotes") === "active") {
          const card = fnSidenotes.get(id);
          if (card) {
            setFnHighlight(id, true);
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
            setTimeout(() => setFnHighlight(id, false), 1400);
          }
          return;
        }
        if (!pop || typeof pop.showPopover !== "function") {
          const endnote = document.getElementById("note-" + id);
          if (endnote) endnote.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        if (pop.matches(":popover-open") && fnPinnedId === id) {
          fnPinnedId = null;
          pop.hidePopover();
        } else {
          fnPinnedId = id;
          closeAllFnPopovers(id);
          if (!pop.matches(":popover-open")) pop.showPopover();
          positionFnPopoverFallback(btn, pop);
        }
      });
    });

    // Keep aria-expanded synced via capturing toggle listener on document
    document.addEventListener("toggle", (ev) => {
      const pop = ev.target;
      if (!(pop instanceof HTMLElement)) return;
      const id = pop.getAttribute("data-fn-pop");
      if (!id) return;
      const btn = document.getElementById("ref-fn-" + id);
      const isOpen = ev.newState === "open";
      if (btn) btn.setAttribute("aria-expanded", String(isOpen));
      if (!isOpen && fnPinnedId === id) fnPinnedId = null;
    }, true);

    // Opening an inline note or loading a figure moves later references
    // without resizing the window. The absolutely positioned notes don't
    // affect the article body's height.
    if (sidenoteLayer && window.ResizeObserver) {
      new ResizeObserver(layoutSidenotes).observe(sidenoteLayer.parentElement);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        layoutSidenotes();
        syncOutlineDock();
      });
    }
    requestAnimationFrame(() => {
      layoutSidenotes();
      syncOutlineDock();
    });
  }

  window.addEventListener("resize", () => {
    closeWidthDropdown(false);
    layoutSidenotes();
    syncOutlineDock();
    refreshSummaryToggles();
  });
})();
