import {
  loadJSON,
  initThemeToggle,
  initLangToggle,
  getLang,
  onLangChange,
  pickLang,
  applyChromeTranslations,
  createEl,
  formatDate
} from "./core.js";

let activeCategory = "all";
let uiData = null;
let profileData = null;
let experienceData = null;
let credentialsData = null;
let projectsData = [];
let postsData = [];

function renderProjects(lang) {
  const tabsContainer = document.getElementById("projectFilters");
  const listContainer = document.getElementById("projectsList");
  if (!tabsContainer || !listContainer) return;

  const ui = pickLang(uiData, lang);
  const categories = ui.projectCategories || [];

  tabsContainer.replaceChildren(
    ...categories.map((cat) =>
      createEl("button", {
        type: "button",
        className: "filter-tab",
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

  listContainer.replaceChildren(
    ...filtered.map((project) => {
      const p = pickLang(project, lang);
      return createEl(
        "a",
        {
          className: "project-row",
          href: `project.html?id=${encodeURIComponent(project.id)}`
        },
        createEl(
          "div",
          {},
          createEl(
            "div",
            { className: "project-row-head" },
            createEl("h3", { className: "project-row-title", text: p.title }),
            createEl("span", { className: "project-row-cat", text: p.category })
          ),
          createEl("p", { className: "project-row-summary", text: p.summary })
        ),
        createEl(
          "div",
          { className: "project-row-meta" },
          createEl("span", { text: project.year }),
          createEl("span", {
            className: "project-row-arrow",
            "aria-hidden": "true",
            text: "→"
          })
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

  applyChromeTranslations(uiData, lang);

  // Hero / About
  const heroTitle = document.getElementById("main-content");
  if (heroTitle) heroTitle.textContent = profileData.name;

  const heroRole = document.getElementById("heroRole");
  if (heroRole) heroRole.textContent = prof.role;

  const heroBody = document.getElementById("heroBody");
  if (heroBody) {
    heroBody.replaceChildren(
      ...(prof.about || []).map((text) => createEl("p", { text }))
    );
  }

  const heroLinks = document.getElementById("heroLinks");
  if (heroLinks) {
    heroLinks.replaceChildren(
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.cv, target: "_blank", rel: "noopener noreferrer" },
          ui.labels.cv,
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      ),
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.github, target: "_blank", rel: "noopener noreferrer" },
          "GitHub",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      ),
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.linkedin, target: "_blank", rel: "noopener noreferrer" },
          "LinkedIn",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      ),
      createEl(
        "li",
        {},
        createEl("a", { href: `mailto:${profileData.email}`, text: profileData.email })
      )
    );
  }

  // Section headings
  const setHeading = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setHeading("expHeading", ui.sections.experience);
  setHeading("commHeading", ui.sections.communities);
  setHeading("projHeading", ui.sections.projects);
  setHeading("projLead", ui.sections.projectsLead);
  setHeading("credHeading", ui.sections.credentials);
  setHeading("eduHeading", ui.sections.education);
  setHeading("honorsHeading", ui.sections.honors);
  setHeading("langHeading", ui.sections.languages);
  setHeading("skillsHeading", ui.sections.skills);
  setHeading("writingHeading", ui.sections.writing);
  setHeading("contactHeading", ui.sections.contact);

  const allPostsLink = document.getElementById("allPostsLink");
  if (allPostsLink) allPostsLink.textContent = `${ui.labels.allPosts} →`;

  // Work Experience
  const workList = document.getElementById("workList");
  if (workList) {
    workList.replaceChildren(
      ...(experienceData.work || []).map((entry) => {
        const item = pickLang(entry, lang);
        return createEl(
          "article",
          { className: "ledger-item" },
          createEl("div", { className: "ledger-period", text: item.period }),
          createEl(
            "div",
            {},
            createEl("h3", { className: "ledger-role", text: item.role }),
            createEl("div", {
              className: "ledger-org",
              text: item.location ? `${item.org} · ${item.location}` : item.org
            }),
            createEl(
              "ul",
              { className: "ledger-bullets" },
              ...(item.bullets || []).map((b) => createEl("li", { text: b }))
            )
          )
        );
      })
    );
  }

  // Communities & Volunteering
  const commList = document.getElementById("commList");
  if (commList) {
    commList.replaceChildren(
      ...(experienceData.communities || []).map((entry) => {
        const item = pickLang(entry, lang);
        return createEl(
          "article",
          { className: "ledger-item" },
          createEl("div", { className: "ledger-period", text: item.period }),
          createEl(
            "div",
            {},
            createEl("h3", { className: "ledger-role", text: item.role }),
            createEl("div", { className: "ledger-org", text: item.org }),
            createEl("p", { className: "ledger-summary", text: item.summary })
          )
        );
      })
    );
  }

  // Projects
  renderProjects(lang);

  // Education
  const eduBlock = document.getElementById("eduBlock");
  if (eduBlock) {
    eduBlock.replaceChildren(
      ...(credentialsData.education || []).map((entry) => {
        const edu = pickLang(entry, lang);
        return createEl(
          "div",
          { className: "ledger-item" },
          createEl("div", { className: "ledger-period", text: entry.period }),
          createEl(
            "div",
            {},
            createEl("div", {
              className: "cred-item-title",
              text: `${edu.school} — ${edu.degree}`
            }),
            edu.gpa ? createEl("div", { className: "cred-item-meta", text: edu.gpa }) : null,
            edu.courses ? createEl("p", { className: "cred-item-detail", text: edu.courses }) : null
          )
        );
      })
    );
  }

  // Honors & Awards
  const honorsList = document.getElementById("honorsList");
  if (honorsList) {
    honorsList.replaceChildren(
      ...(credentialsData.honors || []).map((entry) => {
        const h = pickLang(entry, lang);
        return createEl(
          "li",
          {},
          createEl("div", { className: "cred-item-title", text: h.title }),
          createEl("div", { className: "cred-item-meta", text: h.meta }),
          createEl("p", { className: "cred-item-detail", text: h.detail })
        );
      })
    );
  }

  // Languages
  const langList = document.getElementById("langList");
  if (langList) {
    langList.replaceChildren(
      ...(credentialsData.languages || []).map((entry) => {
        const l = pickLang(entry, lang);
        return createEl(
          "li",
          {},
          createEl("span", { className: "cred-item-title", text: `${l.name}: ` }),
          createEl("span", { className: "cred-item-detail", text: l.level })
        );
      })
    );
  }

  // Technical Skills
  const skillsDl = document.getElementById("skillsDl");
  if (skillsDl) {
    const nodes = [];
    for (const group of credentialsData.skills || []) {
      const label = typeof group.group === "string" ? group.group : pickLang(group.group, lang);
      nodes.push(createEl("dt", { text: label }));
      nodes.push(createEl("dd", { text: (group.items || []).join(" · ") }));
    }
    skillsDl.replaceChildren(...nodes);
  }

  // Recent Writing
  const writingList = document.getElementById("writingList");
  if (writingList) {
    const latest = postsData.slice(0, 3);
    if (latest.length === 0) {
      writingList.replaceChildren(
        createEl("p", { className: "empty-note", text: ui.labels.noPostsMatch })
      );
    } else {
      writingList.replaceChildren(
        ...latest.map((post) => {
          const localized = pickLang(post, lang);
          const rt = post.readingTime ? pickLang(post.readingTime, lang) : "";
          return createEl(
            "a",
            {
              className: "post-row",
              href: `blog.html?post=${encodeURIComponent(post.slug)}`
            },
            createEl("time", {
              className: "post-date",
              datetime: post.date,
              text: formatDate(post.date, lang)
            }),
            createEl(
              "div",
              {},
              createEl("h3", { className: "post-title", text: localized.title }),
              createEl("p", { className: "post-summary", text: localized.summary }),
              rt
                ? createEl(
                    "div",
                    { className: "post-meta-line" },
                    createEl("span", { text: rt }),
                    createEl("span", { text: (post.tags || []).map((tag) => `#${tag}`).join(" ") })
                  )
                : null
            )
          );
        })
      );
    }
  }

  // Contact
  const contactText = document.getElementById("contactText");
  if (contactText) contactText.textContent = prof.contact;

  const contactLinks = document.getElementById("contactLinks");
  if (contactLinks) {
    contactLinks.replaceChildren(
      createEl(
        "li",
        {},
        createEl("a", { href: `mailto:${profileData.email}`, text: profileData.email })
      ),
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.github, target: "_blank", rel: "noopener noreferrer" },
          "GitHub",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      ),
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.linkedin, target: "_blank", rel: "noopener noreferrer" },
          "LinkedIn",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      ),
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: profileData.cv, target: "_blank", rel: "noopener noreferrer" },
          ui.labels.cv,
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      )
    );
  }
}

async function init() {
  initThemeToggle();
  initLangToggle();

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
