/* InsightLens — demo data layer.
   No real API. We generate deterministic, realistic-looking analytics from the
   username + platform so every search feels unique but is reproducible. */

(function (global) {
  "use strict";

  // Curated sample profiles for the demo chips (richer than the generated ones).
  const PRESETS = {
    "emma.rivera": {
      name: "Emma Rivera",
      verified: true,
      bio: "Travel & lifestyle 🌍 | Sharing slow mornings and far places | Based in Lisbon",
      tags: ["Travel", "Lifestyle", "Photography"],
      followers: 482000, following: 712, posts: 1640,
      avatarSeed: "EmmaRivera",
    },
    "techwithkai": {
      name: "Tech with Kai",
      verified: true,
      bio: "Honest gadget reviews & coding tutorials. New video every Tuesday. 💻",
      tags: ["Tech", "Reviews", "Education"],
      followers: 1240000, following: 311, posts: 540,
      avatarSeed: "TechKai",
    },
    "foodie.nora": {
      name: "Nora's Kitchen",
      verified: false,
      bio: "30-minute recipes for real life 🍳 | Cookbook out now",
      tags: ["Food", "Recipes", "Home"],
      followers: 96400, following: 980, posts: 2210,
      avatarSeed: "NoraKitchen",
    },
  };

  // ---- deterministic PRNG (mulberry32) seeded from a string ----
  function hashStr(s) {
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const COUNTRIES = ["United States", "United Kingdom", "India", "Brazil", "Germany",
    "Canada", "Australia", "France", "Spain", "Mexico", "Italy", "Japan"];
  const CITIES = ["New York", "London", "Los Angeles", "São Paulo", "Mumbai",
    "Toronto", "Sydney", "Paris", "Berlin", "Madrid", "Chicago", "Dubai"];
  const POST_EMOJI = ["📸", "🌅", "🍽️", "✈️", "🎥", "🏔️", "🌊", "🎨", "☕", "🛍️", "🐶", "💡"];

  function pickWeighted(rand, list, count) {
    const shuffled = [...list].sort(() => rand() - 0.5).slice(0, count);
    let weights = shuffled.map(() => 0.3 + rand());
    const sum = weights.reduce((a, b) => a + b, 0);
    return shuffled.map((label, i) => ({
      label,
      pct: Math.round((weights[i] / sum) * 1000) / 10,
    })).sort((a, b) => b.pct - a.pct);
  }

  function generate(username, platform) {
    const key = username.toLowerCase().replace(/^@/, "");
    const rand = mulberry32(hashStr(key + "|" + platform));
    const preset = PRESETS[key];

    const followers = preset ? preset.followers
      : Math.round((5000 + rand() * 2_000_000) / 100) * 100;

    // Engagement rate tends to fall as audience grows.
    const baseEr = followers > 1_000_000 ? 1.2 : followers > 100_000 ? 2.4 : 4.5;
    const engagementRate = Math.round((baseEr * (0.6 + rand() * 0.9)) * 100) / 100;

    const avgLikes = Math.round(followers * (engagementRate / 100) * (0.85 + rand() * 0.2));
    const avgComments = Math.round(avgLikes * (0.01 + rand() * 0.03));
    const reach = Math.round(followers * (0.25 + rand() * 0.4));

    // Audience authenticity buckets (must sum ~100).
    let real = 55 + Math.round(rand() * 35);
    let suspicious = Math.round((100 - real) * (0.3 + rand() * 0.4));
    let mass = Math.round((100 - real - suspicious) * (0.4 + rand() * 0.4));
    let influencers = Math.max(0, 100 - real - suspicious - mass);

    // Audience Quality Score: weighted from authenticity + engagement.
    const aqs = Math.max(18, Math.min(98,
      Math.round(real * 0.7 + Math.min(engagementRate, 6) * 4 + influencers * 0.6)));

    // Gender
    const female = 35 + Math.round(rand() * 35);
    const male = 100 - female;

    // Age buckets
    const ageBuckets = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"];
    let ageW = ageBuckets.map((_, i) => {
      // skew toward 18-34
      const center = i === 1 || i === 2 ? 2.2 : 0.8;
      return center * (0.5 + rand());
    });
    const ageSum = ageW.reduce((a, b) => a + b, 0);
    const ages = ageBuckets.map((b, i) => ({ label: b, pct: Math.round((ageW[i] / ageSum) * 1000) / 10 }));

    // Growth — 12 months, generally upward with noise.
    const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    let cur = followers * (0.78 + rand() * 0.08);
    const growth = months.map((m) => {
      cur = cur * (1 + (rand() * 0.05 - 0.005));
      return { label: m, value: Math.round(cur) };
    });
    growth[growth.length - 1].value = followers;

    // Recent posts
    const posts = Array.from({ length: 6 }, () => {
      const likes = Math.round(avgLikes * (0.6 + rand() * 0.9));
      const comments = Math.round(avgComments * (0.5 + rand() * 1.1));
      return { emoji: POST_EMOJI[Math.floor(rand() * POST_EMOJI.length)], likes, comments };
    });

    // Radar benchmark (creator vs niche average), 0-100 normalized
    const radar = {
      labels: ["Engagement", "Authenticity", "Growth", "Reach", "Comments", "Consistency"],
      creator: [
        Math.min(100, engagementRate * 16),
        real,
        50 + Math.round(rand() * 45),
        Math.min(100, (reach / followers) * 140),
        Math.min(100, (avgComments / avgLikes) * 1500),
        45 + Math.round(rand() * 50),
      ].map((n) => Math.round(n)),
      niche: radar_niche(rand),
    };

    return {
      username: key,
      platform,
      name: preset ? preset.name : titleCase(key.replace(/[._]/g, " ")),
      verified: preset ? preset.verified : rand() > 0.6,
      bio: preset ? preset.bio : "Creator sharing daily moments and behind-the-scenes. DM for collabs ✉️",
      tags: preset ? preset.tags : pickTags(rand),
      avatarUrl: avatarUrl(preset ? preset.avatarSeed : key),
      followers,
      following: preset ? preset.following : Math.round(200 + rand() * 1500),
      postsCount: preset ? preset.posts : Math.round(120 + rand() * 2500),
      engagementRate,
      avgLikes, avgComments, reach,
      aqs,
      authenticity: { real, suspicious, mass, influencers },
      gender: { female, male },
      ages,
      countries: pickWeighted(rand, COUNTRIES, 6),
      cities: pickWeighted(rand, CITIES, 6),
      growth,
      posts,
      radar,
    };
  }

  function radar_niche(rand) {
    return Array.from({ length: 6 }, () => 45 + Math.round(rand() * 25));
  }
  function pickTags(rand) {
    const all = ["Lifestyle", "Travel", "Food", "Fitness", "Tech", "Fashion", "Beauty", "Gaming", "Music", "Art"];
    return [...all].sort(() => rand() - 0.5).slice(0, 3);
  }
  function titleCase(s) {
    return s.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  // Self-contained initials avatar — deterministic gradient from the seed, no network.
  function avatarUrl(seed) {
    const r = mulberry32(hashStr(seed));
    const h1 = Math.floor(r() * 360);
    const h2 = (h1 + 60 + Math.floor(r() * 120)) % 360;
    const initials = seed.replace(/[^a-zA-Z ]/g, " ").trim().split(/\s+/)
      .slice(0, 2).map((w) => w[0] ? w[0].toUpperCase() : "").join("") || "?";
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='hsl(${h1},70%,58%)'/>
      <stop offset='1' stop-color='hsl(${h2},65%,50%)'/></linearGradient></defs>
      <rect width='96' height='96' rx='24' fill='url(#g)'/>
      <text x='48' y='48' font-family='Plus Jakarta Sans, sans-serif' font-size='38'
        font-weight='700' fill='white' text-anchor='middle' dominant-baseline='central'>${initials}</text>
    </svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  global.InsightData = { generate, PRESETS };
})(window);
