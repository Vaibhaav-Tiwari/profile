// Hover cards for links in the post. Data for outside links is baked in at build time
// (<script id="link-previews"> from post/build_site.py); links to a section of this page preview that section.
(() => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;   // no hover on touch screens
  const data = JSON.parse(document.getElementById("link-previews")?.textContent || "{}");
  const card = Object.assign(document.createElement("div"), { className: "link-card", role: "tooltip" });
  document.body.append(card);
  let showTimer, hideTimer, current;

  const host = (u) => new URL(u).hostname.replace(/^www\./, "");
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text || "" });

  function fill(a) {
    card.replaceChildren();
    const href = a.getAttribute("href");
    let d;
    if (href.startsWith("#")) {
      const target = document.getElementById(decodeURIComponent(href.slice(1)));
      if (!target) return false;
      let next = target.nextElementSibling;
      while (next && next.tagName !== "P") next = next.nextElementSibling;
      d = { site: "On this page", title: target.textContent, description: next?.textContent || "" };
    } else {
      d = data[a.href] || data[href];
      if (!d) return false;
    }
    if (d.image) {
      const img = el("img", "link-card-img"); img.src = d.image; img.alt = ""; img.decoding = "async";
      img.onerror = () => img.remove();
      card.append(img);
    }
    const body = el("div", "link-card-body");
    const site = el("div", "link-card-site", d.site || host(a.href));
    if (!href.startsWith("#")) {
      const fav = el("img", "link-card-fav"); fav.alt = "";
      fav.src = new URL("/favicon.ico", a.href).href; fav.onerror = () => fav.remove();
      site.prepend(fav);
    }
    body.append(site, el("div", "link-card-title", d.title || a.href.replace(/^https?:\/\//, "")));
    if (d.description) body.append(el("div", "link-card-desc", d.description));
    card.append(body);
    return true;
  }

  function place(a) {
    const r = a.getClientRects()[0] || a.getBoundingClientRect(), gap = 10, w = card.offsetWidth, h = card.offsetHeight;
    const left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12));
    const below = r.bottom + gap + h < innerHeight || r.top - gap - h < 0;
    card.style.left = `${left}px`;
    card.style.top = `${below ? r.bottom + gap : r.top - gap - h}px`;
    card.style.transformOrigin = `${r.left + r.width / 2 - left}px ${below ? "0" : "100%"}`;
    card.dataset.side = below ? "below" : "above";
  }

  function show(a) {
    clearTimeout(hideTimer);
    if (current === a && card.classList.contains("on")) return;
    clearTimeout(showTimer);
    showTimer = setTimeout(() => {
      if (!fill(a)) return;
      current = a;
      card.classList.remove("on"); place(a);
      requestAnimationFrame(() => card.classList.add("on"));
    }, card.classList.contains("on") ? 60 : 280);          // quick to switch once one card is open
  }

  function hide() {
    clearTimeout(showTimer);
    hideTimer = setTimeout(() => { card.classList.remove("on"); current = null; }, 120);
  }

  document.querySelectorAll(".post a[href], .post-meta a[href]").forEach((a) => {
    if (a.closest("figure")) return;                       // image links open the full-size image
    a.addEventListener("mouseenter", () => show(a));
    a.addEventListener("mouseleave", hide);
    a.addEventListener("focus", () => show(a));
    a.addEventListener("blur", hide);
  });
  card.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  card.addEventListener("mouseleave", hide);
  addEventListener("scroll", () => { if (current) place(current); }, { passive: true });
})();
