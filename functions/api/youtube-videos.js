const FEED_URL = "https://www.youtube.com/feeds/videos.xml?channel_id=UC4synFRab49lJG2NftHd4HA";

function decodeEntities(text) {
    return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (match, entity) => {
        if (entity[0] !== "#") {
            return {
                amp: "&",
                lt: "<",
                gt: ">",
                quot: '"',
                apos: "'"
            }[entity.toLowerCase()] || match;
        }

        const code = entity[1].toLowerCase() === "x"
            ? Number.parseInt(entity.slice(2), 16)
            : Number.parseInt(entity.slice(1), 10);
        try {
            return String.fromCodePoint(code);
        } catch {
            return match;
        }
    });
}

function readTag(xml, tag) {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = xml.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)</${escaped}>`, "i"));
    if (!match) return "";

    const cdata = match[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
    return decodeEntities(cdata ? cdata[1] : match[1]).trim();
}

function readAlternateLink(entry) {
    const link = entry.match(/<link\b[^>]*>/i);
    if (!link) return "";

    const attributes = link[0];
    const relation = attributes.match(/\brel=["']([^"']+)["']/i)?.[1];
    if (relation && relation.toLowerCase() !== "alternate") return "";

    const href = attributes.match(/\bhref=["']([^"']+)["']/i)?.[1];
    return href ? decodeEntities(href) : "";
}

function parseFeed(xml) {
    // The channel feed includes Shorts, which belong in the separate Shorts tab.
    return [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)]
        .map(([, entry]) => {
            const id = readTag(entry, "yt:videoId");
            const title = readTag(entry, "title");
            const link = readAlternateLink(entry);
            if (!/^[\w-]{11}$/.test(id) || !title || !link) return null;

            let videoUrl;
            try {
                videoUrl = new URL(link);
            } catch {
                return null;
            }
            if (videoUrl.protocol !== "https:" || !["www.youtube.com", "youtube.com"].includes(videoUrl.hostname)) {
                return null;
            }

            return { id, title, isShort: videoUrl.pathname.startsWith("/shorts/") };
        })
        .filter(video => video && !video.isShort)
        .slice(0, 3)
        .map(({ id, title }) => ({ id, title }));
}

function json(body, status, cacheControl) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cacheControl }
    });
}

export async function onRequestGet() {
    try {
        const response = await fetch(FEED_URL, {
            headers: {
                "User-Agent": "Mozilla/5.0 (compatible; personal-site-feed-reader)",
                "Accept": "application/atom+xml, application/xml, text/xml"
            },
            cf: { cacheTtl: 900, cacheEverything: true }
        });
        if (!response.ok) throw new Error(`YouTube returned HTTP ${response.status}`);

        const items = parseFeed(await response.text());
        if (!items.length) throw new Error("No videos found in the feed");

        return json({ status: "ok", items }, 200, "public, max-age=300, s-maxage=900");
    } catch (error) {
        return json({ status: "error", message: error.message }, 502, "no-store");
    }
}
