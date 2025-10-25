// Node 18+ Netlify Function: fetch Readwise highlights server-side
export async function handler(event) {
  try {
    const token = process.env.READWISE_TOKEN;
    if (!token) return json(500, { error: "Missing READWISE_TOKEN in Netlify Environment variables. Set it, then redeploy." });
    const params = new URLSearchParams(event.queryStringParameters || {});
    const tag = (params.get("tag") || "").trim() || null;
    const limit = Math.min(500, Math.max(1, Number(params.get("limit") || 200)));
    const updatedAfter = params.get("updatedAfter") || "";
    const items = await fetchAllHighlights({ token, tag, updatedAfter, limit });
    return json(200, { count: items.length, items });
  } catch (err) {
    console.error("[quotes] Function error:", err);
    return json(500, { error: err?.message || "internal_error" });
  }
}
function json(status, body) {
  return { statusCode: status, headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store" }, body: JSON.stringify(body) };
}
async function fetchAllHighlights({ token, tag, updatedAfter, limit }) {
  const base = "https://readwise.io/api/v2/export/";
  const headers = { Authorization: `Token ${token}` };
  let pageCursor = null; const books = []; let page = 0;
  while (true) {
    const p = new URLSearchParams(); if (updatedAfter) p.set("updatedAfter", updatedAfter); if (pageCursor) p.set("pageCursor", pageCursor);
    const url = base + "?" + p.toString();
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const txt = await res.text().catch(()=> "");
      if (res.status === 401 || res.status === 403) throw new Error("Readwise authentication failed (401/403). Re-copy your Access Token in Readwise and update READWISE_TOKEN.");
      if (res.status === 429) throw new Error("Readwise rate limit hit (429). Try again in a minute.");
      throw new Error(`Readwise ${res.status}: ${txt || "API error"}`);
    }
    const data = await res.json();
    books.push(...(data.results || []));
    pageCursor = data.nextPageCursor || null;
    page++; if (!pageCursor || page > 200) break;
    await new Promise(r=>setTimeout(r,350)); // be nice
  }
  const highlights = [];
  for (const b of books) {
    const bTags = Array.isArray(b.book_tags) ? b.book_tags.map(t => t?.name || t).filter(Boolean) : [];
    for (const h of (b.highlights || [])) {
      const hTags = Array.isArray(h.tags) ? h.tags.map(t => t?.name || t).filter(Boolean) : [];
      const tagSet = new Set([...bTags, ...hTags]);
      if (tag && !tagSet.has(tag)) continue;
      highlights.push({
        id: h.id, text: h.text, note: h.note || null, color: h.color || null,
        highlighted_at: h.highlighted_at || h.created_at || null,
        author: b.author || null, title: b.title || b.readable_title || null,
        source_url: b.source_url || null, readwise_url: h.readwise_url || b.readwise_url || null
      });
    }
  }
  highlights.sort((a,b)=>(b.highlighted_at||"").localeCompare(a.highlighted_at||""));
  return highlights.slice(0, limit);
}
