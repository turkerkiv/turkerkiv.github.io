import {
  loadJSON,
  initThemeToggle,
  initLangToggle,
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
  const listWrap = createEl("div", { className: "post-list", id: "blogPostList" });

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
            createEl("h2", { className: "post-title", text: loc.title }),
            createEl("p", { className: "post-summary", text: loc.summary }),
            createEl(
              "div",
              { className: "post-meta-line" },
              rt ? createEl("span", { text: rt }) : null,
              createEl("span", {
                text: (post.tags || []).map((tag) => `#${tag}`).join(" ")
              })
            )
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
    { className: "filter-tabs", id: "blogTagTabs" },
    createEl("button", {
      type: "button",
      className: "filter-tab",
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
        className: "filter-tab",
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
    createEl("h1", {
      id: "main-content",
      tabindex: "-1",
      className: "article-title",
      text: ui.blogPage.title
    }),
    createEl("p", { className: "article-lead", text: ui.blogPage.subtitle }),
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
        className: "back-link",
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

    const nodes = [
      createEl("a", {
        className: "back-link",
        href: "blog.html",
        text: `← ${ui.labels.backToBlog}`
      }),
      createEl(
        "div",
        { className: "article-eyebrow" },
        `${formatDate(post.date, lang)}${rt ? ` · ${rt}` : ""}`
      ),
      createEl("h1", {
        id: "main-content",
        tabindex: "-1",
        className: "article-title",
        text: loc.title
      }),
      createEl("p", { className: "article-lead", text: loc.summary }),
      post.tags && post.tags.length > 0
        ? createEl("div", {
            className: "post-meta-line",
            style: "margin-top: 0.9rem;",
            text: post.tags.map((tag) => `#${tag}`).join(" ")
          })
        : null,
      tocEl,
      proseEl
    ].filter(Boolean);

    container.replaceChildren(...nodes);
  } catch (err) {
    console.error("Failed to load markdown post:", err);
    container.replaceChildren(
      createEl("a", {
        className: "back-link",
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

  applyChromeTranslations(uiData, lang);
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
