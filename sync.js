    // Import the functions you need from the SDKs you need
    // (dimuat dengan import() agar kegagalan jaringan/CDN bisa ditangkap dan tidak membuat layar putih)
    const FB = "https://www.gstatic.com/firebasejs/13.4.0/";
    let initializeApp, getAnalytics, getAuth, onAuthStateChanged, signOut;
    try {
      ({ initializeApp } = await import(FB + "firebase-app.js"));
      ({ getAuth, onAuthStateChanged, signOut } = await import(FB + "firebase-auth.js"));
    } catch (err) {
      console.error("Gagal memuat Firebase SDK:", err);
      window.__authFail("Gagal memuat Firebase SDK dari gstatic.com (" + (err && err.message ? err.message : err) + "). Periksa koneksi/pemblokir iklan, lalu coba lagi.");
      throw err;
    }
    // TODO: Add SDKs for Firebase products that you want to use
    // https://firebase.google.com/docs/web/setup#available-libraries

    // Your web app's Firebase configuration
    // For Firebase JS SDK v7.20.0 and later, measurementId is optional
    const firebaseConfig = {
      apiKey: "AIzaSyBCgauuitX89coLfFSd6hBG1wR8NfebBSg",
      authDomain: "brftxcycletime.firebaseapp.com",
      projectId: "brftxcycletime",
      storageBucket: "brftxcycletime.firebasestorage.app",
      messagingSenderId: "434471197911",
      appId: "1:434471197911:web:3d7c4028763d9d03816492",
      measurementId: "G-W2TXSEHFJB"
    };

    // Initialize Firebase
    const app = initializeApp(firebaseConfig);
    import(FB + "firebase-analytics.js").then((m) => { try { m.getAnalytics(app); } catch (e) {} }).catch(() => {});
    const auth = getAuth(app);
    window.firebaseApp = app;
    window.firebaseAuth = auth;

    let syncStarted = false;

    onAuthStateChanged(auth, (user) => {
      clearTimeout(window.__splashWatchdog);
      if (!user) { location.replace("login.html"); return; }
      const emailEl = document.getElementById("user-email");
      if (emailEl) {
        emailEl.textContent = user.displayName || user.email || "";
        emailEl.title = user.email || "";
      }
      document.documentElement.classList.remove("auth-pending");
      if (!syncStarted) { syncStarted = true; startCloudSync(user); }
    }, (err) => {
      window.__authFail("Gagal memeriksa status login: " + (err && err.code ? err.code : err));
    });

    document.getElementById("logout-btn").addEventListener("click", async () => {
      try { await signOut(auth); } finally { location.replace("login.html"); }
    });

    /* =====================================================================
       SINKRONISASI FIRESTORE
       Struktur:  workspaces/main/batches/{b_<id>}   -> { o, data(JSON), updatedAt, updatedBy }
                  workspaces/main/products/{p_<id>}  -> { o, data(JSON), updatedAt, updatedBy }
       - Satu dokumen per batch/produk, jadi dua orang mengedit batch berbeda tidak saling menimpa.
       - Cache offline (IndexedDB): perubahan saat offline diantrikan & terkirim otomatis saat online.
       - Perangkat pertama yang login saat cloud kosong akan mengunggah data lokalnya (seed).
       ===================================================================== */
    const ui = {
      dot: () => document.getElementById("sync-dot"),
      text: () => document.getElementById("sync-text")
    };
    const STATES = {
      connecting: ["bg-amber-400", "Menyambung…"],
      synced:     ["bg-emerald-500", "Tersinkron"],
      saving:     ["bg-blue-500", "Menyimpan…"],
      offline:    ["bg-slate-400", "Offline — tersimpan lokal"],
      error:      ["bg-red-500", "Gagal sinkron"],
      local:      ["bg-slate-400", "Mode lokal"]
    };
    let currentState = "connecting";
    function setStatus(kind) {
      currentState = kind;
      const d = ui.dot(), t = ui.text();
      if (!d || !t) return;
      d.className = "w-2 h-2 rounded-full " + STATES[kind][0];
      t.textContent = STATES[kind][1];
    }
    function toast(msg, type) { if (window.__ctSync && window.__ctSync.toast) window.__ctSync.toast(msg, type); }

    async function startCloudSync(user) {
      let fs;
      try {
        fs = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js");
      } catch (e) {
        console.warn("Firestore gagal dimuat, berjalan dalam mode lokal.", e);
        setStatus("local");
        return;
      }
      const { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
              collection, doc, onSnapshot, writeBatch, setDoc, getDocFromServer, serverTimestamp } = fs;

      let db;
      try {
        db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
      } catch (e) {
        db = fs.getFirestore(app);
      }

      let pendingCommits = 0;
      function refreshStatus() {
        if (!navigator.onLine) setStatus("offline");
        else if (pendingCommits > 0) setStatus("saving");
        else if (currentState !== "error") setStatus("synced");
      }
      window.addEventListener("online", () => { if (currentState !== "error") refreshStatus(); });
      window.addEventListener("offline", () => setStatus("offline"));

      function createSync(name, prefix, bridgeGet, bridgeApply, hookName) {
        const col = collection(db, "workspaces", "main", name);
        const docRef = (id) => doc(db, "workspaces", "main", name, prefix + encodeURIComponent(String(id)));
        const metaRef = doc(db, "workspaces", "main", "meta", name);   // penanda "sudah pernah diinisialisasi"
        const writeMarker = () => setDoc(metaRef, { initialized: true, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
        let initializing = false;
        let lastSnap = null;
        const known = new Map();   // id -> { o, json }  (kondisi terakhir yang diketahui di cloud, termasuk antrian lokal)
        let ready = false;

        function rememberFrom(snap) {
          known.clear();
          const items = [];
          snap.docs.forEach((d) => {
            const v = d.data();
            let obj;
            try { obj = JSON.parse(v.data); } catch (e) { return; }
            if (!obj || obj.id === undefined) return;
            known.set(String(obj.id), { o: Number(v.o) || 0, json: v.data });
            items.push({ o: Number(v.o) || 0, obj });
          });
          items.sort((a, b) => a.o - b.o);
          return items.map((x) => x.obj);
        }

        function assignOrders(items) {
          const orders = items.map((it) => (known.has(it.id) ? known.get(it.id).o : null));
          for (let i = 0; i < orders.length; i++) {
            if (orders[i] !== null) continue;
            let prev = null, next = null;
            for (let k = i - 1; k >= 0; k--) if (orders[k] !== null) { prev = orders[k]; break; }
            for (let k = i + 1; k < orders.length; k++) if (orders[k] !== null) { next = orders[k]; break; }
            if (prev === null && next === null) orders[i] = (i + 1) * 1000;
            else if (prev === null) orders[i] = next - 1000;
            else if (next === null) orders[i] = prev + 1000;
            else orders[i] = (prev + next) / 2;
          }
          return orders;
        }

        async function flush(arr) {
          const items = arr.map((obj) => ({ id: String(obj.id), obj, json: JSON.stringify(obj) }));
          const orders = assignOrders(items);
          const ops = [];
          const seen = new Set();
          items.forEach((it, i) => {
            seen.add(it.id);
            const k = known.get(it.id);
            if (!k || k.json !== it.json || k.o !== orders[i]) {
              ops.push({ type: "set", id: it.id, o: orders[i], json: it.json });
              known.set(it.id, { o: orders[i], json: it.json });
            }
          });
          Array.from(known.keys()).forEach((id) => {
            if (!seen.has(id)) { ops.push({ type: "delete", id }); known.delete(id); }
          });
          if (!ops.length) return;

          for (let i = 0; i < ops.length; i += 400) {
            const wb = writeBatch(db);
            ops.slice(i, i + 400).forEach((op) => {
              if (op.type === "set") {
                wb.set(docRef(op.id), { o: op.o, data: op.json, updatedAt: serverTimestamp(), updatedBy: user.email || user.uid });
              } else {
                wb.delete(docRef(op.id));
              }
            });
            pendingCommits++; refreshStatus();
            wb.commit()
              .then(() => { pendingCommits--; refreshStatus(); })
              .catch((err) => {
                pendingCommits--;
                console.error("Gagal menulis ke Firestore:", err);
                setStatus("error");
                toast("Gagal menyimpan ke cloud: " + (err.code || err.message), "error");
              });
          }
        }

        // Dipanggil dashboard setiap kali data lokal disimpan
        window.__ctSync[hookName] = (arr) => { if (ready) flush(arr); };

        function handle(snap) {
          lastSnap = snap;
          const fromServer = !snap.metadata.fromCache;

          if (!ready) {
            if (snap.empty) {
              if (!fromServer || initializing) return;   // cache kosong: tunggu jawaban server
              initializing = true;
              // Cloud kosong: seed HANYA jika belum pernah diinisialisasi. Jika penanda ada,
              // berarti data sengaja dikosongkan -> jangan dihidupkan lagi oleh perangkat lama.
              getDocFromServer(metaRef).then((m) => {
                initializing = false;
                ready = true;
                if (m.exists()) {
                  known.clear();
                  if (bridgeGet().length) bridgeApply([]);
                } else {
                  flush(bridgeGet());
                }
                writeMarker();
                refreshStatus();
              }).catch(() => {
                initializing = false;
                setTimeout(() => { if (!ready && lastSnap) handle(lastSnap); }, 5000);
              });
              return;
            }
            ready = true;
            writeMarker();
          } else {
            const changes = snap.docChanges();
            if (changes.length && changes.every((c) => c.doc.metadata.hasPendingWrites)) {
              return;                            // gema dari tulisan lokal sendiri
            }
          }

          const remoteArr = rememberFrom(snap);
          if (JSON.stringify(remoteArr) !== JSON.stringify(bridgeGet())) bridgeApply(remoteArr);
          if (fromServer) refreshStatus();
        }

        onSnapshot(col, handle, (err) => {
          console.error("Snapshot error (" + name + "):", err);
          setStatus("error");
          toast(err.code === "permission-denied"
            ? "Akses ke cloud ditolak. Periksa Firestore Rules / akun Anda."
            : "Sinkronisasi gagal: " + (err.code || err.message), "error");
        });
      }

      const bridge = window.__ctSync;
      createSync("batches",  "b_", bridge.getBatches,  bridge.applyRemoteBatches,  "onBatchesSaved");
      createSync("products", "p_", bridge.getProducts, bridge.applyRemoteProducts, "onProductsSaved");
      createSync("personnel", "s_", bridge.getPersonnel, bridge.applyRemotePersonnel, "onPersonnelSaved");

      // Nilai KPI: satu dokumen kecil (meta/kpi_points), sinkron dua arah
      try {
        const kpiRef = doc(db, "workspaces", "main", "meta", "kpi_points");
        bridge.onKpiPointsSaved = (obj) => {
          setDoc(kpiRef, { points: JSON.stringify(obj), updatedAt: serverTimestamp(), updatedBy: user.email || user.uid })
            .catch((err) => toast("Gagal menyimpan Nilai KPI ke cloud: " + (err.code || err.message), "error"));
        };
        onSnapshot(kpiRef, (snap) => {
          if (!snap.exists() || (snap.metadata && snap.metadata.hasPendingWrites)) return;
          try { bridge.applyRemoteKpiPoints(JSON.parse(snap.data().points || "{}")); } catch (e) {}
        }, (err) => console.warn("Nilai KPI tidak dapat dibaca:", err && err.code));
      } catch (e) { console.warn(e); }

      // Baca-saja: perbaikan dari aplikasi BRFT (tidak memengaruhi status sinkronisasi bila aturan belum dibuka)
      try {
        onSnapshot(collection(db, "workspaces", "main", "brft_repairs"), (snap) => {
          const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (window.__ctSync && window.__ctSync.setBrftRepairs) window.__ctSync.setBrftRepairs(arr);
        }, (err) => console.warn("Perbaikan BRFT tidak dapat dibaca:", err && err.code));
      } catch (e) { console.warn(e); }
    }

    // PWA: service worker
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
    }
