import { COUNTER_CONFIG } from "./config.js";

function renderCount(count) {
    const val = Math.max(1, Number(count) || 1);
    ["viewer-count-mini", "viewer-count-detail"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    });
}

function getDeviceFingerprint() {
    const parts = [
        navigator.userAgent,
        navigator.language,
        `${screen.width}x${screen.height}x${screen.colorDepth}`,
        Intl.DateTimeFormat().resolvedOptions().timeZone || ""
    ].join("|");

    let hash = 0;
    for (let i = 0; i < parts.length; i++) {
        hash = ((hash << 5) - hash + parts.charCodeAt(i)) | 0;
    }
    return Math.abs(hash).toString(36);
}

// Unique device viewers: counts 1 per device/browser, subsequent refreshes only read the total
export async function initTotalViewers() {
    const deviceId = getDeviceFingerprint();
    const countedKey = `inside_al_counted_${deviceId}`;
    const cacheKey = "inside_al_cached_viewers";

    const alreadyCounted = localStorage.getItem(countedKey) === "1";
    const cached = parseInt(localStorage.getItem(cacheKey) || "1", 10);

    renderCount(cached);

    const { namespace, key } = COUNTER_CONFIG;
    const baseUrl = `https://api.counterapi.dev/v1/${namespace}/${key}`;
    const url = alreadyCounted ? `${baseUrl}/` : `${baseUrl}/up`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const { count } = await res.json();

        if (typeof count === "number") {
            if (!alreadyCounted) localStorage.setItem(countedKey, "1");
            localStorage.setItem(cacheKey, String(count));
            renderCount(count);
        }
    } catch {
        if (!alreadyCounted) {
            localStorage.setItem(countedKey, "1");
            const fallback = Math.max(1, cached);
            localStorage.setItem(cacheKey, String(fallback));
            renderCount(fallback);
        }
    }
}