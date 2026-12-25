import { state } from "./config.js";

const motionObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting && !state.isIntroActive) {
                entry.target.classList.add("in-view");
            }
        });
    },
    { threshold: 0.08, rootMargin: "0px 0px -16px 0px" }
);

export function initScrollProgress() {
    const bar = document.getElementById("scroll-progress-bar");
    if (!bar) return;

    const update = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        bar.style.width = `${pct}%`;
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
}

export function animateSectionMotion(container) {
    if (!container) return;

    container.querySelectorAll(".motion-item").forEach((item, i) => {
        item.classList.remove("in-view");
        item.style.setProperty("--motion-delay", `${i * 45}ms`);
        motionObserver.unobserve(item);
        void item.offsetWidth;
        motionObserver.observe(item);
    });
}
