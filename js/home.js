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

let activeCategory = "all";
let activeExpMode = "work";
let greetingIndex = 0;

let uiData = null;
let profileData = null;
let experienceData = null;
let credentialsData = null;
let projectsData = [];
let postsData = [];

function toneClass(tone) {
  if (tone === "blue") return "sticker sticker--blue";
  if (tone === "pink") return "sticker sticker--pink";
  if (tone === "lime") return "sticker sticker--lime";
  return "sticker";
}

function categoryTone(categoryKey) {
  if (categoryKey === "ai") return "sticker sticker--blue";
  if (categoryKey === "systems") return "sticker sticker--lime";
  if (categoryKey === "product") return "sticker sticker--pink";
  return "sticker";
}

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
                className: isFeatured ? "sticker sticker--lime" : categoryTone(project.categoryKey),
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
            createEl("span", { className: "index-no", text: num }),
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

  // Hero two-tone display title & subtitle
  setText("heroStrong", ui.hero.headlineStrong);
  setText("heroMuted", ui.hero.headlineMuted);
  setText("heroRole", prof.role);
  setText("handNoteText", ui.hero.handNote);

  // Interactive greeting speech pill
  const greetings = ui.hero.greetings || [];
  setText("speechText", greetings[greetingIndex % greetings.length] || "");
  setText("speechHint", ui.hero.greetHint);

  // Hero mini-terminal stage
  setText("heroTerminalTitle", ui.hero.terminalTitle);
  const termLines = document.getElementById("heroTerminalLines");
  if (termLines) {
    termLines.replaceChildren(
      ...(ui.hero.terminalLines || []).map((line) =>
        createEl("div", {
          className: line.startsWith("$") ? "term-cmd" : "term-out",
          text: line
        })
      )
    );
  }

  // Hero stickers
  const stickerRow = document.getElementById("heroStickers");
  if (stickerRow) {
    stickerRow.replaceChildren(
      ...(ui.hero.badges || []).map((b) =>
        createEl("span", { className: toneClass(b.tone), text: b.text })
      )
    );
  }

  // Hero CTA links
  const heroCtas = document.getElementById("heroCtas");
  if (heroCtas) {
    heroCtas.replaceChildren(
      createEl("a", {
        className: "tactile-btn tactile-btn--primary",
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

  // About & Craft Strip
  setText("aboutStrong", ui.aboutStrip.headingStrong);
  setText("aboutMuted", ui.aboutStrip.headingMuted);

  const aboutStatement = document.getElementById("aboutStatement");
  if (aboutStatement) {
    aboutStatement.replaceChildren(
      ...(prof.about || []).map((p) => createEl("p", { text: p }))
    );
  }

  const craftGrid = document.getElementById("craftGrid");
  if (craftGrid) {
    craftGrid.replaceChildren(
      ...(ui.aboutStrip.principles || []).map((card) =>
        createEl(
          "article",
          { className: "bento-tile craft-card" },
          createEl(
            "div",
            { className: "bento-stage" },
            createEl(
              "div",
              { className: "craft-card-top" },
              createEl("span", { className: "index-no", text: card.no }),
              createEl("span", { className: toneClass(card.tone), text: card.tag })
            ),
            createEl("h3", { text: card.title }),
            createEl("p", { text: card.desc })
          )
        )
      )
    );
  }

  // Projects section
  setText("projectsStrong", ui.sections.projectsStrong);
  setText("projectsMuted", ui.sections.projectsMuted);
  setText("projectsLead", ui.sections.projectsLead);
  renderProjects(lang);

  // Experience section
  setText("expStrong", ui.sections.experienceStrong);
  setText("expMuted", ui.sections.experienceMuted);
  renderExperience(lang);

  // Credentials & Stack section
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

  // Writing / Blog preview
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

function initScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('#primaryNav a[href^="#"]'));
  if (!navLinks.length || !("IntersectionObserver" in window)) return;

  const map = new Map();
  for (const link of navLinks) {
    const target = document.querySelector(link.getAttribute("href"));
    if (target) map.set(target, link);
  }

  const observer = new IntersectionObserver(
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

  for (const section of map.keys()) {
    observer.observe(section);
  }
}

async function init() {
  initThemeToggle();
  initLangToggle();
  initKayseriClock();
  initScrollSpy();

  const speechBtn = document.getElementById("speechPill");
  if (speechBtn) {
    speechBtn.addEventListener("click", () => {
      if (!uiData) return;
      const greetings = pickLang(uiData, getLang()).hero.greetings || [];
      greetingIndex = (greetingIndex + 1) % greetings.length;
      const textEl = document.getElementById("speechText");
      if (textEl) textEl.textContent = greetings[greetingIndex];
    });
  }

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
