import {
  loadJSON,
  initThemeToggle,
  initLangToggle,
  initKayseriClock,
  getLang,
  onLangChange,
  pickLang,
  applyChromeTranslations,
  createEl
} from "./core.js";

let uiData = null;
let profileData = null;
let projectsData = [];

function renderProjectIndex(container, lang) {
  const ui = pickLang(uiData, lang);
  document.title = `${ui.nav.projects} — ${profileData.name}`;

  container.replaceChildren(
    createEl("a", {
      className: "back-pill",
      href: "index.html",
      text: `← ${ui.labels.backHome}`
    }),
    createEl(
      "h1",
      { id: "main-content", tabindex: "-1", className: "display-h2" },
      createEl("span", { text: `${ui.sections.projectsStrong} ` }),
      createEl("span", { className: "display-muted", text: ui.sections.projectsMuted })
    ),
    createEl("p", { className: "section-sub", text: ui.sections.projectsLead }),
    createEl(
      "div",
      { className: "projects-bento", style: "margin-top: 1.75rem;" },
      ...projectsData.map((project) => {
        const p = pickLang(project, lang);
        return createEl(
          "a",
          {
            className: "bento-tile project-bento-item",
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
                createEl("span", { className: "sticker", text: p.category }),
                createEl("span", { className: "project-card-year", text: project.year })
              ),
              createEl("h2", { className: "project-card-title", text: p.title }),
              createEl("p", { className: "project-card-summary", text: p.summary })
            ),
            createEl(
              "div",
              { className: "project-card-foot" },
              createEl(
                "div",
                { className: "chip-row" },
                ...(project.stack || []).slice(0, 4).map((tech) =>
                  createEl("span", { className: "chip", text: tech })
                )
              ),
              createEl("span", { className: "card-cta-arrow", text: `${ui.labels.readCaseStudy} →` })
            )
          )
        );
      })
    )
  );
}

function renderProjectDetail(lang) {
  const container = document.getElementById("projectRoot");
  if (!container) return;

  applyChromeTranslations(uiData, profileData, lang);
  const ui = pickLang(uiData, lang);
  const labels = ui.labels.project;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    renderProjectIndex(container, lang);
    return;
  }

  const idx = projectsData.findIndex((p) => p.id === id);
  if (idx === -1) {
    document.title = `${ui.labels.notFoundTitle} — ${profileData.name}`;
    container.replaceChildren(
      createEl("a", {
        className: "back-pill",
        href: "index.html#projects",
        text: `← ${ui.labels.backHome}`
      }),
      createEl(
        "div",
        { className: "bento-tile" },
        createEl(
          "div",
          { className: "bento-stage" },
          createEl("h1", {
            id: "main-content",
            tabindex: "-1",
            className: "article-title",
            text: ui.labels.notFoundTitle
          }),
          createEl("p", { className: "article-lead", text: ui.labels.notFoundDesc }),
          createEl(
            "p",
            { style: "margin-top: 1.5rem;" },
            createEl("a", {
              className: "tactile-btn",
              href: "project.html",
              text: `${ui.labels.backToProjects} →`
            })
          )
        )
      )
    );
    return;
  }

  const project = projectsData[idx];
  const p = pickLang(project, lang);
  const prevProject = idx > 0 ? projectsData[idx - 1] : null;
  const nextProject = idx < projectsData.length - 1 ? projectsData[idx + 1] : null;

  document.title = `${p.title} — ${profileData.name}`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = p.summary;

  const externalLinks = [];
  if (project.github) {
    externalLinks.push(
      createEl("a", {
        className: "tactile-btn",
        href: project.github,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "GitHub ↗"
      })
    );
  }
  if (project.demo) {
    externalLinks.push(
      createEl("a", {
        className: "tactile-btn tactile-btn--primary",
        href: project.demo,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "Demo ↗"
      })
    );
  }

  const pager = createEl(
    "nav",
    { className: "pager-nav", "aria-label": ui.nav.projects },
    prevProject
      ? createEl(
          "a",
          {
            className: "pager-card",
            href: `project.html?id=${encodeURIComponent(prevProject.id)}`
          },
          createEl("span", { className: "pager-label", text: `← ${ui.labels.previousProject}` }),
          createEl("span", { className: "pager-title", text: pickLang(prevProject, lang).title })
        )
      : createEl("div"),
    nextProject
      ? createEl(
          "a",
          {
            className: "pager-card pager-card--next",
            href: `project.html?id=${encodeURIComponent(nextProject.id)}`
          },
          createEl("span", { className: "pager-label", text: `${ui.labels.nextProject} →` }),
          createEl("span", { className: "pager-title", text: pickLang(nextProject, lang).title })
        )
      : createEl("div")
  );

  const stageChildren = [
    createEl(
      "div",
      { className: "article-eyebrow" },
      createEl("span", { className: "sticker sticker--blue", text: p.category })
    ),
    createEl("h1", {
      id: "main-content",
      tabindex: "-1",
      className: "article-title",
      text: p.title
    }),
    createEl("p", { className: "article-lead", text: p.summary }),

    createEl(
      "dl",
      { className: "meta-strip" },
      createEl(
        "div",
        {},
        createEl("dt", { text: labels.role }),
        createEl("dd", { text: p.role })
      ),
      createEl(
        "div",
        {},
        createEl("dt", { text: labels.period }),
        createEl("dd", { text: project.year })
      ),
      createEl(
        "div",
        {},
        createEl("dt", { text: labels.context }),
        createEl("dd", { text: p.context })
      )
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.problem }),
      createEl("p", { text: p.problem })
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.architecture }),
      createEl(
        "ol",
        {},
        ...(p.architecture || []).map((layer) => createEl("li", { text: layer }))
      )
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.contributions }),
      createEl(
        "ul",
        {},
        ...(p.contributions || []).map((item) => createEl("li", { text: item }))
      )
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.challenges }),
      createEl(
        "div",
        { className: "callout-block" },
        createEl("p", { text: p.challenges })
      )
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.results }),
      createEl("p", { text: p.results })
    ),

    createEl(
      "section",
      { className: "case-section" },
      createEl("h2", { text: labels.stack }),
      createEl(
        "div",
        { className: "chip-row" },
        ...(project.stack || []).map((tech) => createEl("span", { className: "chip", text: tech }))
      )
    ),

    externalLinks.length > 0
      ? createEl(
          "section",
          { className: "case-section" },
          createEl("h2", { text: labels.links }),
          createEl("div", { className: "filter-bar" }, ...externalLinks)
        )
      : null
  ].filter(Boolean);

  container.replaceChildren(
    createEl("a", {
      className: "back-pill",
      href: "index.html#projects",
      text: `← ${ui.labels.backHome}`
    }),
    createEl("div", { className: "bento-tile" }, createEl("div", { className: "bento-stage" }, ...stageChildren)),
    pager
  );
}

async function init() {
  initThemeToggle();
  initLangToggle();
  initKayseriClock();

  try {
    [uiData, profileData, projectsData] = await Promise.all([
      loadJSON("data/ui.json"),
      loadJSON("data/profile.json"),
      loadJSON("data/projects.json")
    ]);
    renderProjectDetail(getLang());
    onLangChange((nextLang) => renderProjectDetail(nextLang));
  } catch (err) {
    console.error("Failed to initialize project page:", err);
  }
}

init();
