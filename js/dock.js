import { state } from "./config.js";
import { updateMarqueeState } from "./audio.js";

const dock = document.getElementById("bottom-tab-bar");
const sheet = document.getElementById("bottom-sheet");
const backdrop = document.getElementById("bottom-backdrop");

const pills = {
    viewers: document.getElementById("viewers-pill"),
    music: document.getElementById("music-mini-bar"),
    theme: document.getElementById("theme-pill")
};

const panels = {
    viewers: document.getElementById("sheet-view-viewers"),
    music: document.getElementById("sheet-view-music"),
    theme: document.getElementById("sheet-view-theme")
};

let activeTab = null;

export const getActiveSheetTab = () => activeTab;

export function setBottomSheet(tabName) {
    if (state.isIntroActive) return;

    if (!tabName || activeTab === tabName) {
        activeTab = null;
        dock?.classList.remove("expanded");
        backdrop?.classList.remove("active");
        sheet?.setAttribute("aria-hidden", "true");
        Object.values(pills).forEach((el) => {
            el?.classList.remove("active-pill");
            el?.setAttribute("aria-expanded", "false");
        });
        return;
    }

    activeTab = tabName;
    Object.entries(panels).forEach(([key, panel]) => {
        if (panel) panel.hidden = key !== tabName;
    });
    Object.entries(pills).forEach(([key, el]) => {
        const active = key === tabName;
        el?.classList.toggle("active-pill", active);
        el?.setAttribute("aria-expanded", String(active));
    });

    dock?.classList.add("expanded");
    backdrop?.classList.add("active");
    sheet?.setAttribute("aria-hidden", "false");
    if (tabName === "music") requestAnimationFrame(updateMarqueeState);
}

function applyTheme(theme) {
    const isLight = theme === "light";
    if (isLight) {
        document.documentElement.setAttribute("data-theme", "light");
    } else {
        document.documentElement.removeAttribute("data-theme");
    }

    const mainIcon = isLight ? "fa-solid fa-sun" : "fa-solid fa-moon";
    const switchIcon = isLight ? "fa-solid fa-moon" : "fa-solid fa-sun";

    const themeIcon = document.getElementById("theme-icon");
    const badgeIcon = document.getElementById("sheet-theme-badge-icon");
    const titleEl = document.getElementById("sheet-theme-title");
    const swIconEl = document.getElementById("sheet-switch-icon");
    const swLabelEl = document.getElementById("sheet-switch-label");

    if (themeIcon) themeIcon.className = mainIcon;
    if (badgeIcon) badgeIcon.className = mainIcon;
    if (titleEl) titleEl.textContent = isLight ? "Light Theme" : "Dark Theme";
    if (swIconEl) swIconEl.className = switchIcon;
    if (swLabelEl) swLabelEl.textContent = isLight ? "Dark" : "Light";

    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
}

function bindSwipeGesture(el, tabName, ignoreSelector = null) {
    if (!el) return;
    let startY = 0;

    el.addEventListener("touchstart", (e) => {
        if (!ignoreSelector || !e.target.closest(ignoreSelector)) startY = e.touches[0].clientY;
    }, { passive: true });

    el.addEventListener("touchend", (e) => {
        if (ignoreSelector && e.target.closest(ignoreSelector)) return;
        const delta = e.changedTouches[0].clientY - startY;
        if (delta < -24 && activeTab !== tabName) setBottomSheet(tabName);
        else if (delta > 24 && activeTab === tabName) setBottomSheet(null);
    }, { passive: true });
}

export function initDock() {
    applyTheme("dark");

    document.getElementById("sheet-theme-switch-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isLight = document.documentElement.getAttribute("data-theme") === "light";
        applyTheme(isLight ? "dark" : "light");
    });

    pills.viewers?.addEventListener("click", (e) => { e.stopPropagation(); setBottomSheet("viewers"); });
    pills.theme?.addEventListener("click", (e) => { e.stopPropagation(); setBottomSheet("theme"); });

    pills.music?.addEventListener("click", (e) => {
        if (!e.target.closest(".mini-controls")) setBottomSheet("music");
    });
    pills.music?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setBottomSheet("music"); }
    });

    bindSwipeGesture(pills.viewers, "viewers");
    bindSwipeGesture(pills.music, "music", ".mini-controls");
    bindSwipeGesture(pills.theme, "theme");

    const handle = document.getElementById("sheet-handle");
    let handleY = 0;
    handle?.addEventListener("click", () => setBottomSheet(null));
    handle?.addEventListener("touchstart", (e) => { handleY = e.touches[0].clientY; }, { passive: true });
    handle?.addEventListener("touchend", (e) => { if (e.changedTouches[0].clientY - handleY > 22) setBottomSheet(null); }, { passive: true });

    backdrop?.addEventListener("click", () => setBottomSheet(null));
}
