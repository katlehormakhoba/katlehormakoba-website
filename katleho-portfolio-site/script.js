// Portfolio JS
// - Highlights active nav on scroll
// - Loads repos from GitHub and renders "Projects" cards
// - Each project gets 2 screenshot slots you can fill later
//
// Screenshots:
//   assets/projects/<repo-slug>-1.png
//   assets/projects/<repo-slug>-2.png
//
// Example:
//   assets/projects/Train-Tracking-System-1.png
//   assets/projects/Train-Tracking-System-2.png

const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-link");

function updateActiveNav() {
  const scrollPos = window.scrollY + 120;
  sections.forEach((section) => {
    const top = section.offsetTop;
    const bottom = top + section.offsetHeight;
    const id = section.getAttribute("id");
    if (scrollPos >= top && scrollPos < bottom) {
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
      });
    }
  });
}

window.addEventListener("scroll", updateActiveNav);
window.addEventListener("load", updateActiveNav);

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    const offset = target.offsetTop - 80;
    window.scrollTo({ top: offset, behavior: "smooth" });
  });
});

// dynamic year
document.getElementById("year").textContent = new Date().getFullYear();

// reveal animations
const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  revealElements.forEach((el) => observer.observe(el));
} else {
  revealElements.forEach((el) => el.classList.add("in-view"));
}

/* --------------------------
   Projects (GitHub API)
--------------------------- */

const GH_USER = "katlehormakhoba";
const GH_API = `https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated`;

const projectsGrid = document.getElementById("projectsGrid");
const languageChips = document.getElementById("languageChips");
const projectSearch = document.getElementById("projectSearch");

const modal = document.getElementById("projectModal");
const modalTitle = document.getElementById("modalTitle");
const modalLang = document.getElementById("modalLang");
const modalUpdated = document.getElementById("modalUpdated");
const modalDesc = document.getElementById("modalDesc");
const modalImg1 = document.getElementById("modalImg1");
const modalImg2 = document.getElementById("modalImg2");
const modalRepo = document.getElementById("modalRepo");
const modalHome = document.getElementById("modalHome");

let allRepos = [];
let activeLang = "all";
let searchTerm = "";

// slug to filename-friendly (keeps repo name but strips weird chars)
function toSlug(name) {
  return String(name).replace(/[^a-zA-Z0-9-_]/g, "-");
}

function niceDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function imgPath(repoName, index) {
  return `assets/projects/${toSlug(repoName)}-${index}.png`;
}

function setImgOrPlaceholder(imgEl, path, placeholderText) {
  imgEl.src = path;
  imgEl.onerror = () => {
    imgEl.onerror = null;
    imgEl.src = `https://via.placeholder.com/900x520?text=${encodeURIComponent(placeholderText)}`;
  };
}

function openModal(repo) {
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  modalTitle.textContent = repo.name;
  modalLang.textContent = repo.language || "—";
  modalUpdated.textContent = repo.updated_at ? `Updated: ${niceDate(repo.updated_at)}` : "—";
  modalDesc.textContent = repo.description || "No description yet. (Add one in GitHub — it’ll show up here.)";

  setImgOrPlaceholder(modalImg1, imgPath(repo.name, 1), "Screenshot 1");
  setImgOrPlaceholder(modalImg2, imgPath(repo.name, 2), "Screenshot 2");

  modalRepo.href = repo.html_url;

  if (repo.homepage) {
    modalHome.href = repo.homepage;
    modalHome.style.display = "inline-flex";
  } else {
    modalHome.href = "#";
    modalHome.style.display = "none";
  }
}

function closeModal() {
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

modal.addEventListener("click", (e) => {
  const target = e.target;
  if (target && target.dataset && target.dataset.close === "true") closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.getAttribute("aria-hidden") === "false") closeModal();
});

function buildLangChips(repos) {
  const langSet = new Set();
  repos.forEach((r) => {
    if (r.language) langSet.add(r.language);
  });

  // Keep "All" first; then alphabetical
  const langs = Array.from(langSet).sort((a, b) => a.localeCompare(b));

  // Reset chips
  languageChips.innerHTML = '<button class="chip active" data-lang="all" type="button">All</button>';
  langs.forEach((lang) => {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.type = "button";
    btn.dataset.lang = lang;
    btn.textContent = lang;
    languageChips.appendChild(btn);
  });

  languageChips.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeLang = chip.dataset.lang || "all";
      languageChips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderRepos();
    });
  });
}

function repoMatchesFilters(repo) {
  const name = (repo.name || "").toLowerCase();
  const desc = (repo.description || "").toLowerCase();
  const lang = repo.language || "—";

  const langOk = activeLang === "all" || lang === activeLang;
  const searchOk = !searchTerm || name.includes(searchTerm) || desc.includes(searchTerm);

  return langOk && searchOk;
}

function makeRepoCard(repo) {
  const card = document.createElement("article");
  card.className = "project-card";
  card.dataset.name = repo.name || "";
  card.dataset.lang = repo.language || "";

  const top = document.createElement("div");
  top.className = "project-top";

  const titleRow = document.createElement("div");
  titleRow.className = "project-title";

  const h3 = document.createElement("h3");
  h3.textContent = repo.name;

  const meta = document.createElement("div");
  meta.className = "project-meta";

  const langPill = document.createElement("span");
  langPill.className = "pill strong";
  langPill.textContent = repo.language || "—";

  const updated = document.createElement("span");
  updated.className = "muted small";
  updated.textContent = repo.updated_at ? `Updated ${niceDate(repo.updated_at)}` : "";

  meta.appendChild(langPill);
  meta.appendChild(updated);

  titleRow.appendChild(h3);
  titleRow.appendChild(meta);

  const p = document.createElement("p");
  p.className = "project-desc";
  p.textContent = repo.description || "No description yet. Add one in GitHub 🙂";

  top.appendChild(titleRow);
  top.appendChild(p);

  const images = document.createElement("div");
  images.className = "project-images";

  const img1 = document.createElement("img");
  img1.className = "project-img";
  img1.alt = `${repo.name} screenshot 1`;
  setImgOrPlaceholder(img1, imgPath(repo.name, 1), "Screenshot 1");

  const img2 = document.createElement("img");
  img2.className = "project-img";
  img2.alt = `${repo.name} screenshot 2`;
  setImgOrPlaceholder(img2, imgPath(repo.name, 2), "Screenshot 2");

  images.appendChild(img1);
  images.appendChild(img2);

  const actions = document.createElement("div");
  actions.className = "project-actions";

  const repoBtn = document.createElement("a");
  repoBtn.className = "btn btn-small";
  repoBtn.href = repo.html_url;
  repoBtn.target = "_blank";
  repoBtn.rel = "noreferrer";
  repoBtn.textContent = "Repo";

  const detailsBtn = document.createElement("button");
  detailsBtn.className = "btn btn-small btn-ghost";
  detailsBtn.type = "button";
  detailsBtn.textContent = "Details";
  detailsBtn.addEventListener("click", () => openModal(repo));

  actions.appendChild(repoBtn);
  actions.appendChild(detailsBtn);

  card.appendChild(top);
  card.appendChild(images);
  card.appendChild(actions);

  return card;
}

function clearInjectedCards() {
  // keep the featured first card (static) and remove everything else we injected
  const cards = Array.from(projectsGrid.querySelectorAll(".project-card"));
  cards.forEach((c, idx) => {
    if (idx === 0 && c.classList.contains("featured")) return;
    if (!c.classList.contains("featured")) c.remove();
  });
}

function renderRepos() {
  clearInjectedCards();

  const filtered = allRepos.filter(repoMatchesFilters);

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "muted small";
    empty.textContent = "No projects match this filter.";
    projectsGrid.appendChild(empty);
    return;
  }

  filtered.forEach((repo) => {
    const card = makeRepoCard(repo);
    projectsGrid.appendChild(card);
  });
}

projectSearch.addEventListener("input", (e) => {
  searchTerm = (e.target.value || "").trim().toLowerCase();
  renderRepos();
});

async function loadRepos() {
  try {
    const res = await fetch(GH_API, { headers: { "Accept": "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
    const repos = await res.json();

    // Basic cleanup:
    // - exclude forks (if any)
    // - exclude empty/archived repos? keep archived too, but label with their language
    const cleaned = Array.isArray(repos)
      ? repos.filter((r) => !r.fork).filter((r) => r && r.name)
      : [];

    // Avoid duplicating a potential "card" repo title in the list (since featured exists)
    allRepos = cleaned.filter((r) => !/card\s*trick|21\s*card/i.test(r.name));

    buildLangChips(allRepos);
    renderRepos();
  } catch (err) {
    console.error(err);
    const msg = document.createElement("div");
    msg.className = "muted small";
    msg.textContent = "Couldn’t load GitHub repos right now (rate limit / offline). Refresh or try again later.";
    projectsGrid.appendChild(msg);
  }
}

loadRepos();
