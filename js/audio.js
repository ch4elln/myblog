import { state, PLAYLIST } from "./config.js";

const audio = document.getElementById("bg-music");
const progressSlider = document.getElementById("music-progress");
const currentTimeEl = document.getElementById("current-time");
const durationTimeEl = document.getElementById("duration-time");
const preloader = new Audio();
preloader.preload = "auto";

let trackIndex = 0;
let userPaused = false;
let isSeeking = false;
const unlockEvents = ["pointerdown", "mousedown", "touchstart", "touchend", "click", "keydown", "scroll"];

const fmt = (sec) => (!Number.isFinite(sec) || sec < 0 ? "0:00" : `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`);

export function updateMarqueeState() {
    document.querySelectorAll(".marquee-box").forEach((box) => {
        const text = box.querySelector(".marquee-text");
        if (!text) return;

        box.classList.remove("is-overflowing");
        box.style.removeProperty("--marquee-shift");
        box.style.removeProperty("--marquee-duration");

        const overflow = text.scrollWidth - box.clientWidth;
        if (overflow > 4) {
            const shift = -(overflow + 16);
            const duration = Math.max(6, Math.min(18, (overflow + 40) / 18));
            box.style.setProperty("--marquee-shift", `${shift}px`);
            box.style.setProperty("--marquee-duration", `${duration.toFixed(1)}s`);
            box.classList.add("is-overflowing");
        }
    });
}

function syncPlayUI(playing) {
    ["vinyl-disc", "vinyl-disc-large"].forEach((id) => document.getElementById(id)?.classList.toggle("playing", playing));
    ["play-pause-track", "play-pause-sheet"].forEach((id) => {
        const icon = document.getElementById(id)?.querySelector("i");
        if (icon) icon.className = playing ? "fa-solid fa-pause" : "fa-solid fa-play";
    });
}

function syncProgressUI() {
    if (!audio || !progressSlider || isSeeking) return;
    const { duration, currentTime } = audio;
    const pct = Number.isFinite(duration) && duration > 0 ? (currentTime / duration) * 100 : 0;

    progressSlider.value = pct;
    progressSlider.style.setProperty("--progress", `${pct}%`);
    if (currentTimeEl) currentTimeEl.textContent = fmt(currentTime);
    if (durationTimeEl && Number.isFinite(duration)) durationTimeEl.textContent = fmt(duration);
}

function clearUnlockers() {
    unlockEvents.forEach((evt) => {
        document.removeEventListener(evt, tryAutoPlay);
        window.removeEventListener(evt, tryAutoPlay);
    });
}

export function tryAutoPlay() {
    if (state.isIntroActive || !audio || userPaused) return;
    if (!audio.paused) {
        syncPlayUI(true);
        clearUnlockers();
        return;
    }
    audio.play().then(() => { syncPlayUI(true); clearUnlockers(); }).catch(() => syncPlayUI(false));
}

function loadTrack(idx, autoPlay = true, isInitial = false) {
    const track = PLAYLIST[idx];
    if (!audio || !track) return;

    trackIndex = idx;
    if (!isInitial || !audio.getAttribute("src")) audio.src = track.src;

    ["track-title", "sheet-track-title"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = track.title;
    });
    ["track-artist", "sheet-track-artist"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = track.artist;
    });
    ["track-cover", "track-cover-large"].forEach((id) => {
        const img = document.getElementById(id);
        if (!img) return;
        img.src = track.cover || "";
        img.classList.toggle("hidden", !track.cover);
    });

    requestAnimationFrame(updateMarqueeState);

    if (progressSlider) {
        progressSlider.value = 0;
        progressSlider.style.setProperty("--progress", "0%");
    }
    if (currentTimeEl) currentTimeEl.textContent = "0:00";
    if (durationTimeEl) durationTimeEl.textContent = "0:00";

    if (autoPlay && !state.isIntroActive) {
        userPaused = false;
        tryAutoPlay();
    } else {
        syncPlayUI(!audio.paused);
    }
}

function togglePlay() {
    if (state.isIntroActive || !audio) return;
    if (audio.paused) {
        userPaused = false;
        audio.play().then(() => { syncPlayUI(true); clearUnlockers(); }).catch(() => syncPlayUI(false));
    } else {
        userPaused = true;
        audio.pause();
        syncPlayUI(false);
    }
}

const prevTrack = () => !state.isIntroActive && loadTrack((trackIndex - 1 + PLAYLIST.length) % PLAYLIST.length);
const nextTrack = () => !state.isIntroActive && loadTrack((trackIndex + 1) % PLAYLIST.length);

export function initAudioPlayer() {
    loadTrack(0, false, true);
    window.addEventListener("resize", updateMarqueeState, { passive: true });

    if (audio) {
        audio.addEventListener("loadeddata", tryAutoPlay);
        audio.addEventListener("canplay", tryAutoPlay);
        audio.addEventListener("loadedmetadata", syncProgressUI);
        audio.addEventListener("timeupdate", syncProgressUI);
        audio.addEventListener("play", () => { syncPlayUI(true); clearUnlockers(); });
        audio.addEventListener("playing", () => {
            if (PLAYLIST.length > 1) preloader.src = PLAYLIST[(trackIndex + 1) % PLAYLIST.length].src;
        });
        audio.addEventListener("pause", () => syncPlayUI(false));
        audio.addEventListener("ended", nextTrack);
    }

    unlockEvents.forEach((evt) => {
        document.addEventListener(evt, tryAutoPlay, { passive: true });
        window.addEventListener(evt, tryAutoPlay, { passive: true });
    });

    if (progressSlider) {
        const commitSeek = () => {
            if (audio && Number.isFinite(audio.duration)) {
                audio.currentTime = ((parseFloat(progressSlider.value) || 0) / 100) * audio.duration;
            }
            isSeeking = false;
        };

        progressSlider.addEventListener("mousedown", () => { isSeeking = true; });
        progressSlider.addEventListener("touchstart", () => { isSeeking = true; }, { passive: true });
        progressSlider.addEventListener("input", () => {
            const val = parseFloat(progressSlider.value) || 0;
            progressSlider.style.setProperty("--progress", `${val}%`);
            if (audio && Number.isFinite(audio.duration) && currentTimeEl) {
                currentTimeEl.textContent = fmt((val / 100) * audio.duration);
            }
        });
        ["change", "mouseup", "touchend"].forEach((evt) => progressSlider.addEventListener(evt, commitSeek));
    }

    document.getElementById("prev-track")?.addEventListener("click", (e) => { e.stopPropagation(); prevTrack(); });
    ["play-pause-track", "play-pause-sheet"].forEach((id) => document.getElementById(id)?.addEventListener("click", (e) => { e.stopPropagation(); togglePlay(); }));
    ["next-track", "next-track-sheet"].forEach((id) => document.getElementById(id)?.addEventListener("click", (e) => { e.stopPropagation(); nextTrack(); }));
}
