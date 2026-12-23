// =============================================================================
// AMS PRODUCTS — SIMPLE ONE-TIME FULL-ACCESS SHOWCASE
// Supports: live admin sync, video demo player, screenshots gallery,
// rich inline images inside descriptions, and configured payment provider badge.
// =============================================================================

(() => {
  let store = window.AMS_STORE;
  if (!store) return;

  const cfg = window.AMS_SUPABASE_CONFIG || {};
  const hasSupabase =
    window.supabase &&
    cfg.url &&
    cfg.anonKey &&
    !cfg.url.includes("YOUR_PROJECT_REF") &&
    !cfg.anonKey.includes("YOUR_SUPABASE_ANON_KEY");
  const sb = hasSupabase
    ? window.supabase.createClient(cfg.url, cfg.anonKey, {
        db: { schema: cfg.schema || "ams_products" }
      })
    : null;

  const loadFromSupabase = async () => {
    if (!sb) return;
    try {
      const [setRes, catRes, provRes, prodRes] = await Promise.all([
        sb.from("store_settings").select("*").eq("id", 1).maybeSingle(),
        sb.from("categories").select("*").order("sort_order", { ascending: true }),
        sb.from("payment_providers").select("code, display_name, is_default, is_enabled"),
        sb.from("products").select("*").eq("is_published", true).order("is_featured", { ascending: false }).order("created_at", { ascending: false })
      ]);

      const settings = setRes.data;
      const cats = catRes.data || [];
      const catMap = Object.fromEntries(cats.map((c) => [c.slug, c.label]));
      const defaultProv = (provRes.data || []).find((p) => p.is_default)?.code || "lemonsqueezy";

      if (prodRes.data && prodRes.data.length) {
        store = {
          brandName: settings?.brand_name || store.brandName,
          tagline: settings?.tagline || store.tagline,
          announcement: settings?.announcement || store.announcement,
          contactEmail: settings?.contact_email || store.contactEmail,
          trendingTags: settings?.trending_tags || store.trendingTags,
          payments: { defaultProvider: defaultProv },
          categories: [{ id: "all", label: "All Products" }, ...cats.map((c) => ({ id: c.slug, label: c.label }))],
          products: prodRes.data.map((p) => ({
            id: p.slug,
            name: p.name,
            shortTitle: p.short_title || p.name,
            category: p.category_slug || "web-apps",
            categoryLabel: catMap[p.category_slug] || p.category_slug || "Software",
            version: p.version || "v1.0.0",
            updatedAt: p.updated_label || "",
            releaseDate: p.release_date || "",
            price: Number(p.price) || 0,
            originalPrice: p.original_price != null ? Number(p.original_price) : null,
            paymentProvider: p.payment_provider || defaultProv,
            rating: Number(p.rating) || 5.0,
            reviews: Number(p.reviews) || 0,
            sales: Number(p.sales) || 0,
            badge: p.badge || "",
            badgeType: p.badge_type || "new",
            featured: Boolean(p.is_featured),
            tagline: p.tagline || "",
            description: p.description_html || p.tagline || "",
            thumbnail: p.thumbnail_url || "",
            demoVideo: p.demo_video_url || "",
            screenshots: Array.isArray(p.screenshots) ? p.screenshots : [],
            gradient: "linear-gradient(135deg, #e0e7ff 0%, #f1f5f9 100%)",
            demoUrl: p.demo_url || "#",
            buyUrl: p.buy_url || "#",
            docsUrl: p.docs_url || p.demo_url || "#",
            fileSize: p.file_size || "25 MB",
            included: p.included_text || "Full source code + docs + updates",
            tags: p.tags || [],
            stack: p.stack || [],
            compatibility: p.compatibility || [],
            features: p.features || [],
            changelog: Array.isArray(p.changelogs) ? p.changelogs : []
          }))
        };
      }
    } catch (err) {
      console.warn("Supabase fetch error, using fallback catalog:", err);
    }
  };

  const state = {
    category: "all",
    search: "",
    tag: "",
    price: "all",
    sort: "featured",
    view: "grid",
    savedOnly: false,
    favorites: new Set(JSON.parse(localStorage.getItem("ams_favorites") || "[]")),
    theme: localStorage.getItem("ams_theme") || "light",
    activeModalId: null,
    activeTab: "overview",
    activeMediaIdx: 0
  };

  // DOM helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const formatPrice = (amount) => (amount === 0 ? "Free" : `$${amount}`);
  const formatSales = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));
  const saveState = () => {
    localStorage.setItem("ams_favorites", JSON.stringify([...state.favorites]));
    localStorage.setItem("ams_theme", state.theme);
  };

  const escapeHtml = (str = "") =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // Minimal safe sanitizer for rich descriptions containing inline images/formatting
  const sanitizeRichHtml = (raw = "") => {
    if (!raw) return "";
    const hasHtml = /<[a-z][\s\S]*>/i.test(raw);
    if (!hasHtml) {
      return raw
        .split(/\n{2,}/)
        .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br/>")}</p>`)
        .join("");
    }
    const tpl = document.createElement("template");
    tpl.innerHTML = raw;
    const blocked = tpl.content.querySelectorAll("script, style, object, embed, form, input, button");
    blocked.forEach((el) => el.remove());
    tpl.content.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = attr.value || "";
        if (name.startsWith("on")) el.removeAttribute(attr.name);
        if ((name === "href" || name === "src") && /^\s*javascript:/i.test(val)) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return tpl.innerHTML;
  };

  // Build embeddable video HTML from uploaded data URL, MP4/WebM, YouTube, Vimeo, or Loom
  const buildVideoEmbed = (url = "") => {
    const clean = url.trim();
    if (!clean) return "";
    const ytMatch = clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      return `<iframe src="https://www.youtube.com/embed/${ytMatch[1]}" title="Product Video Demo" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
    }
    const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      return `<iframe src="https://player.vimeo.com/video/${vimeoMatch[1]}" title="Product Video Demo" allowfullscreen></iframe>`;
    }
    const loomMatch = clean.match(/loom\.com\/share\/([A-Za-z0-9]+)/);
    if (loomMatch) {
      return `<iframe src="https://www.loom.com/embed/${loomMatch[1]}" title="Product Video Demo" allowfullscreen></iframe>`;
    }
    return `<video src="${escapeHtml(clean)}" controls playsinline preload="metadata"></video>`;
  };

  const getProductMediaList = (product) => {
    const items = [];
    if (product.thumbnail) {
      items.push({ type: "image", src: product.thumbnail, label: "Cover" });
    }
    if (product.demoVideo) {
      items.push({ type: "video", src: product.demoVideo, label: "Video Demo" });
    }
    if (Array.isArray(product.screenshots)) {
      product.screenshots.forEach((s, i) => {
        if (s && s.trim()) {
          items.push({ type: "image", src: s.trim(), label: `Screen ${i + 1}` });
        }
      });
    }
    return items;
  };

  const getPaymentLabel = (product) => {
    if (product.price === 0) return "";
    const providerKey = product.paymentProvider || store.payments?.defaultProvider || "direct";
    const labels = {
      stripe: "Stripe Checkout",
      razorpay: "Razorpay",
      lemonsqueezy: "Lemon Squeezy",
      gumroad: "Gumroad",
      dodo: "Dodo Payments",
      custom: "Instant Checkout",
      direct: "Secure Checkout"
    };
    return labels[providerKey] || "Secure Checkout";
  };

  const toast = (msg) => {
    const container = $("#toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2600);
  };

  const applyTheme = () => {
    document.documentElement.setAttribute("data-theme", state.theme);
  };

  const initBrand = () => {
    $("#brandName").textContent = store.brandName;
    $("#brandTagline").textContent = store.tagline;
    $("#announcementText").textContent = store.announcement;
    $("#footerYear").textContent = new Date().getFullYear();

    if (store.contactEmail) {
      const mailto = `mailto:${store.contactEmail}`;
      $("#headerContactBtn").href = mailto;
      $("#footerEmail").href = mailto;
      $("#footerCustomSetup").href = `${mailto}?subject=${encodeURIComponent("Custom Setup Inquiry")}`;
    }

    const totalSales = store.products.reduce((acc, p) => acc + (Number(p.sales) || 0), 0);
    const avgRating = store.products.length
      ? (store.products.reduce((acc, p) => acc + (Number(p.rating) || 0), 0) / store.products.length).toFixed(1)
      : "5.0";
    $("#statProducts").textContent = `${store.products.length}`;
    $("#statDownloads").textContent = `${formatSales(totalSales)}+`;
    $("#statRating").textContent = `${avgRating} / 5`;
  };

  const renderCategories = () => {
    const select = $("#heroCategorySelect");
    select.innerHTML = store.categories
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`)
      .join("");

    const tabs = $("#categoryTabs");
    tabs.innerHTML = store.categories
      .map((c) => {
        const count =
          c.id === "all"
            ? store.products.length
            : store.products.filter((p) => p.category === c.id).length;
        return `<button class="cat-tab ${state.category === c.id ? "active" : ""}" data-cat="${escapeHtml(c.id)}" role="tab" aria-selected="${state.category === c.id}">
          ${escapeHtml(c.label)}<span class="tab-count">${count}</span>
        </button>`;
      })
      .join("");
  };

  const renderTrendingTags = () => {
    $("#trendingTags").innerHTML = (store.trendingTags || [])
      .map(
        (t) =>
          `<button type="button" class="tag-pill ${state.tag === t ? "active" : ""}" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`
      )
      .join("");
  };

  const renderSpotlight = () => {
    const featured = store.products.find((p) => p.featured) || store.products[0];
    if (!featured) return;
    $("#spotlightCard").innerHTML = `
      <div class="spotlight-media" data-open-modal="${escapeHtml(featured.id)}" style="background: ${featured.gradient || "#e2e8f0"}">
        <img src="${escapeHtml(featured.thumbnail)}" alt="${escapeHtml(featured.name)}" onerror="this.style.opacity='0'" />
        <div class="spotlight-badge-overlay">
          <span class="badge badge-featured">Flagship</span>
          ${featured.badge ? `<span class="badge badge-${escapeHtml(featured.badgeType || "new")}">${escapeHtml(featured.badge)}</span>` : ""}
          ${featured.demoVideo ? `<span class="badge badge-updated">&#9654; Video</span>` : ""}
        </div>
      </div>
      <div class="spotlight-body">
        <div class="spotlight-meta">
          <span class="category-label">${escapeHtml(featured.categoryLabel)}</span>
          <span class="version-pill">${escapeHtml(featured.version)}</span>
          <span class="rating-group"><span class="star">&#9733;</span> ${featured.rating} <span class="rating-count">(${featured.reviews})</span></span>
          <span class="rating-count">&bull; ${formatSales(featured.sales)} downloads</span>
        </div>
        <h2>${escapeHtml(featured.name)}</h2>
        <p>${escapeHtml(featured.tagline)}</p>
        <ul class="spotlight-highlights">
          ${(featured.features || []).slice(0, 3).map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
        </ul>
        <div class="spotlight-footer">
          <div class="price-group">
            <span class="price-current ${featured.price === 0 ? "free" : ""}">${formatPrice(featured.price)}</span>
            ${featured.originalPrice ? `<span class="price-old">$${featured.originalPrice}</span>` : ""}
            <span class="rating-count" style="font-size:0.76rem;">one-time</span>
          </div>
          <div class="card-actions">
            <a href="${escapeHtml(featured.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Live Demo &#8599;</a>
            <button class="btn btn-ghost" data-open-modal="${escapeHtml(featured.id)}">Details</button>
            <a href="${escapeHtml(featured.buyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${featured.price === 0 ? "Download Free" : "Buy Now"}</a>
          </div>
        </div>
      </div>
    `;
  };

  const getFilteredProducts = () => {
    const q = state.search.trim().toLowerCase();
    let list = store.products.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.savedOnly && !state.favorites.has(p.id)) return false;
      if (state.tag) {
        const hay = [...(p.tags || []), ...(p.stack || []), p.categoryLabel, p.name].join(" ").toLowerCase();
        if (!hay.includes(state.tag.toLowerCase())) return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.tagline,
          p.description,
          p.categoryLabel,
          p.version,
          ...(p.tags || []),
          ...(p.stack || [])
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.price === "free" && p.price !== 0) return false;
      if (state.price === "under-40" && !(p.price > 0 && p.price < 40)) return false;
      if (state.price === "40-60" && !(p.price >= 40 && p.price <= 60)) return false;
      if (state.price === "over-60" && !(p.price > 60)) return false;
      return true;
    });

    switch (state.sort) {
      case "sales":
        list.sort((a, b) => b.sales - a.sales);
        break;
      case "newest":
        list.sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
        break;
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.sales - a.sales);
    }
    return list;
  };

  const renderActiveFilters = () => {
    const bar = $("#activeFilters");
    const pills = [];
    if (state.search.trim()) pills.push({ label: `Search: "${state.search.trim()}"`, key: "search" });
    if (state.tag) pills.push({ label: `Tag: ${state.tag}`, key: "tag" });
    if (state.category !== "all") {
      const cat = store.categories.find((c) => c.id === state.category);
      pills.push({ label: cat ? cat.label : state.category, key: "category" });
    }
    if (state.price !== "all") pills.push({ label: `Price: ${state.price}`, key: "price" });
    if (state.savedOnly) pills.push({ label: "Saved Favorites", key: "savedOnly" });

    if (!pills.length) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }

    bar.hidden = false;
    bar.innerHTML =
      pills
        .map(
          (p) =>
            `<span class="active-pill">${escapeHtml(p.label)} <button data-clear-filter="${p.key}" aria-label="Remove filter">&times;</button></span>`
        )
        .join("") + `<button class="clear-all-link" id="inlineResetBtn">Clear all</button>`;
  };

  const renderProducts = () => {
    const list = getFilteredProducts();
    const grid = $("#productsGrid");
    const empty = $("#emptyState");

    grid.classList.toggle("list-view", state.view === "list");
    $("#resultsSummary").textContent =
      list.length === store.products.length
        ? `Showing all ${list.length} products — one-time full access`
        : `Showing ${list.length} of ${store.products.length} products`;

    renderActiveFilters();

    if (!list.length) {
      grid.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = list
      .map((p) => {
        const isFav = state.favorites.has(p.id);
        return `
          <article class="product-card" data-id="${escapeHtml(p.id)}">
            <div class="card-thumb" data-open-modal="${escapeHtml(p.id)}" style="background: ${p.gradient || "#e2e8f0"}">
              <img src="${escapeHtml(p.thumbnail)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.style.opacity='0'" />
              <div class="card-badges">
                ${p.badge ? `<span class="badge badge-${escapeHtml(p.badgeType || "new")}">${escapeHtml(p.badge)}</span>` : ""}
                ${p.demoVideo ? `<span class="badge badge-featured">&#9654; Video</span>` : ""}
              </div>
              <button class="fav-btn ${isFav ? "active" : ""}" data-toggle-fav="${escapeHtml(p.id)}" aria-label="${isFav ? "Remove from favorites" : "Save to favorites"}" title="Save product">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
              <div class="card-overlay">
                <a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="overlay-btn demo" onclick="event.stopPropagation()">Live Demo &#8599;</a>
                <button type="button" class="overlay-btn details" data-open-modal="${escapeHtml(p.id)}">Details</button>
              </div>
            </div>

            <div class="card-body">
              <div class="card-top-meta">
                <span class="category-label">${escapeHtml(p.categoryLabel)}</span>
                <span class="version-pill" title="Updated ${escapeHtml(p.updatedAt)}">${escapeHtml(p.version)}</span>
              </div>
              <h3 class="card-title" data-open-modal="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
              <p class="card-desc">${escapeHtml(p.tagline)}</p>
              <div class="card-stack">
                ${(p.stack || []).slice(0, 3).map((s) => `<span class="stack-chip">${escapeHtml(s)}</span>`).join("")}
              </div>
              <div class="card-stats">
                <span class="rating-group">
                  <span class="star">&#9733;</span> ${p.rating}
                  <span class="rating-count">(${p.reviews})</span>
                </span>
                <span>${formatSales(p.sales)} downloads &bull; ${escapeHtml((p.updatedAt || "").split(",")[0])}</span>
              </div>
            </div>

            <div class="card-footer">
              <div class="price-group">
                <span class="price-current ${p.price === 0 ? "free" : ""}">${formatPrice(p.price)}</span>
                ${p.originalPrice ? `<span class="price-old">$${p.originalPrice}</span>` : ""}
              </div>
              <div class="card-actions">
                <a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" title="Open Live Demo">Demo &#8599;</a>
                <button class="btn btn-ghost" data-open-modal="${escapeHtml(p.id)}" title="View full details">Details</button>
                <a href="${escapeHtml(p.buyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${p.price === 0 ? "Get Free" : "Buy"}</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  };

  const syncUI = () => {
    const savedBadge = $("#savedCount");
    savedBadge.textContent = state.favorites.size;
    savedBadge.hidden = state.favorites.size === 0;

    $("#toggleSavedOnlyBtn").classList.toggle("active", state.savedOnly);
    $("#heroCategorySelect").value = state.category;

    $$(".cat-tab").forEach((el) => {
      const active = el.dataset.cat === state.category;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active);
    });
    $$(".main-nav .nav-link").forEach((el) => {
      el.classList.toggle("active", el.dataset.navCat === state.category);
    });
  };

  // Product Detail Modal (Gallery + Video Demo + Rich Description)
  const renderProductModal = () => {
    const product = store.products.find((p) => p.id === state.activeModalId);
    if (!product) return;

    const isFav = state.favorites.has(product.id);
    const mediaList = getProductMediaList(product);
    if (state.activeMediaIdx >= mediaList.length) state.activeMediaIdx = 0;
    const activeMedia = mediaList[state.activeMediaIdx] || { type: "image", src: product.thumbnail };

    const stageHtml =
      activeMedia.type === "video"
        ? buildVideoEmbed(activeMedia.src)
        : `<img src="${escapeHtml(activeMedia.src)}" alt="${escapeHtml(product.name)}" onerror="this.style.opacity='0'" />`;

    const galleryStripHtml =
      mediaList.length > 1
        ? `<div class="gallery-strip">
            ${mediaList
              .map((m, idx) => {
                if (m.type === "video") {
                  return `<button type="button" class="gallery-thumb ${idx === state.activeMediaIdx ? "active" : ""}" data-media-idx="${idx}" title="Watch Video Demo">
                    <img src="${escapeHtml(product.thumbnail)}" alt="Video Demo" />
                    <span class="gallery-video-badge">&#9654; Video</span>
                  </button>`;
                }
                return `<button type="button" class="gallery-thumb ${idx === state.activeMediaIdx ? "active" : ""}" data-media-idx="${idx}" title="${escapeHtml(m.label)}">
                  <img src="${escapeHtml(m.src)}" alt="${escapeHtml(m.label)}" />
                </button>`;
              })
              .join("")}
          </div>`
        : "";

    let tabContent = "";
    if (state.activeTab === "overview") {
      tabContent = `
        <div class="rich-description">${sanitizeRichHtml(product.description)}</div>
        ${
          (product.features || []).length
            ? `<h4 style="margin: 18px 0 10px; font-size: 0.95rem;">Key Highlights</h4>
               <ul class="modal-feature-list">
                 ${product.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
               </ul>`
            : ""
        }
      `;
    } else if (state.activeTab === "specs") {
      tabContent = `
        <div class="spec-grid">
          <div class="spec-box">
            <h4>Tech Stack</h4>
            <div class="chip-list">
              ${(product.stack || []).map((s) => `<span class="stack-chip">${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>
          <div class="spec-box">
            <h4>Compatibility</h4>
            <div class="chip-list">
              ${(product.compatibility || []).map((c) => `<span class="stack-chip">${escapeHtml(c)}</span>`).join("")}
            </div>
          </div>
          <div class="spec-box">
            <h4>Tags</h4>
            <div class="chip-list">
              ${(product.tags || []).map((t) => `<span class="stack-chip">${escapeHtml(t)}</span>`).join("")}
            </div>
          </div>
          <div class="spec-box">
            <h4>Archive &amp; Included</h4>
            <p style="margin:0; font-size:0.83rem;">Package size: <strong>${escapeHtml(product.fileSize)}</strong><br/>${escapeHtml(product.included)}</p>
          </div>
        </div>
      `;
    } else {
      tabContent = (product.changelog || [])
        .map(
          (entry) => `
          <div class="changelog-item">
            <div class="changelog-head">
              <span class="version-pill">${escapeHtml(entry.version)}</span>
              <span>${escapeHtml(entry.date)}</span>
            </div>
            <ul>
              ${(entry.notes || []).map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
            </ul>
          </div>
        `
        )
        .join("");
    }

    const paymentLabel = getPaymentLabel(product);

    $("#productModalContent").innerHTML = `
      <div class="modal-grid">
        <div class="modal-main">
          <div class="modal-thumb" style="background: ${product.gradient || "#0f172a"}">
            ${stageHtml}
          </div>
          ${galleryStripHtml}
          <div class="modal-tabs" role="tablist">
            <button class="modal-tab ${state.activeTab === "overview" ? "active" : ""}" data-modal-tab="overview">Overview</button>
            <button class="modal-tab ${state.activeTab === "specs" ? "active" : ""}" data-modal-tab="specs">Tech &amp; Specs</button>
            <button class="modal-tab ${state.activeTab === "changelog" ? "active" : ""}" data-modal-tab="changelog">Changelog (${escapeHtml(product.version)})</button>
          </div>
          <div class="modal-panel">${tabContent}</div>
        </div>

        <aside class="modal-sidebar">
          <div class="spotlight-meta">
            <span class="category-label">${escapeHtml(product.categoryLabel)}</span>
            <span class="version-pill">${escapeHtml(product.version)}</span>
            ${product.badge ? `<span class="badge badge-${escapeHtml(product.badgeType || "new")}">${escapeHtml(product.badge)}</span>` : ""}
          </div>
          <h2 id="modalTitle">${escapeHtml(product.name)}</h2>
          <p class="modal-tagline">${escapeHtml(product.tagline)}</p>

          <div style="padding:16px; border-radius:12px; border:1px solid var(--border); background:var(--bg-elevated);">
            <div class="price-group" style="margin-bottom:4px;">
              <span class="price-current ${product.price === 0 ? "free" : ""}" style="font-size:2rem;">${formatPrice(product.price)}</span>
              ${product.originalPrice ? `<span class="price-old" style="font-size:1rem;">$${product.originalPrice}</span>` : ""}
            </div>
            <small style="color:var(--text-muted); font-size:0.8rem;">
              ${product.price === 0 ? "Free download — full source code included" : "One-time payment &bull; Full access &amp; instant download"}
            </small>
          </div>

          <div class="modal-cta-stack">
            <a href="${escapeHtml(product.buyUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg btn-block">
              ${product.price === 0 ? "Download Free &#8599;" : `Buy Now &mdash; $${product.price} &#8599;`}
            </a>
            ${paymentLabel ? `<div class="payment-trust-note">&#128274; Powered by ${escapeHtml(paymentLabel)}</div>` : ""}
            <a href="${escapeHtml(product.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-block">
              Open Live Demo &#8599;
            </a>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <a href="${escapeHtml(product.docsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">Docs &#8599;</a>
              <button class="btn btn-ghost" data-toggle-fav="${escapeHtml(product.id)}">
                ${isFav ? "&#9829; Saved" : "&#9825; Save"}
              </button>
            </div>
          </div>

          <div class="modal-meta-table">
            <div class="meta-row"><span>Rating</span><strong>&#9733; ${product.rating} (${product.reviews} reviews)</strong></div>
            <div class="meta-row"><span>Downloads</span><strong>${(Number(product.sales) || 0).toLocaleString()}</strong></div>
            <div class="meta-row"><span>Last Updated</span><strong>${escapeHtml(product.updatedAt)}</strong></div>
            <div class="meta-row"><span>Latest Version</span><strong>${escapeHtml(product.version)}</strong></div>
            <div class="meta-row"><span>Package Size</span><strong>${escapeHtml(product.fileSize)}</strong></div>
            <div class="meta-row"><span>Included</span><strong>${escapeHtml(product.included)}</strong></div>
          </div>

          <p style="font-size:0.78rem; color:var(--text-muted); text-align:center; margin-top:auto;">
            Need custom setup or changes?
            <a href="mailto:${escapeHtml(store.contactEmail)}?subject=${encodeURIComponent(`Custom Setup: ${product.shortTitle || product.name}`)}" style="color:var(--primary); font-weight:600;">Contact us &rarr;</a>
          </p>
        </aside>
      </div>
    `;
  };

  const openProductModal = (id) => {
    state.activeModalId = id;
    state.activeTab = "overview";
    state.activeMediaIdx = 0;
    renderProductModal();
    $("#productModalBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  };

  const closeProductModal = () => {
    $("#productModalBackdrop").hidden = true;
    state.activeModalId = null;
    document.body.style.overflow = "";
  };

  const toggleFavorite = (id) => {
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      toast("Removed from saved favorites");
    } else {
      state.favorites.add(id);
      toast("Saved to favorites");
    }
    saveState();
    syncUI();
    renderProducts();
    if (state.activeModalId === id) renderProductModal();
  };

  const resetFilters = () => {
    state.category = "all";
    state.search = "";
    state.tag = "";
    state.price = "all";
    state.savedOnly = false;
    $("#searchInput").value = "";
    $("#priceFilter").value = "all";
    renderTrendingTags();
    syncUI();
    renderProducts();
  };

  // Event delegation
  document.addEventListener("click", (e) => {
    const target = e.target;

    const catNav = target.closest("[data-nav-cat]");
    if (catNav) {
      state.category = catNav.dataset.navCat;
      syncUI();
      renderProducts();
    }

    const catTab = target.closest(".cat-tab");
    if (catTab) {
      state.category = catTab.dataset.cat;
      syncUI();
      renderProducts();
    }

    const tagBtn = target.closest("[data-tag]");
    if (tagBtn) {
      const t = tagBtn.dataset.tag;
      state.tag = state.tag === t ? "" : t;
      renderTrendingTags();
      renderProducts();
      $("#catalog").scrollIntoView({ behavior: "smooth" });
    }

    const favBtn = target.closest("[data-toggle-fav]");
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.toggleFav);
      return;
    }

    const mediaThumb = target.closest("[data-media-idx]");
    if (mediaThumb) {
      state.activeMediaIdx = Number(mediaThumb.dataset.mediaIdx);
      renderProductModal();
      return;
    }

    const openModalEl = target.closest("[data-open-modal]");
    if (openModalEl) {
      openProductModal(openModalEl.dataset.openModal);
      return;
    }

    const modalTab = target.closest("[data-modal-tab]");
    if (modalTab) {
      state.activeTab = modalTab.dataset.modalTab;
      renderProductModal();
      return;
    }

    const clearFilterBtn = target.closest("[data-clear-filter]");
    if (clearFilterBtn) {
      const k = clearFilterBtn.dataset.clearFilter;
      if (k === "search") {
        state.search = "";
        $("#searchInput").value = "";
      } else if (k === "tag") {
        state.tag = "";
        renderTrendingTags();
      } else if (k === "category") {
        state.category = "all";
      } else if (k === "price") {
        state.price = "all";
        $("#priceFilter").value = "all";
      } else if (k === "savedOnly") {
        state.savedOnly = false;
      }
      syncUI();
      renderProducts();
    }

    if (target.id === "inlineResetBtn" || target.id === "resetFiltersBtn") {
      resetFilters();
    }
  });

  $("#searchInput").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });
  $("#heroCategorySelect").addEventListener("change", (e) => {
    state.category = e.target.value;
    syncUI();
    renderProducts();
  });
  $("#heroSearchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    renderProducts();
    $("#catalog").scrollIntoView({ behavior: "smooth" });
  });
  $("#priceFilter").addEventListener("change", (e) => {
    state.price = e.target.value;
    renderProducts();
  });
  $("#sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });
  $("#gridViewBtn").addEventListener("click", () => {
    state.view = "grid";
    $("#gridViewBtn").classList.add("active");
    $("#listViewBtn").classList.remove("active");
    renderProducts();
  });
  $("#listViewBtn").addEventListener("click", () => {
    state.view = "list";
    $("#listViewBtn").classList.add("active");
    $("#gridViewBtn").classList.remove("active");
    renderProducts();
  });
  $("#toggleSavedOnlyBtn").addEventListener("click", () => {
    state.savedOnly = !state.savedOnly;
    syncUI();
    renderProducts();
  });
  $("#openSavedBtn").addEventListener("click", () => {
    state.savedOnly = !state.savedOnly;
    syncUI();
    renderProducts();
    $("#catalog").scrollIntoView({ behavior: "smooth" });
  });
  $("#themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    applyTheme();
    saveState();
  });
  $("#closeAnnouncement").addEventListener("click", () => {
    $("#announcementBar").style.display = "none";
  });
  $("#closeProductModal").addEventListener("click", closeProductModal);
  $("#productModalBackdrop").addEventListener("click", (e) => {
    if (e.target === $("#productModalBackdrop")) closeProductModal();
  });
  $("#newsletterForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#newsletterEmail").value.trim();
    if (!email) return;
    if (sb) {
      const { error } = await sb.from("newsletter_subscribers").insert({ email });
      if (error && error.code !== "23505") {
        toast(`Could not subscribe: ${error.message}`);
        return;
      }
    }
    toast(`Subscribed ${email} for AMS release alerts!`);
    e.target.reset();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      $("#searchInput").focus();
      $("#searchInput").select();
    } else if (e.key === "Escape" && !$("#productModalBackdrop").hidden) {
      closeProductModal();
    }
  });

  // Boot (fetches live from Supabase if configured)
  (async () => {
    applyTheme();
    await loadFromSupabase();
    initBrand();
    renderCategories();
    renderTrendingTags();
    renderSpotlight();
    syncUI();
    renderProducts();
  })();
})();
