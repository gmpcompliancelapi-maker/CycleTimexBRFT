    (function () {
      "use strict";

      /* =====================================================================
         1. KONFIGURASI DOMAIN & UTILITAS TANGGAL KALENDER
         ===================================================================== */
      const STORAGE_KEY = "ct_perilisan_v5";
      const PRODUCT_STORAGE_KEY = "ct_master_produk_v1";
      let memoryFallback = null;
      let productMemoryFallback = null;
      const DOC_LIST = [
        { code: "PP", label: "Perintah Pengemasan (PP)", group: "PPI" },
        { code: "KP", label: "Catatan Pengolahan (KP)", group: "PPI" },
        { code: "KS", label: "Catatan Pengemasan (KS)", group: "PPI" },
        { code: "QC", label: "Laporan Uji QC", group: "QC" },
        { code: "MC", label: "Microbiology Control (MC)", group: "MC" }
      ];

      function getSystemTodayStr() {
        const now = new Date();
        const offsetMs = now.getTimezoneOffset() * 60000;
        return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
      }

      let activeDateStr = getSystemTodayStr();

      function normalizeDateStr(val) {
        if (!val) return "";
        return String(val).slice(0, 10);
      }

      function shiftDateStr(baseDateStr, deltaDays) {
        const clean = normalizeDateStr(baseDateStr) || getSystemTodayStr();
        const parts = clean.split("-");
        const utc = Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + deltaDays);
        return new Date(utc).toISOString().slice(0, 10);
      }

      function parseDayMs(dateStr) {
        const clean = normalizeDateStr(dateStr);
        if (!clean) return null;
        const parts = clean.split("-");
        if (parts.length !== 3) return null;
        return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      }

      function diffDays(startStr, endStr) {
        const s = parseDayMs(startStr);
        const e = parseDayMs(endStr);
        if (s === null || e === null) return null;
        return Math.round((e - s) / 86400000);
      }

      function formatShortDate(dateStr) {
        const clean = normalizeDateStr(dateStr);
        if (!clean) return "—";
        const parts = clean.split("-");
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        try {
          return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
        } catch (e) {
          return clean;
        }
      }

      function formatHumanDate(dateStr) {
        const clean = normalizeDateStr(dateStr);
        if (!clean) return "—";
        const parts = clean.split("-");
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        try {
          return dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
        } catch (e) {
          return clean;
        }
      }

      function escapeHtml(str) {
        if (str === null || str === undefined) return "";
        return String(str)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      function showToast(message, type) {
        const stack = document.getElementById("toast-stack");
        if (!stack) return;
        const el = document.createElement("div");
        const borderClass = type === "error"
          ? "border-l-4 border-l-red-500"
          : type === "success"
            ? "border-l-4 border-l-emerald-500"
            : "border-l-4 border-l-blue-500";
        el.className = `pointer-events-auto bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg ${borderClass}`;
        el.textContent = message;
        stack.appendChild(el);
        setTimeout(() => {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 3600);
      }

      /* =====================================================================
         2. DATA MODEL & SEED DATA (7 BATCH REALISTIS)
         ===================================================================== */
      function createEmptyDocs() {
        return {
          PP: { required: true, naNote: "", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" },
          KP: { required: true, naNote: "", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" },
          KS: { required: true, naNote: "", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" },
          QC: { required: true, naNote: "", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" },
          MC: { required: true, naNote: "", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" }
        };
      }

      function getDefaultBatches(baseToday) {
        const t0 = normalizeDateStr(baseToday) || getSystemTodayStr();
        const t1 = shiftDateStr(t0, -1);
        const t2 = shiftDateStr(t0, -2);
        const t3 = shiftDateStr(t0, -3);
        const t4 = shiftDateStr(t0, -4);

        // 1. Released beberapa hari lalu (semua 5 dokumen wajib)
        const b1 = {
          id: "REL-2026-001",
          batchName: "Amoxicillin 500mg Kaplet — Batch A261101",
          dpjTime: t2,
          dpjPic: "Budi Santoso (SPV)",
          docs: createEmptyDocs()
        };
        b1.docs.PP = { required: true, naNote: "", arrivalNote: "", receiveTime: t4, firstCheckTime: t3, firstPic: "Rina", secondCheckTime: t3, secondPic: "Budi Santoso" };
        b1.docs.KP = { required: true, naNote: "", arrivalNote: "", receiveTime: t4, firstCheckTime: t3, firstPic: "Rina", secondCheckTime: t3, secondPic: "Budi Santoso" };
        b1.docs.KS = { required: true, naNote: "", arrivalNote: "", receiveTime: t4, firstCheckTime: t3, firstPic: "Andi", secondCheckTime: t3, secondPic: "Budi Santoso" };
        b1.docs.QC = { required: true, naNote: "", arrivalNote: "", receiveTime: t3, firstCheckTime: t3, firstPic: "Dedi", secondCheckTime: t2, secondPic: "Budi Santoso" };
        b1.docs.MC = { required: true, naNote: "", arrivalNote: "", receiveTime: t3, firstCheckTime: t2, firstPic: "Sari", secondCheckTime: t2, secondPic: "Budi Santoso" };

        // 2. Released kemarin (MC tidak perlu / N/A)
        const b2 = {
          id: "REL-2026-002",
          batchName: "Paracetamol Sirup 60ml — Batch P261102",
          dpjTime: t1,
          dpjPic: "Hendra Wijaya (Officer)",
          docs: createEmptyDocs()
        };
        b2.docs.PP = { required: true, naNote: "", arrivalNote: "", receiveTime: t3, firstCheckTime: t2, firstPic: "Rina", secondCheckTime: t2, secondPic: "Hendra Wijaya" };
        b2.docs.KP = { required: true, naNote: "", arrivalNote: "", receiveTime: t3, firstCheckTime: t2, firstPic: "Rina", secondCheckTime: t2, secondPic: "Hendra Wijaya" };
        b2.docs.KS = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t2, firstPic: "Andi", secondCheckTime: t1, secondPic: "Hendra Wijaya" };
        b2.docs.QC = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t1, firstPic: "Dedi", secondCheckTime: t1, secondPic: "Hendra Wijaya" };
        b2.docs.MC = { required: false, naNote: "Sirup oral non-steril tidak mensyaratkan MC rutin", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" };

        // 3. Ready for DPJ (semua dokumen wajib sudah 2nd check, siap Save DPJ)
        const b3 = {
          id: "REL-2026-003",
          batchName: "Vitamin C 1000mg — Batch V261103",
          dpjTime: "",
          dpjPic: "",
          docs: createEmptyDocs()
        };
        b3.docs.PP = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t1, secondPic: "Budi Santoso" };
        b3.docs.KP = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t0, secondPic: "Budi Santoso" };
        b3.docs.KS = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t0, firstPic: "Andi", secondCheckTime: t0, secondPic: "Budi Santoso" };
        b3.docs.QC = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t0, firstPic: "Dedi", secondCheckTime: t0, secondPic: "Budi Santoso" };
        b3.docs.MC = { required: false, naNote: "Dikecualikan sesuai kajian risiko", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" };

        // 4. LENGKAP PADA HARI BERJALAN (dokumen terakhir MC diterima hari ini)
        const b4 = {
          id: "REL-2026-004",
          batchName: "Cetirizine 10mg Tablet — Batch T261104",
          dpjTime: "",
          dpjPic: "",
          docs: createEmptyDocs()
        };
        b4.docs.PP = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t1, secondPic: "Budi Santoso" };
        b4.docs.KP = { required: true, naNote: "", arrivalNote: "", receiveTime: t2, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t1, secondPic: "Budi Santoso" };
        b4.docs.KS = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t0, firstPic: "Andi", secondCheckTime: "", secondPic: "" };
        b4.docs.QC = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t0, firstPic: "Dedi", secondCheckTime: "", secondPic: "" };
        b4.docs.MC = { required: true, naNote: "", arrivalNote: "Hasil uji MC terakhir masuk hari ini", receiveTime: t0, firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" };

        // 5. LENGKAP PADA HARI BERJALAN & SUDAH VERIFIED (tinggal Save DPJ)
        const b5 = {
          id: "REL-2026-005",
          batchName: "Amlodipine 5mg Tablet — Batch L261105",
          dpjTime: "",
          dpjPic: "",
          docs: createEmptyDocs()
        };
        b5.docs.PP = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t0, secondPic: "Hendra Wijaya" };
        b5.docs.KP = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t1, firstPic: "Rina", secondCheckTime: t0, secondPic: "Hendra Wijaya" };
        b5.docs.KS = { required: true, naNote: "", arrivalNote: "", receiveTime: t1, firstCheckTime: t0, firstPic: "Andi", secondCheckTime: t0, secondPic: "Hendra Wijaya" };
        b5.docs.QC = { required: true, naNote: "", arrivalNote: "QC terakhir masuk hari ini & langsung dicek", receiveTime: t0, firstCheckTime: t0, firstPic: "Dedi", secondCheckTime: t0, secondPic: "Hendra Wijaya" };
        b5.docs.MC = { required: false, naNote: "Tablet non-steril", arrivalNote: "", receiveTime: "", firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" };

        // 6. Parsial: baru QC yang masuk hari ini
        const b6 = {
          id: "REL-2026-006",
          batchName: "Omeprazole 20mg Kapsul — Batch O261106",
          dpjTime: "",
          dpjPic: "",
          docs: createEmptyDocs()
        };
        b6.docs.QC = {
          required: true,
          naNote: "",
          arrivalNote: "Laporan QC tiba lebih dulu dari lab",
          receiveTime: t0,
          firstCheckTime: "",
          firstPic: "",
          secondCheckTime: "",
          secondPic: ""
        };

        // 7. Parsial: PP & KP sudah masuk, KS/QC/MC belum masuk
        const b7 = {
          id: "REL-2026-007",
          batchName: "Metformin 500mg Kaplet — Batch M261107",
          dpjTime: "",
          dpjPic: "",
          docs: createEmptyDocs()
        };
        b7.docs.PP = { required: true, naNote: "", arrivalNote: "PP masuk duluan", receiveTime: t1, firstCheckTime: t0, firstPic: "Rina", secondCheckTime: "", secondPic: "" };
        b7.docs.KP = { required: true, naNote: "", arrivalNote: "KP menyusul hari ini", receiveTime: t0, firstCheckTime: "", firstPic: "", secondCheckTime: "", secondPic: "" };

        return [b1, b2, b3, b4, b5, b6, b7];
      }

      function getDefaultProducts() {
        return [
          {
            id: "prod-1",
            codeAA: "61",
            name: "Paracetamol 500mg Kaplet",
            defaultDocs: ["PP", "KP", "KS", "QC"]
          },
          {
            id: "prod-2",
            codeAA: "62",
            name: "Amoxicillin 500mg Kapsul",
            defaultDocs: ["PP", "KP", "KS", "QC", "MC"]
          },
          {
            id: "prod-3",
            codeAA: "63",
            name: "Cetirizine 10mg Tablet",
            defaultDocs: ["PP", "KP", "KS", "QC"]
          },
          {
            id: "prod-4",
            codeAA: "64",
            name: "Inj. Ceftriaxone 1g Vial (Steril)",
            defaultDocs: ["PP", "KP", "KS", "QC", "MC"]
          },
          {
            id: "prod-5",
            codeAA: "",
            name: "Produk Trial / Ekspor Khusus (Non-AABBC)",
            defaultDocs: ["PP", "KP", "KS", "QC", "MC"]
          }
        ];
      }

      /* =====================================================================
         2B. HYBRID AABBC AUTO-DETECT & MASTER PRODUK ENGINE
         ===================================================================== */
      let masterProducts = [];
      let editingProductId = null;
      let draftDefaultDocs = ["PP", "KP", "KS", "QC", "MC"];
      let lastAutoDetectedName = "";
      let lastAutoDetectedCodeAA = "";


      /* ===================== PERBAIKAN BRFT (baca-saja, dari koleksi brft_repairs) ===================== */
      let brftRepairs = [];

      function brftSummaryFor(batch) {
        const label = normalizeBets(batchLabel(batch));
        const rel = brftRepairs.filter(r =>
          (r.batchId && batch.id && r.batchId === batch.id) ||
          (label && normalizeBets(r.bets) === label)
        );
        return { total: rel.length, open: rel.filter(r => r.st === "Open").length };
      }

      function brftBadgeHtml(batch) {
        const sm = brftSummaryFor(batch);
        if (sm.total === 0) return "";
        return sm.open > 0
          ? `<span class="ml-1.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold" title="Perbaikan BRFT: ${sm.total} item, ${sm.open} masih Open">BRFT ${sm.open} open</span>`
          : `<span class="ml-1.5 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold" title="Perbaikan BRFT: ${sm.total} item, semuanya sudah kembali">BRFT ${sm.total} ✓</span>`;
      }

      // Peringatan (tidak memblokir) bila masih ada perbaikan BRFT berstatus Open saat Save DPJ
      function confirmOpenBrft(batch) {
        const sm = brftSummaryFor(batch);
        if (sm.open === 0) return true;
        return window.confirm(`Batch ${batchLabel(batch)} masih punya ${sm.open} perbaikan BRFT berstatus Open (belum kembali).\n\nTetap lanjutkan Save DPJ (rilis)?`);
      }


      /* ===================== NILAI KPI (poin per dokumen per line) ===================== */
      const KPI_STORAGE_KEY = "ct_kpi_points_v1";
      let kpiPoints = {};   // { PP: { "1": 3, "2": 4 }, ... }

      function loadKpiPoints() {
        try {
          const raw = window.localStorage ? window.localStorage.getItem(KPI_STORAGE_KEY) : null;
          const parsed = raw ? JSON.parse(raw) : {};
          kpiPoints = parsed && typeof parsed === "object" ? parsed : {};
        } catch (err) { kpiPoints = {}; }
      }

      function persistKpiPoints() {
        try { if (window.localStorage) window.localStorage.setItem(KPI_STORAGE_KEY, JSON.stringify(kpiPoints)); } catch (e) {}
        if (window.__ctSync && window.__ctSync.onKpiPointsSaved) window.__ctSync.onKpiPointsSaved(cloneObj(kpiPoints));
      }

      // Mengembalikan angka, atau null bila belum diatur
      function getKpiPoint(code, line) {
        const row = kpiPoints && kpiPoints[code];
        if (!row) return null;
        const v = row[String(line)];
        if (v === undefined || v === null || v === "") return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      }

      function renderKpiTab() {
        const tbody = document.getElementById("kpi-tbody");
        if (!tbody) return;
        const manage = canManageMaster();
        tbody.innerHTML = DOC_LIST.map(def => {
          const cell = (line) => {
            const v = getKpiPoint(def.code, line);
            return `<input type="number" min="0" step="0.5" id="kpi-${def.code}-${line}" value="${v === null ? "" : v}" ${manage ? "" : "disabled"} placeholder="—" class="w-24 px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-100" />`;
          };
          return `<tr><td class="py-2.5 px-4 font-bold text-slate-900">${escapeHtml(def.code)} <span class="font-medium text-slate-500">— ${escapeHtml(def.label)}</span></td><td class="py-2.5 px-4">${cell(1)}</td><td class="py-2.5 px-4">${cell(2)}</td></tr>`;
        }).join("");
        const note = document.getElementById("kpi-admin-note");
        const btn = document.getElementById("kpi-save-btn");
        if (note) { note.textContent = manage ? "" : "Hanya admin yang dapat mengubah Nilai KPI."; note.classList.toggle("hidden", manage); }
        if (btn) btn.classList.toggle("hidden", !manage);
      }

      function saveKpiTab() {
        if (!canManageMaster()) { showToast("Hanya admin yang dapat mengubah Nilai KPI.", "error"); return; }
        const next = {};
        DOC_LIST.forEach(def => {
          next[def.code] = {};
          [1, 2].forEach(line => {
            const raw = document.getElementById(`kpi-${def.code}-${line}`).value;
            if (raw !== "" && Number.isFinite(Number(raw)) && Number(raw) >= 0) next[def.code][String(line)] = Number(raw);
          });
        });
        kpiPoints = next;
        persistKpiPoints();
        showToast("Nilai KPI disimpan. Berlaku untuk First Check berikutnya.", "success");
      }

      // Produk milik batch: lewat kode AA pada No. Bets (AABBC), atau lewat kesamaan nama produk
      function productForBatch(batch) {
        const bets = normalizeBets(batch.batchNo || "");
        if (/^[A-Z0-9]{2}[A-Z0-9]{2}[0-9]$/.test(bets)) {
          const byAA = masterProducts.find(p => p.codeAA && String(p.codeAA).toUpperCase() === bets.slice(0, 2));
          if (byAA) return byAA;
        }
        const nm = String(batch.productName || String(batch.batchName || "").split(" — Bets ")[0]).trim().toLowerCase();
        return nm ? (masterProducts.find(p => String(p.name || "").trim().toLowerCase() === nm) || null) : null;
      }

      function kpiLineForBatch(batch) {
        const p = productForBatch(batch);
        const l = p ? Number(p.line) : 0;
        return (l === 1 || l === 2) ? l : null;
      }

      // Kunci line & poin pada dokumen saat First Check tercatat (tidak berubah walau master diubah)
      function stampKpiForBatch(batch) {
        if (!batch || !batch.docs) return false;
        let changed = false;
        const line = kpiLineForBatch(batch);
        DOC_LIST.forEach(def => {
          const d = batch.docs[def.code];
          if (!d) return;
          if (d.required && d.firstCheckTime && d.firstPic) {
            if (d.kpiLine === undefined) {
              d.kpiLine = line;
              d.kpiPoints = line ? getKpiPoint(def.code, line) : null;
              d.kpiStampedAt = new Date().toISOString();
              changed = true;
            }
          } else if (d.kpiLine !== undefined && !d.firstCheckTime) {
            delete d.kpiLine; delete d.kpiPoints; delete d.kpiStampedAt;
            changed = true;
          }
        });
        return changed;
      }

      /* ===================== MASTER PERSONEL (First Check / Second Check / Save DPJ) ===================== */
      const PERSONNEL_STORAGE_KEY = "ct_master_personel_v1";
      // Isi dengan email admin untuk membatasi siapa yang boleh mengubah Master Personel.
      // Dikosongkan = semua pengguna yang sudah login boleh mengelola.
      const ADMIN_EMAILS = [];
      let masterPersonnel = [];
      let personnelMemoryFallback = null;
      let editingPersonId = null;
      let masterTab = "products";

      function loadPersonnel() {
        try {
          const raw = window.localStorage ? window.localStorage.getItem(PERSONNEL_STORAGE_KEY) : null;
          const parsed = raw ? JSON.parse(raw) : [];
          masterPersonnel = Array.isArray(parsed) ? parsed : [];
        } catch (err) {
          masterPersonnel = Array.isArray(personnelMemoryFallback) ? cloneObj(personnelMemoryFallback) : [];
        }
      }

      function savePersonnel() {
        personnelMemoryFallback = cloneObj(masterPersonnel);
        try {
          if (window.localStorage) window.localStorage.setItem(PERSONNEL_STORAGE_KEY, JSON.stringify(masterPersonnel));
        } catch (err) {}
        if (window.__ctSync && window.__ctSync.onPersonnelSaved) window.__ctSync.onPersonnelSaved(cloneObj(masterPersonnel));
      }

      function canManageMaster() {
        if (ADMIN_EMAILS.length === 0) return true;
        const u = window.firebaseAuth && window.firebaseAuth.currentUser;
        const email = u && u.email ? String(u.email).toLowerCase() : "";
        return ADMIN_EMAILS.map(e => String(e).toLowerCase()).includes(email);
      }

      function normName(v) {
        return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
      }

      // role: "first" (Pelaksana) | "second" (SPV / Officer). Hanya personel aktif.
      function personnelFor(role) {
        return masterPersonnel
          .filter(p => p.active !== false && Array.isArray(p.roles) && p.roles.includes(role))
          .sort((a, b) => String(a.name).localeCompare(String(b.name), "id"));
      }

      // Pilihan nama wajib bila daftar untuk peran tsb sudah diisi; jika masih kosong, input lama tetap diizinkan
      function personnelRequired(role) {
        return personnelFor(role).length > 0;
      }

      function personnelOptionsHtml(role, current) {
        const list = personnelFor(role);
        const cur = normName(current);
        // "Budi Santoso (SPV)" dianggap sama dengan "Budi Santoso" di master
        const curBase = normName(cur.replace(/\s*\([^)]*\)\s*$/, ""));
        const names = new Set(list.map(p => p.name.toLowerCase()));
        const matchKey = names.has(cur.toLowerCase()) ? cur.toLowerCase() : (names.has(curBase.toLowerCase()) ? curBase.toLowerCase() : "");
        let html = `<option value="">-- Pilih nama --</option>`;
        if (cur && !matchKey) {
          html += `<option value="${escapeHtml(cur)}" selected>${escapeHtml(cur)} (nama lama)</option>`;
        }
        html += list.map(p =>
          `<option value="${escapeHtml(p.name)}"${p.name.toLowerCase() === matchKey ? " selected" : ""}>${escapeHtml(p.name)}</option>`
        ).join("");
        return html;
      }

      function setMasterTab(tab) {
        masterTab = tab === "personnel" ? "personnel" : (tab === "kpi" ? "kpi" : "products");
        const ids = { products: "md-tab-products", personnel: "md-tab-personnel", kpi: "md-tab-kpi" };
        Object.keys(ids).forEach(k => {
          const el = document.getElementById(ids[k]);
          if (el) el.classList.toggle("hidden", k !== masterTab);
        });
        const on = "px-4 py-2 text-xs font-bold rounded-t-lg border-b-2 border-blue-600 text-blue-700";
        const off = "px-4 py-2 text-xs font-bold rounded-t-lg border-b-2 border-transparent text-slate-500 hover:text-slate-800";
        document.getElementById("md-tab-products-btn").className = masterTab === "products" ? on : off;
        document.getElementById("md-tab-personnel-btn").className = masterTab === "personnel" ? on : off;
        document.getElementById("md-tab-kpi-btn").className = masterTab === "kpi" ? on : off;
        if (masterTab === "personnel") renderPersonnelTable();
        if (masterTab === "kpi") renderKpiTab();
      }

      function renderPersonnelTable() {
        const tbody = document.getElementById("pp-tbody");
        if (!tbody) return;
        const manage = canManageMaster();
        const countEl = document.getElementById("pp-count-label");
        const badge = document.getElementById("md-personnel-count");
        if (countEl) countEl.textContent = String(masterPersonnel.length);
        if (badge) badge.textContent = String(masterPersonnel.filter(p => p.active !== false).length);

        const form = document.getElementById("pp-form");
        const note = document.getElementById("pp-admin-note");
        if (form) form.classList.toggle("hidden", !manage);
        if (note) {
          note.textContent = manage ? "" : "Hanya admin yang dapat menambah atau mengubah Master Personel. Anda dapat melihat daftar.";
          note.classList.toggle("hidden", manage);
        }

        const q = (document.getElementById("pp-search") || { value: "" }).value.trim().toLowerCase();
        const list = masterPersonnel
          .filter(p => !q || String(p.name).toLowerCase().includes(q))
          .sort((a, b) => (a.active === false) - (b.active === false) || String(a.name).localeCompare(String(b.name), "id"));

        if (masterPersonnel.length === 0) {
          tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-slate-500">Belum ada personel. Tambahkan nama di atas, atau klik <b>Impor nama dari data lama</b>.</td></tr>`;
          return;
        }
        if (list.length === 0) {
          tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-4 text-center text-slate-500">Tidak ada nama yang cocok.</td></tr>`;
          return;
        }
        tbody.innerHTML = list.map(p => {
          const inactive = p.active === false;
          const roles = [
            p.roles && p.roles.includes("first") ? `<span class="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">Pelaksana</span>` : "",
            p.roles && p.roles.includes("second") ? `<span class="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">SPV / Officer</span>` : ""
          ].join(" ");
          const status = inactive
            ? `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">Nonaktif</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">Aktif</span>`;
          const actions = manage ? `
            <button type="button" onclick="editMasterPerson('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 mr-1 transition">Edit</button>
            <button type="button" onclick="toggleMasterPersonActive('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 mr-1 transition">${inactive ? "Aktifkan" : "Nonaktifkan"}</button>
            <button type="button" onclick="deleteMasterPerson('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 transition">Hapus</button>` : "";
          return `
            <tr class="hover:bg-slate-50 ${inactive ? "opacity-60" : ""}">
              <td class="py-2.5 px-4 font-bold text-slate-900">${escapeHtml(p.name)}</td>
              <td class="py-2.5 px-4"><div class="flex flex-wrap gap-1">${roles || "—"}</div></td>
              <td class="py-2.5 px-4">${p.line ? `<span class="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">Line ${escapeHtml(String(p.line))}</span>` : ((p.roles || []).includes("first") ? `<span class="text-amber-700 font-semibold">belum diatur</span>` : `<span class="text-slate-400">—</span>`)}</td>
              <td class="py-2.5 px-4">${status}</td>
              <td class="py-2.5 px-4 text-right whitespace-nowrap">${actions}</td>
            </tr>`;
        }).join("");
      }

      function resetPersonForm() {
        editingPersonId = null;
        document.getElementById("pp-name").value = "";
        document.getElementById("pp-line").value = "";
        document.getElementById("pp-role-first").checked = true;
        document.getElementById("pp-role-second").checked = false;
        document.getElementById("pp-form-title").textContent = "Tambah Personel";
        document.getElementById("pp-submit-btn").textContent = "Simpan Personel";
      }

      function saveMasterPerson(ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (!canManageMaster()) { showToast("Hanya admin yang dapat mengubah Master Personel.", "error"); return; }
        const name = normName(document.getElementById("pp-name").value);
        const roles = [];
        if (document.getElementById("pp-role-first").checked) roles.push("first");
        if (document.getElementById("pp-role-second").checked) roles.push("second");
        const line = Number(document.getElementById("pp-line").value) || "";
        if (!name) { showToast("Nama wajib diisi.", "error"); return; }
        if (roles.length === 0) { showToast("Pilih minimal satu peran.", "error"); return; }
        if (roles.includes("first") && !line) { showToast("Pelaksana harus dipilihkan Line (1 atau 2) untuk KPI.", "error"); return; }
        const dup = masterPersonnel.find(p => p.name.toLowerCase() === name.toLowerCase() && p.id !== editingPersonId);
        if (dup) { showToast(`Nama "${dup.name}" sudah ada di daftar.`, "error"); return; }

        if (editingPersonId) {
          const idx = masterPersonnel.findIndex(p => p.id === editingPersonId);
          if (idx !== -1) masterPersonnel[idx] = { ...masterPersonnel[idx], name, roles, line };
          showToast(`Personel ${name} diperbarui.`, "success");
        } else {
          masterPersonnel.push({ id: `psn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`, name, roles, line, active: true });
          showToast(`Personel ${name} ditambahkan.`, "success");
        }
        savePersonnel();
        resetPersonForm();
        renderPersonnelTable();
      }

      function editMasterPerson(id) {
        const p = masterPersonnel.find(x => x.id === id);
        if (!p || !canManageMaster()) return;
        editingPersonId = id;
        document.getElementById("pp-name").value = p.name;
        document.getElementById("pp-line").value = p.line ? String(p.line) : "";
        document.getElementById("pp-role-first").checked = (p.roles || []).includes("first");
        document.getElementById("pp-role-second").checked = (p.roles || []).includes("second");
        document.getElementById("pp-form-title").textContent = "Edit Personel";
        document.getElementById("pp-submit-btn").textContent = "Simpan Perubahan";
        document.getElementById("pp-name").focus();
      }

      function toggleMasterPersonActive(id) {
        const p = masterPersonnel.find(x => x.id === id);
        if (!p || !canManageMaster()) return;
        p.active = p.active === false;
        savePersonnel();
        renderPersonnelTable();
        showToast(`${p.name} ${p.active ? "diaktifkan" : "dinonaktifkan"}.`, "success");
      }

      function deleteMasterPerson(id) {
        const p = masterPersonnel.find(x => x.id === id);
        if (!p || !canManageMaster()) return;
        if (!window.confirm(`Hapus "${p.name}" dari Master Personel?\nRiwayat batch lama tetap menyimpan nama ini. (Gunakan Nonaktifkan bila hanya tidak bertugas lagi.)`)) return;
        masterPersonnel = masterPersonnel.filter(x => x.id !== id);
        if (editingPersonId === id) resetPersonForm();
        savePersonnel();
        renderPersonnelTable();
      }

      // Kumpulkan nama unik dari data batch lama: First Check -> Pelaksana; Second Check & Save DPJ -> SPV / Officer
      function importPersonnelFromBatches() {
        if (!canManageMaster()) { showToast("Hanya admin yang dapat mengubah Master Personel.", "error"); return; }
        const found = new Map();   // lower -> { name, roles:Set }
        const add = (raw, role) => {
          const name = normName(String(raw || "").replace(/\s*\([^)]*\)\s*$/, ""));
          if (!name || /^(pelaksana|spv\s*\/\s*officer|spv|officer)$/i.test(name)) return;
          const key = name.toLowerCase();
          if (!found.has(key)) found.set(key, { name, roles: new Set() });
          found.get(key).roles.add(role);
        };
        batches.forEach(b => {
          DOC_LIST.forEach(def => {
            const d = b.docs && b.docs[def.code];
            if (!d) return;
            add(d.firstPic, "first");
            add(d.secondPic, "second");
          });
          add(b.dpjPic, "second");
        });
        let added = 0, merged = 0;
        found.forEach(({ name, roles }) => {
          const ex = masterPersonnel.find(p => p.name.toLowerCase() === name.toLowerCase());
          if (ex) {
            const before = (ex.roles || []).length;
            ex.roles = Array.from(new Set([...(ex.roles || []), ...roles]));
            if (ex.roles.length !== before) merged++;
          } else {
            masterPersonnel.push({ id: `psn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`, name, roles: Array.from(roles), active: true });
            added++;
          }
        });
        if (added || merged) savePersonnel();
        renderPersonnelTable();
        showToast(found.size === 0
          ? "Tidak ada nama pada data lama."
          : `Impor selesai: ${added} nama baru, ${merged} peran ditambahkan pada nama yang sudah ada.`, "success");
      }

      function loadProducts() {
        try {
          const raw = window.localStorage ? window.localStorage.getItem(PRODUCT_STORAGE_KEY) : null;
          if (!raw) {
            masterProducts = getDefaultProducts();
            saveProducts();
            return;
          }
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) {
            masterProducts = getDefaultProducts();
            saveProducts();
            return;
          }
          masterProducts = parsed;
        } catch (err) {
          masterProducts = Array.isArray(productMemoryFallback) && productMemoryFallback.length > 0
            ? cloneObj(productMemoryFallback)
            : getDefaultProducts();
        }
      }

      function saveProducts() {
        productMemoryFallback = cloneObj(masterProducts);
        try {
          if (window.localStorage) {
            window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(masterProducts));
          }
        } catch (err) {
          // Safe fallback in memory
        }        if (window.__ctSync && window.__ctSync.onProductsSaved) window.__ctSync.onProductsSaved(cloneObj(masterProducts));
      }

      function findProductByCodeAA(aaCode) {
        const cleanAA = String(aaCode || "").trim().toUpperCase();
        if (!cleanAA) return null;
        return masterProducts.find(p => String(p.codeAA || "").trim().toUpperCase() === cleanAA) || null;
      }

      // Evaluates No. Bets dengan pola AABBC (5 karakter: AA = kode produk, BB = nomor urut batch, C = angka terakhir tahun berjalan)
      function currentYearInfo() {
        const d = String(normalizeDateStr(activeDateStr) || getSystemTodayStr());
        const year = d.slice(0, 4);
        return { year, digit: year.slice(-1), decade: year.slice(0, 3) };
      }

      function detectBetsPattern(rawBets) {
        const trimmed = String(rawBets || "").trim();
        if (!trimmed) {
          return {
            state: "EMPTY",
            isPattern6: false,
            aa: "",
            bb: "",
            cc: "",
            yearFull: "",
            matchedProduct: null,
            badgeText: "",
            badgeClass: ""
          };
        }

        // Abaikan spasi / tanda hubung / garis miring / titik saat mencocokkan pola (61-04-6 = 61046)
        const compact = trimmed.replace(/[\s\-_/.]/g, "");

        // Masih mengetik (1-5 karakter): beri umpan balik langsung
        if (/^[A-Za-z0-9]{1,4}$/.test(compact)) {
          const partialAA = compact.length >= 2 ? compact.slice(0, 2).toUpperCase() : "";
          const hit = partialAA ? findProductByCodeAA(partialAA) : null;
          return {
            state: "PARTIAL",
            isPattern6: false,
            aa: "",
            bb: "",
            cc: "",
            yearFull: "",
            matchedProduct: null,
            badgeText: hit
              ? `Kode ${partialAA} dikenali (${hit.name}) — lengkapi hingga 5 karakter (${compact.length}/5).`
              : `Ketik 5 karakter AABBC (${compact.length}/5): AA = kode produk, BB = urutan batch, C = angka tahun.`,
            badgeClass: "bg-amber-50 text-amber-800 border-amber-200"
          };
        }

        // Match 6 alphanumeric characters: AA (2), BB (2), CC (2)
        const match6 = compact.match(/^([A-Za-z0-9]{2})([A-Za-z0-9]{2})([0-9])$/);
        if (match6) {
          const aa = match6[1].toUpperCase();
          const bb = match6[2].toUpperCase();
          const cc = match6[3].toUpperCase();
          const yi = currentYearInfo();
          const yearFull = `${yi.decade}${cc}`;
          const yearNote = cc !== yi.digit ? ` ⚠ angka tahun ${cc} berbeda dengan tahun berjalan (${yi.digit})` : "";
          const matched = findProductByCodeAA(aa);

          if (matched) {
            return {
              state: "MATCHED",
              isPattern6: true,
              aa,
              bb,
              cc,
              yearFull,
              matchedProduct: matched,
              badgeText: `Kode ${aa} terdeteksi → ${matched.name} (Bets #${bb}, Thn ${yearFull})${yearNote}`,
              badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200"
            };
          }

          return {
            state: "UNMATCHED_AA",
            isPattern6: true,
            aa,
            bb,
            cc,
            yearFull,
            matchedProduct: null,
            badgeText: `Pola AABBC terdeteksi (AA: ${aa}, Bets #${bb}, Thn ${yearFull})${yearNote} — kode ${aa} belum ada di Master Produk. Pilih atau ketik Nama Produk secara manual.`,
            badgeClass: "bg-slate-100 text-slate-700 border-slate-200"
          };
        }

        return {
          state: "NON_AABBC",
          isPattern6: false,
          aa: "",
          bb: "",
          cc: "",
          yearFull: "",
          matchedProduct: null,
          badgeText: "Bukan pola 5 karakter AABBC (mis. 61046; C = angka tahun), jadi nama produk tidak terisi otomatis. Tetap bisa lanjut: pilih dari daftar atau ketik Nama Produk.",
          badgeClass: "bg-slate-100 text-slate-700 border-slate-200"
        };
      }

      function productTag(p) {
        if (p.codeAA) return `[${escapeHtml(String(p.codeAA).toUpperCase())}] `;
        if (p.otherCode) return `[${escapeHtml(String(p.otherCode).toUpperCase())}] `;
        return "[Non-AA] ";
      }
      function productMatchesQuery(p, q) {
        if (!q) return true;
        const hay = `${p.codeAA || ""} ${p.otherCode || ""} ${p.name || ""} ${p.owner || ""} ${p.line ? "line " + p.line : ""}`.toLowerCase();
        return q.toLowerCase().split(/\s+/).filter(Boolean).every(t => hay.includes(t));
      }
      function populateProductPresetSelect(selectEl, includePlaceholder, query) {
        if (!selectEl) return;
        const q = String(query || "").trim();
        if (query === undefined) {
          const searchEl = document.getElementById(selectEl.id.replace("product-preset", "preset-search"));
          if (searchEl) searchEl.value = "";
        }
        const list = masterProducts.filter(p => productMatchesQuery(p, q));
        const baseLabel = "-- Pilih dari Master Produk --";
        const firstOpt = `<option value="">${q ? `${list.length} produk cocok` : baseLabel}</option>`;
        const opts = list.slice(0, 300).map(p =>
          `<option value="${escapeHtml(p.id)}">${productTag(p)}${escapeHtml(p.name)}${p.line ? " · L" + escapeHtml(String(p.line)) : ""}${p.owner ? " · " + escapeHtml(p.owner) : ""}</option>`
        ).join("");
        selectEl.innerHTML = firstOpt + opts;
      }
      function filterProductPreset(selectId, query) {
        const sel = document.getElementById(selectId);
        populateProductPresetSelect(sel, selectId.startsWith("inc"), query);
      }

      /* =====================================================================
         3. STATE & PERSISTENCE (SAFE LOCALSTORAGE)
         ===================================================================== */
      let batches = [];
      let editingOriginalId = null;
      let formDraft = null;
      let draftUnlocked = false;
      let incomingMode = "existing";
      let incomingSelectedDocs = new Set(["QC"]);   // boleh lebih dari satu dokumen
      let todayExpanded = false;
      const ACTIVITY_COLLAPSED_ROWS = 5;
      let tableDensity = "compact";
      let currentPage = 1;
      let pageSize = 5;

      function cloneObj(obj) {
        return JSON.parse(JSON.stringify(obj));
      }

      /* ---------- Penyeragaman No. Bets: selalu HURUF KAPITAL ---------- */
      function normalizeBets(v) {
        return String(v == null ? "" : v).trim().toUpperCase();
      }
      function forceUpperInput(el) {
        if (!el) return;
        const v = el.value, u = v.toUpperCase();
        if (v !== u) {
          const st = el.selectionStart, en = el.selectionEnd;
          el.value = u;
          try { el.setSelectionRange(st, en); } catch (e) {}
        }
      }
      // Mengembalikan true bila ada data yang diubah
      function normalizeAllBatches(arr) {
        let changed = false;
        (arr || []).forEach(b => {
          if (!b) return;
          if (b.batchNo && b.batchNo !== normalizeBets(b.batchNo)) { b.batchNo = normalizeBets(b.batchNo); changed = true; }
          if (typeof b.batchName === "string") {
            const nn = b.batchName.replace(/( — Bets )(.+)$/, (m, a, c) => a + c.trim().toUpperCase());
            if (nn !== b.batchName) { b.batchName = nn; changed = true; }
          }
        });
        return changed;
      }

      function loadBatches() {
        try {
          const raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
          if (!raw) {
            batches = getDefaultBatches(activeDateStr);
            saveBatches();
            return;
          }
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) {
            batches = getDefaultBatches(activeDateStr);
            saveBatches();
            return;
          }
          batches = parsed;
          if (normalizeAllBatches(batches)) saveBatches();
        } catch (err) {
          batches = Array.isArray(memoryFallback) && memoryFallback.length > 0
            ? cloneObj(memoryFallback)
            : getDefaultBatches(activeDateStr);
        }
      }

      function saveBatches() {
        memoryFallback = cloneObj(batches);
        try {
          if (window.localStorage) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
          }
        } catch (err) {
          // Safe fallback in memory if storage quota/iframe blocks localStorage
        }        // Sinkronisasi cloud (Firestore) — hanya aktif setelah login & snapshot pertama
        if (window.__ctSync && window.__ctSync.onBatchesSaved) window.__ctSync.onBatchesSaved(cloneObj(batches));
      }

      /* =====================================================================
         4. CORE EVALUATION & CYCLE TIME ENGINE (SATUAN HARI KALENDER)
         ===================================================================== */
      function evaluateBatch(batch) {
        const docStateMap = {};
        const requiredDocs = [];
        const p1List = [];
        const p2List = [];

        let arrivedCount = 0;
        let verifiedCount = 0;
        let minReceiveMs = null;
        let minReceiveTime = "";
        let firstDocCode = "";
        let maxReceiveMs = null;
        let maxReceiveTime = "";
        let maxSecondCheckMs = null;
        let maxSecondCheckTime = "";

        DOC_LIST.forEach(def => {
          const d = batch.docs[def.code];
          if (!d || !d.required) {
            docStateMap[def.code] = { status: "NA", p1: null, p2: null };
            return;
          }

          requiredDocs.push({ code: def.code, label: def.label, group: def.group, data: d });

          const rTime = normalizeDateStr(d.receiveTime);
          const fTime = normalizeDateStr(d.firstCheckTime);
          const sTime = normalizeDateStr(d.secondCheckTime);

          if (!rTime) {
            docStateMap[def.code] = { status: "NOT_ARRIVED", p1: null, p2: null };
            return;
          }

          arrivedCount++;
          const rMs = parseDayMs(rTime);
          if (rMs !== null) {
            if (minReceiveMs === null || rMs < minReceiveMs) {
              minReceiveMs = rMs;
              minReceiveTime = rTime;
              firstDocCode = def.code;
            }
            if (maxReceiveMs === null || rMs > maxReceiveMs) {
              maxReceiveMs = rMs;
              maxReceiveTime = rTime;
            }
          }

          let p1 = null;
          if (fTime) {
            const d1 = diffDays(rTime, fTime);
            if (d1 !== null && d1 >= 0) {
              p1 = d1;
              p1List.push(d1);
            }
          }

          let p2 = null;
          if (fTime && sTime) {
            const d2 = diffDays(fTime, sTime);
            if (d2 !== null && d2 >= 0) {
              p2 = d2;
              p2List.push(d2);
            }
          }

          if (sTime) {
            verifiedCount++;
            const sMs = parseDayMs(sTime);
            if (sMs !== null && (maxSecondCheckMs === null || sMs > maxSecondCheckMs)) {
              maxSecondCheckMs = sMs;
              maxSecondCheckTime = sTime;
            }
            docStateMap[def.code] = { status: "VERIFIED", p1, p2 };
          } else if (fTime) {
            docStateMap[def.code] = { status: "PENDING_2ND", p1, p2 };
          } else {
            docStateMap[def.code] = { status: "PENDING_1ST", p1, p2 };
          }
        });

        const requiredCount = requiredDocs.length;
        const allReceived = requiredCount > 0 && arrivedCount === requiredCount;
        const allVerified = requiredCount > 0 && verifiedCount === requiredCount;

        const dpjDate = normalizeDateStr(batch.dpjTime);
        let statusLabel = "In Progress";
        if (dpjDate && allVerified) {
          statusLabel = "Released";
        } else if (allVerified) {
          statusLabel = "Ready for DPJ";
        }

        const avgP1 = p1List.length ? p1List.reduce((a, b) => a + b, 0) / p1List.length : null;
        const avgP2 = p2List.length ? p2List.reduce((a, b) => a + b, 0) / p2List.length : null;

        let point3 = null;
        if (dpjDate && allVerified && maxSecondCheckTime) {
          const d3 = diffDays(maxSecondCheckTime, dpjDate);
          if (d3 !== null && d3 >= 0) point3 = d3;
        }

        let totalCT = null;
        if (dpjDate && allVerified && minReceiveTime) {
          const dtot = diffDays(minReceiveTime, dpjDate);
          if (dtot !== null && dtot >= 0) totalCT = dtot;
        }

        // Definisi khusus: Dokumen lengkap pada hari berjalan ketika SEMUA dokumen wajib
        // sudah diterima (allReceived) DAN tanggal terima dokumen terakhir (maxReceiveTime)
        // sama dengan activeDateStr.
        const targetDay = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        const isTodayComplete = allReceived && maxReceiveTime === targetDay;
        const completingDocsToday = isTodayComplete
          ? requiredDocs.filter(item => normalizeDateStr(item.data.receiveTime) === targetDay).map(item => item.code)
          : [];

        return {
          requiredCount,
          arrivedCount,
          verifiedCount,
          allReceived,
          allVerified,
          statusLabel,
          docStateMap,
          avgP1,
          avgP2,
          point3,
          totalCT,
          minReceiveTime,
          maxReceiveTime,
          firstDocCode,
          maxSecondCheckTime,
          isTodayComplete,
          completingDocsToday
        };
      }

      /* =====================================================================
         5. PANEL INPUT: LENGKAP HARI INI
         ===================================================================== */
      function daysBetweenStr(a, b) {
        const A = normalizeDateStr(a), B = normalizeDateStr(b);
        if (!A || !B) return 0;
        return Math.round((Date.parse(B) - Date.parse(A)) / 86400000);
      }

      // Kunci pergerakan terbaru: tanggal+jam datang dokumen terakhir pada batch
      function lastActivityKey(batch) {
        let best = "";
        DOC_LIST.forEach(def => {
          const d = batch.docs && batch.docs[def.code];
          if (d && d.required && d.receiveTime) {
            const k = `${d.receiveTime}T${d.receiveClock || "00:00"}`;
            if (k > best) best = k;
          }
        });
        return best;
      }

      // Terbaru di atas; bila sama, batch yang lebih baru dibuat (indeks lebih kecil) di atas
      function sortByRecentActivity(items) {
        return items
          .map((x, i) => ({ x, i, k: lastActivityKey(x.batch) }))
          .sort((a, b) => (a.k < b.k ? 1 : a.k > b.k ? -1 : a.i - b.i))
          .map(o => o.x);
      }

      function batchProductText(batch) {
        return batch.productName || String(batch.batchName || "").split(" — Bets ")[0];
      }

      function batchNotesHtml(batch) {
        const lines = [];
        if (batch.issueNote && String(batch.issueNote).trim()) {
          const open = !!batch.issueOpen;
          lines.push(`<div class="text-[11px] font-semibold ${open ? "text-rose-700" : "text-slate-500"}">${open ? "⚠ Issue" : "Issue (selesai)"}: ${escapeHtml(batch.issueNote)}</div>`);
        } else if (batch.issueOpen) {
          lines.push(`<div class="text-[11px] font-semibold text-rose-700">⚠ Ada issue (belum ada catatan)</div>`);
        }
        DOC_LIST.forEach(def => {
          const d = batch.docs && batch.docs[def.code];
          if (d && d.arrivalNote && String(d.arrivalNote).trim() && !d.arrivalNoteDone) {
            lines.push(`<div class="text-[11px] text-slate-500 italic">📝 ${def.code}: ${escapeHtml(d.arrivalNote)}</div>`);
          }
        });
        return lines.length ? `<div class="mt-1 space-y-0.5 max-w-md whitespace-normal">${lines.join("")}</div>` : "";
      }

      function issueChipHtml(batch) {
        return batch.issueOpen ? `<span class="ml-1.5 px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-bold" title="${escapeHtml(batch.issueNote || "Ada issue")}">⚠ Ada Issue</span>` : "";
      }

      function renderTodayCompleteList() {
        const listEl = document.getElementById("today-complete-list");
        const dateLabel = document.getElementById("today-date-label");
        const badgesWrap = document.getElementById("today-summary-badges");
        if (!listEl) return;

        const targetDay = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        if (dateLabel) dateLabel.textContent = `${formatHumanDate(targetDay)} (${targetDay})`;

        const todayItems = sortByRecentActivity(
          batches.map(b => ({ batch: b, ev: evaluateBatch(b) })).filter(x => x.ev.isTodayComplete)
        );
        const readyCount = todayItems.filter(x => x.ev.statusLabel === "Ready for DPJ").length;
        const progressCount = todayItems.filter(x => x.ev.statusLabel === "In Progress").length;
        const releasedCount = todayItems.filter(x => x.ev.statusLabel === "Released").length;

        const countEl = document.getElementById("tab-today-count");
        if (countEl) countEl.textContent = String(todayItems.length);
        if (badgesWrap) {
          badgesWrap.innerHTML = `
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800">${readyCount} Siap Save DPJ</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">${progressCount} Proses Check</span>
            ${releasedCount > 0 ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">${releasedCount} Released</span>` : ""}`;
        }

        const btnExp = document.getElementById("btn-expand-today");
        if (btnExp) {
          btnExp.classList.toggle("hidden", todayItems.length <= ACTIVITY_COLLAPSED_ROWS);
          btnExp.textContent = todayExpanded ? "Ringkas" : `Lihat semua (${todayItems.length})`;
        }
        listEl.classList.toggle("max-h-[26rem]", todayExpanded);
        listEl.classList.toggle("overflow-y-auto", todayExpanded);

        if (todayItems.length === 0) {
          listEl.innerHTML = `<div class="px-4 py-4 text-xs text-slate-600">Belum ada batch yang dokumen wajib terakhirnya diterima pada <strong>${escapeHtml(targetDay)}</strong>.</div>`;
          return;
        }

        const visible = todayExpanded ? todayItems : todayItems.slice(0, ACTIVITY_COLLAPSED_ROWS);
        listEl.innerHTML = visible.map(({ batch, ev }) => {
          let badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">Proses 1st/2nd Check</span>`;
          if (ev.statusLabel === "Released") badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Released</span>`;
          else if (ev.statusLabel === "Ready for DPJ") badge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800" title="2nd Check selesai. Released baru terhitung setelah Save DPJ.">Ready for DPJ · belum Released</span>`;
          const action = ev.statusLabel === "Ready for DPJ"
            ? `<button type="button" onclick="openBatchModal('${escapeHtml(batch.id)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-600 text-white hover:bg-purple-700 shrink-0 transition" title="Buka Detail Batch untuk mengisi tanggal dan SPV/Officer, lalu Save DPJ">Buka Save DPJ</button>`
            : `<button type="button" onclick="openBatchModal('${escapeHtml(batch.id)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 shrink-0 transition">Detail</button>`;
          return `
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2.5 hover:bg-slate-50">
              <div class="min-w-0 flex-1 basis-44">
                <strong class="text-sm font-extrabold text-slate-900">${escapeHtml(batchLabel(batch))}</strong>${issueChipHtml(batch)}
                <div class="text-xs text-slate-600 truncate" title="${escapeHtml(batch.batchName)}">${escapeHtml(batchProductText(batch))}</div>
                ${batchNotesHtml(batch)}
              </div>
              <div>${badge}</div>
              ${action}
            </div>`;
        }).join("");
      }

      /* =====================================================================
         7. RENDER: KPI CARDS, INLINE SVG STACKED BAR CHART & BREAKDOWN
         ===================================================================== */
      function renderKpisAndCharts(filteredBatches) {
        const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
        const p1Vals = [];
        const p2Vals = [];
        const p3Vals = [];
        const totVals = [];
        let readyCount = 0;

        filteredBatches.forEach(b => {
          const ev = evaluateBatch(b);
          if (ev.statusLabel === "Ready for DPJ") readyCount++;
          if (ev.avgP1 !== null) p1Vals.push(ev.avgP1);
          if (ev.avgP2 !== null) p2Vals.push(ev.avgP2);
          if (ev.point3 !== null) p3Vals.push(ev.point3);
          if (ev.totalCT !== null) totVals.push(ev.totalCT);
        });

        const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : "0.0";

        setText("kpi-p1", `${avg(p1Vals)} hari`);
        setText("kpi-p2", `${avg(p2Vals)} hari`);
        setText("kpi-p3", `${avg(p3Vals)} hari`);
        setText("kpi-total", `${avg(totVals)} hari`);
        setText("kpi-ready-count", `${readyCount} Ready DPJ`);

        renderStackedSvgChart(filteredBatches);
        renderStatusBreakdown();
      }

      function renderStackedSvgChart(filteredBatches) {
        const wrap = document.getElementById("svg-chart-wrap");
        if (!wrap) return;

        // Calculate average Point 1, Point 2, and batch Point 3 across PP, KP, KS, PPI avg, QC, MC
        const categories = [
          { key: "PP", label: "PP (PPI)" },
          { key: "KP", label: "KP (PPI)" },
          { key: "KS", label: "KS (PPI)" },
          { key: "PPI_AVG", label: "Rata2 PPI" },
          { key: "QC", label: "QC" },
          { key: "MC", label: "MC" }
        ];

        const batchP3Arr = [];
        filteredBatches.forEach(b => {
          const ev = evaluateBatch(b);
          if (ev.point3 !== null) batchP3Arr.push(ev.point3);
        });
        const avgBatchP3 = batchP3Arr.length ? batchP3Arr.reduce((a, b) => a + b, 0) / batchP3Arr.length : 0;

        const stats = categories.map(cat => {
          const p1s = [];
          const p2s = [];
          const targetCodes = cat.key === "PPI_AVG" ? ["PP", "KP", "KS"] : [cat.key];

          filteredBatches.forEach(b => {
            const ev = evaluateBatch(b);
            targetCodes.forEach(code => {
              const m = ev.docStateMap[code];
              if (m && m.status !== "NA") {
                if (m.p1 !== null) p1s.push(m.p1);
                if (m.p2 !== null) p2s.push(m.p2);
              }
            });
          });

          const p1 = p1s.length ? p1s.reduce((a, b) => a + b, 0) / p1s.length : 0;
          const p2 = p2s.length ? p2s.reduce((a, b) => a + b, 0) / p2s.length : 0;
          const p3 = (p1 > 0 || p2 > 0) ? avgBatchP3 : 0;
          return { label: cat.label, p1, p2, p3, total: p1 + p2 + p3 };
        });

        const maxTotal = Math.max(3, ...stats.map(s => s.total));
        const width = 640;
        const height = 225;
        const padLeft = 38;
        const padRight = 14;
        const padTop = 22;
        const padBottom = 34;
        const plotW = width - padLeft - padRight;
        const plotH = height - padTop - padBottom;
        const colW = plotW / stats.length;

        let svgContent = "";

        // Horizontal gridlines
        for (let g = 0; g <= 4; g++) {
          const ratio = g / 4;
          const y = padTop + plotH - ratio * plotH;
          const tick = (maxTotal * ratio).toFixed(1);
          svgContent += `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3 3" />`;
          svgContent += `<text x="${padLeft - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748b">${tick}h</text>`;
        }

        // Stacked bars
        stats.forEach((s, idx) => {
          const centerX = padLeft + idx * colW + colW / 2;
          const barW = Math.min(34, colW * 0.48);
          const x = centerX - barW / 2;

          const h1 = (s.p1 / maxTotal) * plotH;
          const h2 = (s.p2 / maxTotal) * plotH;
          const h3 = (s.p3 / maxTotal) * plotH;

          const y1 = padTop + plotH - h1;
          const y2 = y1 - h2;
          const y3 = y2 - h3;

          if (h1 > 0) {
            svgContent += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${barW.toFixed(1)}" height="${h1.toFixed(1)}" fill="#3b82f6" />`;
          }
          if (h2 > 0) {
            svgContent += `<rect x="${x.toFixed(1)}" y="${y2.toFixed(1)}" width="${barW.toFixed(1)}" height="${h2.toFixed(1)}" fill="#6366f1" />`;
          }
          if (h3 > 0) {
            svgContent += `<rect x="${x.toFixed(1)}" y="${y3.toFixed(1)}" width="${barW.toFixed(1)}" height="${h3.toFixed(1)}" rx="3" fill="#8b5cf6" />`;
          }

          if (s.total > 0) {
            svgContent += `<text x="${centerX.toFixed(1)}" y="${(y3 - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">${s.total.toFixed(1)}h</text>`;
          }

          const isPpiAvg = s.label === "Rata2 PPI";
          svgContent += `<text x="${centerX.toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${isPpiAvg ? "800" : "600"}" fill="${isPpiAvg ? "#1d4ed8" : "#334155"}">${s.label}</text>`;
        });

        wrap.innerHTML = `
          <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="Grafik stacked bar rata-rata durasi Point 1, 2, dan 3 per dokumen">
            <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}" stroke="#94a3b8" stroke-width="1.2" />
            ${svgContent}
          </svg>
        `;
      }

      function renderStatusBreakdown() {
        const wrap = document.getElementById("status-breakdown-wrap");
        if (!wrap) return;

        const total = batches.length || 1;
        let inProgress = 0;
        let ready = 0;
        let released = 0;

        batches.forEach(b => {
          const st = evaluateBatch(b).statusLabel;
          if (st === "Released") released++;
          else if (st === "Ready for DPJ") ready++;
          else inProgress++;
        });

        const rows = [
          { label: "In Progress (Parsial / Cek)", count: inProgress, barClass: "bg-amber-500" },
          { label: "Ready for DPJ", count: ready, barClass: "bg-purple-600" },
          { label: "Released (DPJ Tersimpan)", count: released, barClass: "bg-emerald-600" }
        ];

        wrap.innerHTML = rows.map(r => {
          const pct = Math.round((r.count / total) * 100);
          return `
            <div>
              <div class="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>${r.label}</span>
                <span>${r.count} batch (${pct}%)</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full ${r.barClass} rounded-full transition-all duration-300" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        }).join("");
      }

      /* =====================================================================
         8. RENDER: INTERACTIVE BATCH MATRIX TABLE & PAGINATION
         ===================================================================== */
      function renderDocPillHtml(batch, docDef, ev) {
        const d = batch.docs[docDef.code];
        const info = ev.docStateMap[docDef.code];
        const padClass = tableDensity === "compact" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";

        let pillClass = "border border-dashed border-slate-300 bg-white text-slate-500 hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50";
        let stateText = "Belum";
        let tooltip = `${docDef.label}: Belum Masuk (Klik untuk catat kedatangan atau tandai N/A)`;

        if (info.status === "NA") {
          pillClass = "bg-slate-100 text-slate-400 border border-slate-200 line-through";
          stateText = "N/A";
          tooltip = `${docDef.label}: Tidak Perlu / N/A${d.naNote ? " (" + d.naNote + ")" : ""}`;
        } else if (info.status === "VERIFIED") {
          pillClass = "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100";
          stateText = "✓";
          tooltip = `${docDef.label}: Verified | Terima: ${d.receiveTime} | 1st: ${d.firstCheckTime} | 2nd: ${d.secondCheckTime}`;
        } else if (info.status === "PENDING_2ND") {
          pillClass = "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100";
          stateText = "2nd";
          tooltip = `${docDef.label}: Menunggu 2nd Check SPV | Terima: ${d.receiveTime} | 1st: ${d.firstCheckTime}`;
        } else if (info.status === "PENDING_1ST") {
          pillClass = "bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100";
          stateText = "1st";
          tooltip = `${docDef.label}: Menunggu 1st Check Pelaksana | Terima: ${d.receiveTime}`;
        }

        return `<button type="button" title="${escapeHtml(tooltip)}" onclick="openDocModal('${escapeHtml(batch.id)}', '${docDef.code}')" class="inline-flex items-center gap-1 rounded-lg font-bold whitespace-nowrap transition ${padClass} ${pillClass}">
          <span>${docDef.code}</span>
          <span class="opacity-85">${stateText}</span>
        </button>`;
      }

      function renderMatrixTable(filteredBatches) {
        const tbody = document.getElementById("matrix-tbody");
        const emptyEl = document.getElementById("matrix-empty");
        const pageBar = document.getElementById("pagination-bar");
        if (!tbody) return;

        const totalItems = filteredBatches.length;
        if (totalItems === 0) {
          tbody.innerHTML = "";
          if (emptyEl) emptyEl.classList.remove("hidden");
          if (pageBar) pageBar.classList.add("hidden");
          return;
        }

        if (emptyEl) emptyEl.classList.add("hidden");
        if (pageBar) pageBar.classList.remove("hidden");

        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = (currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalItems);
        const pageSlice = filteredBatches.slice(startIdx, endIdx);

        const cellPad = tableDensity === "compact" ? "py-2.5 px-3.5 text-xs" : "py-3.5 px-4 text-sm";

        tbody.innerHTML = pageSlice.map(batch => {
          const ev = evaluateBatch(batch);

          const ppiPills = ["PP", "KP", "KS"].map(code => {
            const def = DOC_LIST.find(x => x.code === code);
            return renderDocPillHtml(batch, def, ev);
          }).join("");

          const qcPill = renderDocPillHtml(batch, DOC_LIST.find(x => x.code === "QC"), ev);
          const mcPill = renderDocPillHtml(batch, DOC_LIST.find(x => x.code === "MC"), ev);

          let statusBadge = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">In Progress (${ev.verifiedCount}/${ev.requiredCount})</span>`;
          if (ev.statusLabel === "Released") {
            statusBadge = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">Released</span>`;
          } else if (ev.statusLabel === "Ready for DPJ") {
            statusBadge = `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">Ready for DPJ</span>`;
          }

          const fmtDay = val => (val === null || val === undefined) ? "—" : `${Number.isInteger(val) ? val : val.toFixed(1)} hari`;

          const detailSub = tableDensity === "detail"
            ? `<div class="text-[11px] text-slate-500 mt-1">Masuk awal: ${escapeHtml(formatShortDate(ev.minReceiveTime))} • Lengkap masuk: ${ev.allReceived ? escapeHtml(formatShortDate(ev.maxReceiveTime)) : "Belum"}</div>`
            : "";

          const todayChip = ev.isTodayComplete
            ? `<span class="ml-1.5 px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">Lengkap Hari Ini</span>`
            : "";

          return `
            <tr class="hover:bg-slate-50/90 transition">
              <td class="${cellPad} align-middle">
                <div class="font-extrabold text-slate-900 whitespace-nowrap">${escapeHtml(batchLabel(batch))}${todayChip}${brftBadgeHtml(batch)}${issueChipHtml(batch)}</div>
                <div class="text-xs text-slate-600 max-w-xs truncate" title="${escapeHtml(batch.batchName)}">${escapeHtml(batch.batchName)}</div>
                ${batchNotesHtml(batch)}
                ${detailSub}
              </td>
              <td class="${cellPad} align-middle">
                <div class="flex flex-wrap items-center gap-1.5">
                  <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-50 border border-slate-200">
                    <span class="text-[10px] font-extrabold text-slate-500 px-1">PPI</span>
                    ${ppiPills}
                  </div>
                  ${qcPill}
                  ${mcPill}
                </div>
              </td>
              <td class="${cellPad} align-middle">${statusBadge}</td>
              <td class="${cellPad} text-right font-semibold text-slate-700 whitespace-nowrap">${fmtDay(ev.avgP1)}</td>
              <td class="${cellPad} text-right font-semibold text-slate-700 whitespace-nowrap">${fmtDay(ev.avgP2)}</td>
              <td class="${cellPad} text-right font-semibold text-slate-700 whitespace-nowrap">${fmtDay(ev.point3)}</td>
              <td class="${cellPad} text-right font-extrabold text-slate-900 whitespace-nowrap">${fmtDay(ev.totalCT)}</td>
              <td class="${cellPad} text-center whitespace-nowrap">
                <button type="button" onclick="openBatchModal('${escapeHtml(batch.id)}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${ev.statusLabel === "Ready for DPJ" ? "bg-purple-600 text-white hover:bg-purple-700" : "bg-slate-100 text-slate-800 hover:bg-slate-200"} transition">
                  ${ev.statusLabel === "Ready for DPJ" ? "Save DPJ" : "Detail"}
                </button>
                <button type="button" onclick="deleteBatch('${escapeHtml(batch.id)}')" class="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 transition" title="Hapus batch ini" aria-label="Hapus batch ${escapeHtml(batchLabel(batch))}">Hapus</button>
              </td>
            </tr>
          `;
        }).join("");

        document.getElementById("pagination-info").textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${totalItems} batch`;
        document.getElementById("pagination-page-label").textContent = `Hal ${currentPage} / ${totalPages}`;
        document.getElementById("btn-prev-page").disabled = currentPage <= 1;
        document.getElementById("btn-next-page").disabled = currentPage >= totalPages;
      }

      /* =====================================================================
         9. MAIN DASHBOARD ORCHESTRATOR & FILTER HANDLERS
         ===================================================================== */
      function getFilteredBatches() {
        const val = (id, d) => { const el = document.getElementById(id); return el ? el.value : d; };
        const q = (val("filter-search", "") || "").trim().toLowerCase();
        const stFilter = val("filter-status", "ALL");
        const docFilter = val("filter-doc", "ALL");

        return batches.filter(b => {
          const ev = evaluateBatch(b);
          const matchText = !q || b.id.toLowerCase().includes(q) || String(b.batchNo || "").toLowerCase().includes(q) || b.batchName.toLowerCase().includes(q);

          let matchStatus = true;
          if (stFilter === "TODAY_COMPLETE") {
            matchStatus = ev.isTodayComplete;
          } else if (stFilter !== "ALL") {
            matchStatus = ev.statusLabel === stFilter;
          }

          let matchDoc = true;
          if (docFilter === "PPI") {
            matchDoc = ["PP", "KP", "KS"].some(c => b.docs[c] && b.docs[c].required);
          } else if (docFilter !== "ALL") {
            matchDoc = Boolean(b.docs[docFilter] && b.docs[docFilter].required);
          }

          return matchText && matchStatus && matchDoc;
        });
      }

      function renderDashboard() {
        renderTodayCompleteList();
        const filtered = getFilteredBatches();
        renderKpisAndCharts(filtered);
        renderMatrixTable(filtered);
      }

      function onActiveDateChange(val) {
        const clean = normalizeDateStr(val);
        if (!clean) return;
        activeDateStr = clean;
        currentPage = 1;
        renderDashboard();
      }

      function onFilterChange() {
        currentPage = 1;
        renderDashboard();
      }

      function filterOnlyTodayComplete() {
        const sel = document.getElementById("filter-status");
        if (sel) sel.value = "TODAY_COMPLETE";
        currentPage = 1;
        renderDashboard();
      }

      function clearFilters() {
        ["filter-search", "filter-status", "filter-doc"].forEach(id => { const el = document.getElementById(id); if (el) el.value = id === "filter-search" ? "" : "ALL"; });
        currentPage = 1;
        renderDashboard();
      }

      function toggleExpandToday() {
        todayExpanded = !todayExpanded;
        renderTodayCompleteList();
      }

      function setTableDensity(mode) {
        tableDensity = mode;
        const btnCompact = document.getElementById("btn-density-compact");
        const btnDetail = document.getElementById("btn-density-detail");
        if (btnCompact && btnDetail) {
          if (mode === "compact") {
            btnCompact.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 text-white transition";
            btnDetail.className = "px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition";
          } else {
            btnDetail.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 text-white transition";
            btnCompact.className = "px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition";
          }
        }
        renderMatrixTable(getFilteredBatches());
      }

      function onPageSizeChange(val) {
        pageSize = Number(val) || 5;
        currentPage = 1;
        renderMatrixTable(getFilteredBatches());
      }

      function changePage(delta) {
        currentPage += delta;
        renderMatrixTable(getFilteredBatches());
      }

      function setInputActiveDate(inputId) {
        const el = document.getElementById(inputId);
        if (el && !el.disabled) {
          el.value = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        }
      }

      /* =====================================================================
         10. MODAL 1: INCOMING DOCUMENT TRIGGER LOGIC
         ===================================================================== */
      // ID internal otomatis & unik (tidak ditampilkan ke pengguna; aman untuk banyak perangkat)
      function generateNextBatchId() {
        const rnd = Math.random().toString(36).slice(2, 5).toUpperCase();
        return `B${Date.now().toString(36).toUpperCase()}${rnd}`;
      }

      // Label yang ditampilkan: No. Bets (atau ID internal bila batch lama tidak punya bets)
      function batchLabel(b) {
        return String((b && (b.batchNo || b.id)) || "").trim();
      }

      function openIncomingModal(preselectedBatchId, preselectedDocCode) {
        const dl = document.getElementById("inc-bets-list");
        if (dl) {
          dl.innerHTML = batches
            .filter(b => evaluateBatch(b).statusLabel !== "Released")
            .map(b => `<option value="${escapeHtml(batchLabel(b))}">${escapeHtml(b.batchName)}</option>`)
            .join("");
        }

        incomingSelectedDocs = new Set();
        incomingEditCode = null;
        document.getElementById("inc-edit-date-box").classList.add("hidden");

        document.getElementById("inc-new-id").value = generateNextBatchId();
        document.getElementById("inc-new-name").value = "";
        const betsEl = document.getElementById("inc-new-bets");
        const pre = preselectedBatchId ? batches.find(b => b.id === preselectedBatchId) : null;
        betsEl.value = pre ? batchLabel(pre) : "";
        lastAutoDetectedName = "";
        lastAutoDetectedCodeAA = "";
        populateProductPresetSelect(document.getElementById("inc-product-preset"), true);

        document.getElementById("inc-receive-date").value = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        document.getElementById("inc-receive-time").value = "";
        incomingTimeAuto = false;
        onIncomingDateChange();
        document.getElementById("inc-note").value = "";

        updateIncomingBetsUi(false, true);
        if (preselectedDocCode) {
          const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
          if (incomingDocState(target, preselectedDocCode).state === "free") {
            incomingSelectedDocs.add(preselectedDocCode);
            renderIncomingDocChoices();
            updateIncomingSaveState();
          }
        }
        document.getElementById("incoming-modal").classList.remove("hidden");
        // Fokus otomatis ke No. Bets, tetapi jangan merebut fokus bila pengguna sudah berpindah ke kolom lain
        if (!pre) setTimeout(() => {
          try {
            const ae = document.activeElement;
            if (!ae || ae === document.body) betsEl.focus();
          } catch (e) {}
        }, 50);
      }

      function closeIncomingModal() {
        document.getElementById("incoming-modal").classList.add("hidden");
      }

      function setIncomingMode() {
        // Dipertahankan agar kompatibel; mode ditentukan otomatis dari No. Bets
        updateIncomingBetsUi(false, true);
      }

      let incomingTargetBatchId = null;
      let incomingEditCode = null;
      let incomingTimeAuto = false;

      function nowClock() {
        const n = new Date();
        return String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
      }
      function cleanClock(v) {
        const t = String(v || "").trim();
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : "";
      }
      function currentUserEmail() {
        const u = window.firebaseAuth && window.firebaseAuth.currentUser;
        return u && u.email ? u.email : "";
      }
      function onIncomingDateChange() {
        const dateEl = document.getElementById("inc-receive-date");
        const timeEl = document.getElementById("inc-receive-time");
        if (!dateEl || !timeEl) return;
        const isToday = normalizeDateStr(dateEl.value) === getSystemTodayStr();
        if (isToday && (!timeEl.value || incomingTimeAuto)) {
          timeEl.value = nowClock();
          incomingTimeAuto = true;
        } else if (!isToday && incomingTimeAuto) {
          timeEl.value = "";
          incomingTimeAuto = false;
        }
      }
      function onIncomingTimeInput() { incomingTimeAuto = false; }
      const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

      function formatDayMonth(dateStr) {
        const clean = normalizeDateStr(dateStr);
        if (!clean) return "—";
        const p = clean.split("-");
        return `${Number(p[2])} ${MONTHS_ID[Number(p[1]) - 1] || ""}`;
      }

      function findBatchByBets(v) {
        const q = normalizeBets(v);
        if (!q) return null;
        return batches.find(b =>
          normalizeBets(b.batchNo) === q ||
          normalizeBets(b.id) === q ||
          normalizeBets(String(b.batchName || "").split(" — Bets ")[1] || "") === q
        ) || null;
      }

      // free = bisa dipilih | received = sudah masuk (terkunci) | na = tidak wajib | locked = batch Released
      function incomingDocState(target, code) {
        if (!target) return { state: "free" };
        const d = target.docs[code];
        if (!d || !d.required) return { state: "na" };
        if (d.receiveTime) return { state: "received", date: d.receiveTime, clock: d.receiveClock || "" };
        if (evaluateBatch(target).statusLabel === "Released") return { state: "locked" };
        return { state: "free" };
      }

      function updateIncomingSaveState() {
        const btn = document.getElementById("inc-submit-btn");
        const noteEl = document.getElementById("inc-save-note");
        if (!btn || !noteEl) return;
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
        let disabled = false, note = "";
        if (target) {
          const ev = evaluateBatch(target);
          const freeCount = DOC_LIST.filter(d => incomingDocState(target, d.code).state === "free").length;
          if (ev.statusLabel === "Released") {
            disabled = true;
            note = "Batch sudah Released — dokumen terkunci. Buka Detail Batch untuk Admin Unlock bila perlu.";
          } else if (freeCount === 0) {
            disabled = true;
            note = "Semua dokumen wajib sudah masuk — tidak ada yang perlu dicatat.";
          }
        }
        btn.disabled = disabled;
        noteEl.textContent = note;
        noteEl.classList.toggle("hidden", !note);
      }

      function startEditIncomingDocDate(code) {
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
        if (!target || !target.docs[code] || !target.docs[code].receiveTime) return;
        if (evaluateBatch(target).statusLabel === "Released") {
          showToast("Batch sudah Released (terkunci). Buka Detail Batch untuk Admin Unlock bila perlu mengubah tanggal.", "error");
          return;
        }
        incomingEditCode = code;
        document.getElementById("inc-edit-date-code").textContent = `${code} — ${batchLabel(target)}`;
        document.getElementById("inc-edit-date-input").value = target.docs[code].receiveTime;
        document.getElementById("inc-edit-time-input").value = target.docs[code].receiveClock || "";
        document.getElementById("inc-edit-note-input").value = target.docs[code].arrivalNote || "";
        document.getElementById("inc-edit-note-done").checked = !!target.docs[code].arrivalNoteDone;
        document.getElementById("inc-edit-date-box").classList.remove("hidden");
      }

      function cancelEditIncomingDocDate() {
        incomingEditCode = null;
        document.getElementById("inc-edit-date-box").classList.add("hidden");
      }

      function saveEditIncomingDocDate() {
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
        const code = incomingEditCode;
        if (!target || !code) return;
        const newDate = normalizeDateStr(document.getElementById("inc-edit-date-input").value);
        if (!newDate) {
          showToast("Tanggal terima tidak valid.", "error");
          return;
        }
        const d = target.docs[code];
        const oldDate = d.receiveTime;
        const oldClock = d.receiveClock || "";
        const newClock = cleanClock(document.getElementById("inc-edit-time-input").value);
        const oldNote = String(d.arrivalNote || "").trim();
        const newNote = (document.getElementById("inc-edit-note-input").value || "").trim();
        const oldDone = !!d.arrivalNoteDone;
        const newDone = newNote ? document.getElementById("inc-edit-note-done").checked : false;

        const timeChanged = newDate !== oldDate || newClock !== oldClock;
        const noteChanged = newNote !== oldNote || newDone !== oldDone;
        if (!timeChanged && !noteChanged) { cancelEditIncomingDocDate(); return; }

        const oldTxt = `${oldDate}${oldClock ? " " + oldClock : ""}`;
        const newTxt = `${newDate}${newClock ? " " + newClock : ""}`;
        if (timeChanged && !window.confirm(`Ubah waktu terima ${code} pada ${batchLabel(target)}\ndari ${oldTxt} menjadi ${newTxt}?` + (newDate !== oldDate ? "\n\nPerubahan tanggal memengaruhi perhitungan cycle time." : ""))) return;

        if (timeChanged) {
          d.receiveTime = newDate;
          d.receiveClock = newClock;
        }
        d.arrivalNote = newNote;
        d.arrivalNoteDone = newDone;
        d.editedAt = new Date().toISOString();
        d.editedBy = currentUserEmail();
        saveBatches();
        cancelEditIncomingDocDate();
        renderDashboard();
        renderIncomingDocChoices();
        updateIncomingSaveState();
        showToast(timeChanged ? `Waktu terima ${code} pada ${batchLabel(target)} diubah menjadi ${newTxt}.` : `Keterangan ${code} pada ${batchLabel(target)} disimpan.`, "success");
      }

      function renderIncomingDocChoices() {
        const wrap = document.getElementById("inc-doc-choices");
        const captionEl = document.getElementById("inc-doc-caption");
        if (!wrap) return;
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;

        wrap.innerHTML = DOC_LIST.map(def => {
          const st = incomingDocState(target, def.code);
          const base = "relative p-2 rounded-xl border text-center flex flex-col items-center gap-0.5 transition";

          if (st.state === "received") {
            return `
              <div class="${base} bg-emerald-50 border-emerald-400 text-emerald-800 cursor-default" title="Sudah masuk ${escapeHtml(formatShortDate(st.date))}${st.clock ? " " + escapeHtml(st.clock) : ""} — terkunci">
                <span class="text-xs font-extrabold">✓ ${def.code}</span>
                <span class="text-[10px] font-semibold">${escapeHtml(formatDayMonth(st.date))}</span>
                <button type="button" onclick="startEditIncomingDocDate('${def.code}')" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-emerald-300 text-[10px] text-emerald-700 hover:bg-emerald-100 leading-none" title="Ubah tanggal terima" aria-label="Ubah tanggal terima ${def.code}">✎</button>
              </div>`;
          }
          if (st.state === "na" || st.state === "locked") {
            return `
              <div class="${base} bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed" title="${st.state === "na" ? "Tidak wajib (N/A)" : "Batch Released (terkunci)"}">
                <span class="text-xs font-extrabold">${def.code}</span>
                <span class="text-[10px]">${st.state === "na" ? "N/A" : "Terkunci"}</span>
              </div>`;
          }
          const isSelected = incomingSelectedDocs.has(def.code);
          const style = isSelected
            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
            : "bg-white text-slate-800 border-slate-300 hover:border-blue-400 hover:bg-blue-50";
          return `
            <button type="button" aria-pressed="${isSelected}" onclick="selectIncomingDoc('${def.code}')" class="${base} ${style}">
              <span class="text-xs font-extrabold">${isSelected ? "✓ " : ""}${def.code}</span>
              <span class="text-[10px] opacity-80">${target ? "Belum" : "Baru"}</span>
            </button>`;
        }).join("");

        if (captionEl) {
          const chosen = DOC_LIST.filter(d => incomingSelectedDocs.has(d.code));
          captionEl.textContent = chosen.length
            ? `Terpilih (${chosen.length}): ${chosen.map(d => d.label).join(", ")}`
            : "Belum ada dokumen dipilih — klik satu atau lebih dokumen.";
        }
      }

      let lastIncomingBetsValue = null;
      function updateIncomingBetsUi(shouldAutoFillName, force) {
        const betsEl = document.getElementById("inc-new-bets");
        forceUpperInput(betsEl);
        const betsVal = betsEl.value.trim();
        // Hindari menggambar ulang tombol bila isi tidak berubah (mis. event blur/change saat klik tombol dokumen)
        if (!force && betsVal === lastIncomingBetsValue) return;
        lastIncomingBetsValue = betsVal;
        const nameInput = document.getElementById("inc-new-name");
        const badgeEl = document.getElementById("inc-bets-detect-badge");
        const newFields = document.getElementById("inc-new-fields");
        const defWrap = document.getElementById("inc-apply-default-wrap");
        const defLabel = document.getElementById("inc-apply-default-label");
        const presetSel = document.getElementById("inc-product-preset");

        const target = findBatchByBets(betsVal);
        incomingTargetBatchId = target ? target.id : null;

        if (!betsVal) {
          badgeEl.classList.add("hidden");
          newFields.classList.add("hidden");
          defWrap.classList.add("hidden");
          lastAutoDetectedCodeAA = "";
        } else if (target) {
          const ev = evaluateBatch(target);
          const released = ev.statusLabel === "Released";
          badgeEl.className = `px-3 py-2 rounded-xl text-xs font-semibold border ${released ? "bg-slate-100 text-slate-700 border-slate-300" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`;
          badgeEl.textContent = `Batch ditemukan: ${target.batchName} — ${ev.arrivedCount}/${ev.requiredCount} dokumen wajib sudah masuk.` + (released ? " Batch sudah Released (terkunci)." : "");
          badgeEl.classList.remove("hidden");
          newFields.classList.add("hidden");
          defWrap.classList.add("hidden");
          lastAutoDetectedCodeAA = "";
        } else {
          const info = detectBetsPattern(betsVal);
          badgeEl.className = `px-3 py-2 rounded-xl text-xs font-semibold border ${info.badgeClass}`;
          badgeEl.textContent = info.state === "PARTIAL" ? info.badgeText : `Batch baru — ${info.badgeText}`;
          badgeEl.classList.remove("hidden");
          newFields.classList.remove("hidden");

          if (info.state === "MATCHED" && info.matchedProduct) {
            const prod = info.matchedProduct;
            const currentName = nameInput.value.trim();
            const codeChanged = lastAutoDetectedCodeAA !== info.aa;
            if (shouldAutoFillName && (codeChanged || !currentName || currentName === lastAutoDetectedName)) {
              nameInput.value = prod.name;
              lastAutoDetectedName = prod.name;
            }
            lastAutoDetectedCodeAA = info.aa;
            if (presetSel) presetSel.value = prod.id;
            const docList = Array.isArray(prod.defaultDocs) && prod.defaultDocs.length ? prod.defaultDocs : ["PP", "KP", "KS", "QC", "MC"];
            defLabel.textContent = `Terapkan default dokumen wajib produk (${docList.join(", ")})`;
            defWrap.classList.remove("hidden");
          } else {
            lastAutoDetectedCodeAA = "";
            defWrap.classList.add("hidden");
          }
        }

        // Dokumen yang tidak bisa dipilih (sudah masuk / N/A / terkunci) dikeluarkan dari pilihan
        Array.from(incomingSelectedDocs).forEach(c => {
          if (incomingDocState(target, c).state !== "free") incomingSelectedDocs.delete(c);
        });
        renderIncomingDocChoices();
        updateIncomingSaveState();
      }

      function onIncomingBetsOrProductChange(source) {
        if (source === "bets") {
          updateIncomingBetsUi(true);
        } else if (source === "name") {
          const nameVal = document.getElementById("inc-new-name").value.trim();
          if (nameVal !== lastAutoDetectedName) {
            const presetSel = document.getElementById("inc-product-preset");
            if (presetSel) presetSel.value = "";
          }
        }
      }

      function onIncomingProductPresetChange(productId) {
        const prod = masterProducts.find(p => p.id === productId);
        if (!prod) return;
        const nameInput = document.getElementById("inc-new-name");
        nameInput.value = prod.name;
        lastAutoDetectedName = prod.name;

        const betsInput = document.getElementById("inc-new-bets");
        if (prod.codeAA && !betsInput.value.trim()) {
          betsInput.value = `${String(prod.codeAA).toUpperCase()}01${currentYearInfo().digit}`;
          updateIncomingBetsUi(false);
        }
      }

      function selectIncomingDoc(code) {
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
        if (incomingDocState(target, code).state !== "free") return;
        if (incomingSelectedDocs.has(code)) incomingSelectedDocs.delete(code);
        else incomingSelectedDocs.add(code);
        renderIncomingDocChoices();
      }

      function selectAllIncomingDocs(selectAll) {
        const target = incomingTargetBatchId ? batches.find(b => b.id === incomingTargetBatchId) : null;
        incomingSelectedDocs = new Set(
          selectAll ? DOC_LIST.map(d => d.code).filter(c => incomingDocState(target, c).state === "free") : []
        );
        renderIncomingDocChoices();
      }

      function submitIncomingDocument() {
        const receiveDate = normalizeDateStr(document.getElementById("inc-receive-date").value);
        const note = (document.getElementById("inc-note").value || "").trim();
        const betsVal = normalizeBets(document.getElementById("inc-new-bets").value);
        const receiveClock = cleanClock(document.getElementById("inc-receive-time").value);
        const recordedAt = new Date().toISOString();
        const recordedBy = currentUserEmail();

        if (!betsVal) {
          showToast("No. Bets wajib diisi.", "error");
          return;
        }
        if (!receiveDate) {
          showToast("Tanggal terima dokumen wajib diisi.", "error");
          return;
        }

        const target = findBatchByBets(betsVal);
        const selectedCodes = DOC_LIST.map(d => d.code)
          .filter(c => incomingSelectedDocs.has(c) && incomingDocState(target, c).state === "free");
        if (selectedCodes.length === 0) {
          showToast("Pilih minimal satu dokumen yang belum masuk.", "error");
          return;
        }
        const codesText = selectedCodes.join(", ");

        if (!target) {
          // ---- Batch baru ----
          const newId = (document.getElementById("inc-new-id").value || "").trim() || generateNextBatchId();
          const newName = (document.getElementById("inc-new-name").value || "").trim();
          if (!newName) {
            showToast("Nama Produk wajib diisi untuk batch baru.", "error");
            return;
          }

          const newBatch = {
            id: newId,
            batchNo: betsVal,
            productName: newName,
            batchName: `${newName} — Bets ${betsVal}`,
            dpjTime: "",
            dpjPic: "",
            issueOpen: false,
            issueNote: "",
            docs: createEmptyDocs()
          };

          const det = detectBetsPattern(betsVal);
          const applyDefCheckbox = document.getElementById("inc-apply-default-docs");
          if (det.state === "MATCHED" && det.matchedProduct && applyDefCheckbox && applyDefCheckbox.checked && Array.isArray(det.matchedProduct.defaultDocs) && det.matchedProduct.defaultDocs.length > 0) {
            const reqSet = new Set(det.matchedProduct.defaultDocs);
            selectedCodes.forEach(c => reqSet.add(c));
            DOC_LIST.forEach(def => {
              if (!reqSet.has(def.code)) {
                newBatch.docs[def.code].required = false;
                newBatch.docs[def.code].naNote = `Tidak termasuk default produk ${det.matchedProduct.name}`;
              }
            });
          }

          selectedCodes.forEach(code => {
            newBatch.docs[code].receiveTime = receiveDate;
            newBatch.docs[code].receiveClock = receiveClock;
            newBatch.docs[code].recordedAt = recordedAt;
            newBatch.docs[code].recordedBy = recordedBy;
            newBatch.docs[code].arrivalNote = note;
            newBatch.docs[code].arrivalNoteDone = false;
          });

          batches.unshift(newBatch);
          saveBatches();
          closeIncomingModal();
          renderDashboard();
          showToast(`Batch ${batchLabel(newBatch)} dibuat dengan dokumen masuk: ${codesText}.`, "success");
          return;
        }

        // ---- Batch yang sudah ada (hanya dokumen yang belum masuk) ----
        if (evaluateBatch(target).statusLabel === "Released") {
          showToast("Batch sudah Released — dokumen terkunci.", "error");
          return;
        }
        selectedCodes.forEach(code => {
          const docObj = target.docs[code];
          docObj.receiveTime = receiveDate;
          docObj.receiveClock = receiveClock;
          docObj.recordedAt = recordedAt;
          docObj.recordedBy = recordedBy;
          if (note) { docObj.arrivalNote = note; docObj.arrivalNoteDone = false; }
        });

        saveBatches();
        closeIncomingModal();
        renderDashboard();

        const ev = evaluateBatch(target);
        if (ev.isTodayComplete) {
          showToast(`Dokumen ${codesText} masuk — Batch ${batchLabel(target)} LENGKAP pada hari berjalan!`, "success");
        } else {
          showToast(`Kedatangan dokumen ${codesText} dicatat pada ${batchLabel(target)}.`, "success");
        }
      }

      /* =====================================================================
         11. MODAL 2: QUICK ACTION PER DOKUMEN (KLIK PIL DI MATRIKS)
         ===================================================================== */
      function openDocModal(batchId, docCode) {
        const batch = batches.find(b => b.id === batchId);
        const docDef = DOC_LIST.find(d => d.code === docCode);
        if (!batch || !docDef) return;

        const d = batch.docs[docCode];
        const ev = evaluateBatch(batch);
        const isLocked = ev.statusLabel === "Released";
        const todayVal = normalizeDateStr(activeDateStr) || getSystemTodayStr();

        document.getElementById("doc-modal-code").textContent = docCode;
        document.getElementById("doc-modal-title").textContent = docDef.label;
        document.getElementById("doc-modal-sub").textContent = `${batch.batchName}`;

        const fullBtn = document.getElementById("doc-modal-full-btn");
        fullBtn.onclick = function () {
          closeDocModal();
          openBatchModal(batchId);
        };

        const body = document.getElementById("doc-modal-body");

        if (isLocked) {
          body.innerHTML = `
            <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900">
              Batch ini sudah <strong>Released (Save DPJ pada ${escapeHtml(batch.dpjTime)})</strong>. Buka Detail Batch untuk Admin Unlock jika perlu perubahan.
            </div>
            <div class="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs flex flex-col gap-1.5">
              <div><strong>Status:</strong> ${d.required ? "Dokumen Wajib (Verified)" : "Tidak Perlu (N/A)"}</div>
              <div><strong>Tgl Terima:</strong> ${escapeHtml(d.receiveTime || "—")}</div>
              <div><strong>Tgl 1st Check:</strong> ${escapeHtml(d.firstCheckTime || "—")} (${escapeHtml(d.firstPic || "—")})</div>
              <div><strong>Tgl 2nd Check:</strong> ${escapeHtml(d.secondCheckTime || "—")} (${escapeHtml(d.secondPic || "—")})</div>
            </div>
          `;
          document.getElementById("doc-modal").classList.remove("hidden");
          return;
        }

        // Toggle Wajib vs N/A section
        let naSectionHtml = `
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-700">Status Kewajiban Dokumen</span>
              <button type="button" onclick="quickToggleRequired('${escapeHtml(batch.id)}', '${docCode}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold ${d.required ? "bg-slate-200 text-slate-700 hover:bg-slate-300" : "bg-blue-600 text-white hover:bg-blue-700"} transition">
                ${d.required ? "Tandai Tidak Perlu (N/A)" : "Aktifkan sebagai Wajib"}
              </button>
            </div>
            ${!d.required ? `
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Alasan Tidak Perlu (N/A)</label>
                <div class="flex gap-2">
                  <input type="text" id="qm-na-note" value="${escapeHtml(d.naNote || "")}" placeholder="Misal: Produk non-steril tidak perlu MC" class="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                  <button type="button" onclick="quickSaveNaNote('${escapeHtml(batch.id)}', '${docCode}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-white">Simpan</button>
                </div>
              </div>
            ` : ""}
          </div>
        `;

        let stepHtml = "";
        if (!d.required) {
          stepHtml = `<p class="text-xs text-slate-500">Dokumen ini ditandai <strong>Tidak Perlu (N/A)</strong> dan tidak akan menahan proses Save DPJ.</p>`;
        } else if (!d.receiveTime) {
          stepHtml = `
            <div class="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 flex flex-col gap-3">
              <div class="text-xs font-bold text-blue-900">Tahap 1: Catat Tanggal Terima Dokumen</div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Terima</label>
                <input type="date" id="qm-date-input" value="${todayVal}" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Kedatangan (Opsional)</label>
                <input type="text" id="qm-note-input" value="${escapeHtml(d.arrivalNote || "")}" placeholder="Catatan masuk..." class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              </div>
              <button type="button" onclick="quickAdvanceStep('${escapeHtml(batch.id)}', '${docCode}', 'RECEIVE')" class="w-full py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition">Simpan Tanggal Terima</button>
            </div>
          `;
        } else if (!d.firstCheckTime) {
          stepHtml = `
            <div class="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 flex flex-col gap-3">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-blue-900">Tahap 2: First Check (Pelaksana)</span>
                <span class="text-slate-600">Diterima: <strong>${escapeHtml(d.receiveTime)}</strong></span>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal First Check</label>
                <input type="date" id="qm-date-input" value="${todayVal}" min="${escapeHtml(d.receiveTime)}" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Pelaksana</label>
                <select id="qm-pic-input" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl">${personnelOptionsHtml("first", d.firstPic)}</select>
              </div>
              <button type="button" onclick="quickAdvanceStep('${escapeHtml(batch.id)}', '${docCode}', 'FIRST')" class="w-full py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition">Selesaikan First Check</button>
            </div>
          `;
        } else if (!d.secondCheckTime) {
          stepHtml = `
            <div class="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex flex-col gap-3">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-amber-900">Tahap 3: Second Check (SPV / Officer)</span>
                <span class="text-slate-600">1st Check: <strong>${escapeHtml(d.firstCheckTime)}</strong></span>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Second Check</label>
                <input type="date" id="qm-date-input" value="${todayVal}" min="${escapeHtml(d.firstCheckTime)}" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nama SPV / Officer</label>
                <select id="qm-pic-input" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl">${personnelOptionsHtml("second", d.secondPic)}</select>
              </div>
              <button type="button" onclick="quickAdvanceStep('${escapeHtml(batch.id)}', '${docCode}', 'SECOND')" class="w-full py-2 rounded-xl text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 transition">Verifikasi Second Check</button>
            </div>
          `;
        } else {
          const p1 = diffDays(d.receiveTime, d.firstCheckTime);
          const p2 = diffDays(d.firstCheckTime, d.secondCheckTime);
          stepHtml = `
            <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-950 flex flex-col gap-1.5">
              <div class="font-bold text-emerald-800">✓ Dokumen Sudah Verified</div>
              <div><strong>Tgl Terima:</strong> ${escapeHtml(d.receiveTime)}</div>
              <div><strong>First Check:</strong> ${escapeHtml(d.firstCheckTime)} (${escapeHtml(d.firstPic || "Pelaksana")}) • Durasi Point 1: <strong>${p1} hari</strong></div>
              <div><strong>Second Check:</strong> ${escapeHtml(d.secondCheckTime)} (${escapeHtml(d.secondPic || "SPV")}) • Durasi Point 2: <strong>${p2} hari</strong></div>
            </div>
          `;
        }

        let noteEditHtml = "";
        if (d.required && d.receiveTime) {
          noteEditHtml = `
            <div class="border-t border-slate-200 pt-3 mt-1 flex flex-col gap-2">
              <label for="qm-edit-note" class="block text-xs font-bold text-slate-700">Keterangan Kedatangan</label>
              <input type="text" id="qm-edit-note" value="${escapeHtml(d.arrivalNote || "")}" placeholder="Contoh: RFID menyusul (kosongkan untuk menghapus)" class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 cursor-pointer">
                  <input type="checkbox" id="qm-edit-note-done" ${d.arrivalNoteDone ? "checked" : ""} class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                  Keterangan sudah selesai
                </label>
                <button type="button" onclick="saveDocNote('${escapeHtml(batch.id)}', '${docCode}')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 transition">Simpan Keterangan</button>
              </div>
            </div>`;
        }
        body.innerHTML = naSectionHtml + stepHtml + noteEditHtml;
        document.getElementById("doc-modal").classList.remove("hidden");
      }

      function closeDocModal() {
        document.getElementById("doc-modal").classList.add("hidden");
      }

      function quickToggleRequired(batchId, docCode) {
        const batch = batches.find(b => b.id === batchId);
        if (!batch) return;
        const d = batch.docs[docCode];
        d.required = !d.required;
        if (!d.required) {
          d.receiveTime = "";
          d.firstCheckTime = "";
          d.firstPic = "";
          d.secondCheckTime = "";
          d.secondPic = "";
        }
        saveBatches();
        renderDashboard();
        openDocModal(batchId, docCode);
        showToast(`${docCode} diubah menjadi ${d.required ? "Dokumen Wajib" : "Tidak Perlu (N/A)"}.`, "success");
      }

      function quickSaveNaNote(batchId, docCode) {
        const batch = batches.find(b => b.id === batchId);
        if (!batch) return;
        const noteEl = document.getElementById("qm-na-note");
        batch.docs[docCode].naNote = noteEl ? noteEl.value.trim() : "";
        saveBatches();
        renderDashboard();
        showToast(`Alasan N/A untuk ${docCode} disimpan.`, "success");
      }

      function saveDocNote(batchId, docCode) {
        const batch = batches.find(b => b.id === batchId);
        if (!batch || !batch.docs[docCode]) return;
        if (evaluateBatch(batch).statusLabel === "Released") {
          showToast("Batch sudah Released (terkunci).", "error");
          return;
        }
        const d = batch.docs[docCode];
        const note = (document.getElementById("qm-edit-note").value || "").trim();
        d.arrivalNote = note;
        d.arrivalNoteDone = note ? document.getElementById("qm-edit-note-done").checked : false;
        saveBatches();
        renderDashboard();
        openDocModal(batchId, docCode);
        showToast(note ? `Keterangan ${docCode} disimpan${d.arrivalNoteDone ? " (selesai)" : ""}.` : `Keterangan ${docCode} dihapus.`, "success");
      }

      function quickAdvanceStep(batchId, docCode, step) {
        const batch = batches.find(b => b.id === batchId);
        if (!batch) return;
        const d = batch.docs[docCode];
        const dateVal = normalizeDateStr(document.getElementById("qm-date-input").value);

        if (!dateVal) {
          showToast("Tanggal wajib diisi.", "error");
          return;
        }

        if (step === "RECEIVE") {
          const noteVal = (document.getElementById("qm-note-input").value || "").trim();
          d.receiveTime = dateVal;
          d.arrivalNote = noteVal;
          d.arrivalNoteDone = false;
          saveBatches();
          closeDocModal();
          renderDashboard();
          const ev = evaluateBatch(batch);
          showToast(
            ev.isTodayComplete
              ? `Dokumen ${docCode} masuk — Batch ${batchLabel(batch)} LENGKAP pada hari berjalan!`
              : `Tanggal terima ${docCode} disimpan (${dateVal}).`,
            "success"
          );
          return;
        }

        if (step === "FIRST") {
          if (diffDays(d.receiveTime, dateVal) < 0) {
            showToast("Tanggal 1st Check tidak boleh lebih awal dari Tanggal Terima.", "error");
            return;
          }
          const picVal = (document.getElementById("qm-pic-input").value || "").trim();
          if (!picVal && personnelRequired("first")) {
            showToast("Pilih nama Pelaksana dari daftar.", "error");
            return;
          }
          d.firstCheckTime = dateVal;
          d.firstPic = picVal || "Pelaksana";
          stampKpiForBatch(batch);
          saveBatches();
          closeDocModal();
          renderDashboard();
          showToast(`First Check ${docCode} selesai (${dateVal}).`, "success");
          return;
        }

        if (step === "SECOND") {
          if (diffDays(d.firstCheckTime, dateVal) < 0) {
            showToast("Tanggal 2nd Check tidak boleh lebih awal dari Tanggal 1st Check.", "error");
            return;
          }
          const picVal = (document.getElementById("qm-pic-input").value || "").trim();
          if (!picVal && personnelRequired("second")) {
            showToast("Pilih nama SPV / Officer dari daftar.", "error");
            return;
          }
          d.secondCheckTime = dateVal;
          d.secondPic = picVal || "SPV / Officer";
          saveBatches();
          closeDocModal();
          renderDashboard();
          const ev = evaluateBatch(batch);
          showToast(
            ev.allVerified
              ? `Semua dokumen wajib ${batchLabel(batch)} Verified! Siap Save DPJ.`
              : `Second Check ${docCode} terverifikasi (${dateVal}).`,
            "success"
          );
        }
      }

      /* =====================================================================
         12. MODAL 3: DETAIL BATCH LENGKAP & SAVE DPJ (1X PER BATCH)
         ===================================================================== */
      function openNewBatchModal() {
        editingOriginalId = null;
        draftUnlocked = true;
        formDraft = {
          id: generateNextBatchId(),
          batchNo: "",
          productName: "",
          batchName: "",
          dpjTime: "",
          dpjPic: "",
          issueOpen: false,
          issueNote: "",
          docs: createEmptyDocs()
        };
        document.getElementById("batch-modal-title").textContent = "Buat Batch Perilisan Baru";
        renderBatchModal();
        document.getElementById("batch-modal").classList.remove("hidden");
      }

      function openBatchModal(batchId) {
        const found = batches.find(b => b.id === batchId);
        if (!found) return;
        editingOriginalId = found.id;
        formDraft = cloneObj(found);
        const ev = evaluateBatch(formDraft);
        draftUnlocked = ev.statusLabel !== "Released";
        document.getElementById("batch-modal-title").textContent = `Detail Batch — ${batchLabel(found)}`;
        const delBtn = document.getElementById("bm-delete-btn");
        if (delBtn) delBtn.classList.remove("hidden");
        renderBatchModal();
        document.getElementById("batch-modal").classList.remove("hidden");
      }

      function closeBatchModal() {
        const delBtn = document.getElementById("bm-delete-btn");
        if (delBtn) delBtn.classList.add("hidden");
        document.getElementById("batch-modal").classList.add("hidden");
        formDraft = null;
      }

      function unlockDraftBatch() {
        draftUnlocked = true;
        renderBatchModal();
        showToast("Mode koreksi Admin aktif untuk batch ini.", "success");
      }

      function syncDraftBatchName() {
        if (!formDraft) return;
        const pName = (formDraft.productName || "").trim();
        const bNo = (formDraft.batchNo || "").trim();
        if (pName && bNo) {
          formDraft.batchName = `${pName} — Bets ${bNo}`;
        } else if (pName) {
          formDraft.batchName = pName;
        }
      }

      function onBatchModalBetsInput(val) {
        if (!formDraft) return;
        forceUpperInput(document.getElementById("bm-batch-no"));
        val = String(val || "").toUpperCase();
        formDraft.batchNo = val;
        const det = detectBetsPattern(val);
        if (det.state === "MATCHED" && det.matchedProduct) {
          if (!formDraft.productName || formDraft.productName === lastAutoDetectedName) {
            formDraft.productName = det.matchedProduct.name;
            lastAutoDetectedName = det.matchedProduct.name;
            const nameEl = document.getElementById("bm-batch-name");
            if (nameEl) nameEl.value = formDraft.productName;
          }
        }
        syncDraftBatchName();
        renderBatchModalBetsBadge();
      }

      function onBatchModalNameInput(val) {
        if (!formDraft) return;
        formDraft.productName = val;
        syncDraftBatchName();
      }

      function onBatchModalProductPreset(prodId) {
        if (!formDraft) return;
        const prod = masterProducts.find(p => p.id === prodId);
        if (!prod) return;
        formDraft.productName = prod.name;
        lastAutoDetectedName = prod.name;
        document.getElementById("bm-batch-name").value = prod.name;
        if (prod.codeAA && !String(formDraft.batchNo || "").trim()) {
          formDraft.batchNo = `${String(prod.codeAA).toUpperCase()}01${currentYearInfo().digit}`;
          document.getElementById("bm-batch-no").value = formDraft.batchNo;
        }
        syncDraftBatchName();
        renderBatchModalBetsBadge();
      }

      function renderBatchModalBetsBadge() {
        const badge = document.getElementById("bm-bets-detect-badge");
        if (!badge || !formDraft) return;
        const det = detectBetsPattern(formDraft.batchNo);
        if (det.state === "EMPTY") {
          badge.classList.add("hidden");
          return;
        }
        badge.className = `sm:col-span-3 px-3 py-2 rounded-xl text-xs font-semibold border ${det.badgeClass}`;
        badge.textContent = det.badgeText;
        badge.classList.remove("hidden");
      }

      function renderBatchModal() {
        if (!formDraft) return;
        const ev = evaluateBatch(formDraft);
        const isLocked = ev.statusLabel === "Released" && !draftUnlocked;

        const lockBanner = document.getElementById("batch-lock-banner");
        if (lockBanner) lockBanner.classList.toggle("hidden", !isLocked);

        const idInput = document.getElementById("bm-release-id");
        const betsInput = document.getElementById("bm-batch-no");
        const nameInput = document.getElementById("bm-batch-name");
        const presetSel = document.getElementById("bm-product-preset");

        const derivedProductName = formDraft.productName || String(formDraft.batchName || "").split(" — Bets ")[0] || "";
        const derivedBatchNo = formDraft.batchNo || (String(formDraft.batchName || "").split(" — Bets ")[1] || "");
        formDraft.productName = derivedProductName;
        formDraft.batchNo = normalizeBets(derivedBatchNo);

        idInput.value = formDraft.id || "";
        betsInput.value = formDraft.batchNo || "";
        nameInput.value = formDraft.productName || "";
        idInput.disabled = isLocked || Boolean(editingOriginalId);
        betsInput.disabled = isLocked;
        nameInput.disabled = isLocked;
        if (presetSel) {
          populateProductPresetSelect(presetSel, false);
          presetSel.disabled = isLocked;
        }
        renderBatchModalBetsBadge();

        const docsContainer = document.getElementById("bm-docs-container");
        docsContainer.innerHTML = DOC_LIST.map(def => {
          const d = formDraft.docs[def.code];
          const p1 = (d.required && d.receiveTime && d.firstCheckTime) ? diffDays(d.receiveTime, d.firstCheckTime) : null;
          const p2 = (d.required && d.firstCheckTime && d.secondCheckTime) ? diffDays(d.firstCheckTime, d.secondCheckTime) : null;

          const cardBg = !d.required ? "bg-slate-50/80 opacity-80" : "bg-white";
          const inputsDisabled = isLocked || !d.required;

          return `
            <div class="${cardBg} border border-slate-200 rounded-xl p-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-xs font-extrabold">${def.code}</span>
                  <span class="text-xs font-bold text-slate-900">${def.label}</span>
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">${def.group}</span>
                </div>

                <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" ${d.required ? "checked" : ""} ${isLocked ? "disabled" : ""} onchange="onDraftDocRequired('${def.code}', this.checked)" class="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span>Dokumen Diperlukan</span>
                </label>
              </div>

              ${!d.required ? `
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">Alasan Tidak Perlu / N/A</label>
                  <input type="text" value="${escapeHtml(d.naNote || "")}" ${isLocked ? "disabled" : ""} oninput="onDraftDocField('${def.code}', 'naNote', this.value)" placeholder="Contoh: Sediaan non-steril tidak perlu MC" class="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                </div>
              ` : `
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div class="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-[11px] font-bold text-slate-700">1. Tanggal Terima</span>
                      ${!inputsDisabled ? `<button type="button" onclick="setDraftDocToday('${def.code}', 'receiveTime')" class="text-[11px] font-semibold text-blue-600 hover:underline">Hari Ini</button>` : ""}
                    </div>
                    <input type="date" value="${escapeHtml(d.receiveTime || "")}" ${inputsDisabled ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'receiveTime', this.value)" class="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                  </div>

                  <div class="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-[11px] font-bold text-blue-800">2. 1st Check ${p1 !== null && p1 >= 0 ? `(${p1}h)` : ""}</span>
                      ${!inputsDisabled && d.receiveTime ? `<button type="button" onclick="setDraftDocToday('${def.code}', 'firstCheckTime')" class="text-[11px] font-semibold text-blue-600 hover:underline">Hari Ini</button>` : ""}
                    </div>
                    <input type="date" value="${escapeHtml(d.firstCheckTime || "")}" ${inputsDisabled || !d.receiveTime ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'firstCheckTime', this.value)" class="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mb-1.5" />
                    <select ${inputsDisabled || !d.receiveTime ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'firstPic', this.value)" class="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg">${personnelOptionsHtml("first", d.firstPic)}</select>
                  </div>

                  <div class="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-[11px] font-bold text-indigo-800">3. 2nd Check ${p2 !== null && p2 >= 0 ? `(${p2}h)` : ""}</span>
                      ${!inputsDisabled && d.firstCheckTime ? `<button type="button" onclick="setDraftDocToday('${def.code}', 'secondCheckTime')" class="text-[11px] font-semibold text-indigo-600 hover:underline">Hari Ini</button>` : ""}
                    </div>
                    <input type="date" value="${escapeHtml(d.secondCheckTime || "")}" ${inputsDisabled || !d.firstCheckTime ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'secondCheckTime', this.value)" class="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mb-1.5" />
                    <select ${inputsDisabled || !d.firstCheckTime ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'secondPic', this.value)" class="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg">${personnelOptionsHtml("second", d.secondPic)}</select>
                  </div>
                </div>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <label class="text-[11px] font-semibold text-slate-600 shrink-0">Keterangan kedatangan</label>
                  <input type="text" value="${escapeHtml(d.arrivalNote || "")}" ${isLocked ? "disabled" : ""} oninput="onDraftDocField('${def.code}', 'arrivalNote', this.value)" placeholder="Contoh: RFID menyusul (kosongkan untuk menghapus)" class="flex-1 min-w-[10rem] px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500" />
                  <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 cursor-pointer">
                    <input type="checkbox" ${d.arrivalNoteDone ? "checked" : ""} ${isLocked ? "disabled" : ""} onchange="onDraftDocField('${def.code}', 'arrivalNoteDone', this.checked)" class="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                    Selesai
                  </label>
                </div>
              `}
            </div>
          `;
        }).join("");

        // Sync Point 3 (Save DPJ) section
        const dpjDateInput = document.getElementById("bm-dpj-date");
        const dpjPicInput = document.getElementById("bm-dpj-pic");
        const dpjBadge = document.getElementById("bm-dpj-badge");
        const dpjReadiness = document.getElementById("bm-dpj-readiness");
        const saveProgressBtn = document.getElementById("bm-save-progress-btn");
        const saveDpjBtn = document.getElementById("bm-save-dpj-btn");
        const dpjTodayBtn = document.getElementById("bm-dpj-today-btn");

        dpjDateInput.value = formDraft.dpjTime || "";
        const issueChk = document.getElementById("bm-issue-open");
        const issueTxt = document.getElementById("bm-issue-note");
        if (issueChk && issueTxt) {
          issueChk.checked = !!formDraft.issueOpen;
          issueTxt.value = formDraft.issueNote || "";
          issueChk.disabled = isLocked;
          const cancelBtn = document.getElementById("bm-dpj-cancel-btn");
          if (cancelBtn) cancelBtn.classList.toggle("hidden", !formDraft.dpjTime);
          issueTxt.disabled = isLocked;
        }
        dpjPicInput.innerHTML = personnelOptionsHtml("second", formDraft.dpjPic);
        dpjPicInput.value = formDraft.dpjPic || "";

        const canDpj = ev.allVerified && !isLocked;
        dpjDateInput.disabled = !canDpj;
        dpjPicInput.disabled = !canDpj;
        dpjTodayBtn.disabled = !canDpj;
        saveProgressBtn.disabled = isLocked;
        saveDpjBtn.disabled = !canDpj;

        if (ev.statusLabel === "Released") {
          dpjBadge.className = "px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800";
          dpjBadge.textContent = "Released (DPJ Tersimpan)";
          dpjReadiness.textContent = `Save DPJ selesai pada ${formDraft.dpjTime} oleh ${formDraft.dpjPic || "SPV/Officer"}.`;
        } else if (ev.allVerified) {
          dpjBadge.className = "px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800";
          dpjBadge.textContent = "Ready for DPJ";
          dpjReadiness.textContent = `Seluruh ${ev.requiredCount} dokumen wajib sudah Verified (2nd check terakhir: ${ev.maxSecondCheckTime}). Siap Save DPJ!`;
        } else {
          dpjBadge.className = "px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800";
          dpjBadge.textContent = `Belum Siap DPJ (${ev.verifiedCount}/${ev.requiredCount})`;
          dpjReadiness.textContent = "Tombol Save DPJ aktif otomatis setelah semua dokumen wajib selesai 2nd Check.";
        }
      }

      function onDraftDocRequired(code, isReq) {
        if (!formDraft) return;
        formDraft.id = document.getElementById("bm-release-id").value.trim();
        formDraft.batchNo = normalizeBets(document.getElementById("bm-batch-no").value);
        formDraft.productName = document.getElementById("bm-batch-name").value.trim();
        syncDraftBatchName();
        formDraft.docs[code].required = Boolean(isReq);
        if (!isReq) {
          formDraft.docs[code].receiveTime = "";
          formDraft.docs[code].firstCheckTime = "";
          formDraft.docs[code].firstPic = "";
          formDraft.docs[code].secondCheckTime = "";
          formDraft.docs[code].secondPic = "";
        }
        renderBatchModal();
      }

      function onDraftDocField(code, field, val) {
        if (!formDraft) return;
        formDraft.id = document.getElementById("bm-release-id").value.trim();
        formDraft.batchNo = normalizeBets(document.getElementById("bm-batch-no").value);
        formDraft.productName = document.getElementById("bm-batch-name").value.trim();
        syncDraftBatchName();
        const d = formDraft.docs[code];

        if (field === "receiveTime" || field === "firstCheckTime" || field === "secondCheckTime") {
          const clean = normalizeDateStr(val);
          if (field === "firstCheckTime" && clean && d.receiveTime && diffDays(d.receiveTime, clean) < 0) {
            showToast("Tanggal 1st Check tidak boleh lebih awal dari Tanggal Terima.", "error");
            renderBatchModal();
            return;
          }
          if (field === "secondCheckTime" && clean && d.firstCheckTime && diffDays(d.firstCheckTime, clean) < 0) {
            showToast("Tanggal 2nd Check tidak boleh lebih awal dari Tanggal 1st Check.", "error");
            renderBatchModal();
            return;
          }
          d[field] = clean;
          if (field === "receiveTime" && !clean) {
            d.firstCheckTime = "";
            d.secondCheckTime = "";
          }
          if (field === "firstCheckTime" && !clean) {
            d.secondCheckTime = "";
          }
          renderBatchModal();
          return;
        }

        d[field] = val;
      }

      function setDraftDocToday(code, field) {
        const todayVal = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        onDraftDocField(code, field, todayVal);
      }

      function onDraftDpjChange(field, val) {
        if (!formDraft) return;
        formDraft[field] = field === "dpjTime" ? normalizeDateStr(val) : val;
      }

      // Ambil nilai issue langsung dari form saat menyimpan (jaga-jaga bila event input terlewat)
      function syncDraftIssueFromDom() {
        if (!formDraft) return;
        const chk = document.getElementById("bm-issue-open");
        const txt = document.getElementById("bm-issue-note");
        if (chk && txt) {
          formDraft.issueOpen = chk.checked;
          formDraft.issueNote = String(txt.value || "").trim();
        }
      }

      function onDraftIssueChange() {
        if (!formDraft) return;
        formDraft.issueOpen = document.getElementById("bm-issue-open").checked;
        formDraft.issueNote = document.getElementById("bm-issue-note").value;
      }

      function cancelDraftDpj() {
        if (!formDraft) return;
        if (!window.confirm("Batalkan Save DPJ untuk batch ini? Status kembali ke Ready for DPJ (belum Released). Klik Simpan Progres Batch setelahnya.")) return;
        formDraft.dpjTime = "";
        formDraft.dpjPic = "";
        draftUnlocked = true;
        renderBatchModal();
      }
      window.cancelDraftDpj = cancelDraftDpj;

      function setDraftDpjToday() {
        if (!formDraft) return;
        formDraft.dpjTime = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        renderBatchModal();
      }

      function saveBatchProgress() {
        if (!formDraft) return;
        formDraft.id = document.getElementById("bm-release-id").value.trim();
        formDraft.batchNo = normalizeBets(document.getElementById("bm-batch-no").value);
        formDraft.productName = document.getElementById("bm-batch-name").value.trim();
        syncDraftBatchName();
        syncDraftIssueFromDom();

        if (!formDraft.id || !formDraft.productName) {
          showToast("Nama Produk wajib diisi.", "error");
          return;
        }

        const ev = evaluateBatch(formDraft);
        if (ev.requiredCount === 0) {
          showToast("Minimal harus ada 1 dokumen wajib pada setiap batch.", "error");
          return;
        }

        const savedCopy = cloneObj(formDraft);
        stampKpiForBatch(savedCopy);
        if (editingOriginalId) {
          const idx = batches.findIndex(b => b.id === editingOriginalId);
          if (idx !== -1) batches[idx] = savedCopy;
          else batches.unshift(savedCopy);
        } else {
          if (savedCopy.batchNo && batches.some(b => String(b.batchNo || "").trim().toLowerCase() === savedCopy.batchNo.toLowerCase())) {
            showToast(`No. Bets ${savedCopy.batchNo} sudah terdaftar.`, "error");
            return;
          }
          batches.unshift(savedCopy);
        }

        saveBatches();
        closeBatchModal();
        renderDashboard();
        showToast(`Progres batch ${batchLabel(savedCopy)} berhasil disimpan.`, "success");
      }

      function executeSaveDpj() {
        if (!formDraft) return;
        formDraft.id = document.getElementById("bm-release-id").value.trim();
        formDraft.batchNo = normalizeBets(document.getElementById("bm-batch-no").value);
        formDraft.productName = document.getElementById("bm-batch-name").value.trim();
        syncDraftBatchName();
        syncDraftIssueFromDom();
        formDraft.dpjTime = normalizeDateStr(document.getElementById("bm-dpj-date").value);
        formDraft.dpjPic = (document.getElementById("bm-dpj-pic").value || "").trim();

        if (!formDraft.id || !formDraft.productName) {
          showToast("Nama Produk wajib diisi.", "error");
          return;
        }

        const ev = evaluateBatch(formDraft);
        if (!ev.allVerified) {
          showToast("Seluruh dokumen wajib harus selesai 2nd Check sebelum Save DPJ.", "error");
          return;
        }
        if (formDraft.issueOpen && !window.confirm("Batch ini masih ditandai ADA ISSUE:\n" + (formDraft.issueNote || "(tanpa catatan)") + "\n\nTetap lanjutkan Save DPJ (Released)?")) return;

        if (!formDraft.dpjTime) {
          formDraft.dpjTime = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        }
        if (!formDraft.dpjPic) {
          if (personnelRequired("second")) {
            showToast("Pilih nama SPV / Officer dari daftar sebelum Save DPJ.", "error");
            return;
          }
          formDraft.dpjPic = "SPV / Officer";
        }
        if (!confirmOpenBrft(formDraft)) return;

        if (ev.maxSecondCheckTime && diffDays(ev.maxSecondCheckTime, formDraft.dpjTime) < 0) {
          showToast(`Tanggal Save DPJ (${formDraft.dpjTime}) tidak boleh lebih awal dari 2nd Check terakhir (${ev.maxSecondCheckTime}).`, "error");
          return;
        }

        const savedCopy = cloneObj(formDraft);
        stampKpiForBatch(savedCopy);
        if (editingOriginalId) {
          const idx = batches.findIndex(b => b.id === editingOriginalId);
          if (idx !== -1) batches[idx] = savedCopy;
          else batches.unshift(savedCopy);
        } else {
          batches.unshift(savedCopy);
        }

        saveBatches();
        closeBatchModal();
        renderDashboard();
        showToast(`Save DPJ berhasil untuk batch ${batchLabel(savedCopy)} pada ${savedCopy.dpjTime}.`, "success");
      }

      function quickSaveDpjToday(batchId) {
        const batch = batches.find(b => b.id === batchId);
        if (!batch) return;
        const ev = evaluateBatch(batch);
        if (!ev.allVerified) {
          showToast("Seluruh dokumen wajib harus Verified sebelum Save DPJ.", "error");
          return;
        }
        const todayVal = normalizeDateStr(activeDateStr) || getSystemTodayStr();
        if (ev.maxSecondCheckTime && diffDays(ev.maxSecondCheckTime, todayVal) < 0) {
          showToast(`Tanggal berjalan (${todayVal}) lebih awal dari 2nd Check terakhir (${ev.maxSecondCheckTime}).`, "error");
          return;
        }
        if (!batch.dpjPic && personnelRequired("second")) {
          showToast("Pilih nama SPV / Officer dulu: buka Detail Batch, isi Save DPJ.", "error");
          openBatchModal(batch.id);
          return;
        }
        if (!confirmOpenBrft(batch)) return;
        if (batch.issueOpen && !window.confirm("Batch ini masih ditandai ADA ISSUE:\n" + (batch.issueNote || "(tanpa catatan)") + "\n\nTetap lanjutkan Save DPJ (Released)?")) return;
        batch.dpjTime = todayVal;
        if (!batch.dpjPic) batch.dpjPic = "SPV / Officer";
        saveBatches();
        renderDashboard();
        showToast(`Save DPJ berhasil untuk ${batchLabel(batch)} pada ${todayVal}.`, "success");
      }

      function deleteBatch(batchId) {
        const found = batches.find(b => b.id === batchId);
        if (!found) return;
        if (!window.confirm(`Hapus batch "${batchLabel(found)}"?\nTindakan ini tidak bisa dibatalkan` +
            (window.__ctSync && window.__ctSync.onBatchesSaved ? " dan berlaku di semua perangkat." : "."))) return;
        batches = batches.filter(b => b.id !== batchId);
        saveBatches();
        const bm = document.getElementById("batch-modal");
        if (bm && !bm.classList.contains("hidden")) closeBatchModal();
        renderDashboard();
        showToast(`Batch ${batchLabel(found)} dihapus.`, "success");
      }

      function deleteBatchFromModal() {
        if (editingOriginalId) deleteBatch(editingOriginalId);
      }

      function clearAllData() {
        const cloud = Boolean(window.__ctSync && window.__ctSync.onBatchesSaved);
        const typed = window.prompt(
          "Ini akan MENGHAPUS SEMUA batch" + (cloud ? " di SEMUA perangkat" : "") + " dan tidak bisa dibatalkan.\n\nKetik HAPUS untuk melanjutkan:"
        );
        if (typed === null) return;
        if (typed.trim().toUpperCase() !== "HAPUS") {
          showToast("Dibatalkan: kata konfirmasi tidak sesuai.", "error");
          return;
        }
        const alsoProducts = window.confirm("Hapus juga semua Master Produk?\n\nOK = hapus juga\nBatal = pertahankan Master Produk");
        batches = [];
        currentPage = 1;
        saveBatches();
        if (alsoProducts) {
          masterProducts = [];
          saveProducts();
        }
        const bm = document.getElementById("batch-modal");
        if (bm && !bm.classList.contains("hidden")) closeBatchModal();
        renderDashboard();
        showToast(alsoProducts ? "Semua batch & Master Produk dihapus. Mulai dari awal." : "Semua batch dihapus. Mulai dari awal.", "success");
      }

      function resetDemoData() {
        if (window.__ctSync && window.__ctSync.onBatchesSaved &&
            !window.confirm("Reset akan MENGGANTI data di SEMUA perangkat dengan data demo. Lanjutkan?")) return;
        batches = getDefaultBatches(activeDateStr);
        masterProducts = getDefaultProducts();
        currentPage = 1;
        saveBatches();
        saveProducts();
        renderDashboard();
        showToast("Data demo & Master Produk berhasil direset ke kondisi awal.", "success");
      }

      /* =====================================================================
         12B. MODAL 4: MASTER PRODUK CRUD
         ===================================================================== */
      function openMasterModal() {
        resetMasterProductForm();
        resetPersonForm();
        renderMasterProductTable();
        renderPersonnelTable();
        setMasterTab("products");
        document.getElementById("master-modal").classList.remove("hidden");
      }

      function closeMasterModal() {
        document.getElementById("master-modal").classList.add("hidden");
        editingProductId = null;
        editingPersonId = null;
      }

      function resetMasterProductForm() {
        editingProductId = null;
        draftDefaultDocs = ["PP", "KP", "KS", "QC", "MC"];
        document.getElementById("mp-form-title").textContent = "Tambah Produk ke Master";
        document.getElementById("mp-code-aa").value = "";
        document.getElementById("mp-other-code").value = "";
        document.getElementById("mp-line").value = "";
        document.getElementById("mp-owner").value = "";
        document.getElementById("mp-name").value = "";
        document.getElementById("mp-submit-btn").textContent = "Simpan Produk";
        renderMasterDefaultDocCheckboxes();
      }

      function renderMasterDefaultDocCheckboxes() {
        const wrap = document.getElementById("mp-default-docs");
        if (!wrap) return;
        wrap.innerHTML = DOC_LIST.map(def => {
          const checked = draftDefaultDocs.includes(def.code);
          return `
            <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" ${checked ? "checked" : ""} onchange="toggleMasterDefaultDoc('${def.code}', this.checked)" class="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
              <span>${def.code}</span>
            </label>
          `;
        }).join("");
      }

      function toggleMasterDefaultDoc(code, isChecked) {
        if (isChecked) {
          if (!draftDefaultDocs.includes(code)) draftDefaultDocs.push(code);
        } else {
          draftDefaultDocs = draftDefaultDocs.filter(c => c !== code);
        }
      }

      function editMasterProduct(prodId) {
        const prod = masterProducts.find(p => p.id === prodId);
        if (!prod) return;
        editingProductId = prod.id;
        draftDefaultDocs = Array.isArray(prod.defaultDocs) && prod.defaultDocs.length ? cloneObj(prod.defaultDocs) : ["PP", "KP", "KS", "QC", "MC"];
        document.getElementById("mp-form-title").textContent = `Edit Produk — ${prod.name}`;
        document.getElementById("mp-code-aa").value = prod.codeAA || "";
        document.getElementById("mp-other-code").value = prod.otherCode || "";
        document.getElementById("mp-line").value = prod.line ? String(prod.line) : "";
        document.getElementById("mp-owner").value = prod.owner || "";
        document.getElementById("mp-name").value = prod.name || "";
        document.getElementById("mp-submit-btn").textContent = "Perbarui Produk";
        renderMasterDefaultDocCheckboxes();
      }

      function deleteMasterProduct(prodId) {
        masterProducts = masterProducts.filter(p => p.id !== prodId);
        if (editingProductId === prodId) resetMasterProductForm();
        saveProducts();
        renderMasterProductTable();
        renderIncomingDocChoices();
        showToast("Produk dihapus dari Master Produk.", "success");
      }


      /* ===================== IMPOR MASSAL MASTER PRODUK ===================== */
      let importRawRows = null;   // baris dari file .xlsx (array of array)
      let importPlan = null;      // hasil pratinjau

      function parseDelimited(text) {
        text = String(text || "").replace(/^\uFEFF/, "");
        const firstLine = text.split(/\r?\n/)[0] || "";
        const delim = text.includes("\t") ? "\t"
          : ((firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",");
        const rows = [];
        let row = [], cell = "", inQ = false;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (inQ) {
            if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
            else cell += ch;
          } else if (ch === '"' && cell === "") {
            inQ = true;
          } else if (ch === delim) {
            row.push(cell); cell = "";
          } else if (ch === "\n" || ch === "\r") {
            if (ch === "\r" && text[i + 1] === "\n") i++;
            row.push(cell); cell = ""; rows.push(row); row = [];
          } else cell += ch;
        }
        if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
        return rows;
      }

      function buildImportPlan(rawRows, conflictMode) {
        const clean = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
        const rows = rawRows.filter(r => r.some(c => clean(c) !== ""));
        if (rows.length === 0) return { error: "Tidak ada data. Tempel data dari Excel atau pilih file dulu." };

        let codeIdx = -1, nameIdx = -1, start = 0;
        const head = rows[0].map(c => clean(c).toLowerCase());
        const hc = head.findIndex(h => /kode/.test(h));
        const hn = head.findIndex(h => /nama/.test(h));
        let hl = head.findIndex(h => /^line\b/.test(h));
        const ho = head.findIndex(h => /pemilik|owner/.test(h));
        if (hl < 0) {
          // Kolom Line sering tanpa judul: kenali dari isinya ("LINE 1" / "LINE 2")
          const body = rows.slice(1, 40);
          for (let j = 0; j < head.length; j++) {
            if (j === hc || j === hn || j === ho || head[j] !== "") continue;
            const vals = body.map(r => clean(r[j])).filter(Boolean);
            if (vals.length && vals.every(v => /^line\s*\d$/i.test(v))) { hl = j; break; }
          }
        }
        let lineIdx = -1;
        const ownerIdx = ho;
        if (hc >= 0 && hn >= 0) { codeIdx = hc; nameIdx = hn; start = 1; lineIdx = hl; }
        else {
          const cols = Math.max.apply(null, rows.map(r => r.length));
          if (cols >= 3 && rows.slice(0, 20).every(r => /^\d+$/.test(clean(r[0])))) { codeIdx = 1; nameIdx = 2; }
          else if (cols >= 2) { codeIdx = 0; nameIdx = 1; }
          else return { error: "Butuh minimal 2 kolom: Kode Product dan Nama Produk. Sertakan baris judul agar kolom terbaca otomatis." };
        }

        const byAA = new Map(), byOther = new Map(), byNameNonAA = new Map();
        masterProducts.forEach(p => {
          if (p.codeAA) byAA.set(String(p.codeAA).toUpperCase(), p);
          else {
            if (p.otherCode) byOther.set(String(p.otherCode).toUpperCase(), p);
            byNameNonAA.set(String(p.name || "").toLowerCase(), p);
          }
        });
        const seenAA = new Map(), seenOther = new Set();
        const plan = [];

        for (let i = start; i < rows.length; i++) {
          let code = clean(rows[i][codeIdx]);
          if (/^\d$/.test(code)) code = "0" + code;   // Excel membuang nol di depan (1 -> 01)
          const name = clean(rows[i][nameIdx]);
          const lineRaw = lineIdx >= 0 ? clean(rows[i][lineIdx]).replace(/[^0-9]/g, "") : "";
          const ownerRaw = ownerIdx >= 0 ? clean(rows[i][ownerIdx]).toUpperCase() : "";
          const item = { n: i + 1, code, name, owner: ownerRaw, aa: "", other: "", line: (lineRaw === "1" || lineRaw === "2") ? Number(lineRaw) : 0, status: "", note: "", targetId: "" };
          if (!name) { item.status = "skip"; item.note = "Nama kosong"; plan.push(item); continue; }

          if (code.length === 2) item.aa = code.toUpperCase();
          else if (code) item.other = code.toUpperCase();

          if (item.aa) {
            if (seenAA.has(item.aa)) {
              item.status = "skip";
              item.note = seenAA.get(item.aa).toLowerCase() === name.toLowerCase() ? "Duplikat di file (sama)" : `Kode ${item.aa} kembar di file dengan nama berbeda — baris pertama dipakai`;
              plan.push(item); continue;
            }
            seenAA.set(item.aa, name);
            const ex = byAA.get(item.aa);
            if (!ex) { item.status = "new"; item.note = "Produk baru (Kode AA)"; }
            else if (String(ex.name).toLowerCase() === name.toLowerCase()) {
              if ((item.line && Number(ex.line) !== item.line) || (item.owner && ex.owner !== item.owner)) { item.status = "update"; item.targetId = ex.id; item.note = `Perbarui Line/Pemilik (Line ${item.line || "-"}, ${item.owner || "-"})`; }
              else { item.status = "same"; item.note = "Sudah ada, nama sama"; }
            }
            else if (conflictMode === "update") { item.status = "update"; item.targetId = ex.id; item.note = `Perbarui nama (sebelumnya: ${ex.name})`; }
            else { item.status = "skip"; item.note = `Kode sudah dipakai: ${ex.name} (dilewati)`; }
          } else {
            const key = (item.other || "") + "|" + name.toLowerCase();
            if (seenOther.has(key)) { item.status = "skip"; item.note = "Duplikat di file"; plan.push(item); continue; }
            seenOther.add(key);
            const ex = item.other ? byOther.get(item.other) : byNameNonAA.get(name.toLowerCase());
            if (!ex) { item.status = "new"; item.note = item.other ? "Produk baru — Kode Lain (bukan 2 karakter, tidak masuk No. Bets)" : "Produk baru tanpa kode"; }
            else if (String(ex.name).toLowerCase() === name.toLowerCase()) {
              if ((item.line && Number(ex.line) !== item.line) || (item.owner && ex.owner !== item.owner)) { item.status = "update"; item.targetId = ex.id; item.note = `Perbarui Line/Pemilik (Line ${item.line || "-"}, ${item.owner || "-"})`; }
              else { item.status = "same"; item.note = "Sudah ada, nama sama"; }
            }
            else if (conflictMode === "update") { item.status = "update"; item.targetId = ex.id; item.note = `Perbarui nama (sebelumnya: ${ex.name})`; }
            else { item.status = "skip"; item.note = `Kode lain sudah dipakai: ${ex.name} (dilewati)`; }
          }
          plan.push(item);
        }
        return { plan };
      }

      function importPreview() {
        const box = document.getElementById("imp-preview");
        const mode = document.getElementById("imp-conflict").value;
        const raw = importRawRows || parseDelimited(document.getElementById("imp-text").value);
        const res = buildImportPlan(raw, mode);
        box.classList.remove("hidden");
        if (res.error) {
          importPlan = null;
          box.innerHTML = `<div class="px-3 py-2 rounded-xl text-xs font-semibold border bg-red-50 border-red-200 text-red-700">${escapeHtml(res.error)}</div>`;
          return;
        }
        importPlan = res.plan;
        const c = { new: 0, update: 0, same: 0, skip: 0 };
        importPlan.forEach(r => { c[r.status]++; });
        const chip = (cls, t) => `<span class="px-2 py-1 rounded-lg border text-[11px] font-bold ${cls}">${t}</span>`;
        const stCls = { new: "bg-emerald-50 text-emerald-700 border-emerald-200", update: "bg-blue-50 text-blue-700 border-blue-200", same: "bg-slate-100 text-slate-600 border-slate-200", skip: "bg-amber-50 text-amber-800 border-amber-200" };
        const stLbl = { new: "Baru", update: "Perbarui", same: "Sama", skip: "Dilewati" };
        const LIMIT = 200;
        const rowsHtml = importPlan.slice(0, LIMIT).map(r => `
          <tr>
            <td class="py-1.5 px-2 text-slate-400">${r.n}</td>
            <td class="py-1.5 px-2 font-bold whitespace-nowrap">${escapeHtml(r.code || "—")}</td>
            <td class="py-1.5 px-2">${escapeHtml(r.name || "—")}</td>
            <td class="py-1.5 px-2 whitespace-nowrap">${r.line ? "Line " + r.line : "—"}</td>
            <td class="py-1.5 px-2 whitespace-nowrap">${escapeHtml(r.owner || "—")}</td>
            <td class="py-1.5 px-2 whitespace-nowrap"><span class="px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${stCls[r.status]}">${stLbl[r.status]}</span></td>
            <td class="py-1.5 px-2 text-slate-500">${escapeHtml(r.note)}</td>
          </tr>`).join("");
        const importable = c.new + c.update;
        box.innerHTML = `
          <div class="flex flex-wrap gap-1.5">
            ${chip(stCls.new, `${c.new} baru`)} ${chip(stCls.update, `${c.update} diperbarui`)} ${chip(stCls.same, `${c.same} sudah ada`)} ${chip(stCls.skip, `${c.skip} dilewati`)}
          </div>
          <div class="max-h-64 overflow-auto border border-slate-200 rounded-xl">
            <table class="w-full text-left text-[11px]">
              <thead class="bg-slate-50 text-slate-500 uppercase sticky top-0"><tr><th class="py-1.5 px-2">Baris</th><th class="py-1.5 px-2">Kode</th><th class="py-1.5 px-2">Nama Produk</th><th class="py-1.5 px-2">Line</th><th class="py-1.5 px-2">Pemilik</th><th class="py-1.5 px-2">Status</th><th class="py-1.5 px-2">Keterangan</th></tr></thead>
              <tbody class="divide-y divide-slate-100">${rowsHtml}</tbody>
            </table>
            ${importPlan.length > LIMIT ? `<div class="py-2 text-center text-[11px] text-slate-500 bg-slate-50">…dan ${importPlan.length - LIMIT} baris lainnya (semua tetap diproses).</div>` : ""}
          </div>
          <div class="flex justify-end">
            <button type="button" onclick="importCommit()" ${importable ? "" : "disabled"} class="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition">Impor ${importable} Produk</button>
          </div>`;
      }

      function importCommit() {
        if (!importPlan) return;
        const docs = draftDefaultDocs.length ? draftDefaultDocs.slice() : ["PP", "KP", "KS", "QC", "MC"];
        let added = 0, updated = 0;
        importPlan.forEach((r, i) => {
          if (r.status === "new") {
            const prod = {
              id: `prod-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`,
              codeAA: r.aa,
              name: r.name,
              defaultDocs: docs.slice()
            };
            if (r.other) prod.otherCode = r.other;
            if (r.line) prod.line = r.line;
            if (r.owner) prod.owner = r.owner;
            masterProducts.push(prod);
            added++;
          } else if (r.status === "update") {
            const prod = masterProducts.find(x => x.id === r.targetId);
            if (prod) { prod.name = r.name; if (r.other) prod.otherCode = r.other; if (r.line) prod.line = r.line; if (r.owner) prod.owner = r.owner; updated++; }
          }
        });
        saveProducts();
        importPlan = null; importRawRows = null;
        document.getElementById("imp-text").value = "";
        document.getElementById("imp-file").value = "";
        document.getElementById("imp-preview").classList.add("hidden");
        renderMasterProductTable();
        showToast(`Impor selesai: ${added} produk baru, ${updated} diperbarui.`, "success");
      }

      function importTextEdited() { importRawRows = null; }
      function importConflictChanged() { if (importPlan) importPreview(); }

      function importFileChosen(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        const name = file.name.toLowerCase();
        const reader = new FileReader();
        if (/\.(xlsx|xls)$/.test(name)) {
          reader.onload = async () => {
            try {
              if (!window.XLSX) {
                await new Promise((resolve, reject) => {
                  const sc = document.createElement("script");
                  sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
                  sc.onload = resolve; sc.onerror = () => reject(new Error("Pustaka Excel gagal dimuat (perlu internet)."));
                  document.head.appendChild(sc);
                });
              }
              const wb = window.XLSX.read(reader.result, { type: "array" });
              const ws = wb.Sheets[wb.SheetNames[0]];
              importRawRows = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
              document.getElementById("imp-text").value = "";
              importPreview();
            } catch (err) {
              showToast("Gagal membaca file Excel: " + err.message + " Alternatif: Copy-Paste dari Excel.", "error");
            }
          };
          reader.readAsArrayBuffer(file);
        } else {
          reader.onload = () => {
            importRawRows = null;
            document.getElementById("imp-text").value = String(reader.result || "");
            importPreview();
          };
          reader.readAsText(file);
        }
      }

      function saveMasterProduct(ev) {
        if (ev) ev.preventDefault();
        const codeAA = (document.getElementById("mp-code-aa").value || "").trim().toUpperCase();
        const name = (document.getElementById("mp-name").value || "").trim();
        const otherCode = (document.getElementById("mp-other-code").value || "").trim().toUpperCase();
        const lineVal = Number(document.getElementById("mp-line").value) || "";
        const ownerVal = (document.getElementById("mp-owner").value || "").trim().toUpperCase();

        if (!name) {
          showToast("Nama Produk wajib diisi.", "error");
          return;
        }
        if (codeAA && codeAA.length !== 2) {
          showToast("Kode AA harus tepat 2 karakter (atau dikosongkan jika non-AABBC).", "error");
          return;
        }
        if (codeAA) {
          const dup = masterProducts.find(p => String(p.codeAA || "").toUpperCase() === codeAA && p.id !== editingProductId);
          if (dup) {
            showToast(`Kode AA "${codeAA}" sudah dipakai oleh produk ${dup.name}.`, "error");
            return;
          }
        }

        const docsToSave = draftDefaultDocs.length ? cloneObj(draftDefaultDocs) : ["PP", "KP", "KS", "QC", "MC"];

        if (editingProductId) {
          const idx = masterProducts.findIndex(p => p.id === editingProductId);
          if (idx !== -1) {
            masterProducts[idx] = { id: editingProductId, codeAA, name, defaultDocs: docsToSave };
            if (otherCode) masterProducts[idx].otherCode = otherCode;
            if (lineVal) masterProducts[idx].line = lineVal;
            if (ownerVal) masterProducts[idx].owner = ownerVal;
          }
          showToast(`Master produk "${name}" diperbarui.`, "success");
        } else {
          const newProd = {
            id: `prod-${Date.now()}`,
            codeAA,
            name,
            defaultDocs: docsToSave
          };
          if (otherCode) newProd.otherCode = otherCode;
          if (lineVal) newProd.line = lineVal;
          if (ownerVal) newProd.owner = ownerVal;
          masterProducts.unshift(newProd);
          showToast(`Produk "${name}" ditambahkan ke Master Produk.`, "success");
        }

        saveProducts();
        resetMasterProductForm();
        renderMasterProductTable();
        renderIncomingDocChoices();
      }

      const MP_RENDER_LIMIT = 100;
      function renderMasterProductTable() {
        const tbody = document.getElementById("mp-tbody");
        const countLabel = document.getElementById("mp-count-label");
        if (!tbody) return;
        if (countLabel) countLabel.textContent = String(masterProducts.length);

        const qEl = document.getElementById("mp-search");
        const q = qEl ? qEl.value.trim() : "";
        const filtered = masterProducts.filter(p => productMatchesQuery(p, q));

        if (masterProducts.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" class="py-6 px-4 text-center text-slate-500">Belum ada produk di Master Produk.</td></tr>`;
          return;
        }
        if (filtered.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" class="py-6 px-4 text-center text-slate-500">Tidak ada produk yang cocok dengan pencarian.</td></tr>`;
          return;
        }

        const shown = filtered.slice(0, MP_RENDER_LIMIT);
        const rowsHtml = shown.map(p => {
          const aaBadge = p.codeAA
            ? `<span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-extrabold">${escapeHtml(String(p.codeAA).toUpperCase())}</span>`
            : (p.otherCode
                ? `<span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold" title="Kode lain: tidak dipakai untuk deteksi No. Bets">${escapeHtml(String(p.otherCode).toUpperCase())}</span>`
                : `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-semibold">Non-AA</span>`);

          const docsBadges = (Array.isArray(p.defaultDocs) ? p.defaultDocs : ["PP", "KP", "KS", "QC", "MC"])
            .map(c => `<span class="px-1 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold">${escapeHtml(c)}</span>`)
            .join(" ");

          const lineCell = p.line
            ? `<span class="inline-block whitespace-nowrap px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">Line ${escapeHtml(String(p.line))}</span>`
            : `<span class="text-slate-400">—</span>`;
          const ownerCell = p.owner
            ? `<span class="inline-block whitespace-nowrap px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">${escapeHtml(p.owner)}</span>`
            : `<span class="text-slate-400">—</span>`;

          return `
            <tr class="hover:bg-slate-50 align-middle">
              <td class="py-2 px-3 whitespace-nowrap">${aaBadge}</td>
              <td class="py-2 px-3 font-semibold text-slate-900 text-[12px] leading-snug">${escapeHtml(p.name)}</td>
              <td class="py-2 px-3 whitespace-nowrap">${lineCell}</td>
              <td class="py-2 px-3 whitespace-nowrap">${ownerCell}</td>
              <td class="py-2 px-3"><div class="flex flex-nowrap gap-1">${docsBadges}</div></td>
              <td class="py-2 px-3 text-right whitespace-nowrap">
                <button type="button" onclick="editMasterProduct('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 mr-1 transition">Edit</button>
                <button type="button" onclick="deleteMasterProduct('${escapeHtml(p.id)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-50 text-red-700 hover:bg-red-100 transition">Hapus</button>
              </td>
            </tr>
          `;
        }).join("");
        const moreRow = filtered.length > shown.length
          ? `<tr><td colspan="6" class="py-3 px-4 text-center text-[11px] text-slate-500 bg-slate-50">Menampilkan ${shown.length} dari ${filtered.length} produk — gunakan kotak pencarian untuk mempersempit.</td></tr>`
          : "";
        tbody.innerHTML = rowsHtml + moreRow;
      }
      /* =====================================================================
         13. GLOBAL EXPORTS & BOOTSTRAP
         ===================================================================== */
      window.onActiveDateChange = onActiveDateChange;
      window.onFilterChange = onFilterChange;
      window.filterOnlyTodayComplete = filterOnlyTodayComplete;
      window.clearFilters = clearFilters;
      window.toggleExpandToday = toggleExpandToday;
      window.setTableDensity = setTableDensity;
      window.onPageSizeChange = onPageSizeChange;
      window.changePage = changePage;
      window.setInputActiveDate = setInputActiveDate;

      window.openIncomingModal = openIncomingModal;
      window.closeIncomingModal = closeIncomingModal;
      window.setIncomingMode = setIncomingMode;
      window.renderIncomingDocChoices = renderIncomingDocChoices;
      window.selectIncomingDoc = selectIncomingDoc;
      window.onIncomingDateChange = onIncomingDateChange;
      window.onIncomingTimeInput = onIncomingTimeInput;
      window.setMasterTab = setMasterTab;
      window.saveKpiTab = saveKpiTab;
      window.renderPersonnelTable = renderPersonnelTable;
      window.saveMasterPerson = saveMasterPerson;
      window.editMasterPerson = editMasterPerson;
      window.resetPersonForm = resetPersonForm;
      window.toggleMasterPersonActive = toggleMasterPersonActive;
      window.deleteMasterPerson = deleteMasterPerson;
      window.importPersonnelFromBatches = importPersonnelFromBatches;
      window.startEditIncomingDocDate = startEditIncomingDocDate;
      window.cancelEditIncomingDocDate = cancelEditIncomingDocDate;
      window.saveEditIncomingDocDate = saveEditIncomingDocDate;
      window.renderMasterProductTable = renderMasterProductTable;
      window.importPreview = importPreview;
      window.importCommit = importCommit;
      window.importFileChosen = importFileChosen;
      window.importTextEdited = importTextEdited;
      window.importConflictChanged = importConflictChanged;
      window.filterProductPreset = filterProductPreset;
      window.selectAllIncomingDocs = selectAllIncomingDocs;
      window.submitIncomingDocument = submitIncomingDocument;
      window.onIncomingBetsOrProductChange = onIncomingBetsOrProductChange;
      window.onIncomingProductPresetChange = onIncomingProductPresetChange;

      window.openDocModal = openDocModal;
      window.closeDocModal = closeDocModal;
      window.quickToggleRequired = quickToggleRequired;
      window.quickSaveNaNote = quickSaveNaNote;
      window.quickAdvanceStep = quickAdvanceStep;

      window.openNewBatchModal = openNewBatchModal;
      window.openBatchModal = openBatchModal;
      window.closeBatchModal = closeBatchModal;
      window.unlockDraftBatch = unlockDraftBatch;
      window.onBatchModalBetsInput = onBatchModalBetsInput;
      window.onBatchModalNameInput = onBatchModalNameInput;
      window.onBatchModalProductPreset = onBatchModalProductPreset;
      window.onDraftDocRequired = onDraftDocRequired;
      window.onDraftDocField = onDraftDocField;
      window.setDraftDocToday = setDraftDocToday;
      window.onDraftDpjChange = onDraftDpjChange;
      window.onDraftIssueChange = onDraftIssueChange;
      window.saveDocNote = saveDocNote;
      window.setDraftDpjToday = setDraftDpjToday;
      window.saveBatchProgress = saveBatchProgress;
      window.executeSaveDpj = executeSaveDpj;
      window.quickSaveDpjToday = quickSaveDpjToday;
      window.resetDemoData = resetDemoData;
      window.deleteBatch = deleteBatch;
      window.deleteBatchFromModal = deleteBatchFromModal;
      window.clearAllData = clearAllData;

      window.openMasterModal = openMasterModal;
      window.closeMasterModal = closeMasterModal;
      window.resetMasterProductForm = resetMasterProductForm;
      window.toggleMasterDefaultDoc = toggleMasterDefaultDoc;
      window.editMasterProduct = editMasterProduct;
      window.deleteMasterProduct = deleteMasterProduct;
      window.saveMasterProduct = saveMasterProduct;

      /* Jembatan ke lapisan sinkronisasi Firestore (modul di bawah) */
      window.__ctSync = window.__ctSync || {};
      Object.assign(window.__ctSync, {
        getBatches: function () { return cloneObj(batches); },
        getProducts: function () { return cloneObj(masterProducts); },
        getPersonnel: function () { return cloneObj(masterPersonnel); },
        applyRemoteKpiPoints: function (obj) {
          kpiPoints = obj && typeof obj === "object" ? obj : {};
          try { if (window.localStorage) window.localStorage.setItem(KPI_STORAGE_KEY, JSON.stringify(kpiPoints)); } catch (e) {}
          const mm = document.getElementById("master-modal");
          if (mm && !mm.classList.contains("hidden") && masterTab === "kpi") renderKpiTab();
        },
        setBrftRepairs: function (arr) { brftRepairs = Array.isArray(arr) ? arr : []; renderDashboard(); },
        applyRemotePersonnel: function (arr) {
          masterPersonnel = arr;
          personnelMemoryFallback = cloneObj(masterPersonnel);
          try { if (window.localStorage) window.localStorage.setItem(PERSONNEL_STORAGE_KEY, JSON.stringify(masterPersonnel)); } catch (e) {}
          const mm = document.getElementById("master-modal");
          if (mm && !mm.classList.contains("hidden")) renderPersonnelTable();
          else renderPersonnelTable();
        },
        toast: function (msg, type) { showToast(msg, type); },
        applyRemoteBatches: function (arr) {
          const changed = normalizeAllBatches(arr);   // seragamkan data lama dari cloud
          batches = arr;
          memoryFallback = cloneObj(batches);
          try { if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(batches)); } catch (e) {}
          renderDashboard();
          if (changed) saveBatches();                // kirim versi seragam kembali ke cloud
        },
        applyRemoteProducts: function (arr) {
          masterProducts = arr;
          productMemoryFallback = cloneObj(masterProducts);
          try { if (window.localStorage) window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(masterProducts)); } catch (e) {}
          const mm = document.getElementById("master-modal");
          if (mm && !mm.classList.contains("hidden")) renderMasterProductTable();
        }
      });

      document.addEventListener("DOMContentLoaded", function () {
        const picker = document.getElementById("active-date-picker");
        if (picker) picker.value = activeDateStr;
        loadProducts();
        loadPersonnel();
        loadKpiPoints();
        loadBatches();
        renderDashboard();
      });
    })();
