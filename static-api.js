// Static stand-in for serve.py's two endpoints, so the explorer runs on GitHub Pages (see export_static.py).
// Paths are relative to the page, so the site works under https://<user>.github.io/<repo>/.
(function () {
  const realFetch = window.fetch.bind(window);
  const base = new URL("data/", document.baseURI);
  const cache = {};
  const load = (name) => (cache[name] = cache[name] || realFetch(new URL(name, base)).then((r) => {
    if (!r.ok) throw Error("Could not load " + name + " (" + r.status + ")");
    return r.json();
  }));
  const reply = (obj) => new Response(JSON.stringify(obj), {status: 200, headers: {"Content-Type": "application/json"}});

  window.fetch = async function (input, init) {
    const url = new URL(typeof input === "string" ? input : input.url, document.baseURI);
    const path = url.pathname;
    if (/\/api\/items$/.test(path)) {
      const meta = await load("items.json");
      const terms = (url.searchParams.get("q") || "").toLocaleLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.length) return reply({items: meta.items, warnings: meta.warnings});
      const hay = await load("search.json");  // fetched on the first search only
      return reply({items: meta.items.filter((_, i) => terms.every((t) => hay[i].includes(t))), warnings: meta.warnings});
    }
    if (/\/api\/smoke-detail$/.test(path)) return reply(await load("smoke_detail.json"));
    if (/\/api\/experience-materials$/.test(path)) return reply(await load("experience_materials.json"));
    if (/\/api\/overview$/.test(path)) return reply(await load("overview.json"));
    if (/\/api\/sft-detail$/.test(path)) return reply(await load("sft_detail.json"));
    if (/\/api\/gap-detail$/.test(path)) return reply(await load("gap_detail.json"));
    if (/\/api\/pretest-detail$/.test(path)) return reply(await load("pretest_detail.json"));
    if (/\/api\/v5-detail$/.test(path)) return reply(await load("v5_detail.json"));
    if (/\/api\/v6-detail$/.test(path)) return reply(await load("v6_detail.json"));
    const m = path.match(/\/api\/item\/(\d{1,9})$/);
    if (m) {
      const meta = await load("items.json");
      const i = Number(m[1]);
      if (i >= meta.items.length) return new Response("not found", {status: 404});
      const shard = await load("detail/" + Math.floor(i / meta.chunk) + ".json");
      return reply(shard[i % meta.chunk]);
    }
    return realFetch(input, init);
  };
})();
