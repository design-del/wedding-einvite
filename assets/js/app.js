/* InsightLens — UI controller */
(function () {
  "use strict";

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  let platform = "instagram";
  const charts = {};

  // ---------- number formatting ----------
  const fmt = (n) => {
    if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  };

  // ---------- platform pills ----------
  $$(".search__platform .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".search__platform .pill").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      platform = btn.dataset.platform;
      $("#pPlatform").textContent = btn.textContent;
    });
  });

  // ---------- search ----------
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("#searchInput").value.trim();
    if (val) analyze(val);
  });
  $$(".chip[data-demo]").forEach((c) =>
    c.addEventListener("click", () => {
      $("#searchInput").value = c.dataset.demo;
      analyze(c.dataset.demo);
    })
  );
  $("#emptyDemo").addEventListener("click", () => {
    $("#searchInput").value = "emma.rivera";
    analyze("emma.rivera");
  });

  // ---------- nav ----------
  $$(".nav__item").forEach((item) => {
    item.addEventListener("click", (e) => {
      const sec = item.dataset.section;
      const target = document.getElementById(sec);
      if (target && !$("#report").hidden) {
        e.preventDefault();
        $$(".nav__item").forEach((n) => n.classList.remove("is-active"));
        item.classList.add("is-active");
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        $("#sidebar").classList.remove("is-open");
      }
    });
  });
  $("#menuToggle").addEventListener("click", () =>
    $("#sidebar").classList.toggle("is-open")
  );

  // ---------- main flow ----------
  function analyze(username) {
    $("#empty").hidden = true;
    $("#report").hidden = true;
    $("#loader").hidden = false;
    setTimeout(() => {
      const data = window.InsightData.generate(username, platform);
      render(data);
      $("#loader").hidden = true;
      $("#report").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 650);
  }

  function render(d) {
    // profile
    $("#pAvatar").src = d.avatarUrl;
    $("#pName").textContent = d.name;
    $("#pHandle").textContent = "@" + d.username;
    $("#pPlatform").textContent = cap(d.platform);
    $("#pBio").textContent = d.bio;
    $("#pVerified").hidden = !d.verified;
    $("#pFollowers").textContent = fmt(d.followers);
    $("#pFollowing").textContent = fmt(d.following);
    $("#pPosts").textContent = fmt(d.postsCount);
    $("#pTags").innerHTML = d.tags.map((t) => `<span class="tag">${t}</span>`).join("");

    // score
    animateGauge(d.aqs);
    $("#aqsVerdict").textContent = aqsVerdict(d.aqs);

    // kpis
    $("#kEngagement").textContent = d.engagementRate + "%";
    const bench = engagementBenchmark(d);
    const benchEl = $("#kEngagementBench");
    benchEl.textContent = bench.text;
    benchEl.className = "kpi__delta " + bench.cls;
    $("#kLikes").textContent = fmt(d.avgLikes);
    $("#kComments").textContent = fmt(d.avgComments);
    $("#kReach").textContent = fmt(d.reach);

    // authenticity
    renderAuthenticity(d.authenticity);

    // demographics
    renderGender(d.gender);
    renderAge(d.ages);

    // geo
    renderBarList("#countryList", d.countries);
    renderBarList("#cityList", d.cities);

    // growth
    renderGrowth(d.growth);

    // posts
    $("#posts").innerHTML = d.posts.map((p) => `
      <div class="post">
        <div class="post__img">${p.emoji}</div>
        <div class="post__meta">
          <span>❤️ <b>${fmt(p.likes)}</b></span>
          <span>💬 <b>${fmt(p.comments)}</b></span>
        </div>
      </div>`).join("");

    // radar
    renderRadar(d.radar);
  }

  // ---------- gauge ----------
  function animateGauge(score) {
    const circ = 2 * Math.PI * 52; // r = 52
    const fill = $("#gaugeFill");
    const offset = circ * (1 - score / 100);
    fill.style.strokeDasharray = circ;
    fill.style.strokeDashoffset = circ;
    fill.style.stroke = scoreColor(score);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => (fill.style.strokeDashoffset = offset))
    );
    // count up
    const el = $("#aqsValue");
    let start = 0;
    const t0 = performance.now();
    const dur = 900;
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(start + (score - start) * easeOut(p));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function scoreColor(s) {
    if (s >= 75) return "#10b981";
    if (s >= 50) return "#7c3aed";
    if (s >= 35) return "#f59e0b";
    return "#f43f5e";
  }
  function aqsVerdict(s) {
    if (s >= 80) return "Excellent — a highly authentic, engaged audience.";
    if (s >= 60) return "Good — solid audience quality with real reach.";
    if (s >= 40) return "Fair — some audience-quality concerns to review.";
    return "Low — significant signs of inauthentic followers.";
  }
  function engagementBenchmark(d) {
    const avg = d.followers > 1e6 ? 1.3 : d.followers > 1e5 ? 2.5 : 4.2;
    const diff = Math.round((d.engagementRate - avg) * 10) / 10;
    if (diff >= 0) return { text: `▲ ${diff}% above niche avg`, cls: "kpi__delta--up" };
    return { text: `▼ ${Math.abs(diff)}% below niche avg`, cls: "kpi__delta--down" };
  }

  // ---------- authenticity ----------
  function renderAuthenticity(a) {
    const items = [
      { key: "real", label: "Real people", color: "#10b981", val: a.real },
      { key: "influencers", label: "Influencers", color: "#7c3aed", val: a.influencers },
      { key: "mass", label: "Mass followers", color: "#f59e0b", val: a.mass },
      { key: "suspicious", label: "Suspicious", color: "#f43f5e", val: a.suspicious },
    ];
    $("#authBar").innerHTML = items
      .map((i) => `<span style="width:${i.val}%;background:${i.color}"></span>`)
      .join("");
    $("#authLegend").innerHTML = items
      .map((i) => `<div class="auth-item"><span class="auth-dot" style="background:${i.color}"></span>${i.label}<b>${i.val}%</b></div>`)
      .join("");
  }

  // ---------- bar lists ----------
  function renderBarList(sel, rows) {
    const max = Math.max(...rows.map((r) => r.pct));
    $(sel).innerHTML = rows
      .map((r) => `
        <div class="barrow">
          <span class="barrow__label">${r.label}</span>
          <span class="barrow__track"><span class="barrow__fill" style="width:${(r.pct / max) * 100}%"></span></span>
          <span class="barrow__val">${r.pct}%</span>
        </div>`)
      .join("");
  }

  // ---------- charts ----------
  const FONT = "'Plus Jakarta Sans', sans-serif";
  Chart.defaults.font.family = FONT;
  Chart.defaults.color = "#6b7280";

  function destroy(name) { if (charts[name]) charts[name].destroy(); }

  function renderGender(g) {
    destroy("gender");
    charts.gender = new Chart($("#genderChart"), {
      type: "doughnut",
      data: {
        labels: ["Female", "Male"],
        datasets: [{
          data: [g.female, g.male],
          backgroundColor: ["#8b5cf6", "#10b981"],
          borderWidth: 0,
        }],
      },
      options: {
        cutout: "68%",
        plugins: { legend: { position: "bottom", labels: { padding: 16, usePointStyle: true } } },
        maintainAspectRatio: false,
      },
    });
  }

  function renderAge(ages) {
    destroy("age");
    charts.age = new Chart($("#ageChart"), {
      type: "bar",
      data: {
        labels: ages.map((a) => a.label),
        datasets: [{
          data: ages.map((a) => a.pct),
          backgroundColor: "#8b5cf6",
          borderRadius: 8,
          maxBarThickness: 38,
        }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: "#f0f0f6" }, ticks: { callback: (v) => v + "%" } },
          x: { grid: { display: false } },
        },
        maintainAspectRatio: false,
      },
    });
  }

  function renderGrowth(growth) {
    destroy("growth");
    const ctx = $("#growthChart").getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, "rgba(124,58,237,.28)");
    grad.addColorStop(1, "rgba(124,58,237,0)");
    charts.growth = new Chart(ctx, {
      type: "line",
      data: {
        labels: growth.map((g) => g.label),
        datasets: [{
          data: growth.map((g) => g.value),
          borderColor: "#7c3aed",
          backgroundColor: grad,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 3,
        }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => fmt(c.parsed.y) + " followers" } },
        },
        scales: {
          y: { grid: { color: "#f0f0f6" }, ticks: { callback: (v) => fmt(v) } },
          x: { grid: { display: false } },
        },
        maintainAspectRatio: false,
      },
    });
  }

  function renderRadar(r) {
    destroy("radar");
    charts.radar = new Chart($("#radarChart"), {
      type: "radar",
      data: {
        labels: r.labels,
        datasets: [
          {
            label: "This creator",
            data: r.creator,
            borderColor: "#7c3aed",
            backgroundColor: "rgba(124,58,237,.18)",
            borderWidth: 2,
            pointBackgroundColor: "#7c3aed",
          },
          {
            label: "Niche average",
            data: r.niche,
            borderColor: "#10b981",
            backgroundColor: "rgba(16,185,129,.12)",
            borderWidth: 2,
            pointBackgroundColor: "#10b981",
          },
        ],
      },
      options: {
        plugins: { legend: { position: "bottom", labels: { padding: 16, usePointStyle: true } } },
        scales: {
          r: {
            suggestedMin: 0, suggestedMax: 100,
            grid: { color: "#ececf3" },
            angleLines: { color: "#ececf3" },
            pointLabels: { font: { size: 12, weight: "600" } },
            ticks: { display: false },
          },
        },
        maintainAspectRatio: false,
      },
    });
  }

  // ---------- helpers ----------
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // scrollspy: highlight nav as you scroll
  const sections = ["overview", "audience", "growth", "content", "compare"];
  window.addEventListener("scroll", () => {
    if ($("#report").hidden) return;
    let current = sections[0];
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 140) current = id;
    }
    $$(".nav__item").forEach((n) =>
      n.classList.toggle("is-active", n.dataset.section === current)
    );
  }, { passive: true });
})();
