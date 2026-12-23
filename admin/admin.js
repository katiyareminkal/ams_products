// =============================================================================
// AMS PRODUCTS — /admin DASHBOARD (100% SUPABASE — ZERO LOCAL STORAGE)
// Uses Supabase Auth, Database, Public Media Bucket, and Private .zip Bucket.
// =============================================================================

(() => {
  const cfg = window.AMS_SUPABASE_CONFIG || {};
  const isConfigured =
    cfg.url &&
    cfg.anonKey &&
    !cfg.url.includes("YOUR_PROJECT_REF") &&
    !cfg.anonKey.includes("YOUR_SUPABASE_ANON_KEY");

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const escapeHtml = (str = "") =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const slugify = (str = "") =>
    str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);

  const toast = (msg) => {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    $("#toastContainer").appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3000);
  };

  if (!isConfigured) {
    $("#loginError").textContent = "Supabase is not configured yet. Add your URL & anonKey in config/supabase.js.";
    $("#loginError").hidden = false;
    $("#loginSubmitBtn").disabled = true;
    return;
  }

  const sb = window.supabase.createClient(cfg.url, cfg.anonKey, {
    db: { schema: cfg.schema || "ams_products" }
  });
  const MEDIA_BUCKET = cfg.publicMediaBucket || "ams-media";
  const FILES_BUCKET = cfg.privateFilesBucket || "ams-files";

  let categories = [];
  let products = [];
  let orders = [];
  let providers = [];
  let storeSettings = null;
  let draftScreenshots = [];
  let draftChangelog = [];
  let descPreviewMode = false;

  // ---------------- STORAGE UPLOAD HELPERS ----------------
  const uploadPublicMedia = async (file, folder = "images") => {
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false
    });
    if (error) throw error;
    const { data } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  };

  const uploadPrivateDeliverable = async (file, slug) => {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${slug || "product"}/${Date.now()}-${cleanName}`;
    const { error } = await sb.storage.from(FILES_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false
    });
    if (error) throw error;
    return path;
  };

  // ---------------- DATA LOADING ----------------
  const loadAll = async () => {
    const [catRes, prodRes, orderRes, provRes, setRes] = await Promise.all([
      sb.from("categories").select("*").order("sort_order", { ascending: true }),
      sb.from("products").select("*").order("created_at", { ascending: false }),
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("payment_providers").select("*").order("code", { ascending: true }),
      sb.from("store_settings").select("*").eq("id", 1).maybeSingle()
    ]);

    if (catRes.error) toast(`Categories error: ${catRes.error.message}`);
    if (prodRes.error) toast(`Products error: ${prodRes.error.message}`);

    categories = catRes.data || [];
    products = prodRes.data || [];
    orders = orderRes.data || [];
    providers = provRes.data || [];
    storeSettings = setRes.data || {};

    renderCategorySelects();
    renderProductsTable();
    renderOrdersTable();
    renderPaymentsForm();
    renderSettingsForm();
  };

  // ---------------- AUTH ----------------
  const showApp = async (user) => {
    const { data: adminCheck, error: adminErr } = await sb.rpc("is_admin");
    if (adminErr) {
      await sb.auth.signOut();
      $("#loginError").textContent = `Admin check error: ${adminErr.message}`;
      $("#loginError").hidden = false;
      return;
    }
    if (!adminCheck) {
      await sb.auth.signOut();
      $("#loginError").textContent = `Signed in as "${user.email}", but no matching row found in ams_products.admins.`;
      $("#loginError").hidden = false;
      return;
    }
    $("#loginScreen").hidden = true;
    $("#adminShell").hidden = false;
    $("#signedInEmail").textContent = user.email;
    await loadAll();
  };

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#loginError").hidden = true;
    $("#loginSubmitBtn").disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({
      email: $("#loginEmail").value.trim(),
      password: $("#loginPassword").value
    });
    $("#loginSubmitBtn").disabled = false;
    if (error) {
      $("#loginError").textContent = error.message;
      $("#loginError").hidden = false;
      return;
    }
    await showApp(data.user);
  });

  $("#logoutBtn").addEventListener("click", async () => {
    await sb.auth.signOut();
    $("#adminShell").hidden = true;
    $("#loginScreen").hidden = false;
  });

  $("#refreshBtn").addEventListener("click", async () => {
    await loadAll();
    toast("Synced from Supabase");
  });

  // ---------------- TABS ----------------
  $$(".side-link").forEach((btn) =>
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      $$(".side-link").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
      $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
      const titles = {
        products: ["Products Manager", "Stored directly in Supabase Database & Storage — zero localStorage."],
        orders: ["Orders & Downloads", "Track paid purchases and expiring download link usage."],
        payments: ["Payment Methods", "Configure your public gateway settings in Supabase."],
        settings: ["Store Settings", "Update brand name, announcement, contact email & trending tags."]
      };
      $("#pageTitle").textContent = titles[tab][0];
      $("#pageSubtitle").textContent = titles[tab][1];
    })
  );

  // ---------------- RENDERERS ----------------
  const renderCategorySelects = () => {
    const filter = $("#adminCatFilter");
    filter.innerHTML = `<option value="all">All Categories</option>` +
      categories.map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.label)}</option>`).join("");

    $("#prodCategory").innerHTML = categories
      .map((c) => `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.label)}</option>`)
      .join("");
  };

  const renderProductsTable = () => {
    const total = products.length;
    const pub = products.filter((p) => p.is_published).length;
    const revenue = orders.filter((o) => o.status === "paid").reduce((s, o) => s + Number(o.amount || 0), 0);

    $("#navProductsCount").textContent = total;
    $("#navOrdersCount").textContent = orders.length;
    $("#kpiTotal").textContent = total;
    $("#kpiPublished").textContent = pub;
    $("#kpiOrders").textContent = orders.length;
    $("#kpiRevenue").textContent = `$${revenue.toFixed(0)}`;

    const q = ($("#adminSearch").value || "").trim().toLowerCase();
    const cat = $("#adminCatFilter").value || "all";
    const list = products.filter((p) => {
      if (cat !== "all" && p.category_slug !== cat) return false;
      if (q && ![p.name, p.slug, p.version, p.category_slug].join(" ").toLowerCase().includes(q)) return false;
      return true;
    });

    const tbody = $("#productsTableBody");
    $("#tableEmpty").hidden = list.length > 0;
    tbody.innerHTML = list.map((p) => {
      const catLabel = categories.find((c) => c.slug === p.category_slug)?.label || p.category_slug || "—";
      const shotCount = Array.isArray(p.screenshots) ? p.screenshots.length : 0;
      const media = [
        p.demo_video_url ? `<span class="media-badge">&#9654; Video</span>` : "",
        shotCount ? `<span class="media-badge">${shotCount} imgs</span>` : ""
      ].filter(Boolean).join("") || `<span class="muted" style="font-size:0.75rem;">Cover</span>`;

      return `
        <tr>
          <td>
            <div class="prod-cell">
              <img class="prod-thumb" src="${escapeHtml(p.thumbnail_url || "")}" alt="" onerror="this.style.opacity='0.2'" />
              <div><strong>${escapeHtml(p.short_title || p.name)}</strong><small>${escapeHtml(p.slug)}</small></div>
            </div>
          </td>
          <td><span class="pill">${escapeHtml(catLabel)}</span></td>
          <td><span class="pill mono">${escapeHtml(p.version)}</span></td>
          <td>${Number(p.price) === 0 ? `<span class="price-free">Free</span>` : `<strong>$${Number(p.price)}</strong>`}</td>
          <td><div class="media-badges">${media}</div></td>
          <td>${p.download_file_path ? `<span class="media-badge">.zip ready</span>` : `<span class="muted" style="font-size:0.75rem;">External</span>`}</td>
          <td><button class="star-toggle ${p.is_featured ? "active" : ""}" data-feature="${escapeHtml(p.id)}">${p.is_featured ? "&#9733;" : "&#9734;"}</button></td>
          <td class="right">
            <div class="row-actions">
              <button class="btn btn-secondary btn-sm" data-edit="${escapeHtml(p.id)}">Edit</button>
              <button class="btn btn-danger-outline btn-sm" data-delete="${escapeHtml(p.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  };

  const renderOrdersTable = () => {
    const tbody = $("#ordersTableBody");
    $("#ordersEmpty").hidden = orders.length > 0;
    tbody.innerHTML = orders.map((o) => `
      <tr>
        <td><span class="pill mono">${escapeHtml(o.order_number)}</span></td>
        <td>${escapeHtml(o.customer_email)}</td>
        <td>${escapeHtml(o.product_slug || "—")}</td>
        <td><span class="pill">${escapeHtml(o.provider_code)}</span></td>
        <td><strong>$${Number(o.amount || 0).toFixed(2)}</strong></td>
        <td><span class="media-badge">${escapeHtml(o.status)}</span></td>
        <td>${o.downloaded_times || 0}x</td>
      </tr>
    `).join("");
  };

  const renderPaymentsForm = () => {
    $("#paymentProvidersGrid").innerHTML = providers.map((prov) => `
      <div class="provider-card ${prov.is_enabled ? "enabled" : ""}" data-prov-id="${escapeHtml(prov.id)}">
        <div class="provider-head">
          <strong>${escapeHtml(prov.display_name)}</strong>
          <label class="checkbox-label" style="font-size:0.78rem;">
            <input type="checkbox" class="prov-enabled" ${prov.is_enabled ? "checked" : ""} /> Enabled
          </label>
        </div>
        <label class="checkbox-label" style="font-size:0.78rem;">
          <input type="radio" name="defaultProv" class="prov-default" ${prov.is_default ? "checked" : ""} /> Set as Default
        </label>
        <div class="field">
          <label>Mode</label>
          <select class="input select prov-mode">
            <option value="test" ${prov.mode === "test" ? "selected" : ""}>Test</option>
            <option value="live" ${prov.mode === "live" ? "selected" : ""}>Live</option>
          </select>
        </div>
        <div class="field"><label>Public Key / Store ID</label><input class="input mono prov-key" type="text" value="${escapeHtml(prov.public_key || "")}" /></div>
        <div class="field"><label>Checkout Base URL</label><input class="input prov-base" type="text" value="${escapeHtml(prov.checkout_base_url || "")}" /></div>
      </div>
    `).join("");
  };

  const renderSettingsForm = () => {
    $("#setBrandName").value = storeSettings?.brand_name || "";
    $("#setTagline").value = storeSettings?.tagline || "";
    $("#setAnnouncement").value = storeSettings?.announcement || "";
    $("#setEmail").value = storeSettings?.contact_email || "";
    $("#setTrending").value = (storeSettings?.trending_tags || []).join(", ");
  };

  // ---------------- MEDIA & EDITOR HELPERS ----------------
  const updateMediaPreview = (src) => {
    const box = $("#mediaPreviewBox");
    const img = $("#mediaPreviewImg");
    if (src?.trim()) { img.src = src.trim(); box.classList.add("has-img"); }
    else { img.removeAttribute("src"); box.classList.remove("has-img"); }
  };

  const updateVideoPreview = (src) => {
    const vid = $("#videoPreviewEl");
    const ph = $("#videoPlaceholder");
    const clean = (src || "").trim();
    if (!clean) { vid.style.display = "none"; ph.textContent = "No video demo"; ph.style.display = "block"; return; }
    if (/youtube\.com|youtu\.be|vimeo\.com|loom\.com/i.test(clean)) {
      vid.style.display = "none"; ph.textContent = "External video link ready ✓"; ph.style.display = "block"; return;
    }
    vid.src = clean; vid.style.display = "block"; ph.style.display = "none";
  };

  const renderScreenshotsList = () => {
    $("#screenshotsList").innerHTML = draftScreenshots.length
      ? draftScreenshots.map((u, i) => `<div class="shot-card"><img src="${escapeHtml(u)}" alt="" /><button type="button" class="shot-remove" data-remove-shot="${i}">&times;</button></div>`).join("")
      : `<p class="muted" style="grid-column:1/-1; font-size:0.8rem;">No screenshots yet.</p>`;
  };

  const renderChangelogEditor = () => {
    $("#changelogEditor").innerHTML = draftChangelog.length
      ? draftChangelog.map((entry, idx) => `
          <div class="cl-item">
            <div class="cl-head">
              <input class="input mono cl-version" type="text" value="${escapeHtml(entry.version)}" placeholder="v1.0.0" />
              <input class="input cl-date" type="text" value="${escapeHtml(entry.date)}" placeholder="Dec 23, 2026" />
              <button type="button" class="btn btn-danger-outline btn-sm" data-remove-cl="${idx}">Remove</button>
            </div>
            <textarea class="input textarea cl-notes" rows="2">${escapeHtml((entry.notes || []).join("\n"))}</textarea>
          </div>`).join("")
      : `<p class="muted" style="font-size:0.8rem;">No changelog entries yet.</p>`;
  };

  const syncChangelog = () => {
    draftChangelog = $$(".cl-item").map((el) => ({
      version: $(".cl-version", el).value.trim(),
      date: $(".cl-date", el).value.trim(),
      notes: $(".cl-notes", el).value.split("\n").map((s) => s.trim()).filter(Boolean)
    }));
  };

  const insertAtCursor = (ta, snippet) => {
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + snippet.length;
    ta.focus();
  };

  const openEditor = (p = null) => {
    $("#editorTitle").textContent = p ? `Edit: ${p.short_title || p.name}` : "Add New Product";
    $("#prodUuid").value = p?.id || "";
    $("#prodName").value = p?.name || "";
    $("#prodShortTitle").value = p?.short_title || "";
    $("#prodSlug").value = p?.slug || "";
    $("#prodCategory").value = p?.category_slug || categories[0]?.slug || "";
    $("#prodBadge").value = p?.badge ? `${p.badge}|${p.badge_type || "new"}` : "";
    $("#prodFeatured").checked = Boolean(p?.is_featured);
    $("#prodPublished").checked = p ? Boolean(p.is_published) : true;
    $("#prodPrice").value = p?.price ?? 49;
    $("#prodOriginalPrice").value = p?.original_price ?? "";
    $("#prodPaymentProvider").value = p?.payment_provider || "";
    $("#prodBuyUrl").value = p?.buy_url || "https://";
    $("#prodDocsUrl").value = p?.docs_url || "";
    $("#prodDemoUrl").value = p?.demo_url || "https://";
    $("#prodDownloadPath").value = p?.download_file_path || "";
    $("#prodThumbnail").value = p?.thumbnail_url || "";
    updateMediaPreview(p?.thumbnail_url || "");
    $("#prodDemoVideo").value = p?.demo_video_url || "";
    updateVideoPreview(p?.demo_video_url || "");
    draftScreenshots = [...(Array.isArray(p?.screenshots) ? p.screenshots : [])];
    renderScreenshotsList();
    $("#prodTagline").value = p?.tagline || "";
    $("#prodDescription").value = p?.description_html || "";
    $("#prodFeatures").value = (p?.features || []).join("\n");
    $("#prodStack").value = (p?.stack || []).join(", ");
    $("#prodCompatibility").value = (p?.compatibility || []).join(", ");
    $("#prodTags").value = (p?.tags || []).join(", ");
    $("#prodVersion").value = p?.version || "v1.0.0";
    $("#prodUpdatedAt").value = p?.updated_label || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    $("#prodReleaseDate").value = p?.release_date || new Date().toISOString().slice(0, 10);
    $("#prodFileSize").value = p?.file_size || "25 MB";
    $("#prodSales").value = p?.sales ?? 0;
    $("#prodRating").value = p?.rating ?? 5.0;
    draftChangelog = Array.isArray(p?.changelogs) ? JSON.parse(JSON.stringify(p.changelogs)) : [];
    renderChangelogEditor();
    descPreviewMode = false;
    $("#prodDescription").hidden = false;
    $("#descPreviewBox").hidden = true;
    $("#editorBackdrop").hidden = false;
  };

  const closeEditor = () => { $("#editorBackdrop").hidden = true; };

  // ---------------- EVENTS ----------------
  $("#newProductBtn").addEventListener("click", () => openEditor(null));
  $("#closeEditorBtn").addEventListener("click", closeEditor);
  $("#cancelEditorBtn").addEventListener("click", closeEditor);
  $("#adminSearch").addEventListener("input", renderProductsTable);
  $("#adminCatFilter").addEventListener("change", renderProductsTable);
  $("#prodName").addEventListener("input", (e) => {
    if (!$("#prodUuid").value) $("#prodSlug").value = slugify(e.target.value);
  });

  // Supabase Storage Uploads
  $("#prodImageUpload").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast("Uploading cover image...");
      const url = await uploadPublicMedia(file, "thumbnails");
      $("#prodThumbnail").value = url;
      updateMediaPreview(url);
      toast("Cover image uploaded to Supabase Storage!");
    } catch (err) { toast(`Upload failed: ${err.message}`); }
    e.target.value = "";
  });

  $("#prodVideoUpload").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast("Uploading demo video...");
      const url = await uploadPublicMedia(file, "videos");
      $("#prodDemoVideo").value = url;
      updateVideoPreview(url);
      toast("Demo video uploaded!");
    } catch (err) { toast(`Video upload failed: ${err.message}`); }
    e.target.value = "";
  });

  $("#clearVideoBtn").addEventListener("click", () => {
    $("#prodDemoVideo").value = "";
    updateVideoPreview("");
  });

  $("#prodZipUpload").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast("Uploading private .zip deliverable...");
      const path = await uploadPrivateDeliverable(file, $("#prodSlug").value.trim() || "product");
      $("#prodDownloadPath").value = path;
      toast("Private .zip uploaded securely!");
    } catch (err) { toast(`Zip upload failed: ${err.message}`); }
    e.target.value = "";
  });

  $("#screenshotsUpload").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      toast(`Uploading ${files.length} screenshot(s)...`);
      const urls = await Promise.all(files.map((f) => uploadPublicMedia(f, "screenshots")));
      draftScreenshots.push(...urls);
      renderScreenshotsList();
      toast("Screenshots uploaded!");
    } catch (err) { toast(`Upload failed: ${err.message}`); }
    e.target.value = "";
  });

  $("#addScreenshotUrlBtn").addEventListener("click", () => {
    const url = $("#screenshotUrlInput").value.trim();
    if (!url) return;
    draftScreenshots.push(url);
    $("#screenshotUrlInput").value = "";
    renderScreenshotsList();
  });

  $("#screenshotsList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-shot]");
    if (!btn) return;
    draftScreenshots.splice(Number(btn.dataset.removeShot), 1);
    renderScreenshotsList();
  });

  // Inline description image upload directly to Supabase Storage
  $("#inlineImageUpload").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast("Uploading inline image...");
      const url = await uploadPublicMedia(file, "inline");
      const alt = file.name.replace(/\.[^/.]+$/, "");
      insertAtCursor($("#prodDescription"), `\n<figure>\n  <img src="${url}" alt="${escapeHtml(alt)}" />\n  <figcaption>${escapeHtml(alt)}</figcaption>\n</figure>\n`);
      toast("Inline image inserted!");
    } catch (err) { toast(`Upload failed: ${err.message}`); }
    e.target.value = "";
  });

  $$("[data-rt]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const ta = $("#prodDescription");
      const a = btn.dataset.rt;
      if (a === "bold") insertAtCursor(ta, "<strong>bold text</strong>");
      if (a === "heading") insertAtCursor(ta, "\n<h3>Section Heading</h3>\n");
      if (a === "list") insertAtCursor(ta, "\n<ul>\n  <li>Feature item</li>\n</ul>\n");
      if (a === "link") {
        const u = prompt("Enter URL:", "https://");
        if (u) insertAtCursor(ta, `<a href="${u}" target="_blank" rel="noopener">Link text</a>`);
      }
    })
  );

  $("#toggleDescPreviewBtn").addEventListener("click", () => {
    descPreviewMode = !descPreviewMode;
    $("#toggleDescPreviewBtn").classList.toggle("active", descPreviewMode);
    $("#prodDescription").hidden = descPreviewMode;
    $("#descPreviewBox").hidden = !descPreviewMode;
    if (descPreviewMode) {
      $("#descPreviewBox").innerHTML = ($("#prodDescription").value || "").replace(/<script[\s\S]*?<\/script>/gi, "");
    }
  });

  $("#addChangelogBtn").addEventListener("click", () => {
    syncChangelog();
    draftChangelog.unshift({ version: $("#prodVersion").value || "v1.0.0", date: "", notes: [""] });
    renderChangelogEditor();
  });
  $("#changelogEditor").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-cl]");
    if (!btn) return;
    syncChangelog();
    draftChangelog.splice(Number(btn.dataset.removeCl), 1);
    renderChangelogEditor();
  });

  // Save product to Supabase
  $("#productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    syncChangelog();
    const uuid = $("#prodUuid").value;
    const badgeRaw = $("#prodBadge").value;
    const [badge, badge_type] = badgeRaw ? badgeRaw.split("|") : ["", ""];
    const orig = $("#prodOriginalPrice").value.trim();

    const payload = {
      slug: slugify($("#prodSlug").value.trim()),
      name: $("#prodName").value.trim(),
      short_title: $("#prodShortTitle").value.trim() || $("#prodName").value.trim().split("—")[0].trim(),
      category_slug: $("#prodCategory").value,
      badge,
      badge_type,
      is_featured: $("#prodFeatured").checked,
      is_published: $("#prodPublished").checked,
      price: Number($("#prodPrice").value) || 0,
      original_price: orig ? Number(orig) : null,
      payment_provider: $("#prodPaymentProvider").value || "",
      buy_url: $("#prodBuyUrl").value.trim(),
      docs_url: $("#prodDocsUrl").value.trim(),
      demo_url: $("#prodDemoUrl").value.trim(),
      download_file_path: $("#prodDownloadPath").value.trim(),
      thumbnail_url: $("#prodThumbnail").value.trim(),
      demo_video_url: $("#prodDemoVideo").value.trim(),
      screenshots: draftScreenshots,
      tagline: $("#prodTagline").value.trim(),
      description_html: $("#prodDescription").value.trim(),
      features: $("#prodFeatures").value.split("\n").map((s) => s.trim()).filter(Boolean),
      stack: $("#prodStack").value.split(",").map((s) => s.trim()).filter(Boolean),
      compatibility: $("#prodCompatibility").value.split(",").map((s) => s.trim()).filter(Boolean),
      tags: $("#prodTags").value.split(",").map((s) => s.trim()).filter(Boolean),
      version: $("#prodVersion").value.trim() || "v1.0.0",
      updated_label: $("#prodUpdatedAt").value.trim(),
      release_date: $("#prodReleaseDate").value || null,
      file_size: $("#prodFileSize").value.trim(),
      sales: Number($("#prodSales").value) || 0,
      rating: Number($("#prodRating").value) || 5.0,
      changelogs: draftChangelog.filter((c) => c.version || c.notes.length)
    };

    try {
      $("#saveProductBtn").disabled = true;
      if (payload.is_featured) {
        await sb.from("products").update({ is_featured: false }).neq("slug", payload.slug);
      }
      const { error } = uuid
        ? await sb.from("products").update(payload).eq("id", uuid)
        : await sb.from("products").insert(payload);
      if (error) throw error;
      closeEditor();
      await loadAll();
      toast("Saved to Supabase!");
    } catch (err) {
      toast(`Save failed: ${err.message}`);
    } finally {
      $("#saveProductBtn").disabled = false;
    }
  });

  $("#productsTableBody").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-edit]");
    if (editBtn) {
      const p = products.find((x) => x.id === editBtn.dataset.edit);
      if (p) openEditor(p);
      return;
    }
    const delBtn = e.target.closest("[data-delete]");
    if (delBtn) {
      const p = products.find((x) => x.id === delBtn.dataset.delete);
      if (!p || !confirm(`Delete "${p.name}" from Supabase?`)) return;
      const { error } = await sb.from("products").delete().eq("id", p.id);
      if (error) { toast(`Delete failed: ${error.message}`); return; }
      await loadAll();
      toast("Deleted from Supabase");
      return;
    }
    const featBtn = e.target.closest("[data-feature]");
    if (featBtn) {
      const id = featBtn.dataset.feature;
      await sb.from("products").update({ is_featured: false }).neq("id", id);
      await sb.from("products").update({ is_featured: true }).eq("id", id);
      await loadAll();
      toast("Updated flagship spotlight");
    }
  });

  $("#paymentsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      for (const card of $$(".provider-card")) {
        const id = card.dataset.provId;
        const { error } = await sb.from("payment_providers").update({
          is_enabled: $(".prov-enabled", card).checked,
          is_default: $(".prov-default", card).checked,
          mode: $(".prov-mode", card).value,
          public_key: $(".prov-key", card).value.trim(),
          checkout_base_url: $(".prov-base", card).value.trim()
        }).eq("id", id);
        if (error) throw error;
      }
      await loadAll();
      toast("Payment methods saved to Supabase!");
    } catch (err) {
      toast(`Error: ${err.message}`);
    }
  });

  $("#settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await sb.from("store_settings").upsert({
      id: 1,
      brand_name: $("#setBrandName").value.trim(),
      tagline: $("#setTagline").value.trim(),
      announcement: $("#setAnnouncement").value.trim(),
      contact_email: $("#setEmail").value.trim(),
      trending_tags: $("#setTrending").value.split(",").map((s) => s.trim()).filter(Boolean)
    });
    if (error) { toast(`Error: ${error.message}`); return; }
    await loadAll();
    toast("Store settings saved to Supabase!");
  });

  // Mask helper so the hint shows e.g. mi************@gmail.com
  const maskEmail = (email = "") => {
    const [local, domain] = email.split("@");
    if (!local || !domain) return email;
    const visible = local.slice(0, 2);
    const stars = "*".repeat(Math.max(4, local.length - 2));
    return `${visible}${stars}@${domain}`;
  };

  const HINT_EMAIL = "minkalkatiyare@gmail.com";
  if ($("#maskedAdminEmail")) {
    $("#maskedAdminEmail").textContent = maskEmail(HINT_EMAIL);
  }

  // Toggle password visibility
  $("#togglePasswordBtn")?.addEventListener("click", () => {
    const pw = $("#loginPassword");
    const isHidden = pw.type === "password";
    pw.type = isHidden ? "text" : "password";
    $("#togglePasswordBtn").textContent = isHidden ? "Hide" : "Show";
  });

  // Switch between Sign In / Reset Request / Set New Password views
  const setAuthView = (view) => {
    $("#loginForm").hidden = view !== "login";
    $("#resetRequestForm").hidden = view !== "reset";
    $("#newPasswordForm").hidden = view !== "newpass";
    $("#loginError").hidden = true;
    $("#loginSuccess").hidden = true;
    $("#resetError").hidden = true;
    $("#resetSuccess").hidden = true;
    $("#newPassError").hidden = true;
  };

  $("#forgotEmailBtn")?.addEventListener("click", () => {
    $("#loginError").hidden = true;
    $("#loginSuccess").textContent = `Admin email hint: ${maskEmail(HINT_EMAIL)}`;
    $("#loginSuccess").hidden = false;
  });

  $("#forgotPasswordBtn")?.addEventListener("click", () => {
    $("#resetEmail").value = $("#loginEmail").value.trim();
    setAuthView("reset");
  });

  $("#backToLoginBtn")?.addEventListener("click", () => setAuthView("login"));

  // Send Supabase password reset email
  $("#resetRequestForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#resetEmail").value.trim();
    $("#resetError").hidden = true;
    $("#resetSuccess").hidden = true;
    $("#sendResetBtn").disabled = true;

    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
    $("#sendResetBtn").disabled = false;

    if (error) {
      $("#resetError").textContent = error.message;
      $("#resetError").hidden = false;
      return;
    }
    $("#resetSuccess").textContent = `If "${maskEmail(email)}" is registered, a password reset link has been sent to your inbox.`;
    $("#resetSuccess").hidden = false;
  });

  // Handle PASSWORD_RECOVERY event when user returns from reset email link
  sb.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      $("#loginScreen").hidden = false;
      $("#adminShell").hidden = true;
      setAuthView("newpass");
    }
  });

  $("#newPasswordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = $("#newPassInput").value;
    const p2 = $("#newPassConfirm").value;
    $("#newPassError").hidden = true;
    if (p1 !== p2) {
      $("#newPassError").textContent = "Passwords do not match.";
      $("#newPassError").hidden = false;
      return;
    }
    $("#saveNewPassBtn").disabled = true;
    const { error } = await sb.auth.updateUser({ password: p1 });
    $("#saveNewPassBtn").disabled = false;
    if (error) {
      $("#newPassError").textContent = error.message;
      $("#newPassError").hidden = false;
      return;
    }
    $("#newPassInput").value = "";
    $("#newPassConfirm").value = "";
    setAuthView("login");
    $("#loginSuccess").textContent = "Password updated! Sign in with your new password.";
    $("#loginSuccess").hidden = false;
  });

  // Check existing Supabase session on load
  sb.auth.getSession().then(({ data }) => {
    if (data?.session?.user && !window.location.hash.includes("type=recovery")) {
      showApp(data.session.user);
    }
  });
})();
