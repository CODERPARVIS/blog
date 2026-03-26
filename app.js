/* =====================
   DATA
   ===================== */
const POSTS = [
  {
    id: 1,
    title: "Understanding Rust's Ownership Model",
    excerpt: "A deep dive into how Rust's borrow checker eliminates entire classes of bugs at compile time, and why this matters for systems programming.",
    content: `Rust's ownership model is one of the most innovative ideas in modern programming language design. At its core, every value in Rust has a single owner, and when that owner goes out of scope, the value is dropped.\n\nThe borrow checker enforces these rules at compile time, meaning you get memory safety without a garbage collector. This makes Rust uniquely suited for systems programming where performance is critical.\n\nThe three key rules are:\n1. Each value has exactly one owner\n2. There can only be one mutable reference at a time\n3. References must always be valid\n\nThese constraints force you to think carefully about data flow, but the payoff is code that is both fast and safe.`,
    date: "Mar 22, 2026",
    tag: "Rust",
    readTime: "6 min",
  },
  {
    id: 2,
    title: "Why I Switched from REST to tRPC",
    excerpt: "End-to-end type safety across your full stack sounds like a dream. After six months with tRPC in production, here's what I actually think.",
    content: `After years of writing REST APIs and OpenAPI specs, switching to tRPC felt like cheating. The idea is simple: define your API as TypeScript functions on the server, and call them type-safely from the client.\n\nNo code generation. No schemas to sync. No 404s because someone renamed a field. The TypeScript compiler becomes your API contract.\n\nThe tradeoff is that you're now tightly coupled to TypeScript on both ends. For internal APIs where you control both sides, this is usually fine. For public APIs you want to expose, REST or GraphQL still makes more sense.\n\nAfter six months in production, I wouldn't go back for internal tooling.`,
    date: "Mar 18, 2026",
    tag: "TypeScript",
    readTime: "5 min",
  },
  {
    id: 3,
    title: "The Hidden Cost of Microservices",
    excerpt: "Microservices promise scalability and independence. But there's a distributed systems tax that nobody puts in the brochure.",
    content: `Every time you split a monolith into microservices, you're trading in-process function calls for network calls. This introduces latency, partial failure modes, and the need for distributed tracing.\n\nThe teams that succeed with microservices usually had specific scaling problems they were trying to solve — not teams that adopted microservices from day one.\n\nStart with a modular monolith. Design clean internal interfaces. When you genuinely need to scale a specific component independently, extract it. You'll have real data to guide the split instead of guessing.\n\nThe most expensive microservices are the ones you built before you needed them.`,
    date: "Mar 10, 2026",
    tag: "Architecture",
    readTime: "7 min",
  },
  {
    id: 4,
    title: "CSS Container Queries in Practice",
    excerpt: "We've wanted component-level responsive design for years. Container queries finally deliver it — here's how to use them today.",
    content: `Media queries answer the question: how big is the viewport? Container queries answer a better one: how big is my container?\n\nThis distinction matters enormously for reusable components. A card component might live in a narrow sidebar or a full-width grid. With media queries, you can't style it based on its actual available space. With container queries, you can.\n\nThe syntax is clean:\n\n.card-wrapper { container-type: inline-size; }\n@container (min-width: 400px) { .card { flex-direction: row; } }\n\nBrowser support is now excellent. If you're still not using container queries, you're missing one of the most practical additions to CSS in years.`,
    date: "Mar 5, 2026",
    tag: "CSS",
    readTime: "4 min",
  },
];

const TAGS = ["Rust", "TypeScript", "Architecture", "CSS"];

/* =====================
   STATE
   ===================== */
let posts = [...POSTS];
let currentView = "list";
let activePost = null;
let editingPost = null;
let selectedTag = "TypeScript";

/* =====================
   DOM REFS
   ===================== */
const header       = document.getElementById("site-header");
const viewList     = document.getElementById("view-list");
const viewPost     = document.getElementById("view-post");
const viewEditor   = document.getElementById("view-editor");
const postsContainer = document.getElementById("posts-container");
const postCount    = document.getElementById("post-count");
const noResults    = document.getElementById("no-results");
const searchInput  = document.getElementById("search-input");
const searchWrap   = document.getElementById("search-wrap");
const newPostBtn   = document.getElementById("new-post-btn");
const logoBtn      = document.getElementById("logo-btn");

const postMetaEl   = document.getElementById("post-meta");
const postTitleEl  = document.getElementById("post-title");
const postBodyEl   = document.getElementById("post-body");
const editPostBtn  = document.getElementById("edit-post-btn");
const deletePostBtn = document.getElementById("delete-post-btn");
const backFromPost = document.getElementById("back-from-post");

const editorTitle  = document.getElementById("editor-title");
const cancelEditor = document.getElementById("cancel-editor");
const tagSelector  = document.getElementById("tag-selector");
const inputTitle   = document.getElementById("input-title");
const inputExcerpt = document.getElementById("input-excerpt");
const inputContent = document.getElementById("input-content");
const savePostBtn  = document.getElementById("save-post-btn");

/* =====================
   UTILITIES
   ===================== */
function tagClass(tag) {
  const known = ["Rust", "TypeScript", "Architecture", "CSS"];
  return known.includes(tag) ? `tag-${tag}` : "tag-default";
}

function tagBadgeHTML(tag, small = false) {
  return `<span class="tag-badge ${small ? "small" : ""} ${tagClass(tag)}">${tag}</span>`;
}

function calcReadTime(content) {
  const words = content.trim().split(/\s+/).length;
  return `${Math.max(2, Math.ceil(words / 200))} min`;
}

function todayStr() {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function showView(name) {
  currentView = name;
  viewList.classList.toggle("active", name === "list");
  viewPost.classList.toggle("active", name === "post");
  viewEditor.classList.toggle("active", name === "editor");

  searchWrap.classList.toggle("hidden", name !== "list");
  newPostBtn.classList.toggle("hidden", name === "editor");

  [viewList, viewPost, viewEditor].forEach(v => {
    if (v.classList.contains("active")) v.classList.add("fade-in");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =====================
   RENDER LIST
   ===================== */
function renderList(query = "") {
  const q = query.toLowerCase();
  const filtered = posts.filter(p =>
    !q ||
    p.title.toLowerCase().includes(q) ||
    p.tag.toLowerCase().includes(q) ||
    p.excerpt.toLowerCase().includes(q)
  );

  postCount.textContent = `${posts.length} post${posts.length !== 1 ? "s" : ""} · systems, languages, and the web`;

  if (filtered.length === 0) {
    postsContainer.innerHTML = "";
    noResults.textContent = q ? `no posts found for "${query}"` : "no posts yet.";
    noResults.classList.remove("hidden");
    return;
  }

  noResults.classList.add("hidden");
  postsContainer.innerHTML = filtered.map(post => `
    <div class="post-card" data-id="${post.id}">
      <div class="card-meta">
        ${tagBadgeHTML(post.tag, true)}
        <span class="card-date">${post.date} · ${post.readTime} read</span>
      </div>
      <h2 class="card-title">${escapeHTML(post.title)}</h2>
      <p class="card-excerpt">${escapeHTML(post.excerpt)}</p>
      <div class="card-read-more">read more →</div>
    </div>
  `).join("");

  postsContainer.querySelectorAll(".post-card").forEach(card => {
    card.addEventListener("click", () => {
      const id = parseInt(card.dataset.id);
      openPost(posts.find(p => p.id === id));
    });
  });
}

/* =====================
   POST VIEW
   ===================== */
function openPost(post) {
  activePost = post;

  postMetaEl.innerHTML = `
    ${tagBadgeHTML(post.tag)}
    <span class="post-meta-date">${post.date} · ${post.readTime} read</span>
  `;
  postTitleEl.textContent = post.title;

  postBodyEl.innerHTML = post.content
    .split("\n")
    .filter(p => p.trim())
    .map(p => {
      const isCode = /[{};]/.test(p) && p.length < 100;
      return `<p class="${isCode ? "is-code" : ""}">${escapeHTML(p)}</p>`;
    })
    .join("");

  showView("post");
}

/* =====================
   EDITOR
   ===================== */
function openEditor(post = null) {
  editingPost = post;
  selectedTag = post ? post.tag : "TypeScript";

  editorTitle.textContent = post ? "Edit post" : "New post";
  savePostBtn.textContent = post ? "Save changes" : "Publish post";
  inputTitle.value   = post ? post.title   : "";
  inputExcerpt.value = post ? post.excerpt  : "";
  inputContent.value = post ? post.content  : "";

  renderTagSelector();
  showView("editor");
}

function renderTagSelector() {
  tagSelector.innerHTML = TAGS.map(t => `
    <button class="tag-option ${t === selectedTag ? "selected" : ""}" data-tag="${t}">${t}</button>
  `).join("");

  tagSelector.querySelectorAll(".tag-option").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedTag = btn.dataset.tag;
      renderTagSelector();
    });
  });
}

function savePost() {
  const title   = inputTitle.value.trim();
  const excerpt = inputExcerpt.value.trim();
  const content = inputContent.value.trim();

  if (!title || !excerpt || !content) {
    [inputTitle, inputExcerpt, inputContent].forEach(el => {
      if (!el.value.trim()) el.style.borderColor = "#5c1a1a";
    });
    return;
  }

  if (editingPost) {
    posts = posts.map(p =>
      p.id === editingPost.id
        ? { ...p, title, excerpt, content, tag: selectedTag, readTime: calcReadTime(content) }
        : p
    );
    activePost = posts.find(p => p.id === editingPost.id);
  } else {
    const newPost = {
      id: Date.now(),
      title,
      excerpt,
      content,
      tag: selectedTag,
      date: todayStr(),
      readTime: calcReadTime(content),
    };
    posts = [newPost, ...posts];
  }

  editingPost = null;
  renderList(searchInput.value);
  showView("list");
}

/* =====================
   ESCAPE HTML
   ===================== */
function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* =====================
   SCROLL HEADER
   ===================== */
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 20);
});

/* =====================
   EVENT LISTENERS
   ===================== */
logoBtn.addEventListener("click", () => {
  activePost = null;
  editingPost = null;
  renderList(searchInput.value);
  showView("list");
});

newPostBtn.addEventListener("click", () => openEditor());

searchInput.addEventListener("input", () => renderList(searchInput.value));

backFromPost.addEventListener("click", () => showView("list"));

editPostBtn.addEventListener("click", () => {
  if (activePost) openEditor(activePost);
});

deletePostBtn.addEventListener("click", () => {
  if (!activePost) return;
  posts = posts.filter(p => p.id !== activePost.id);
  activePost = null;
  renderList(searchInput.value);
  showView("list");
});

cancelEditor.addEventListener("click", () => {
  showView(activePost ? "post" : "list");
  editingPost = null;
});

savePostBtn.addEventListener("click", savePost);

/* =====================
   INIT
   ===================== */
renderList();
showView("list");
