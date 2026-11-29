
/* ==========================================================
   Technical Writeups & Research
   Main JavaScript
   ========================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

  initWriteupListing();
  initCodeCopy();
  initTableOfContents();

});


/* ==========================================================
   01. Writeup Listing
   Search, Category Filtering & Pagination
   ========================================================== */

function initWriteupListing() {

  const writeupList = document.getElementById("writeup-list");
  const pagination = document.getElementById("pagination");
  const searchInput = document.getElementById("search-input");
  const noResults = document.getElementById("no-results");

  const filterButtons = Array.from(
    document.querySelectorAll(".filter-btn[data-category]")
  );

  // Only initialise on pages containing a writeup listing.
  if (!writeupList || !pagination) {
    return;
  }

  const listItems = Array.from(writeupList.children)
    .filter(item => item.matches("li"));

  const itemsPerPage = 5;

  const validCategories = new Set([
    "all",
    ...filterButtons.map(button => button.dataset.category)
  ]);

  let currentPage = 1;
  let currentCategory = "all";
  let searchTerm = "";
  let filteredItems = [];

  // Cache searchable content for each article.
  const writeups = listItems.map(item => ({

    element: item,

    categories: (item.dataset.category || "")
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean),

    searchableText: [
      item.textContent,
      item.dataset.category || "",
      item.dataset.tags || ""
    ]
      .join(" ")
      .toLowerCase()
      .replace(/\s+/g, " ")

  }));


  /* --------------------------------------------------------
     Read URL Parameters
     -------------------------------------------------------- */

  function readURLState() {

    const params = new URLSearchParams(
      window.location.search
    );

    const requestedCategory = (
      params.get("category") || "all"
    ).toLowerCase();

    currentCategory = validCategories.has(requestedCategory)
      ? requestedCategory
      : "all";

    searchTerm = (params.get("q") || "").trim();

    const requestedPage = Number(params.get("page"));

    currentPage =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    if (searchInput) {
      searchInput.value = searchTerm;
    }

    updateFilterButtons();

  }


  /* --------------------------------------------------------
     Update URL Parameters
     -------------------------------------------------------- */

  function updateURLState(mode = "replace") {

    const url = new URL(window.location.href);

    // Only retain a page parameter when necessary.
    if (currentPage > 1) {
      url.searchParams.set("page", currentPage);
    } else {
      url.searchParams.delete("page");
    }

    // Only retain a category when a filter is active.
    if (currentCategory !== "all") {
      url.searchParams.set("category", currentCategory);
    } else {
      url.searchParams.delete("category");
    }

    // Retain the current search term.
    if (searchTerm) {
      url.searchParams.set("q", searchTerm);
    } else {
      url.searchParams.delete("q");
    }

    if (url.href === window.location.href) {
      return;
    }

    if (mode === "push") {
      window.history.pushState(null, "", url.href);
    } else {
      window.history.replaceState(null, "", url.href);
    }

  }


  /* --------------------------------------------------------
     Filter Writeups
     -------------------------------------------------------- */

  function filterWriteups() {

    const searchWords = searchTerm
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    filteredItems = writeups
      .filter(writeup => {

        const matchesCategory =
          currentCategory === "all" ||
          writeup.categories.includes(currentCategory);

        const matchesSearch = searchWords.every(word =>
          writeup.searchableText.includes(word)
        );

        return matchesCategory && matchesSearch;

      })
      .map(writeup => writeup.element);

  }


  /* --------------------------------------------------------
     Update Category Buttons
     -------------------------------------------------------- */

  function updateFilterButtons() {

    filterButtons.forEach(button => {

      const isActive =
        button.dataset.category === currentCategory;

      button.classList.toggle("active", isActive);

      button.setAttribute(
        "aria-pressed",
        String(isActive)
      );

    });

  }


  /* --------------------------------------------------------
     Display Current Page
     -------------------------------------------------------- */

  function renderPage(historyMode = "replace") {

    const totalItems = filteredItems.length;

    const totalPages = Math.max(
      1,
      Math.ceil(totalItems / itemsPerPage)
    );

    currentPage = Math.min(
      Math.max(currentPage, 1),
      totalPages
    );

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;

    const visibleItems = new Set(
      filteredItems.slice(start, end)
    );

    // Hide articles that do not belong to the current page.
    listItems.forEach(item => {
      item.hidden = !visibleItems.has(item);
    });

    // Display the empty results message when required.
    if (noResults) {
      noResults.hidden = totalItems !== 0;
    }

    writeupList.hidden = totalItems === 0;

    renderPagination(totalPages);

    updateURLState(historyMode);

  }


  /* --------------------------------------------------------
     Apply Search & Category Filters
     -------------------------------------------------------- */

  function applyFilters(historyMode = "replace") {

    filterWriteups();
    updateFilterButtons();
    renderPage(historyMode);

  }


  /* --------------------------------------------------------
     Change Page
     -------------------------------------------------------- */

  function changePage(page) {

    currentPage = page;

    renderPage("push");

    // Restore keyboard focus after rebuilding pagination.
    const activeButton = pagination.querySelector(
      '[aria-current="page"]'
    );

    if (activeButton) {
      activeButton.focus({ preventScroll: true });
    }

    // Respect the user's reduced-motion preference.
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const scrollTarget =
      searchInput || writeupList;

    scrollTarget.scrollIntoView({

      behavior: reducedMotion ? "auto" : "smooth",

      block: "start"

    });

  }


  /* --------------------------------------------------------
     Render Pagination
     -------------------------------------------------------- */

  function renderPagination(totalPages) {

    pagination.replaceChildren();

    // Pagination is unnecessary for zero or one page.
    if (totalPages <= 1) {

      pagination.hidden = true;

      return;

    }

    pagination.hidden = false;


    // Previous button.
    const prevButton = createPaginationButton({

      text: "« Prev",
      className: "page-btn prev-btn",
      label: "Previous page",
      disabled: currentPage === 1,

      onClick: () => changePage(currentPage - 1)

    });

    pagination.appendChild(prevButton);


    // Numbered page buttons.
    const pageNumbers = getPageNumbers(
      currentPage,
      totalPages
    );

    pageNumbers.forEach(page => {

      if (page === "...") {

        pagination.appendChild(createEllipsis());

        return;

      }

      const isCurrent = page === currentPage;

      const button = createPaginationButton({

        text: String(page),
        className: "page-number",
        label: `Page ${page}`,
        disabled: false,

        onClick: () => {

          if (!isCurrent) {
            changePage(page);
          }

        }

      });

      if (isCurrent) {

        button.classList.add("active");

        button.setAttribute(
          "aria-current",
          "page"
        );

      }

      pagination.appendChild(button);

    });


    // Next button.
    const nextButton = createPaginationButton({

      text: "Next »",
      className: "page-btn next-btn",
      label: "Next page",
      disabled: currentPage === totalPages,

      onClick: () => changePage(currentPage + 1)

    });

    pagination.appendChild(nextButton);

  }


  /* --------------------------------------------------------
     Calculate Visible Page Numbers
     -------------------------------------------------------- */

  function getPageNumbers(current, total) {

    if (total <= 7) {

      return Array.from(
        { length: total },
        (_, index) => index + 1
      );

    }

    if (current <= 4) {

      return [
        1,
        2,
        3,
        4,
        5,
        "...",
        total
      ];

    }

    if (current >= total - 3) {

      return [
        1,
        "...",
        total - 4,
        total - 3,
        total - 2,
        total - 1,
        total
      ];

    }

    return [
      1,
      "...",
      current - 1,
      current,
      current + 1,
      "...",
      total
    ];

  }


  /* --------------------------------------------------------
     Create Pagination Button
     -------------------------------------------------------- */

  function createPaginationButton(options) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = options.className;
    button.textContent = options.text;
    button.disabled = options.disabled;

    button.setAttribute(
      "aria-label",
      options.label
    );

    button.addEventListener(
      "click",
      options.onClick
    );

    return button;

  }


  /* --------------------------------------------------------
     Create Pagination Ellipsis
     -------------------------------------------------------- */

  function createEllipsis() {

    const span = document.createElement("span");

    span.className = "ellipsis";
    span.textContent = "…";

    span.setAttribute(
      "aria-hidden",
      "true"
    );

    return span;

  }


  /* --------------------------------------------------------
     Search Event
     -------------------------------------------------------- */

  if (searchInput) {

    searchInput.addEventListener("input", event => {

      searchTerm = event.target.value.trim();

      currentPage = 1;

      applyFilters("replace");

    });

  }


  /* --------------------------------------------------------
     Category Filter Events
     -------------------------------------------------------- */

  filterButtons.forEach(button => {

    button.addEventListener("click", () => {

      const selectedCategory =
        button.dataset.category;

      if (selectedCategory === currentCategory) {
        return;
      }

      currentCategory = selectedCategory;

      currentPage = 1;

      applyFilters("push");

    });

  });


  /* --------------------------------------------------------
     Browser Back & Forward Navigation
     -------------------------------------------------------- */

  window.addEventListener("popstate", () => {

    readURLState();

    applyFilters("replace");

  });


  /* --------------------------------------------------------
     Initial Render
     -------------------------------------------------------- */

  readURLState();

  applyFilters("replace");

}


/* ==========================================================
   02. Code Block Copy Buttons
   ========================================================== */

function initCodeCopy() {

  const codeBlocks = document.querySelectorAll(
    "main article pre"
  );

  codeBlocks.forEach(pre => {

    const code = pre.querySelector("code");

    if (!code) {
      return;
    }

    // Avoid wrapping existing code components twice.
    if (pre.closest(".code-block")) {
      return;
    }

    const wrapper = document.createElement("div");

    wrapper.className = "code-block";


    /* Code Header */

    const header = document.createElement("div");

    header.className = "code-header";


    /* Language Label */

    const languageLabel = document.createElement("span");

    languageLabel.textContent = getCodeLanguage(code);


    /* Copy Button */

    const copyButton = document.createElement("button");

    copyButton.type = "button";

    copyButton.className = "copy-btn";

    copyButton.textContent = "Copy";

    copyButton.setAttribute(
      "aria-label",
      "Copy code to clipboard"
    );

    copyButton.setAttribute(
      "aria-live",
      "polite"
    );

    let resetTimer;


    /* Copy Event */

    copyButton.addEventListener("click", async () => {

      window.clearTimeout(resetTimer);

      try {

        await copyToClipboard(code.textContent);

        copyButton.textContent = "Copied!";

        copyButton.setAttribute(
          "aria-label",
          "Code copied to clipboard"
        );

      } catch (error) {

        copyButton.textContent = "Copy failed";

        copyButton.setAttribute(
          "aria-label",
          "Unable to copy code"
        );

        console.warn(
          "Unable to copy code:",
          error
        );

      }

      resetTimer = window.setTimeout(() => {

        copyButton.textContent = "Copy";

        copyButton.setAttribute(
          "aria-label",
          "Copy code to clipboard"
        );

      }, 2000);

    });


    /* Assemble Code Component */

    header.append(
      languageLabel,
      copyButton
    );

    pre.before(wrapper);

    wrapper.append(
      header,
      pre
    );

  });

}


/* ==========================================================
   03. Detect Code Language
   ========================================================== */

function getCodeLanguage(code) {

  const languageClass = Array.from(
    code.classList
  ).find(className =>
    className.startsWith("language-")
  );

  if (!languageClass) {
    return "Code";
  }

  const language = languageClass
    .replace("language-", "")
    .toLowerCase();

  const languageNames = {

    bash: "Bash",
    sh: "Shell",
    shell: "Shell",
    powershell: "PowerShell",
    ps1: "PowerShell",
    python: "Python",
    py: "Python",
    javascript: "JavaScript",
    js: "JavaScript",
    typescript: "TypeScript",
    ts: "TypeScript",
    html: "HTML",
    css: "CSS",
    json: "JSON",
    yaml: "YAML",
    yml: "YAML",
    xml: "XML",
    sql: "SQL",
    terraform: "Terraform",
    hcl: "HCL",
    dockerfile: "Dockerfile",
    c: "C",
    cpp: "C++",
    csharp: "C#",
    plaintext: "Plain text",
    text: "Plain text"

  };

  return languageNames[language] || language;

}


/* ==========================================================
   04. Clipboard Utility
   ========================================================== */

async function copyToClipboard(text) {

  if (!navigator.clipboard || !window.isSecureContext) {

    throw new Error(
      "Clipboard access requires a supported secure context."
    );

  }

  await navigator.clipboard.writeText(text);

}


/* ==========================================================
   05. Active Table of Contents
   ========================================================== */

function initTableOfContents() {

  const toc = document.querySelector(
    ".table-of-contents"
  );

  if (!toc) {
    return;
  }

  const links = Array.from(
    toc.querySelectorAll('a[href^="#"]')
  );

  if (links.length === 0) {
    return;
  }

  const entries = links
    .map(link => {

      let id;

      try {

        id = decodeURIComponent(
          link.getAttribute("href").slice(1)
        );

      } catch {

        return null;

      }

      const section = document.getElementById(id);

      if (!section) {
        return null;
      }

      return {
        link,
        section
      };

    })
    .filter(Boolean);

  if (entries.length === 0) {
    return;
  }

  // Ensure entries follow their order in the document.
  entries.sort((a, b) => {

    if (a.section === b.section) {
      return 0;
    }

    return a.section.compareDocumentPosition(b.section) &
      Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1;

  });

  let scheduled = false;


  /* --------------------------------------------------------
     Update Active Section
     -------------------------------------------------------- */

  function updateActiveSection() {

    const offset = 120;

    let activeEntry = entries[0];

    entries.forEach(entry => {

      if (
        entry.section.getBoundingClientRect().top <= offset
      ) {

        activeEntry = entry;

      }

    });

    // Highlight the final section at the bottom of the page.
    const documentHeight =
      document.documentElement.scrollHeight;

    const atBottom =
      documentHeight > window.innerHeight + 5 &&
      window.scrollY + window.innerHeight >= documentHeight - 5;

    if (atBottom) {

      activeEntry = entries[entries.length - 1];

    }

    entries.forEach(entry => {

      const isActive = entry === activeEntry;

      entry.link.classList.toggle(
        "active",
        isActive
      );

      if (isActive) {

        entry.link.setAttribute(
          "aria-current",
          "location"
        );

      } else {

        entry.link.removeAttribute(
          "aria-current"
        );

      }

    });

    scheduled = false;

  }


  /* --------------------------------------------------------
     Scroll Handler
     -------------------------------------------------------- */

  function scheduleUpdate() {

    if (scheduled) {
      return;
    }

    scheduled = true;

    window.requestAnimationFrame(
      updateActiveSection
    );

  }

  window.addEventListener(
    "scroll",
    scheduleUpdate,
    { passive: true }
  );

  window.addEventListener(
    "resize",
    scheduleUpdate
  );

  window.addEventListener(
    "hashchange",
    scheduleUpdate
  );

  window.addEventListener(
    "load",
    scheduleUpdate
  );

  updateActiveSection();

}
