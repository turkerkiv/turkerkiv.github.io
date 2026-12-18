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
  safeSetHTML,
  formatDate
} from "./core.js";
import { parseMarkdown } from "./markdown.js";

let uiData = null;
let profileData = null;
let postsData = [];
let activeTag = "all";
let searchQuery = "";
const mdCache = new Map();

async function fetchMarkdown(path) {
  if (!mdCache.has(path)) {
    const promise = fetch(path).then((res) => {
      if (!res.ok) throw new Error(`Markdown not found: ${path}`);
      return res.text();
    });
    mdCache.set(path, promise);
  }
  return mdCache.get(path);
}

function getAllTags() {
  const set = new Set();
  for (const post of postsData) {
    for (const tag of post.tags || []) {
      set.add(tag);
    }
  }
  return Array.from(set);
}

function renderBlogList(container, lang) {
  const ui = pickLang(uiData, lang);
  document.title = ui.meta.blogTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = ui.blogPage.subtitle;

  const allTags = getAllTags();
  const listWrap = createEl("div", { className: "posts-bento", id: "blogPostList" });

  function updateList() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = postsData.filter((post) => {
      const loc = pickLang(post, lang);
      const matchesTag = activeTag === "all" || (post.tags || []).includes(activeTag);
      const matchesQuery =
        !q ||
        loc.title.toLowerCase().includes(q) ||
        loc.summary.toLowerCase().includes(q) ||
        (post.tags || []).some((tag) => tag.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });

    if (filtered.length === 0) {
      listWrap.replaceChildren(
        createEl("p", { className: "empty-note", text: ui.labels.noPostsMatch })
      );
      return;
    }

    listWrap.replaceChildren(
      ...filtered.map((post) => {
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
              createEl("h2", { className: "post-title", text: loc.title }),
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

  const searchInput = createEl("input", {
    id: "blogSearch",
    type: "search",
    value: searchQuery,
    placeholder: ui.labels.searchPostsPlaceholder,
    onInput: (e) => {
      searchQuery = e.target.value;
      updateList();
    }
  });

  const tagTabs = createEl(
    "div",
    { className: "filter-bar", id: "blogTagTabs" },
    createEl("button", {
      type: "button",
      className: "filter-pill",
      "aria-pressed": String(activeTag === "all"),
      text: ui.labels.allTags,
      onClick: () => {
        activeTag = "all";
        renderBlogList(container, getLang());
      }
    }),
    ...allTags.map((tag) =>
      createEl("button", {
        type: "button",
        className: "filter-pill",
        "aria-pressed": String(activeTag === tag),
        text: `#${tag}`,
        onClick: () => {
          activeTag = tag;
          renderBlogList(container, getLang());
        }
      })
    )
  );

  const nodes = [
    createEl(
      "h1",
      { id: "main-content", tabindex: "-1", className: "display-h2" },
      createEl("span", { text: `${ui.blogPage.titleStrong} ` }),
      createEl("span", { className: "display-muted", text: ui.blogPage.titleMuted })
    ),
    createEl("p", { className: "section-sub", text: ui.blogPage.subtitle }),
    createEl(
      "div",
      { className: "blog-controls" },
      createEl(
        "div",
        { className: "search-field" },
        createEl("label", { for: "blogSearch", text: ui.labels.searchPostsLabel }),
        searchInput
      ),
      allTags.length > 0 ? tagTabs : null
    ),
    listWrap
  ].filter(Boolean);

  container.replaceChildren(...nodes);
  updateList();
}

async function renderBlogPost(container, slug, lang) {
  const ui = pickLang(uiData, lang);
  const post = postsData.find((p) => p.slug === slug);

  if (!post) {
    document.title = `${ui.labels.notFoundTitle} — ${profileData.name}`;
    container.replaceChildren(
      createEl("a", {
        className: "back-pill",
        href: "blog.html",
        text: `← ${ui.labels.backToBlog}`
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
          createEl("p", { className: "article-lead", text: ui.labels.notFoundDesc })
        )
      )
    );
    return;
  }

  const loc = pickLang(post, lang);
  const rt = post.readingTime ? pickLang(post.readingTime, lang) : "";
  document.title = `${loc.title} — ${profileData.name}`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = loc.summary;

  try {
    const mdText = await fetchMarkdown(loc.file);
    const { html, headings, codeBlocks } = parseMarkdown(mdText, ui.labels.copyCode);

    const tocEl =
      headings.length >= 2
        ? createEl(
            "details",
            { className: "toc-box" },
            createEl("summary", { text: ui.labels.tocTitle }),
            createEl(
              "ul",
              { className: "toc-list" },
              ...headings.map((h) =>
                createEl(
                  "li",
                  {},
                  createEl("a", { href: `#${h.id}`, text: h.text })
                )
              )
            )
          )
        : null;

    const proseEl = createEl("div", { className: "prose" });
    safeSetHTML(proseEl, html);

    proseEl.querySelectorAll(".code-copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-code-index"));
        const code = codeBlocks[idx];
        if (code === undefined) return;
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = ui.labels.copiedCode;
          setTimeout(() => {
            btn.textContent = ui.labels.copyCode;
          }, 1600);
        } catch {
          // ignore clipboard permission denial
        }
      });
    });

    const stageChildren = [
      createEl(
        "div",
        { className: "article-eyebrow" },
        createEl("span", {
          className: "sticker sticker--lime",
          text: `${formatDate(post.date, lang)}${rt ? ` · ${rt}` : ""}`
        })
      ),
      createEl("h1", {
        id: "main-content",
        tabindex: "-1",
        className: "article-title",
        text: loc.title
      }),
      createEl("p", { className: "article-lead", text: loc.summary }),
      post.tags && post.tags.length > 0
        ? createEl(
            "div",
            { className: "chip-row", style: "margin-top: 1rem;" },
            ...post.tags.map((tag) => createEl("span", { className: "chip", text: `#${tag}` }))
          )
        : null,
      tocEl,
      proseEl
    ].filter(Boolean);

    container.replaceChildren(
      createEl("a", {
        className: "back-pill",
        href: "blog.html",
        text: `← ${ui.labels.backToBlog}`
      }),
      createEl("article", { className: "bento-tile" }, createEl("div", { className: "bento-stage" }, ...stageChildren))
    );
  } catch (err) {
    console.error("Failed to load markdown post:", err);
    container.replaceChildren(
      createEl("a", {
        className: "back-pill",
        href: "blog.html",
        text: `← ${ui.labels.backToBlog}`
      }),
      createEl("h1", {
        id: "main-content",
        tabindex: "-1",
        className: "article-title",
        text: ui.labels.notFoundTitle
      }),
      createEl("p", { className: "article-lead", text: ui.labels.notFoundDesc })
    );
  }
}

async function renderBlog(lang) {
  const container = document.getElementById("blogRoot");
  if (!container) return;

  applyChromeTranslations(uiData, profileData, lang);
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("post");

  if (slug) {
    await renderBlogPost(container, slug, lang);
  } else {
    renderBlogList(container, lang);
  }
}

async function init() {
  initThemeToggle();
  initLangToggle();
  initKayseriClock();

  try {
    [uiData, profileData, postsData] = await Promise.all([
      loadJSON("data/ui.json"),
      loadJSON("data/profile.json"),
      loadJSON("data/blog-posts.json")
    ]);
    await renderBlog(getLang());
    onLangChange((nextLang) => {
      renderBlog(nextLang);
    });
  } catch (err) {
    console.error("Failed to initialize blog page:", err);
  }
}

init();
