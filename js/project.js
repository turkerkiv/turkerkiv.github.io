import {
  loadJSON,
  initThemeToggle,
  initLangToggle,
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
  document.title = `${ui.sections.projects} — ${profileData.name}`;

  container.replaceChildren(
    createEl("a", {
      className: "back-link",
      href: "index.html",
      text: `← ${ui.labels.backHome}`
    }),
    createEl("h1", {
      id: "main-content",
      tabindex: "-1",
      className: "article-title",
      text: ui.sections.projects
    }),
    createEl("p", {
      className: "article-lead",
      text: ui.sections.projectsLead
    }),
    createEl(
      "div",
      { className: "project-list", style: "margin-top: 2rem;" },
      ...projectsData.map((project) => {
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
              createEl("h2", { className: "project-row-title", text: p.title }),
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
    )
  );
}

function renderProjectDetail(lang) {
  const container = document.getElementById("projectRoot");
  if (!container) return;

  applyChromeTranslations(uiData, lang);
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
        className: "back-link",
        href: "index.html#projects",
        text: `← ${ui.labels.backHome}`
      }),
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
          className: "section-more-link",
          href: "project.html",
          text: `${ui.labels.backToProjects} →`
        })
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
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: project.github, target: "_blank", rel: "noopener noreferrer" },
          "GitHub",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      )
    );
  }
  if (project.demo) {
    externalLinks.push(
      createEl(
        "li",
        {},
        createEl(
          "a",
          { href: project.demo, target: "_blank", rel: "noopener noreferrer" },
          "Demo",
          createEl("span", { className: "ext-arrow", "aria-hidden": "true", text: "↗" })
        )
      )
    );
  }

  const pager = createEl(
    "nav",
    { className: "pager-nav", "aria-label": ui.sections.projects },
    prevProject
      ? createEl(
          "a",
          {
            className: "pager-link",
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
            className: "pager-link pager-link--next",
            href: `project.html?id=${encodeURIComponent(nextProject.id)}`
          },
          createEl("span", { className: "pager-label", text: `${ui.labels.nextProject} →` }),
          createEl("span", { className: "pager-title", text: pickLang(nextProject, lang).title })
        )
      : createEl("div")
  );

  const nodes = [
    createEl("a", {
      className: "back-link",
      href: "index.html#projects",
      text: `← ${ui.labels.backHome}`
    }),
    createEl("div", { className: "article-eyebrow", text: p.category }),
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
      createEl("p", { className: "stack-inline", text: (project.stack || []).join(" · ") })
    ),

    externalLinks.length > 0
      ? createEl(
          "section",
          { className: "case-section" },
          createEl("h2", { text: labels.links }),
          createEl("ul", { className: "inline-links" }, ...externalLinks)
        )
      : null,

    pager
  ].filter(Boolean);

  container.replaceChildren(...nodes);
}

async function init() {
  initThemeToggle();
  initLangToggle();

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
