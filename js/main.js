import { state, SOCIAL_LINKS, GALLERY_IMAGES } from "./config.js";
import { initScrollProgress, animateSectionMotion } from "./animations.js";
import { initAudioPlayer, tryAutoPlay, updateMarqueeState } from "./audio.js";
import { initDock, getActiveSheetTab, setBottomSheet } from "./dock.js";
import { initTotalViewers } from "./viewers.js";

function renderLists() {
    const socialGrid = document.getElementById("social-grid");
    if (socialGrid) {
        socialGrid.innerHTML = SOCIAL_LINKS.map(({ name, handle, url, icon }) => `
            <a href="${url}" target="_blank" rel="noopener noreferrer" class="social-card surface-card motion-item">
                <span class="social-icon-box"><i class="${icon}"></i></span>
                <span class="social-name">${name}</span>
                <span class="social-handle">${handle}</span>
                <i class="fa-solid fa-arrow-up-right-from-square social-ext"></i>
            </a>
        `).join("");
    }

    const galleryGrid = document.getElementById("quotes-grid");
    if (galleryGrid) {
        galleryGrid.innerHTML = GALLERY_IMAGES.map((src, i) => `
            <div class="quote-item surface-card motion-item" data-image="${src}">
                <img src="${src}" alt="Gallery ${i + 1}" loading="lazy">
                <div class="quote-overlay">
                    <i class="fa-solid fa-expand"></i>
                </div>
            </div>
        `).join("");
    }
}

function initTabsAndLightbox() {
    const navItems = document.querySelectorAll(".tab-nav .nav-item");
    const tabPages = document.querySelectorAll(".tab-page");

    navItems.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (state.isIntroActive) return;
            const target = document.getElementById(btn.dataset.tab);
            if (!target) return;

            navItems.forEach((item) => item.classList.remove("active"));
            tabPages.forEach((page) => page.classList.remove("active"));

            btn.classList.add("active");
            target.classList.add("active");
            animateSectionMotion(target);
            window.dispatchEvent(new Event("scroll"));
        });
    });

    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-image");

    const closeLightbox = () => {
        lightbox?.classList.remove("active");
        lightbox?.setAttribute("aria-hidden", "true");
        if (!state.isIntroActive) document.body.style.overflow = "";
    };

    document.getElementById("quotes-grid")?.addEventListener("click", (e) => {
        if (state.isIntroActive) return;
        const item = e.target.closest(".quote-item");
        if (!item || !lightbox || !lightboxImg) return;

        lightboxImg.src = item.dataset.image;
        lightbox.classList.add("active");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    });

    document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
    lightbox?.addEventListener("click", (e) => e.target === lightbox && closeLightbox());

    document.addEventListener("keydown", (e) => {
        if (state.isIntroActive) return;
        if (e.key === "Escape") {
            if (getActiveSheetTab()) setBottomSheet(null);
            closeLightbox();
        }
    });
}

function initIntro() {
    const intro = document.getElementById("intro-screen");
    const blockKeys = (e) => { if (state.isIntroActive) { e.preventDefault(); e.stopPropagation(); } };
    document.addEventListener("keydown", blockKeys, true);

    setTimeout(() => {
        state.isIntroActive = false;
        document.body.classList.remove("is-intro");
        document.removeEventListener("keydown", blockKeys, true);

        if (intro) {
            intro.classList.add("exit");
            setTimeout(() => intro.remove(), 440);
        }

        animateSectionMotion(document.querySelector(".tab-page.active"));
        updateMarqueeState();
        window.dispatchEvent(new Event("scroll"));
        tryAutoPlay();
    }, 2000);
}

document.addEventListener("DOMContentLoaded", () => {
    renderLists();
    initScrollProgress();
    initTotalViewers();
    initDock();
    initAudioPlayer();
    initTabsAndLightbox();
    initIntro();
});
