const dialog = document.querySelector(".screenshot-dialog");
const previewImage = dialog?.querySelector("img");
const viewport = dialog?.querySelector(".screenshot-viewport");
let openedFrom;
if (window.matchMedia && !window.CSS?.supports("animation-timeline: view()"))
    for (const screenshot of document.querySelectorAll(".workspace-evidence, .guidance-evidence, .revision-evidence"))
        enableScrollFallback(screenshot);


function enableScrollFallback(screenshot) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending = false;
    const update = () => {
        pending = false;
        const top = screenshot.offsetTop - window.scrollY;
        const progress = Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight * 0.8)));
        screenshot.style.setProperty("--screenshot-progress", reducedMotion.matches ? "1" : String(progress));
    };
    const schedule = () => {
        if (pending)
            return;

        pending = true;
        window.requestAnimationFrame(update);
    };
    screenshot.classList.add("screenshot-scroll-fallback");
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    reducedMotion.addEventListener("change", schedule);
    update();
}


if (previewImage && viewport && typeof dialog?.showModal === "function") {
    const links = document.querySelectorAll(".workspace-evidence > a, .guidance-evidence > a, .revision-evidence > a");
    for (const link of links) {
        const image = link.querySelector("img");
        if (!image)
            continue;

        link.setAttribute("aria-haspopup", "dialog");
        link.addEventListener(
            "click",
            (event) => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
                    return;

                event.preventDefault();
                openedFrom = link;
                showScreenshot(link, image);
            }
        );
    }

    dialog.addEventListener("close", () => openedFrom?.focus({ preventScroll: true }));
}


function showScreenshot(link, image) {
    previewImage.src = link.href;
    previewImage.alt = image.alt;
    previewImage.width = image.naturalWidth || image.width;
    previewImage.height = image.naturalHeight || image.height;
    dialog.style.setProperty("--screenshot-width", `${previewImage.width}px`);
    dialog.setAttribute("aria-label", image.alt);
    viewport.setAttribute("aria-label", image.alt);
    viewport.scrollTop = 0;
    viewport.scrollLeft = 0;
    dialog.showModal();
}
