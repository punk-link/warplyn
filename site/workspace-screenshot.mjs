const figure = document.querySelector(".workspace-evidence");
const trigger = figure?.querySelector("a");
const dialog = document.querySelector(".screenshot-dialog");
if (figure && window.matchMedia && !window.CSS?.supports("animation-timeline: view()"))
    enableScrollFallback(figure);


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


if (trigger && typeof dialog?.showModal === "function") {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.addEventListener("click", (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
            return;

        event.preventDefault();
        dialog.showModal();
    });
    dialog.addEventListener("close", () => trigger.focus({ preventScroll: true }));
}
