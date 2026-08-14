/* LUXÉOL 設計層 —— 全站微互動，零 HTML 改動，讀取現有 DOM 附加行為 */
(function () {
  "use strict";

  /* ── Header：捲動後毛玻璃收斂 ─────────────────────────────── */
  (function header() {
    var h = document.querySelector(".site-header");
    if (!h) return;
    var ticking = false;
    function apply() {
      h.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(apply);
      },
      { passive: true }
    );
    apply();
  })();

  /* ── 巨大數字襯字：讀 .card-index 文字尾端數字，附加浮水印 ──── */
  (function watermark() {
    document.querySelectorAll(".card-index").forEach(function (el) {
      // 兩種格式都要接住："ACTIVITY 01"（數字在尾）與「01 · 增粗與份量」（數字在頭）
      var m = el.textContent.match(/^\s*(\d+)\b/) || el.textContent.match(/(\d+)\s*$/);
      if (!m) return;
      var span = document.createElement("span");
      span.className = "gn-watermark";
      span.setAttribute("aria-hidden", "true");
      span.textContent = m[1];
      var host = el.closest(".editorial-card") || el.parentElement;
      if (host && getComputedStyle(host).position === "static") {
        host.style.position = "relative";
      }
      (host || el.parentElement).appendChild(span);
    });
  })();

  /* ── 捲動進場：標題／卡片／圖片依序淡入上移 ──────────────── */
  (function reveal() {
    if (!("IntersectionObserver" in window)) return;
    // .reveal 是首頁客製內容本身就寫在 HTML 上的（研究區導言／研究卡）；
    // 一併納入同一個 observer，否則這些元素會卡在 opacity:0 永遠不出現
    var targets = document.querySelectorAll(
      [
        "h2", "h3",
        ".editorial-card", ".product-card", ".evidence-card",
        ".line-card", ".trust-ledger>div", ".fact-list>*",
        // .choice-card（髮況選擇器的選項）刻意不列入：它是表單控制項，
        // 一開始就該看得見；淡入會讓題目下方出現一片空白，捲到才浮現
        "details.faq", ".reveal",
      ].join(",")
    );
    if (!targets.length) return;

    // 依同層兄弟節點內的順序給一點交錯延遲，避免全部同時彈出
    var groups = new Map();
    targets.forEach(function (el) {
      el.classList.add("reveal-auto");
      var parent = el.parentElement;
      var i = groups.get(parent) || 0;
      el.style.transitionDelay = Math.min(i * 70, 350) + "ms";
      groups.set(parent, i + 1);
    });

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    targets.forEach(function (el) {
      io.observe(el);
    });
  })();

  /* ── FAQ：<details> 高度平滑展開／收合 ───────────────────── */
  (function smoothFaq() {
    document.querySelectorAll("details.faq").forEach(function (d) {
      var summary = d.querySelector("summary");
      var body = d.querySelector("div") || (function () {
        // 官網結構是 summary + 文字節點／div，統一包一層方便量高度
        var wrap = document.createElement("div");
        Array.from(d.childNodes)
          .filter(function (n) { return n !== summary; })
          .forEach(function (n) { wrap.appendChild(n); });
        d.appendChild(wrap);
        return wrap;
      })();
      body.style.overflow = "hidden";
      body.style.transition = "max-height .38s cubic-bezier(.4,0,.2,1)";
      if (!d.open) body.style.maxHeight = "0px";

      summary.addEventListener("click", function (e) {
        e.preventDefault();
        var opening = !d.open;
        if (opening) {
          d.open = true;
          body.style.maxHeight = body.scrollHeight + "px";
        } else {
          body.style.maxHeight = body.scrollHeight + "px";
          requestAnimationFrame(function () {
            body.style.maxHeight = "0px";
          });
          body.addEventListener(
            "transitionend",
            function onEnd() {
              d.open = false;
              body.removeEventListener("transitionend", onEnd);
            },
            { once: true }
          );
        }
      });
    });
  })();

  /* ── Hero 輪播：自動播放，點擊背景可手動切換（僅首頁存在） ── */
  (function carousel() {
    var root = document.querySelector(".hero-carousel");
    var slides = [].slice.call(document.querySelectorAll(".hc-slide"));
    if (!root || slides.length < 2) return;
    var DELAY = 4200, i = 0, timer = null;

    var dots = document.createElement("div");
    dots.className = "hc-dots";
    slides.forEach(function (s, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "第 " + (k + 1) + " 張");
      if (k === 0) b.classList.add("is-active");
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        show(k);
        play();
      });
      dots.appendChild(b);
    });
    root.appendChild(dots);

    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === i;
        s.classList.toggle("is-active", on);
        if (on) {
          s.removeAttribute("aria-hidden");
          s.removeAttribute("inert");
        } else {
          s.setAttribute("aria-hidden", "true");
          s.setAttribute("inert", "");
        }
      });
      dots.querySelectorAll("button").forEach(function (b, k) {
        b.classList.toggle("is-active", k === i);
      });
    }
    function play() {
      stop();
      timer = setInterval(function () {
        show(i + 1);
      }, DELAY);
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    root.addEventListener("click", function (e) {
      if (e.target.closest("a,button")) return;
      show(i + 1);
      play();
    });
    document.addEventListener("visibilitychange", function () {
      document.hidden ? stop() : play();
    });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play();
  })();

  /* ── 首頁研究卡：數字／長條圖／髮絲密度圖同步跑
        （.evidence-value 內有 .ev-num 巢狀 span 的用這組專屬邏輯，
        下面的通用 countUp 會主動跳過這些卡片，避免重複動畫）───── */
  (function evidenceViz() {
    var cards = [].slice.call(
      document.querySelectorAll(".evidence-card[data-count-to]")
    );
    if (!cards.length) return;
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function animate(card) {
      var to = parseFloat(card.dataset.countTo);
      var dec = (card.dataset.countTo.split(".")[1] || "").length;
      var numEl = card.querySelector(".ev-num");
      var bars = [].slice.call(card.querySelectorAll(".ev-bar-fill"));
      var dots = [].slice.call(card.querySelectorAll(".ev-dot"));

      function finish() {
        if (numEl) numEl.textContent = to.toFixed(dec);
        bars.forEach(function (b) {
          var t = parseFloat(b.dataset.barTo),
            m = parseFloat(b.dataset.barMax) || t;
          b.style.width = (t / m) * 100 + "%";
        });
        dots.forEach(function (d) {
          d.classList.add("is-on");
        });
      }
      if (reduce) {
        finish();
        return;
      }
      var start = null,
        dur = 1300;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        if (numEl) numEl.textContent = (to * eased).toFixed(dec);
        bars.forEach(function (b) {
          var t = parseFloat(b.dataset.barTo),
            m = parseFloat(b.dataset.barMax) || t;
          b.style.width = (t / m) * 100 * eased + "%";
        });
        if (dots.length) {
          var shown = Math.floor(
            dots.length * Math.min(1, Math.max(0, (p - 0.1) / 0.8))
          );
          dots.forEach(function (d, i) {
            if (i < shown) d.classList.add("is-on");
          });
        }
        if (p < 1) requestAnimationFrame(step);
        else finish();
      }
      requestAnimationFrame(step);
    }

    if (reduce || !("IntersectionObserver" in window)) {
      cards.forEach(animate);
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              animate(entry.target);
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.45 }
      );
      cards.forEach(function (c) {
        io.observe(c);
      });
    }
  })();

  /* ── 數字動畫（通用）：讀取 .evidence-value 內既有的靜態數字，
        捲動到可視範圍時從 0 動畫到原值，不竄改任何文字內容。
        跳過上面已經有專屬動畫的研究卡（.ev-num 巢狀結構）───── */
  (function countUp() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    document.querySelectorAll(".evidence-value").forEach(function (el) {
      if (el.querySelector(".ev-num")) return;
      var text = el.textContent;
      var m = text.match(/^([+\-]?)(\d+(?:\.\d+)?)/);
      if (!m) return;
      var prefix = m[1], target = parseFloat(m[2]);
      var decimals = (m[2].split(".")[1] || "").length;
      var suffix = text.slice(m[0].length);
      var io = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            obs.unobserve(el);
            var start = performance.now(), dur = 1400;
            function tick(now) {
              var p = Math.min(1, (now - start) / dur);
              var eased = 1 - Math.pow(1 - p, 3);
              el.textContent =
                prefix + (target * eased).toFixed(decimals) + suffix;
              if (p < 1) requestAnimationFrame(tick);
            }
            el.textContent = prefix + (0).toFixed(decimals) + suffix;
            requestAnimationFrame(tick);
          });
        },
        { threshold: 0.4 }
      );
      io.observe(el);
    });
  })();

  /* ── 品牌故事頁 hero／science、三條路徑頁 hero 背景：輕微視差捲動
        每種背景的基準位置不同（品牌故事頁是 30%，路徑頁 hero 是
        42%，構圖時就是照這個位置在擺產品照片的），用 data-parallax-base
        記錄各自的基準，捲動時只在基準附近小幅擺動，不會整組跳掉 ── */
  (function storyParallax() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // .hero 在 .approved-brand-story 底下，.science 是它的手足、不在裡面
    var els = document.querySelectorAll(
      ".approved-brand-story .hero, .science, .sol-hero-bg"
    );
    if (!els.length) return;
    els.forEach(function (el) {
      el.dataset.parallaxBase = el.classList.contains("sol-hero-bg") ? 42 : 30;
    });
    var ticking = false;
    function apply() {
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (innerHeight - r.top) / (innerHeight + r.height);
        var base = Number(el.dataset.parallaxBase) || 30;
        el.style.backgroundPosition =
          "center " + (base + Math.max(0, Math.min(1, p)) * 16) + "%";
      });
      ticking = false;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(apply);
      },
      { passive: true }
    );
    apply();
  })();

  /* ── 品牌故事頁：統計數字（8000+／30年／650萬+ 等）數到定值 ── */
  (function bigNumberCountUp() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    // .big（統計數字）散落在 .hstat／.pcell／.claim／.nstat 等好幾種
    // 容器裡，橫跨品牌故事頁與多個產品頁；不同頁面後綴標記方式不一致
    // （有的用 <span class="u">，有的用 <span style="...">），
    // 所以不挑特定子元素，直接保留原始 innerHTML 裡數字後面的所有內容，
    // 不管是什麼標記都不會被吃掉
    document.querySelectorAll(".big").forEach(function (el) {
      var html = el.innerHTML;
      var m = html.match(/^(\d+(?:\.\d+)?)/);
      if (!m) return;
      var target = parseFloat(m[1]);
      var decimals = (m[1].split(".")[1] || "").length;
      var suffixHTML = html.slice(m[0].length);
      var io = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            obs.unobserve(el);
            var start = performance.now(),
              dur = 1200;
            function tick(now) {
              var p = Math.min(1, (now - start) / dur);
              var eased = 1 - Math.pow(1 - p, 3);
              el.innerHTML = (target * eased).toFixed(decimals) + suffixHTML;
              if (p < 1) requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });
        },
        { threshold: 0.4 }
      );
      io.observe(el);
    });
  })();

  /* ── 服務頁（聯絡我們）：LINE／Email／電話一鍵複製 ─────────── */
  (function copyButtons() {
    document.querySelectorAll(".copy-btn[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.dataset.copy;
        var original = btn.textContent;
        function done() {
          btn.textContent = "已複製";
          btn.classList.add("is-copied");
          setTimeout(function () {
            btn.textContent = original;
            btn.classList.remove("is-copied");
          }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(ta);
          done();
        }
      });
    });
  })();

  /* ── 服務頁（常見問題）：左側分類籤篩選＋全部展開／收合 ────── */
  (function faqControls() {
    var cats = document.querySelectorAll(".faq-cat");
    var items = document.querySelectorAll("details.faq");
    if (!cats.length && !items.length) return;

    cats.forEach(function (btn) {
      btn.addEventListener("click", function () {
        cats.forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        var cat = btn.dataset.cat;
        items.forEach(function (d) {
          d.classList.toggle("is-hidden", cat !== "all" && d.dataset.cat !== cat);
        });
      });
    });

    var toggle = document.querySelector(".faq-toggle-all");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      var expanding = toggle.dataset.state === "collapsed";
      items.forEach(function (d) {
        var summary = d.querySelector("summary");
        if (expanding && !d.open) summary.click();
        if (!expanding && d.open) summary.click();
      });
      toggle.dataset.state = expanding ? "expanded" : "collapsed";
      toggle.textContent = expanding ? "全部收合" : "全部展開";
    });
  })();

  /* ── 髮況選擇器：結果出來時，依建議路徑換上對應的情境照 ─────
        官網那段問卷 JS 是壓縮過的，直接改它很脆弱；改成在這裡監看
        結果連結的 href 變化，反推是哪一條路徑，掛成 data-route 給
        CSS 換圖用。這樣官網那段程式完全不用動 ───────────────── */
  (function haircheckRoute() {
    var result = document.querySelector("[data-quiz-result]");
    var link = result && result.querySelector("[data-result-link]");
    if (!result || !link) return;

    var ROUTES = [
      ["fine-flat-hair", "purple"],
      ["scalp-hair-care", "green"],
      ["damaged-hair-repair", "orange"],
      ["hair-loss-causes-and-medical-help", "medical"],
    ];
    var defaultLabel = link.textContent;
    function sync() {
      var href = link.getAttribute("href") || "";
      for (var i = 0; i < ROUTES.length; i++) {
        if (href.indexOf(ROUTES[i][0]) === -1) continue;
        var route = ROUTES[i][1];
        result.setAttribute("data-route", route);
        // 有就醫警訊時，連結指向的是「不是所有落髮都由 DHT 造成」這篇
        // 衛教文章，不是產品路徑；按鈕還寫「查看建議路徑」會誤導
        link.textContent = route === "medical" ? "先了解落髮原因" : defaultLabel;
        return;
      }
      result.removeAttribute("data-route");
      link.textContent = defaultLabel;
    }
    new MutationObserver(sync).observe(link, {
      attributes: true,
      attributeFilter: ["href"],
    });
    sync();
  })();

  /* ── 主按鈕：輕微磁吸手感（滑鼠移動時微幅跟隨） ───────────── */
  (function magnetic() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return; // 觸控裝置跳過
    document.querySelectorAll(".button-primary").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2;
        var y = e.clientY - r.top - r.height / 2;
        btn.style.transform =
          "translate(" + x * 0.08 + "px," + y * 0.16 + "px)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "";
      });
    });
  })();
})();
