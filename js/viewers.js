const FIREBASE_DB_URL = "https://blog-89a7b-default-rtdb.firebaseio.com";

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
    return `dev_${Math.abs(hash).toString(36)}`;
}

export async function initTotalViewers() {
    const deviceId = getDeviceFingerprint();
    const cacheKey = "inside_al_cached_viewers";
    const cached = parseInt(localStorage.getItem(cacheKey) || "1", 10);

    renderCount(cached);

    try {
        await fetch(`${FIREBASE_DB_URL}/viewers/${deviceId}.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(true)
        }).catch(() => {});

        const res = await fetch(`${FIREBASE_DB_URL}/viewers.json?shallow=true`);
        if (!res.ok) throw new Error();
        const data = await res.json();

        const total = data ? Object.keys(data).length : 1;
        localStorage.setItem(cacheKey, String(total));
        renderCount(total);
    } catch {
        renderCount(cached);
    }
}
