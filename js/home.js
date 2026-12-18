import {
  loadJSON,
  initThemeToggle,
  initLangToggle,
  initKayseriClock,
  getLang,
  onLangChange,
  pickLang,
  applyChromeTranslations,
  createEl,
  formatDate
} from "./core.js";

const KNOLL_ITEMS = [
  { name: "Go", x: -8, y: 6, r: -5 },
  { name: "Python", x: 5, y: -6, r: 4 },
  { name: "C", x: -4, y: 8, r: -7 },
  { name: ".NET", x: 9, y: -3, r: 5 },
  { name: "React", x: -7, y: -5, r: 3 },
  { name: "Linux", x: 6, y: 7, r: -4 },
  { name: "YOLO", x: -5, y: -4, r: 6 },
  { name: "Kaldi", x: 7, y: 5, r: -5 },
  { name: "Docker", x: -6, y: 4, r: 4 },
  { name: "Postgres", x: 4, y: -7, r: -3 },
  { name: "Nginx", x: -8, y: -3, r: 5 },
  { name: "Git", x: 6, y: 6, r: -6 }
];

let activeCategory = "all";
let activeExpMode = "work";
let activePipeStage = 0;
let quipIndex = 0;
let isKnollTidy = false;

let uiData = null;
let profileData = null;
let experienceData = null;
let credentialsData = null;
let projectsData = [];
let postsData = [];

function categoryKickClass(categoryKey) {
  if (categoryKey === "ai") return "kick kick--blue";
  if (categoryKey === "systems") return "kick kick--lime";
  if (categoryKey === "product") return "kick kick--pink";
  return "kick";
}

/* ---------------- Card 01: Interactive 4-Stage Pipeline Window ---------------- */

function renderPipeStage(lang) {
  const win = document.getElementById("pipeWin");
  const titleEl = document.getElementById("pipeWinTitle");
  const bodyEl = document.getElementById("pipeWinBody");
  const pillsEl = document.getElementById("pipeStagePills");
  if (!win || !bodyEl || !pillsEl) return;

  const card = pickLang(uiData, lang).craft.cards.pipeline;
  win.dataset.stage = String(activePipeStage);

  const stageTitles = ["gate_cam_01 · rtsp", "worker.py", "zsh — ws://live", "production · 24/7"];
  if (titleEl) titleEl.textContent = stageTitles[activePipeStage];

  if (activePipeStage === 0) {
    bodyEl.replaceChildren(
      createEl(
        "div",
        { className: "vision-frame" },
        createEl("div", { className: "v-line" }),
        createEl("div", { className: "v-box v-box--car" }, createEl("span", { text: "vehicle #14 · 0.94" })),
        createEl("div", { className: "v-box v-box--person" }, createEl("span", { text: "person #29 · 0.91" }))
      )
    );
  } else if (activePipeStage === 1) {
    bodyEl.replaceChildren(
      createEl(
        "pre",
        { className: "mini-code" },
        createEl("span", { className: "kw", text: "for " }),
        "frame ",
        createEl("span", { className: "kw", text: "in " }),
        "grabber.latest():\n  tracks = tracker.update(yolo(frame))\n  ",
        createEl("span", { className: "kw", text: "await " }),
        "ws.send(encode_webp(tracks, q=",
        createEl("span", { className: "str", text: "70" }),
        "))\n  ",
        createEl("span", { className: "cm", text: "# latency: 198ms · 0 dropped" })
      )
    );
  } else if (activePipeStage === 2) {
    bodyEl.replaceChildren(
      createEl(
        "div",
        { className: "mini-term" },
        createEl("div", {}, createEl("span", { className: "t-ok", text: "❯ " }), "daphne campus.asgi:application"),
        createEl("div", { className: "t-dim", text: "[ws] client connected -> /live/gate-1" }),
        createEl("div", {}, createEl("span", { className: "t-ok", text: "✓ " }), "stream 24fps · 198ms · redis ok")
      )
    );
  } else {
    bodyEl.replaceChildren(
      createEl(
        "div",
        { className: "live-checks" },
        ...(card.liveChecks || []).map((txt) =>
          createEl(
            "div",
            { className: "live-check-item" },
            createEl("span", { className: "check-dot", "aria-hidden": "true", text: "✓" }),
            createEl("span", { text: txt })
          )
        )
      )
    );
  }

  pillsEl.replaceChildren(
    ...(card.stages || []).map((label, idx) => {
      const active = idx === activePipeStage;
      return createEl("button", {
        type: "button",
        className: active ? "stage-pill gloss gloss--blue is-active" : "stage-pill",
        "aria-pressed": String(active),
        text: label,
        onClick: () => {
          activePipeStage = idx;
          renderPipeStage(getLang());
        }
      });
    })
  );
}

/* ---------------- Card 03: Press-and-Hold "Hold to Deploy" ---------------- */

function initHoldWidget() {
  const stage = document.getElementById("holdStage");
  const btn = document.getElementById("holdBtn");
  const label = document.getElementById("holdLabel");
  if (!stage || !btn || !label) return;

  let holding = false;
  let progress = 0;
  let deployed = false;
  let rafId = null;
  let lastTs = 0;
  let resetTimer = null;

  const setProgress = (p) => {
    progress = Math.max(0, Math.min(1, p));
    stage.style.setProperty("--p", progress.toFixed(3));
  };

  const step = (ts) => {
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;

    if (holding && !deployed) {
      setProgress(progress + dt / 0.8);
      if (progress >= 1) {
        deployed = true;
        holding = false;
        btn.classList.remove("is-holding");
        btn.classList.add("is-done");
        stage.classList.add("is-deployed");
        if (uiData) {
          label.textContent = pickLang(uiData, getLang()).craft.cards.hold.done;
        }
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          deployed = false;
          btn.classList.remove("is-done");
          stage.classList.remove("is-deployed");
          setProgress(0);
          if (uiData) {
            label.textContent = pickLang(uiData, getLang()).craft.cards.hold.idle;
          }
        }, 2600);
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(step);
    } else if (!holding && !deployed && progress > 0) {
      setProgress(progress - dt / 0.35);
      if (progress > 0) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    } else {
      rafId = null;
    }
  };

  const startHold = () => {
    if (deployed) return;
    holding = true;
    btn.classList.add("is-holding");
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(step);
  };

  const endHold = () => {
    holding = false;
    btn.classList.remove("is-holding");
    lastTs = 0;
    if (!deployed && progress > 0 && !rafId) {
      rafId = requestAnimationFrame(step);
    }
  };

  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    startHold();
  });
  btn.addEventListener("pointerup", endHold);
  btn.addEventListener("pointerleave", endHold);
  btn.addEventListener("pointercancel", endHold);
  btn.addEventListener("keydown", (e) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  });
  btn.addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "Enter") endHold();
  });
}

/* ---------------- Card 04: 2D Knolling & Auto Layout ---------------- */

function renderKnollBoard() {
  const board = document.getElementById("knollBoard");
  if (!board || board.childElementCount > 0) return;

  board.replaceChildren(
    ...KNOLL_ITEMS.map((item, idx) => {
      const chip = createEl(
        "div",
        { className: "knoll-chip" },
        createEl("span", { className: "knoll-chip-no", text: String(idx + 1).padStart(2, "0") }),
        createEl("span", { text: item.name })
      );
      chip.style.setProperty("--kx", `${item.x}px`);
      chip.style.setProperty("--ky", `${item.y}px`);
      chip.style.setProperty("--kr", `${item.r}deg`);
      return chip;
    })
  );
}

/* ---------------- Projects & Experience Renderers ---------------- */

function renderProjects(lang) {
  const filterWrap = document.getElementById("projectFilters");
  const grid = document.getElementById("projectsGrid");
  if (!filterWrap || !grid) return;

  const ui = pickLang(uiData, lang);
  const categories = ui.projectCategories || [];

  filterWrap.replaceChildren(
    ...categories.map((cat) =>
      createEl("button", {
        type: "button",
        className: "filter-pill",
        "aria-pressed": String(activeCategory === cat.key),
        text: cat.label,
        onClick: () => {
          activeCategory = cat.key;
          renderProjects(getLang());
        }
      })
    )
  );

  const filtered =
    activeCategory === "all"
      ? projectsData
      : projectsData.filter((p) => p.categoryKey === activeCategory);

  grid.replaceChildren(
    ...filtered.map((project, idx) => {
      const p = pickLang(project, lang);
      const isFeatured = activeCategory === "all" && idx === 0 && project.id === "kampus-giris-sayim";

      const pipelineEl = isFeatured
        ? createEl(
            "div",
            { className: "pipeline-strip dot-stage", "aria-label": ui.labels.pipelineLabel },
            createEl("span", { className: "pipe-node", text: "RTSP IP Cameras" }),
            createEl("span", { className: "pipe-arrow", "aria-hidden": "true", text: "→" }),
            createEl("span", { className: "pipe-node", text: "YOLOv11 + ByteTrack" }),
            createEl("span", { className: "pipe-arrow", "aria-hidden": "true", text: "→" }),
            createEl("span", { className: "pipe-node pipe-node--accent", text: "WebSocket <250ms" }),
            createEl("span", { className: "pipe-arrow", "aria-hidden": "true", text: "→" }),
            createEl("span", { className: "pipe-node", text: "Django + Nginx" })
          )
        : null;

      return createEl(
        "a",
        {
          className: `bento-tile project-bento-item${isFeatured ? " project-bento-item--featured" : ""}`,
          href: `project.html?id=${encodeURIComponent(project.id)}`
        },
        createEl(
          "div",
          { className: "bento-stage" },
          createEl(
            "div",
            {},
            createEl(
              "div",
              { className: "project-card-top" },
              createEl("span", {
                className: isFeatured ? "kick kick--lime" : categoryKickClass(project.categoryKey),
                style: `--kr: ${idx % 2 === 0 ? "-2deg" : "1.8deg"}`,
                text: isFeatured ? ui.labels.featuredBadge : p.category
              }),
              createEl("span", { className: "project-card-year", text: project.year })
            ),
            createEl("h3", { className: "project-card-title", text: p.title }),
            createEl("p", { className: "project-card-summary", text: p.summary }),
            pipelineEl
          ),
          createEl(
            "div",
            { className: "project-card-foot" },
            createEl(
              "div",
              { className: "chip-row" },
              ...(project.stack || []).slice(0, isFeatured ? 6 : 4).map((tech) =>
                createEl("span", { className: "chip", text: tech })
              )
            ),
            createEl("span", {
              className: "card-cta-arrow",
              text: `${ui.labels.readCaseStudy} →`
            })
          )
        )
      );
    })
  );
}

function renderExperience(lang) {
  const switchWrap = document.getElementById("expSwitch");
  const grid = document.getElementById("expGrid");
  if (!switchWrap || !grid) return;

  const ui = pickLang(uiData, lang);
  const modes = [
    { key: "work", label: ui.sections.workTab },
    { key: "communities", label: ui.sections.commTab }
  ];

  switchWrap.replaceChildren(
    ...modes.map((m) =>
      createEl("button", {
        type: "button",
        className: "filter-pill",
        "aria-pressed": String(activeExpMode === m.key),
        text: m.label,
        onClick: () => {
          activeExpMode = m.key;
          renderExperience(getLang());
        }
      })
    )
  );

  const list = activeExpMode === "work" ? experienceData.work || [] : experienceData.communities || [];

  grid.replaceChildren(
    ...list.map((entry, idx) => {
      const item = pickLang(entry, lang);
      const num = String(idx + 1).padStart(2, "0");

      return createEl(
        "article",
        { className: "bento-tile" },
        createEl(
          "div",
          { className: "bento-stage" },
          createEl(
            "div",
            { className: "exp-card-head" },
            createEl("span", { className: "craft-num", text: num }),
            createEl("span", { className: "project-card-year", text: item.period })
          ),
          createEl("h3", { className: "exp-role", text: item.role }),
          createEl("div", {
            className: "exp-org",
            text: item.location ? `${item.org} · ${item.location}` : item.org
          }),
          item.bullets
            ? createEl(
                "ul",
                { className: "exp-bullets" },
                ...item.bullets.map((b) => createEl("li", { text: b }))
              )
            : createEl("p", { className: "exp-summary", text: item.summary })
        )
      );
    })
  );
}

/* ---------------- Full Homepage Render ---------------- */

function renderHome(lang) {
  const ui = pickLang(uiData, lang);
  const prof = pickLang(profileData, lang);

  document.title = ui.meta.homeTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = ui.meta.homeDesc;

  applyChromeTranslations(uiData, profileData, lang);

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  // Hero
  setText("heroStrong", ui.hero.headlineStrong);
  setText("heroMuted", ui.hero.headlineMuted);
  setText("heroRole", prof.role);
  setText("handNoteText", ui.hero.handNote);

  const hatBtn = document.getElementById("hatTrigger");
  if (hatBtn) hatBtn.setAttribute("aria-label", ui.hero.hatAria);

  const quips = ui.hero.quips || [];
  const activeQuip = quips[quipIndex % quips.length];
  if (activeQuip) {
    setText("speechText", activeQuip.text);
    setText("speechSub", activeQuip.sub);
  }

  const heroCtas = document.getElementById("heroCtas");
  if (heroCtas) {
    heroCtas.replaceChildren(
      createEl("a", {
        className: "gloss gloss--blue",
        href: "#projects",
        text: `${ui.nav.projects} ↓`
      }),
      createEl("a", {
        className: "tactile-btn",
        href: profileData.cv,
        target: "_blank",
        rel: "noopener noreferrer",
        text: `${ui.labels.cv} ↗`
      }),
      createEl("a", {
        className: "tactile-btn",
        href: profileData.github,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "GitHub ↗"
      }),
      createEl("a", {
        className: "tactile-btn",
        href: profileData.linkedin,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "LinkedIn ↗"
      })
    );
  }

  // Expressive Bio with inline glossy pills
  const orgChips = document.getElementById("orgChipsRow");
  if (orgChips) {
    const tilts = ["-2.5deg", "1.8deg", "-1.6deg", "2.2deg"];
    orgChips.replaceChildren(
      ...(ui.bio.chips || []).map((name, i) =>
        createEl("span", {
          className: "org-chip",
          style: `--cr: ${tilts[i % tilts.length]}`,
          text: name
        })
      )
    );
  }

  setText("bio1a", ui.bio.line1a);
  setText("bioPill1", ui.bio.pill1);
  setText("bio1b", ui.bio.line1b);
  setText("bio2a", ui.bio.line2a);
  setText("bioPill2", ui.bio.pill2);
  setText("bio2b", ui.bio.line2b);
  setText("bioPill3", ui.bio.pill3);
  setText("bio3b", ui.bio.line3b);
  setText("bioPill4", ui.bio.pill4);
  setText("bio3c", ui.bio.line3c);

  const bioProse = document.getElementById("bioProse");
  if (bioProse) {
    bioProse.replaceChildren(
      ...(prof.about || []).map((p) => createEl("p", { text: p }))
    );
  }

  // 2x2 Interactive Craft Bento
  setText("craftStrong", ui.craft.headingStrong);
  setText("craftMuted", ui.craft.headingMuted);
  setText("craftSubtitle", ui.craft.subtitle);

  const cards = ui.craft.cards;
  setText("c1Kick", cards.pipeline.kick);
  setText("c1Title", cards.pipeline.title);
  setText("c1Desc", cards.pipeline.desc);
  renderPipeStage(lang);

  setText("c2Kick", cards.pureCode.kick);
  setText("c2Title", cards.pureCode.title);
  setText("c2Desc", cards.pureCode.desc);
  setText("pureA", cards.pureCode.lineA);
  setText("pureB", cards.pureCode.lineB);
  setText("pureC", cards.pureCode.lineC);
  setText("pureD", cards.pureCode.lineD);
  setText("pureCaption", cards.pureCode.caption);

  setText("c3Kick", cards.hold.kick);
  setText("c3Title", cards.hold.title);
  setText("c3Desc", cards.hold.desc);
  const holdBtn = document.getElementById("holdBtn");
  setText("holdLabel", holdBtn?.classList.contains("is-done") ? cards.hold.done : cards.hold.idle);
  setText("holdHint", cards.hold.hint);

  const burstRow = document.getElementById("holdBurst");
  if (burstRow) {
    burstRow.replaceChildren(
      ...(cards.hold.burst || []).map((t) => createEl("span", { className: "burst-tag", text: t }))
    );
  }

  setText("c4Kick", cards.knoll.kick);
  setText("c4Title", cards.knoll.title);
  setText("c4Desc", cards.knoll.desc);
  setText("autoLayoutLabel", cards.knoll.autoLayout);
  renderKnollBoard();

  // Projects
  setText("projectsStrong", ui.sections.projectsStrong);
  setText("projectsMuted", ui.sections.projectsMuted);
  setText("projectsLead", ui.sections.projectsLead);
  renderProjects(lang);

  // Experience
  setText("expStrong", ui.sections.experienceStrong);
  setText("expMuted", ui.sections.experienceMuted);
  renderExperience(lang);

  // Credentials
  setText("credStrong", ui.sections.credentialsStrong);
  setText("credMuted", ui.sections.credentialsMuted);
  setText("honorsLabel", ui.sections.honors);
  setText("skillsLabel", ui.sections.skills);
  setText("eduLabel", ui.sections.education);
  setText("langLabel", ui.sections.languages);

  const honorsList = document.getElementById("honorsList");
  if (honorsList) {
    honorsList.replaceChildren(
      ...(credentialsData.honors || []).map((entry) => {
        const h = pickLang(entry, lang);
        return createEl(
          "li",
          {},
          createEl("div", { className: "honor-title", text: h.title }),
          createEl("div", { className: "honor-meta", text: h.meta }),
          createEl("p", { className: "honor-detail", text: h.detail })
        );
      })
    );
  }

  const skillsWrap = document.getElementById("skillsGroups");
  if (skillsWrap) {
    skillsWrap.replaceChildren(
      ...(credentialsData.skills || []).map((g) =>
        createEl(
          "div",
          {},
          createEl("div", {
            className: "skill-group-label",
            text: typeof g.group === "string" ? g.group : pickLang(g.group, lang)
          }),
          createEl(
            "div",
            { className: "chip-row" },
            ...(g.items || []).map((item) => createEl("span", { className: "chip", text: item }))
          )
        )
      )
    );
  }

  const eduBlock = document.getElementById("eduBlock");
  if (eduBlock) {
    eduBlock.replaceChildren(
      ...(credentialsData.education || []).map((entry) => {
        const edu = pickLang(entry, lang);
        return createEl(
          "div",
          {},
          createEl("div", { className: "honor-title", text: `${edu.school} — ${edu.degree}` }),
          createEl("div", {
            className: "honor-meta",
            text: edu.gpa ? `${entry.period} · ${edu.gpa}` : entry.period
          }),
          edu.courses ? createEl("p", { className: "honor-detail", text: edu.courses }) : null
        );
      })
    );
  }

  const langList = document.getElementById("langList");
  if (langList) {
    langList.replaceChildren(
      ...(credentialsData.languages || []).map((entry) => {
        const l = pickLang(entry, lang);
        return createEl(
          "li",
          {},
          createEl("div", { className: "honor-title", text: l.name }),
          createEl("p", { className: "honor-detail", text: l.level })
        );
      })
    );
  }

  // Writing
  setText("writingStrong", ui.sections.writingStrong);
  setText("writingMuted", ui.sections.writingMuted);
  setText("allPostsBtn", `${ui.labels.allPosts} →`);

  const postsList = document.getElementById("writingList");
  if (postsList) {
    const latest = postsData.slice(0, 3);
    postsList.replaceChildren(
      ...latest.map((post) => {
        const loc = pickLang(post, lang);
        const rt = post.readingTime ? pickLang(post.readingTime, lang) : "";
        return createEl(
          "a",
          {
            className: "bento-tile post-bento-card",
            href: `blog.html?post=${encodeURIComponent(post.slug)}`
          },
          createEl(
            "div",
            { className: "bento-stage post-bento-inner" },
            createEl("time", {
              className: "post-date",
              datetime: post.date,
              text: formatDate(post.date, lang)
            }),
            createEl(
              "div",
              {},
              createEl("h3", { className: "post-title", text: loc.title }),
              createEl("p", { className: "post-summary", text: loc.summary }),
              createEl(
                "div",
                { className: "post-meta-tags" },
                rt ? createEl("span", { text: rt }) : null,
                createEl("span", {
                  text: (post.tags || []).map((tag) => `#${tag}`).join(" ")
                })
              )
            ),
            createEl("span", { className: "card-cta-arrow", "aria-hidden": "true", text: "→" })
          )
        );
      })
    );
  }
}

/* ---------------- Interactive Micro-Behaviors ---------------- */

function initInteractions() {
  // 1. Tip the 2D beanie on click
  const avatarStage = document.getElementById("avatarStage");
  const hatTrigger = document.getElementById("hatTrigger");
  let tipTimer = null;
  if (avatarStage && hatTrigger) {
    hatTrigger.addEventListener("click", () => {
      avatarStage.classList.add("is-tipped");
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => avatarStage.classList.remove("is-tipped"), 540);
    });
  }

  // 2. Speech bubble quip cycler with spring swap animation
  const speechBtn = document.getElementById("speechPill");
  const speechText = document.getElementById("speechText");
  const speechSub = document.getElementById("speechSub");
  if (speechBtn && speechText) {
    speechBtn.addEventListener("click", () => {
      if (!uiData) return;
      const quips = pickLang(uiData, getLang()).hero.quips || [];
      quipIndex = (quipIndex + 1) % quips.length;
      const next = quips[quipIndex];
      speechText.classList.remove("is-swapping");
      void speechText.offsetWidth;
      speechText.textContent = next.text;
      speechText.classList.add("is-swapping");
      if (speechSub) speechSub.textContent = next.sub;
    });
  }

  // 3. Scroll-illuminated Bio display lines
  const bioLines = Array.from(document.querySelectorAll(".bio-line"));
  if (bioLines.length && "IntersectionObserver" in window) {
    const bioSection = document.getElementById("about");
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            bioLines.forEach((line, idx) => {
              setTimeout(() => line.classList.add("lit"), idx * 170);
            });
            obs.disconnect();
          }
        }
      },
      { threshold: 0.25 }
    );
    if (bioSection) obs.observe(bioSection);
  } else {
    bioLines.forEach((l) => l.classList.add("lit"));
  }

  // 4. Card 02 inline working 2D switch
  const pureSwitch = document.getElementById("pureSwitch");
  const pureStage = document.getElementById("pureStage");
  if (pureSwitch && pureStage) {
    pureSwitch.addEventListener("click", () => {
      const checked = pureSwitch.getAttribute("aria-checked") === "true";
      pureSwitch.setAttribute("aria-checked", String(!checked));
      pureStage.classList.toggle("dot-stage", !checked);
    });
  }

  // 5. Card 03 press-and-hold deploy
  initHoldWidget();

  // 6. Card 04 Auto layout toggle
  const autoLayoutBtn = document.getElementById("autoLayoutBtn");
  const knollBoard = document.getElementById("knollBoard");
  const knollStage = document.getElementById("knollStage");
  if (autoLayoutBtn && knollBoard && knollStage) {
    autoLayoutBtn.addEventListener("click", () => {
      isKnollTidy = !isKnollTidy;
      autoLayoutBtn.setAttribute("aria-pressed", String(isKnollTidy));
      knollBoard.classList.toggle("is-tidy", isKnollTidy);
      knollStage.classList.toggle("is-tidy", isKnollTidy);
    });
  }

  // 7. ScrollSpy for floating center pill
  const navLinks = Array.from(document.querySelectorAll('#primaryNav a[href^="#"]'));
  if (navLinks.length && "IntersectionObserver" in window) {
    const map = new Map();
    for (const link of navLinks) {
      const target = document.querySelector(link.getAttribute("href"));
      if (target) map.set(target, link);
    }
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            navLinks.forEach((l) => l.classList.remove("is-active"));
            const active = map.get(entry.target);
            if (active) active.classList.add("is-active");
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    for (const section of map.keys()) spy.observe(section);
  }
}

async function init() {
  initThemeToggle();
  initLangToggle();
  initKayseriClock();
  initInteractions();

  try {
    [uiData, profileData, experienceData, credentialsData, projectsData, postsData] =
      await Promise.all([
        loadJSON("data/ui.json"),
        loadJSON("data/profile.json"),
        loadJSON("data/experience.json"),
        loadJSON("data/credentials.json"),
        loadJSON("data/projects.json"),
        loadJSON("data/blog-posts.json")
      ]);
    renderHome(getLang());
    onLangChange((nextLang) => renderHome(nextLang));
  } catch (err) {
    console.error("Failed to initialize homepage:", err);
  }
}

init();
