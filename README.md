# Notion ↔ Readwise Quote Widget (Netlify)

## Deploy (GitHub → Netlify)
1) Put these files in a GitHub repo (keep folders as-is).
2) Netlify → Add new site → Import from Git → choose your repo.
3) Build settings: Publish=`public`, Functions=`netlify/functions`, Build command=`(empty)`.
4) Site configuration → Environment variables → add `READWISE_TOKEN` (your Readwise token) → Context=All.
5) Deploy (or Trigger deploy → Clear cache and deploy site).
6) Test: `/.netlify/functions/quotes?limit=1` should return JSON.
7) Embed your site URL in Notion via `/embed`.
