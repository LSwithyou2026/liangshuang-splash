/* ==========================================================================
   liangshuang.me v3.2 — Optical Liquid Glass + 2D Physics Stickers + Scroll Engine
   - Procedural SVG Convex-Bevel Refraction Lens (bilalgursen/liquid-glass inspired)
   - Spring-Physics Gliding Liquid Droplet Pill in Navbar
   - Real 2D Gravity + Collision + Throw-and-Bounce Sticker Physics Engine
   - Punk Calm Typewriter, Scroll-Parting Word Cloud & Giant Name Assembly
   ========================================================================== */
(function () {
  const root = document.documentElement;

  const savedTheme = localStorage.getItem("ls-theme");
  root.setAttribute("data-theme", savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark");

  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get("lang");
  const savedLang = localStorage.getItem("ls-lang");
  root.setAttribute(
    "data-lang",
    urlLang === "en" || urlLang === "zh" ? urlLang : savedLang === "en" || savedLang === "zh" ? savedLang : "zh"
  );

  function updateToggleLabels() {
    const theme = root.getAttribute("data-theme");
    const lang = root.getAttribute("data-lang");
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
      btn.innerHTML =
        theme === "dark"
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    });
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      if (btn.hasAttribute("data-lang-full")) {
        const sp = btn.querySelector("span");
        if (sp) sp.textContent = lang === "en" ? "English" : "简体中文";
      } else {
        btn.textContent = lang === "en" ? "中" : "EN";
      }
    });
  }

  /* ---- Procedural Optical Convex-Bevel Displacement Map for SVG Liquid Glass ---- */
  function initOpticalLiquidGlass() {
    const feImg = document.getElementById("lg-displacement-img");
    if (!feImg) return;
    // Only enable SVG backdrop displacement in Chromium-based browsers (Safari/FF use smooth high-sat blur fallback)
    const isChromium = /Chrome|Chromium|Edg/.test(navigator.userAgent) && !/Firefox/.test(navigator.userAgent);
    if (!isChromium) return;

    try {
      const w = 256, h = 64, r = 32;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      const img = ctx.createImageData(w, h);
      const data = img.data;
      const bevel = 14;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // Signed distance inside rounded pill
          const cx = Math.max(r, Math.min(w - r, x));
          const cy = r;
          const dx = x - cx;
          const dy = y - cy;
          const distFromCenter = Math.hypot(dx, dy);
          const edgeDist = Math.max(0, r - distFromCenter);

          let nx = 0, ny = 0;
          if (edgeDist < bevel && distFromCenter > 0.001) {
            // Convex glass rim refraction curve (strongest near glass edge, 0 in center)
            const t = 1 - edgeDist / bevel;
            const strength = Math.pow(t, 1.85);
            nx = (dx / distFromCenter) * strength;
            ny = (dy / distFromCenter) * strength;
          }
          const idx = (y * w + x) * 4;
          data[idx] = Math.round(128 + nx * 120);
          data[idx + 1] = Math.round(128 + ny * 120);
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      feImg.setAttribute("href", canvas.toDataURL("image/png"));
      root.classList.add("has-svg-lens");
    } catch {
      // Fallback cleanly to CSS backdrop-filter
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    updateToggleLabels();
    initOpticalLiquidGlass();

    /* ---- Theme & Language Toggles ---- */
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem("ls-theme", next);
        updateToggleLabels();
      });
    });

    let resetTypewriter = () => {};

    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = root.getAttribute("data-lang") === "en" ? "zh" : "en";
        root.setAttribute("data-lang", next);
        localStorage.setItem("ls-lang", next);
        updateToggleLabels();
        resetTypewriter();
        setTimeout(() => positionDroplet(true), 20);
      });
    });

    /* ---- Navbar Liquid Glass Cursor Caustic + Spring Droplet Pill ---- */
    const navPill = document.querySelector(".nav-pill");
    const navLinksWrap = document.querySelector(".nav-links");
    const droplet = document.getElementById("nav-droplet");
    const navLinks = navLinksWrap ? Array.from(navLinksWrap.querySelectorAll(".nav-link")) : [];

    let dropState = { x: 0, w: 56, vx: 0, vw: 0, targetX: 0, targetW: 56, init: false, running: false };

    function getActiveLink() {
      return navLinks.find((l) => l.classList.contains("is-active")) || navLinks[0];
    }

    function setDropletTarget(el, immediate) {
      if (!el || !droplet || !navLinksWrap) return;
      const wrapRect = navLinksWrap.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      if (rect.width === 0) return;
      dropState.targetX = rect.left - wrapRect.left;
      dropState.targetW = rect.width;
      if (!dropState.init || immediate) {
        dropState.x = dropState.targetX;
        dropState.w = dropState.targetW;
        dropState.vx = 0;
        dropState.vw = 0;
        dropState.init = true;
        droplet.style.opacity = "1";
        droplet.style.width = `${dropState.w}px`;
        droplet.style.transform = `translate3d(${dropState.x}px, -50%, 0)`;
        return;
      }
      if (!dropState.running) {
        dropState.running = true;
        requestAnimationFrame(stepDroplet);
      }
    }

    function stepDroplet() {
      // Spring physics with subtle liquid velocity stretch!
      const stiffness = 0.22;
      const damping = 0.68;
      dropState.vx = (dropState.vx + (dropState.targetX - dropState.x) * stiffness) * damping;
      dropState.vw = (dropState.vw + (dropState.targetW - dropState.w) * stiffness) * damping;
      dropState.x += dropState.vx;
      dropState.w += dropState.vw;

      const speed = Math.abs(dropState.vx);
      const stretchX = 1 + Math.min(0.14, speed * 0.008);
      const squashY = 1 - Math.min(0.10, speed * 0.005);

      droplet.style.opacity = "1";
      droplet.style.width = `${Math.max(24, dropState.w)}px`;
      droplet.style.transform = `translate3d(${dropState.x}px, -50%, 0) scale(${stretchX}, ${squashY})`;

      if (Math.abs(dropState.targetX - dropState.x) > 0.2 || Math.abs(dropState.vx) > 0.1 || Math.abs(dropState.targetW - dropState.w) > 0.2) {
        requestAnimationFrame(stepDroplet);
      } else {
        dropState.x = dropState.targetX;
        dropState.w = dropState.targetW;
        droplet.style.width = `${dropState.w}px`;
        droplet.style.transform = `translate3d(${dropState.x}px, -50%, 0) scale(1, 1)`;
        dropState.running = false;
      }
    }

    function positionDroplet(immediate) {
      const act = getActiveLink();
      if (act) setDropletTarget(act, immediate);
    }

    if (navPill) {
      navPill.addEventListener("pointermove", (e) => {
        const r = navPill.getBoundingClientRect();
        navPill.style.setProperty("--lg-x", `${e.clientX - r.left}px`);
        navPill.style.setProperty("--lg-y", `${e.clientY - r.top}px`);
      });
    }

    if (navLinksWrap && droplet) {
      navLinks.forEach((l) => l.addEventListener("pointerenter", () => setDropletTarget(l, false)));
      navLinksWrap.addEventListener("pointerleave", () => positionDroplet(false));
      positionDroplet(true);
      window.addEventListener("resize", () => positionDroplet(true));
    }

    /* ---- Mobile Drawer ---- */
    const drawer = document.getElementById("mobile-drawer");
    const mobileToggle = document.getElementById("mobile-toggle");
    if (drawer && mobileToggle) {
      const closeDrawer = () => {
        drawer.classList.remove("is-open");
        mobileToggle.setAttribute("aria-expanded", "false");
      };
      mobileToggle.addEventListener("click", () => {
        const isOpen = drawer.classList.toggle("is-open");
        mobileToggle.setAttribute("aria-expanded", String(isOpen));
      });
      drawer.addEventListener("click", (e) => { if (e.target === drawer) closeDrawer(); });
      drawer.querySelectorAll("a, button").forEach((el) => el.addEventListener("click", closeDrawer));
    }

    /* ---- Contact Modal & Toast ---- */
    const modal = document.getElementById("contact-modal");
    const modalContextZh = document.getElementById("modal-context-zh");
    const modalContextEn = document.getElementById("modal-context-en");

    function openModal(noteZh, noteEn) {
      if (!modal) return;
      if (modalContextZh) modalContextZh.textContent = noteZh || "欢迎直接发邮件或在 X 私信聊（Web3 实习 / 项目交流），看到会尽快回复。";
      if (modalContextEn) modalContextEn.textContent = noteEn || "Reach out via email or X DM (Web3 internships / projects).";
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
    function closeModal() {
      if (!modal) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll("[data-open-contact]").forEach((el) => {
      el.addEventListener("click", () => openModal(el.getAttribute("data-note-zh"), el.getAttribute("data-note-en")));
    });
    if (modal) {
      modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
      modal.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", closeModal));
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal();
        closeEggModal();
        closeMacWindow();
        if (typeof closeCaseDrawer === "function") closeCaseDrawer();
        if (drawer) drawer.classList.remove("is-open");
      }
    });

    /* ---- Double-Click Liquid Glass Easter Egg Showcase ---- */
    const eggModal = document.getElementById("egg-modal");
    const eggVisual = document.getElementById("egg-visual");
    const eggTag = document.getElementById("egg-tag");
    const eggTitle = document.getElementById("egg-title");
    const eggStory = document.getElementById("egg-story");
    const eggActions = document.getElementById("egg-actions");
    const eggResult = document.getElementById("egg-result");
    const eggFx = document.getElementById("egg-fx");
    const eggFlash = document.getElementById("egg-flash");
    const eggCounters = { pet: 0, reps: 0 };

    function closeEggModal() {
      if (!eggModal) return;
      eggModal.classList.remove("is-open");
      eggModal.setAttribute("aria-hidden", "true");
    }

    function spawnEggParticles(symbols) {
      if (!eggFx) return;
      symbols.forEach((sym, i) => {
        const span = document.createElement("span");
        span.className = "egg-particle";
        span.textContent = sym;
        span.style.left = `${34 + Math.random() * 32}%`;
        span.style.top = `${36 + Math.random() * 14}%`;
        span.style.setProperty("--dx", `${(Math.random() - 0.5) * 110}px`);
        span.style.animationDelay = `${i * 75}ms`;
        eggFx.appendChild(span);
        setTimeout(() => span.remove(), 1300);
      });
    }

    function ringBikeBell() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        [0, 0.14].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(1760, ctx.currentTime + offset);
          osc.frequency.exponentialRampToValueAtTime(1560, ctx.currentTime + offset + 0.35);
          gain.gain.setValueAtTime(0.14, ctx.currentTime + offset);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.42);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + offset);
          osc.stop(ctx.currentTime + offset + 0.44);
        });
      } catch {}
    }

    function triggerBounce() {
      if (!eggVisual) return;
      eggVisual.classList.remove("is-bouncing");
      void eggVisual.offsetWidth;
      eggVisual.classList.add("is-bouncing");
    }

    function openEggModal(stickerEl) {
      if (!eggModal || !stickerEl) return;
      const isEn = root.getAttribute("data-lang") === "en";
      const fx = stickerEl.getAttribute("data-fx") || "spark";
      const href = stickerEl.getAttribute("data-href");
      const ext = stickerEl.getAttribute("data-external") === "1";

      eggVisual.className = "egg-visual";
      eggVisual.innerHTML = stickerEl.innerHTML;
      eggTag.textContent = stickerEl.getAttribute("data-tag") || "";
      eggTitle.textContent = isEn ? stickerEl.getAttribute("data-title-en") : stickerEl.getAttribute("data-title-zh");
      eggStory.textContent = isEn ? stickerEl.getAttribute("data-story-en") : stickerEl.getAttribute("data-story-zh");
      eggResult.textContent = "";
      eggActions.innerHTML = "";

      const actionText = isEn ? stickerEl.getAttribute("data-action-en") : stickerEl.getAttribute("data-action-zh");

      if (fx === "link" && href) {
        const a = document.createElement("a");
        a.className = "btn btn--primary";
        a.href = href;
        if (ext) { a.target = "_blank"; a.rel = "noopener"; }
        a.textContent = actionText;
        eggActions.appendChild(a);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn--primary";
        btn.textContent = actionText;
        btn.addEventListener("click", () => {
          if (fx === "pet") {
            eggCounters.pet++;
            triggerBounce();
            spawnEggParticles(["🐾", "🤍", "✨", "🐶"]);
            eggResult.textContent = isEn ? `Happy tail wags × ${eggCounters.pet}` : `小狗开心摇尾巴 × ${eggCounters.pet}`;
          } else if (fx === "bell") {
            ringBikeBell();
            triggerBounce();
            spawnEggParticles(["🔔", "🏔️", "✨"]);
            eggResult.textContent = isEn ? "Ding-ding! G318 → Lhasa, 5,013m pass cleared." : "叮铃铃！翻越 5,013m 米拉山口，抵达拉萨。";
          } else if (fx === "flip") {
            eggVisual.classList.remove("is-flipping");
            void eggVisual.offsetWidth;
            eggVisual.classList.add("is-flipping");
            const heads = Math.random() > 0.42;
            setTimeout(() => {
              eggResult.textContent =
                stickerEl.getAttribute("data-id") === "globe"
                  ? isEn
                    ? heads ? "Next pin: San Francisco / New York (2027 SWT)" : "Next pin: Cairo → Zurich → Global"
                    : heads ? "下一枚坐标：2027 赴美 SWT 🇺🇸" : "下一枚坐标：带着电脑去世界任意角落 🌍"
                  : isEn
                    ? heads ? "Heads — Ship it now, refine in public." : "Tails — Sleep on it, then ship tomorrow."
                    : heads ? "正面 — 别想太多，先干出来再说。" : "反面 — 睡一觉，明天起来直接交付。";
            }, 340);
          } else if (fx === "flash") {
            if (eggFlash) {
              eggFlash.classList.remove("is-go");
              void eggFlash.offsetWidth;
              eggFlash.classList.add("is-go");
            }
            triggerBounce();
            eggResult.textContent = isEn ? "Captured! Frame #001 saved to memory." : "咔嚓！今日份真实切片已归档。";
          } else if (fx === "reps") {
            eggCounters.reps++;
            triggerBounce();
            spawnEggParticles(["💪", "⚡", "✨"]);
            eggResult.textContent = isEn ? `Set ${eggCounters.reps} done — strength over anxiety!` : `完成第 ${eggCounters.reps} 组 — 反容貌焦虑，稳稳变强！`;
          } else {
            triggerBounce();
            const raw = stickerEl.getAttribute("data-particles") || "✨,✦";
            spawnEggParticles(raw.split(","));
            eggResult.textContent = isEn ? "Easter egg unlocked ✦" : "彩蛋已点亮 ✦";
          }
        });
        eggActions.appendChild(btn);
      }

      eggModal.classList.add("is-open");
      eggModal.setAttribute("aria-hidden", "false");
    }

    if (eggModal) {
      eggModal.addEventListener("click", (e) => { if (e.target === eggModal) closeEggModal(); });
      eggModal.querySelectorAll("[data-close-egg]").forEach((b) => b.addEventListener("click", closeEggModal));
    }

    const toast = document.getElementById("toast");
    let toastTimer;
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add("is-show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-show"), 2600);
    }

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy");
        const lang = root.getAttribute("data-lang");
        const msg = lang === "en" ? btn.getAttribute("data-toast-en") || `Copied ${text}` : btn.getAttribute("data-toast-zh") || `已复制 ${text}`;
        try { await navigator.clipboard.writeText(text); } catch {
          const ta = document.createElement("textarea");
          ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
        }
        showToast(msg);
      });
    });

    /* ---- 1. Calm Anchor Typewriter ---- */
    const twEl = document.getElementById("hero-typewriter");
    if (twEl) {
      const phrasesZh = [
        "是探索 AI × Web3 无限可能的见证。",
        "用 ShuangOS 与真实作品完成社会化成长。",
        "正在寻找 AI / Web3 实习与同频的共建者。"
      ];
      const phrasesEn = [
        "exploring what’s possible at AI × Web3.",
        "shipping ShuangOS, clubs & real products.",
        "currently open to AI / Web3 internships."
      ];
      let pIdx = 0;
      let cIdx = 0;
      let deleting = true;
      let twTimer = null;

      function currentPhrases() {
        return root.getAttribute("data-lang") === "en" ? phrasesEn : phrasesZh;
      }

      function tickType() {
        const list = currentPhrases();
        const current = list[pIdx % list.length];
        if (!deleting) {
          cIdx++;
          twEl.textContent = current.slice(0, cIdx);
          if (cIdx >= current.length) {
            deleting = true;
            twTimer = setTimeout(tickType, 3200);
            return;
          }
          twTimer = setTimeout(tickType, 48);
        } else {
          cIdx--;
          if (cIdx <= 0) {
            deleting = false;
            pIdx++;
            const nextList = currentPhrases();
            cIdx = 1;
            twEl.textContent = nextList[pIdx % nextList.length].slice(0, 1);
            twTimer = setTimeout(tickType, 220);
            return;
          }
          twEl.textContent = current.slice(0, cIdx);
          twTimer = setTimeout(tickType, 24);
        }
      }

      resetTypewriter = () => {
        if (twTimer) clearTimeout(twTimer);
        const list = currentPhrases();
        pIdx = 0;
        cIdx = list[0].length;
        deleting = true;
        twEl.textContent = list[0];
        twTimer = setTimeout(tickType, 2800);
      };

      resetTypewriter();
    }

    /* ---- 2. Gentle Text Emergence ---- */
    const emergeEls = document.querySelectorAll(".emerge");
    if ("IntersectionObserver" in window && emergeEls.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
          });
        },
        { threshold: 0.05, rootMargin: "40px 0px 100px 0px" }
      );
      emergeEls.forEach((el) => io.observe(el));
    } else {
      emergeEls.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---- 3. Rico-Exact 2D Gravity & Collision Sticker Physics Engine ---- */
    const arena = document.getElementById("sticker-arena");
    if (arena) {
      const els = Array.from(arena.querySelectorAll(".phys-sticker"));
      const bodies = [];
      let arenaW = arena.clientWidth;
      let arenaH = arena.clientHeight;
      let grabbed = null;
      let lastPtr = { x: 0, y: 0, t: 0 };
      let hasDropped = false;

      function measureScale() {
        return arena.clientWidth < 600 ? 0.68 : 1;
      }

      let simRunning = false;
      let simTicks = 0;

      function wakePhysics() {
        simTicks = 0;
        if (!simRunning) {
          simRunning = true;
          requestAnimationFrame(stepPhysics);
        }
      }

      function spawnBodies(dropFromTop) {
        arenaW = arena.clientWidth;
        arenaH = arena.clientHeight;
        const sc = measureScale();
        bodies.length = 0;

        els.forEach((el, idx) => {
          const baseW = Number(el.dataset.w || 150) * sc;
          const baseH = Number(el.dataset.h || 90) * sc;
          el.style.width = `${baseW}px`;
          el.style.height = `${baseH}px`;

          const cols = Math.min(5, Math.max(2, Math.floor(arenaW / 185)));
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const margin = 24;
          const usableW = Math.max(120, arenaW - margin * 2 - baseW);
          const targetX = margin + (cols > 1 ? (col / (cols - 1)) * usableW : usableW * 0.5) + (Math.random() - 0.5) * 24;
          const startY = dropFromTop
            ? -80 - row * 125 - Math.random() * 60
            : arenaH - baseH - 22 - row * 98 - Math.random() * 18;

          bodies.push({
            el,
            w: baseW,
            h: baseH,
            r: Math.hypot(baseW, baseH) * 0.34,
            x: Math.max(12, Math.min(arenaW - baseW - 12, targetX)),
            y: startY,
            vx: (Math.random() - 0.5) * 2.2,
            vy: dropFromTop ? 1.5 + Math.random() * 1.8 : 0,
            angle: (Math.random() - 0.5) * 34,
            vAngle: (Math.random() - 0.5) * 1.1,
            grabbed: false
          });
        });
      }

      function shakeBodies() {
        bodies.forEach((b) => {
          b.vy = -10 - Math.random() * 7;
          b.vx = (Math.random() - 0.5) * 12;
          b.vAngle = (Math.random() - 0.5) * 5;
        });
        wakePhysics();
      }

      // Pointer drag & fling + Double-click (or fast double-tap) Easter Egg!
      let lastTap = { idx: -1, time: 0 };
      els.forEach((el, i) => {
        let movedDist = 0;

        el.addEventListener("dblclick", (e) => {
          e.stopPropagation();
          openEggModal(el);
        });

        el.addEventListener("pointerdown", (e) => {
          const b = bodies[i];
          if (!b) return;
          movedDist = 0;
          grabbed = b;
          b.grabbed = true;
          b.vx = 0; b.vy = 0; b.vAngle = 0;
          el.classList.add("is-grabbed");
          el.setPointerCapture(e.pointerId);
          const rect = arena.getBoundingClientRect();
          lastPtr = { x: e.clientX - rect.left, y: e.clientY - rect.top, t: performance.now() };
          b.offsetX = lastPtr.x - b.x;
          b.offsetY = lastPtr.y - b.y;
          wakePhysics();
        });

        el.addEventListener("pointermove", (e) => {
          const b = bodies[i];
          if (!b || !b.grabbed) return;
          const rect = arena.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;
          movedDist += Math.hypot(px - lastPtr.x, py - lastPtr.y);
          const now = performance.now();
          const dt = Math.max(8, now - lastPtr.t);
          b.vx = Math.max(-22, Math.min(22, ((px - lastPtr.x) / dt) * 15));
          b.vy = Math.max(-22, Math.min(22, ((py - lastPtr.y) / dt) * 15));
          b.vAngle = Math.max(-5, Math.min(5, b.vx * 0.14));
          b.x = Math.max(4, Math.min(arenaW - b.w - 4, px - b.offsetX));
          b.y = Math.max(4, Math.min(arenaH - b.h - 4, py - b.offsetY));
          lastPtr = { x: px, y: py, t: now };
        });

        const release = () => {
          const b = bodies[i];
          if (!b || !b.grabbed) return;
          b.grabbed = false;
          grabbed = null;
          el.classList.remove("is-grabbed");
          if (movedDist < 6) {
            const now = performance.now();
            if (lastTap.idx === i && now - lastTap.time < 340) {
              lastTap = { idx: -1, time: 0 };
              openEggModal(el);
            } else {
              lastTap = { idx: i, time: now };
            }
          }
          wakePhysics();
        };
        el.addEventListener("pointerup", release);
        el.addEventListener("pointercancel", release);
      });

      function stepPhysics() {
        const gravity = 0.56;
        const bounce = 0.34;
        const friction = 0.96;
        const floorFric = 0.72;
        const pad = 12;
        simTicks++;

        // Progressive extra damping after initial tumble so stickers come to a 100% calm stop
        const settleDamp = simTicks > 85 ? 0.84 : 1;
        let totalEnergy = 0;

        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          if (b.grabbed) { totalEnergy += 100; continue; }
          b.vy += gravity;
          b.vx *= friction * settleDamp;
          b.vAngle *= 0.86 * settleDamp;
          b.x += b.vx;
          b.y += b.vy;
          b.angle += b.vAngle;

          // True rotated bounding extents so die-cut corners never clip the floor/walls
          const rad = (b.angle * Math.PI) / 180;
          const cos = Math.abs(Math.cos(rad));
          const sin = Math.abs(Math.sin(rad));
          const halfW = (b.w * cos + b.h * sin) * 0.5;
          const halfH = (b.w * sin + b.h * cos) * 0.5;
          const cx = b.x + b.w * 0.5;
          const cy = b.y + b.h * 0.5;

          if (cy + halfH > arenaH - pad) {
            b.y = arenaH - pad - halfH - b.h * 0.5;
            b.vy = Math.abs(b.vy) > 1.8 ? -b.vy * bounce : 0;
            b.vx *= floorFric;
            b.vAngle *= 0.65;
          }
          if (cy - halfH < pad && b.vy < 0) {
            b.y = pad + halfH - b.h * 0.5;
            b.vy = -b.vy * bounce;
          }
          if (cx - halfW < pad) {
            b.x = pad + halfW - b.w * 0.5;
            b.vx = Math.abs(b.vx) * bounce;
          } else if (cx + halfW > arenaW - pad) {
            b.x = arenaW - pad - halfW - b.w * 0.5;
            b.vx = -Math.abs(b.vx) * bounce;
          }
        }

        // Pairwise separation with damped impulses
        for (let iter = 0; iter < 2; iter++) {
          for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
              const a = bodies[i], b = bodies[j];
              const acx = a.x + a.w * 0.5, acy = a.y + a.h * 0.5;
              const bcx = b.x + b.w * 0.5, bcy = b.y + b.h * 0.5;
              const dx = bcx - acx;
              const dy = bcy - acy;
              const dist = Math.hypot(dx, dy) || 0.01;
              const minDist = (a.r + b.r) * 0.86;
              if (dist < minDist) {
                const overlap = (minDist - dist) * 0.45;
                const nx = dx / dist;
                const ny = dy / dist;
                if (!a.grabbed) { a.x -= nx * overlap; a.y -= ny * overlap; }
                if (!b.grabbed) { b.x += nx * overlap; b.y += ny * overlap; }

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const vn = rvx * nx + rvy * ny;
                if (vn < -0.25) {
                  const imp = -0.45 * vn * settleDamp;
                  if (!a.grabbed) { a.vx -= imp * nx; a.vy -= imp * ny; a.vAngle -= nx * 0.2; }
                  if (!b.grabbed) { b.vx += imp * nx; b.vy += imp * ny; b.vAngle += nx * 0.2; }
                }
              }
            }
          }
        }

        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          if (!b.grabbed) {
            if (Math.abs(b.vx) < 0.08) b.vx = 0;
            if (Math.abs(b.vy) < 0.15 && simTicks > 60) b.vy = 0;
            if (Math.abs(b.vAngle) < 0.06) b.vAngle = 0;
            totalEnergy += Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vAngle);
          }
          b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.angle.toFixed(1)}deg)`;
        }

        // Sleep completely when calm (zero endless rolling or micro-jitter!)
        if (!grabbed && (totalEnergy < 0.45 || simTicks > 155)) {
          simRunning = false;
          return;
        }
        requestAnimationFrame(stepPhysics);
      }

      spawnBodies(true);
      if ("IntersectionObserver" in window) {
        const arenaIo = new IntersectionObserver(
          (entries) => {
            if (entries[0].isIntersecting && !hasDropped) {
              hasDropped = true;
              spawnBodies(true);
              wakePhysics();
              arenaIo.disconnect();
            }
          },
          { threshold: 0.15 }
        );
        arenaIo.observe(arena);
      } else {
        hasDropped = true;
        wakePhysics();
      }

      const shakeBtn = document.getElementById("arena-shake");
      const dropBtn = document.getElementById("arena-drop");
      if (shakeBtn) shakeBtn.addEventListener("click", shakeBodies);
      if (dropBtn) dropBtn.addEventListener("click", () => { spawnBodies(true); wakePhysics(); });

      window.addEventListener("resize", () => {
        if (Math.abs(arena.clientWidth - arenaW) > 40) { spawnBodies(false); wakePhysics(); }
      });
    }

    /* ---- 4. Showcase Spotlight & Demo Play/Pause ---- */
    document.querySelectorAll(".showcase-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll("[data-demo-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const stage = btn.closest(".demo-stage");
        if (!stage) return;
        const paused = stage.classList.toggle("is-paused");
        btn.textContent = paused ? "▶ Play Demo" : "❚❚ Live Demo";
      });
    });

    /* ---- 5. /build/ Apple Cover Flow Carousel & Draggable Project Window ---- */

    // Scheme B: Apple Cover Flow Carousel
    const cfCards = Array.from(document.querySelectorAll("[data-cf-card]"));
    const cfDots = Array.from(document.querySelectorAll("[data-cf-dot]"));
    const cfPrev = document.getElementById("cf-prev");
    const cfNext = document.getElementById("cf-next");
    if (cfCards.length) {
      let cfIdx = 1;
      function layoutCoverFlow() {
        const total = cfCards.length;
        cfCards.forEach((card, i) => {
          const d = i - cfIdx;
          const abs = Math.abs(d);
          card.classList.toggle("is-center", d === 0);
          if (abs > 2) {
            card.style.opacity = "0";
            card.style.pointerEvents = "none";
            card.style.transform = `translate3d(${d * 260}px, 0, -260px) scale(0.7)`;
          } else {
            const tx = d * 290;
            const rot = d * -16;
            const scale = d === 0 ? 1 : abs === 1 ? 0.84 : 0.7;
            const opacity = d === 0 ? 1 : abs === 1 ? 0.56 : 0.22;
            card.style.opacity = String(opacity);
            card.style.pointerEvents = "auto";
            card.style.zIndex = String(10 - abs);
            card.style.filter = d === 0 ? "none" : "blur(1px)";
            card.style.transform = `translate3d(${tx}px, 0, ${-abs * 90}px) rotateY(${rot}deg) scale(${scale})`;
          }
        });
        cfDots.forEach((dot, i) => dot.classList.toggle("is-active", i === cfIdx));
      }
      cfCards.forEach((card, i) => {
        card.addEventListener("click", () => {
          if (i !== cfIdx) { cfIdx = i; layoutCoverFlow(); }
          else { openMacWindow(card); }
        });
      });
      cfDots.forEach((dot, i) => dot.addEventListener("click", () => { cfIdx = i; layoutCoverFlow(); }));
      if (cfPrev) cfPrev.addEventListener("click", () => { cfIdx = (cfIdx - 1 + cfCards.length) % cfCards.length; layoutCoverFlow(); });
      if (cfNext) cfNext.addEventListener("click", () => { cfIdx = (cfIdx + 1) % cfCards.length; layoutCoverFlow(); });
      layoutCoverFlow();
    }

    // Shared Draggable macOS Liquid Glass Project Window (for Schemes A, B & C!)
    const macWin = document.getElementById("mac-window");
    const macWinBar = document.getElementById("mac-win-bar");
    const macWinTitle = document.getElementById("mac-win-title");
    const macWinArt = document.getElementById("mac-win-art");
    const macWinTag = document.getElementById("mac-win-tag");
    const macWinDesc = document.getElementById("mac-win-desc");
    const macWinClose = document.getElementById("mac-win-close");

    function openMacWindow(el) {
      if (!macWin || !el) return;
      const isEn = root.getAttribute("data-lang") === "en";
      const titleText = isEn ? el.getAttribute("data-p-en") : el.getAttribute("data-p-zh");
      const tagText = el.getAttribute("data-p-tag") || "";
      macWinTitle.textContent = titleText;
      macWinTag.textContent = tagText;
      macWinDesc.textContent = isEn ? el.getAttribute("data-p-desc-en") : el.getAttribute("data-p-desc-zh");
      macWinArt.className = `cf-art ${el.getAttribute("data-p-art") || "art-shuangos"}`;
      macWinArt.innerHTML = `<span class="cf-art-tag">${tagText}</span><div class="cf-art-title">${titleText}</div>`;
      macWin.style.left = "50%";
      macWin.style.top = "50%";
      macWin.style.transform = "";
      macWin.classList.add("is-open");
    }

    function closeMacWindow() {
      if (macWin) macWin.classList.remove("is-open");
    }

    document.querySelectorAll("[data-open-proj]").forEach((card) => {
      card.addEventListener("click", () => openMacWindow(card));
    });
    if (macWinClose) macWinClose.addEventListener("click", closeMacWindow);

    // Drag macOS window by its title bar
    if (macWin && macWinBar) {
      let wDrag = false, sx = 0, sy = 0, ol = 0, ot = 0;
      macWinBar.addEventListener("pointerdown", (e) => {
        if (e.target === macWinClose) return;
        wDrag = true;
        macWinBar.setPointerCapture(e.pointerId);
        const r = macWin.getBoundingClientRect();
        macWin.style.left = `${r.left}px`;
        macWin.style.top = `${r.top}px`;
        macWin.style.transform = "none";
        sx = e.clientX; sy = e.clientY; ol = r.left; ot = r.top;
      });
      macWinBar.addEventListener("pointermove", (e) => {
        if (!wDrag) return;
        macWin.style.left = `${ol + (e.clientX - sx)}px`;
        macWin.style.top = `${ot + (e.clientY - sy)}px`;
      });
      const stopWDrag = () => { wDrag = false; };
      macWinBar.addEventListener("pointerup", stopWDrag);
      macWinBar.addEventListener("pointercancel", stopWDrag);
    }

    document.querySelectorAll("[data-filter-group]").forEach((bar) => {
      const group = bar.getAttribute("data-filter-group");
      const pills = Array.from(bar.querySelectorAll("[data-filter]"));
      const targets = Array.from(document.querySelectorAll(`[data-filter-target="${group}"]`));
      pills.forEach((p) => {
        p.addEventListener("click", () => {
          pills.forEach((x) => x.classList.remove("is-active"));
          p.classList.add("is-active");
          const val = p.getAttribute("data-filter");
          targets.forEach((t) => {
            const cat = t.getAttribute("data-cat") || "";
            t.classList.toggle("is-hidden", val !== "all" && !cat.includes(val));
          });
        });
      });
    });

    /* ---- 5c. /writing/ Live Search + Playable Quote Flipper ---- */
    const writingSearch = document.getElementById("writing-search");
    if (writingSearch) {
      const rows = Array.from(document.querySelectorAll("[data-writing-row]"));
      writingSearch.addEventListener("input", (e) => {
        const q = e.target.value.trim().toLowerCase();
        rows.forEach((r) => {
          const text = r.textContent.toLowerCase();
          r.style.display = !q || text.includes(q) ? "" : "none";
        });
      });
    }

    const quoteToy = document.getElementById("quote-toy");
    const quoteText = document.getElementById("quote-toy-text");
    if (quoteToy && quoteText) {
      const quotes = [
        "畏难情绪，畏的从来不是难，而是模糊和抽象。一旦开始做，遇到的一切都可以被逐步攻克。",
        "最不应该干的就是一上来成体系报班报课——你在这么做的时候，其实是在买一种安慰感。",
        "商业世界的规则永远是先找需求方，再找供货方。",
        "知道了信息，也并不等于拥有相应的认知。",
        "我有没有通过追求「看起来很繁荣」，来转移我真正该面对的主要矛盾？",
        "兴致勃勃地失败，比站在原地完美幻想酷得多。"
      ];
      let qIdx = 0;
      quoteToy.addEventListener("click", () => {
        qIdx = (qIdx + 1) % quotes.length;
        quoteText.classList.add("is-switching");
        setTimeout(() => {
          quoteText.textContent = `“${quotes[qIdx]}”`;
          quoteText.classList.remove("is-switching");
        }, 200);
      });
    }

    /* ---- 5.5 Hero Full-Width Photo Ribbon + Draggable Scrubber Progress Bar ---- */
    const heroRibbon = document.getElementById("hero-ribbon");
    const ribbonWrap = document.getElementById("ribbon-scrubber-wrap");
    const ribbonTrack = document.getElementById("ribbon-track");
    const ribbonThumb = document.getElementById("ribbon-thumb");
    const ribbonPrev = document.getElementById("ribbon-prev");
    const ribbonNext = document.getElementById("ribbon-next");

    if (heroRibbon && ribbonTrack && ribbonThumb) {
      function syncRibbonScrubber() {
        const viewW = heroRibbon.clientWidth;
        const totalW = heroRibbon.scrollWidth;
        const maxScroll = Math.max(0, totalW - viewW);

        if (ribbonWrap) ribbonWrap.classList.toggle("is-hidden", maxScroll <= 4);
        if (maxScroll <= 4) return;

        const ratio = Math.min(1, viewW / totalW);
        const railW = ribbonTrack.clientWidth || 1;
        const thumbW = Math.max(44, Math.round(railW * ratio));
        const progress = Math.max(0, Math.min(1, heroRibbon.scrollLeft / maxScroll));
        const maxThumbX = Math.max(0, railW - thumbW);

        ribbonThumb.style.width = `${thumbW}px`;
        ribbonThumb.style.transform = `translate3d(${(progress * maxThumbX).toFixed(1)}px, 0, 0)`;
        ribbonTrack.setAttribute("aria-valuenow", String(Math.round(progress * 100)));

        if (ribbonPrev) ribbonPrev.disabled = heroRibbon.scrollLeft <= 2;
        if (ribbonNext) ribbonNext.disabled = heroRibbon.scrollLeft >= maxScroll - 2;
      }

      heroRibbon.addEventListener("scroll", syncRibbonScrubber, { passive: true });
      window.addEventListener("resize", syncRibbonScrubber, { passive: true });
      window.addEventListener("load", syncRibbonScrubber);
      heroRibbon.querySelectorAll("img").forEach((img) => {
        if (!img.complete) img.addEventListener("load", syncRibbonScrubber, { once: true });
      });

      // Click / drag directly on the progress scrubber bar
      let scrubbing = false;
      function scrubFromClientX(clientX) {
        const rect = ribbonTrack.getBoundingClientRect();
        const thumbW = ribbonThumb.offsetWidth || 44;
        const usable = Math.max(1, rect.width - thumbW);
        const raw = (clientX - rect.left - thumbW * 0.5) / usable;
        const p = Math.max(0, Math.min(1, raw));
        const maxScroll = Math.max(0, heroRibbon.scrollWidth - heroRibbon.clientWidth);
        heroRibbon.scrollLeft = p * maxScroll;
      }

      ribbonTrack.addEventListener("pointerdown", (e) => {
        scrubbing = true;
        ribbonTrack.classList.add("is-scrubbing");
        ribbonTrack.setPointerCapture(e.pointerId);
        scrubFromClientX(e.clientX);
      });
      ribbonTrack.addEventListener("pointermove", (e) => {
        if (scrubbing) scrubFromClientX(e.clientX);
      });
      const stopScrub = () => {
        scrubbing = false;
        ribbonTrack.classList.remove("is-scrubbing");
      };
      ribbonTrack.addEventListener("pointerup", stopScrub);
      ribbonTrack.addEventListener("pointercancel", stopScrub);

      // Keyboard scrubbing on track focus
      ribbonTrack.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") heroRibbon.scrollBy({ left: 320, behavior: "smooth" });
        if (e.key === "ArrowLeft") heroRibbon.scrollBy({ left: -320, behavior: "smooth" });
      });

      // Mouse drag-to-scroll directly on the photo strip (desktop convenience)
      let draggingRibbon = false;
      let dragStartX = 0;
      let dragStartLeft = 0;
      heroRibbon.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        draggingRibbon = true;
        dragStartX = e.clientX;
        dragStartLeft = heroRibbon.scrollLeft;
        heroRibbon.classList.add("is-dragging");
        heroRibbon.setPointerCapture(e.pointerId);
      });
      heroRibbon.addEventListener("pointermove", (e) => {
        if (!draggingRibbon) return;
        heroRibbon.scrollLeft = dragStartLeft - (e.clientX - dragStartX);
      });
      const stopDragRibbon = () => {
        draggingRibbon = false;
        heroRibbon.classList.remove("is-dragging");
      };
      heroRibbon.addEventListener("pointerup", stopDragRibbon);
      heroRibbon.addEventListener("pointercancel", stopDragRibbon);

      // Arrow nudge buttons
      if (ribbonPrev) ribbonPrev.addEventListener("click", () => heroRibbon.scrollBy({ left: -460, behavior: "smooth" }));
      if (ribbonNext) ribbonNext.addEventListener("click", () => heroRibbon.scrollBy({ left: 460, behavior: "smooth" }));

      syncRibbonScrubber();
    }

    /* ---- 5.6 Smooth Scroll-to-Top Hint Buttons ---- */
    document.querySelectorAll("[data-scroll-top]").forEach((btn) => {
      btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    });

    /* ---- 5.5 Workshop Scheme 2: Category Filter + Left Pure Titles + Right Tilting Stage + Case Drawer ---- */
    let closeCaseDrawer = null;
    const workshopRoot = document.getElementById("workshop-root");
    if (workshopRoot) {
      const catBtns = Array.from(workshopRoot.querySelectorAll("[data-w-cat]"));
      const items = Array.from(workshopRoot.querySelectorAll("[data-w-item]"));
      const panels = Array.from(workshopRoot.querySelectorAll("[data-w-panel]"));
      const tiltFrame = document.getElementById("workshop-tilt-frame");
      const capZh = document.getElementById("workshop-cap-zh");
      const capEn = document.getElementById("workshop-cap-en");
      const openTrigger = document.getElementById("workshop-open-detail");

      const caseBackdrop = document.getElementById("case-drawer");
      const caseClose = document.getElementById("case-close");
      const caseCat = document.getElementById("case-cat");
      const caseMedia = document.getElementById("case-media");
      const caseTitle = document.getElementById("case-title");
      const caseSummary = document.getElementById("case-summary");
      const caseProof = document.getElementById("case-proof");
      const caseActions = document.getElementById("case-actions");

      let activeId = items[0] ? items[0].dataset.id : "";

      function getItemById(id) {
        return items.find((el) => el.dataset.id === id) || items[0];
      }

      function activateProject(id) {
        const item = getItemById(id);
        if (!item) return;
        activeId = item.dataset.id;
        items.forEach((el) => el.classList.toggle("is-active", el.dataset.id === activeId));
        panels.forEach((p) => {
          const on = p.dataset.id === activeId;
          p.classList.toggle("is-active", on);
          const vid = p.querySelector("video");
          if (vid) {
            if (on) vid.play().catch(() => {});
            else vid.pause();
          }
        });
        if (capZh) capZh.textContent = item.dataset.oneZh || "";
        if (capEn) capEn.textContent = item.dataset.oneEn || "";
      }

      function renderCaseContent(item) {
        if (!item || !caseBackdrop) return;
        const isEn = root.getAttribute("data-lang") === "en";
        if (caseCat) caseCat.textContent = `${isEn ? item.dataset.catEn : item.dataset.catZh} · ${item.dataset.badge || ""}`;
        if (caseTitle) caseTitle.textContent = isEn ? item.dataset.titleEn : item.dataset.titleZh;
        if (caseSummary) caseSummary.textContent = isEn ? item.dataset.oneEn : item.dataset.oneZh;
        if (caseProof) caseProof.textContent = isEn ? item.dataset.proofEn : item.dataset.proofZh;
        if (caseMedia) {
          const panel = panels.find((p) => p.dataset.id === item.dataset.id);
          caseMedia.innerHTML = panel ? panel.innerHTML : "";
        }
        if (caseActions) {
          caseActions.innerHTML = "";
          const href = item.dataset.href;
          if (href) {
            const a = document.createElement("a");
            a.className = "btn btn--primary";
            a.href = href;
            if (item.dataset.external === "1") {
              a.target = "_blank";
              a.rel = "noopener";
            }
            a.textContent = isEn ? (item.dataset.linkEn || "Open Link ↗") : (item.dataset.linkZh || "查看相关内容 →");
            caseActions.appendChild(a);
          }
          const closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.className = "btn btn--glass";
          closeBtn.textContent = isEn ? "Close" : "关闭";
          closeBtn.addEventListener("click", () => closeCaseDrawer());
          caseActions.appendChild(closeBtn);
        }
      }

      function openCaseDrawer(id) {
        const item = getItemById(id || activeId);
        if (!item || !caseBackdrop) return;
        activateProject(item.dataset.id);
        renderCaseContent(item);
        caseBackdrop.classList.add("is-open");
        caseBackdrop.setAttribute("aria-hidden", "false");
      }

      closeCaseDrawer = () => {
        if (!caseBackdrop) return;
        caseBackdrop.classList.remove("is-open");
        caseBackdrop.setAttribute("aria-hidden", "true");
      };

      items.forEach((item) => {
        item.addEventListener("pointerenter", () => activateProject(item.dataset.id));
        item.addEventListener("focus", () => activateProject(item.dataset.id));
        item.addEventListener("click", () => {
          if (window.innerWidth <= 900 && item.dataset.id !== activeId) {
            activateProject(item.dataset.id);
          } else {
            openCaseDrawer(item.dataset.id);
          }
        });
      });

      if (tiltFrame) {
        tiltFrame.addEventListener("click", () => openCaseDrawer(activeId));
        tiltFrame.addEventListener("pointermove", (e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const r = tiltFrame.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          const rotY = (px - 0.5) * 6.5;
          const rotX = (0.5 - py) * 5.2;
          tiltFrame.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          tiltFrame.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          tiltFrame.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(1.012)`;
        });
        tiltFrame.addEventListener("pointerleave", () => {
          tiltFrame.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
        });
      }

      if (openTrigger) openTrigger.addEventListener("click", () => openCaseDrawer(activeId));
      if (caseClose) caseClose.addEventListener("click", closeCaseDrawer);
      if (caseBackdrop) {
        caseBackdrop.addEventListener("click", (e) => { if (e.target === caseBackdrop) closeCaseDrawer(); });
      }

      catBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.dataset.wCat;
          catBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
          let firstVisible = null;
          items.forEach((el) => {
            const match = cat === "all" || el.dataset.cat === cat;
            el.classList.toggle("is-hidden", !match);
            if (match && !firstVisible) firstVisible = el;
          });
          const curItem = getItemById(activeId);
          if (!curItem || curItem.classList.contains("is-hidden")) {
            if (firstVisible) activateProject(firstVisible.dataset.id);
          }
        });
      });

      // Keep open drawer language synced when user clicks EN/ZH
      document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (caseBackdrop && caseBackdrop.classList.contains("is-open")) {
            setTimeout(() => renderCaseContent(getItemById(activeId)), 10);
          }
        });
      });

      activateProject(activeId);
    }

    /* ---- 6. Scroll Engine: Nav Scale + Back-to-Top + Punk Wordcloud + Punk Name Assembly ---- */
    const backTopBtn = document.getElementById("back-to-top");
    const readBar = document.getElementById("read-progress");
    if (backTopBtn) backTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    const wcSection = document.getElementById("wordcloud");
    const wcLefts = wcSection ? Array.from(wcSection.querySelectorAll("[data-wc-dir='left']")) : [];
    const wcRights = wcSection ? Array.from(wcSection.querySelectorAll("[data-wc-dir='right']")) : [];
    const finaleWrap = document.getElementById("name-assembly-wrap");
    const nameChars = finaleWrap ? Array.from(finaleWrap.querySelectorAll(".name-char")) : [];

    const charOffsets = nameChars.map((_, i) => {
      const spread = i - (nameChars.length - 1) / 2;
      return {
        x: spread * 20,
        y: (i % 2 === 0 ? -1 : 1) * (26 + (i % 4) * 10),
        rot: (i % 2 === 0 ? -1 : 1) * (7 + (i % 3) * 4)
      };
    });

    let rafPending = false;
    function onScrollFrame() {
      rafPending = false;
      const sy = window.scrollY;
      const vh = window.innerHeight || 800;

      if (navPill) navPill.classList.toggle("is-scrolled", sy > 36);
      if (backTopBtn) backTopBtn.classList.toggle("is-show", sy > 360);
      if (readBar) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
        readBar.style.width = `${Math.min(100, (sy / maxScroll) * 100).toFixed(1)}%`;
      }

      if (wcSection && (wcLefts.length || wcRights.length)) {
        const rect = wcSection.getBoundingClientRect();
        const raw = (vh * 0.62 - rect.top) / (vh * 0.95);
        const progress = Math.max(0, Math.min(1, raw));
        const shift = progress * 145;
        wcLefts.forEach((el, idx) => {
          const factor = 1 + idx * 0.22;
          el.style.transform = `translate3d(${-shift * factor}px, 0, 0)`;
          el.style.opacity = String(Math.max(0.28, 1 - progress * 0.55));
        });
        wcRights.forEach((el, idx) => {
          const factor = 1 + idx * 0.22;
          el.style.transform = `translate3d(${shift * factor}px, 0, 0)`;
          el.style.opacity = String(Math.max(0.28, 1 - progress * 0.55));
        });
      }

      if (finaleWrap && nameChars.length) {
        const rect = finaleWrap.getBoundingClientRect();
        const raw = (vh - rect.top) / (vh * 0.62);
        const p = Math.max(0, Math.min(1, raw));
        const eased = 1 - Math.pow(1 - p, 3);
        const remain = 1 - eased;
        nameChars.forEach((ch, idx) => {
          const o = charOffsets[idx];
          ch.style.transform = `translate3d(${o.x * remain}px, ${o.y * remain}px, 0) rotate(${o.rot * remain}deg)`;
          ch.style.opacity = String(0.25 + eased * 0.75);
        });
      }
    }

    function requestScrollTick() {
      if (!rafPending) { rafPending = true; requestAnimationFrame(onScrollFrame); }
    }
    window.addEventListener("scroll", requestScrollTick, { passive: true });
    window.addEventListener("resize", requestScrollTick, { passive: true });
    onScrollFrame();
  });
})();
