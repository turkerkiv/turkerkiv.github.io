/* Shared utilities: theme toggle, bilingual TR/EN state, email copy, 3-city live clocks, safe HTML */

const THEME_KEY = "color-scheme";
const LANG_KEY = "site-lang";

const jsonCache = new Map();
const langListeners = new Set();

export function loadJSON(url) {
  if (!jsonCache.has(url)) {
    const promise = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
      return res.json();
    });
    jsonCache.set(url, promise);
  }
  return jsonCache.get(url);
}

export function pickLang(obj, lang) {
  if (!obj || typeof obj !== "object") return obj;
  return obj[lang] ?? obj.tr ?? obj.en;
}

/* ---------------- Theme Management (Modern Web Guidance) ---------------- */

function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function applySchemeMeta(stored) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? "light dark";
  }
}

export function initThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const stored = getStoredScheme();
    const rendered = stored ?? getSystemScheme();
    const target = rendered === "dark" ? "light" : "dark";
    const system = getSystemScheme();

    try {
      if (target !== system) {
        localStorage.setItem(THEME_KEY, target);
        applySchemeMeta(target);
      } else {
        localStorage.removeItem(THEME_KEY);
        applySchemeMeta(null);
      }
    } catch {
      applySchemeMeta(target !== system ? target : null);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY) {
      applySchemeMeta(getStoredScheme());
    }
  });
}

/* ---------------- Bilingual State (TR / EN) ---------------- */

export function getLang() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get("lang");
  if (urlLang === "tr" || urlLang === "en") return urlLang;

  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "tr" || stored === "en") return stored;
  } catch {
    // ignore blocked storage
  }
  return "tr";
}

export function setLang(nextLang) {
  const lang = nextLang === "en" ? "en" : "tr";
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore blocked storage
  }
  for (const cb of langListeners) {
    cb(lang);
  }
}

export function onLangChange(cb) {
  langListeners.add(cb);
}

export function initLangToggle() {
  const btn = document.getElementById("langToggle");
  document.documentElement.lang = getLang();

  if (!btn) return;

  btn.addEventListener("click", () => {
    const current = getLang();
    setLang(current === "tr" ? "en" : "tr");
  });

  window.addEventListener("storage", (event) => {
    if (event.key === LANG_KEY) {
      const next = getLang();
      document.documentElement.lang = next;
      for (const cb of langListeners) {
        cb(next);
      }
    }
  });
}

/* ---------------- Email Copy Buttons ---------------- */

let copyEmailBound = false;

export function wireEmailCopy(email, getLabels) {
  if (copyEmailBound) return;
  copyEmailBound = true;

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const { copied } = getLabels();
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        window.location.href = `mailto:${email}`;
        return;
      }
      btn.textContent = copied;
      btn.classList.add("is-copied");
      setTimeout(() => {
        btn.textContent = getLabels().copy;
        btn.classList.remove("is-copied");
      }, 1700);
    });
  });
}

/* ---------------- 3-City Live Timezone Clocks & Workday Bars ---------------- */

let tzTimer = null;

export function initKayseriClock() {
  const cards = Array.from(document.querySelectorAll("[data-tz]"));
  if (!cards.length) return;

  const update = () => {
    const now = new Date();
    for (const card of cards) {
      const tz = card.getAttribute("data-tz");
      const timeEl = card.querySelector("[data-tz-time]");
      const nowMarker = card.querySelector("[data-tz-now]");

      const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: tz
      }).formatToParts(now);

      const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
      const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

      if (timeEl) {
        timeEl.textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      }
      if (nowMarker) {
        const pct = ((hh * 60 + mm) / 1440) * 100;
        nowMarker.style.setProperty("--now-pct", `${pct.toFixed(1)}%`);
      }
    }
  };

  update();
  if (tzTimer) clearInterval(tzTimer);
  tzTimer = setInterval(update, 15000);
}

/* ---------------- Shared Chrome Translation ---------------- */

function renderWordmark(el, name) {
  if (!el || el.dataset.renderedName === name) return;
  el.dataset.renderedName = name;
  const nodes = [];
  for (const ch of name) {
    if (ch === " ") {
      nodes.push(createEl("span", { className: "fw-space" }));
    } else {
      nodes.push(createEl("span", { className: "fw-ch", text: ch }));
    }
  }
  el.replaceChildren(...nodes);
}

export function applyChromeTranslations(uiData, profileData, lang) {
  const t = pickLang(uiData, lang);
  if (!t) return;

  const setText = (id, text) => {
    const node = document.getElementById(id);
    if (node) node.textContent = text;
  };

  setText("skipLink", t.nav.skipToContent);
  setText("navAbout", t.nav.about);
  setText("navCraft", t.nav.craft);
  setText("navProjects", t.nav.projects);
  setText("navExperience", t.nav.experience);
  setText("navBlog", t.nav.blog);
  setText("themeLabelDark", t.nav.switchToDark);
  setText("themeLabelLight", t.nav.switchToLight);
  setText("footerNote", t.footer.note);
  setText("backToTopLink", t.nav.backToTop);

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    if (!btn.classList.contains("is-copied")) {
      btn.textContent = t.nav.copy;
    }
  });

  const emailLink = document.getElementById("navEmailLink");
  if (emailLink && profileData?.email) {
    emailLink.textContent = profileData.email;
    emailLink.href = `mailto:${profileData.email}`;
  }

  const nav = document.getElementById("primaryNav");
  if (nav) nav.setAttribute("aria-label", t.nav.navLabel);

  const langBtn = document.getElementById("langToggle");
  if (langBtn) {
    langBtn.textContent = lang === "tr" ? "EN" : "TR";
    langBtn.setAttribute("aria-label", t.nav.langSwitchLabel);
  }

  const yearEl = document.getElementById("footerYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Electric blue footer translations
  setText("footerHeadingStrong", t.sections.contactStrong);
  setText("footerHeadingMuted", t.sections.contactMuted);
  setText("tzHomeBadge", t.labels.homeBase);
  setText("tzOverlapPill", t.labels.overlapBadge);

  if (profileData) {
    const prof = pickLang(profileData, lang);
    setText("footerContactText", prof.contact);
    renderWordmark(document.getElementById("footerWordmark"), profileData.name);

    const footerEmailBtn = document.getElementById("footerEmailBtn");
    if (footerEmailBtn) {
      footerEmailBtn.textContent = profileData.email;
      footerEmailBtn.href = `mailto:${profileData.email}`;
    }
    const footerGithub = document.getElementById("footerGithub");
    if (footerGithub) footerGithub.href = profileData.github;
    const footerLinkedin = document.getElementById("footerLinkedin");
    if (footerLinkedin) footerLinkedin.href = profileData.linkedin;
    const footerCv = document.getElementById("footerCv");
    if (footerCv) {
      footerCv.href = profileData.cv;
      footerCv.textContent = `${t.labels.cv} ↗`;
    }

    wireEmailCopy(profileData.email, () => {
      const cur = pickLang(uiData, getLang());
      return { copy: cur.nav.copy, copied: cur.nav.copied };
    });
  }
}

/* ---------------- Safe DOM & HTML Utilities ---------------- */

export function createEl(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === null || val === undefined || val === false) continue;
    if (key === "className") {
      node.className = val;
    } else if (key === "text") {
      node.textContent = val;
    } else if (key.startsWith("on") && typeof val === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else {
      node.setAttribute(key, String(val));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

const ALLOWED_HTML_ELEMENTS = [
  "p", "br", "hr",
  "h2", "h3", "h4",
  "strong", "em", "code", "pre", "blockquote",
  "ul", "ol", "li",
  "a", "div", "span", "button",
  "table", "thead", "tbody", "tr", "th", "td"
];

const ALLOWED_HTML_ATTRS = [
  "id", "class", "href", "target", "rel", "scope", "type", "data-code-index"
];

function isSafeHref(href) {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#") || trimmed.startsWith("/") || trimmed.startsWith("./")) return true;
  try {
    const parsed = new URL(trimmed, window.location.origin);
    return parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

export function safeSetHTML(targetEl, html) {
  if ("setHTML" in Element.prototype) {
    targetEl.setHTML(html, {
      sanitizer: {
        elements: ALLOWED_HTML_ELEMENTS,
        attributes: ALLOWED_HTML_ATTRS
      }
    });
    return;
  }

  const allowedTags = new Set(ALLOWED_HTML_ELEMENTS);
  const allowedAttrs = new Set(ALLOWED_HTML_ATTRS);
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  function cleanNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent);
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const tag = node.tagName.toLowerCase();
    if (!allowedTags.has(tag)) {
      return null;
    }
    const clone = document.createElement(tag);
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      if (!allowedAttrs.has(name)) continue;
      if (name === "href" && !isSafeHref(attr.value)) continue;
      clone.setAttribute(name, attr.value);
    }
    for (const child of Array.from(node.childNodes)) {
      const cleaned = cleanNode(child);
      if (cleaned) clone.append(cleaned);
    }
    return clone;
  }

  const fragment = document.createDocumentFragment();
  for (const child of Array.from(doc.body.childNodes)) {
    const cleaned = cleanNode(child);
    if (cleaned) fragment.append(cleaned);
  }
  targetEl.replaceChildren(fragment);
}

export function formatDate(isoDate, lang) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(date);
}
