const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

const scrollProgress = document.createElement("div");
scrollProgress.className = "scroll-progress";
scrollProgress.setAttribute("aria-hidden", "true");
document.body.prepend(scrollProgress);

let progressFrame = 0;
function updateScrollProgress() {
  progressFrame = 0;
  const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.max(0, Math.min(1, window.scrollY / scrollable));
  scrollProgress.style.transform = `scaleX(${progress})`;
}
window.addEventListener("scroll", () => {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateScrollProgress);
}, { passive: true });
updateScrollProgress();

const revealElements = document.querySelectorAll(
  ".page-heading, .section-heading, .fact-card, .project-card, .portal-card, .logic-gates-lab, .contact-section"
);
const revealReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && !revealReduced) {
  revealElements.forEach(element => {
    const siblings = [...(element.parentElement?.children || [])].filter(
      sibling => sibling.matches(".fact-card, .project-card, .portal-card")
    );
    const siblingIndex = siblings.indexOf(element);
    element.style.setProperty("--reveal-delay", `${Math.max(0, siblingIndex) * 80}ms`);
    element.classList.add("reveal-ready");
  });

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealElements.forEach(element => revealObserver.observe(element));
} else {
  revealElements.forEach(element => element.classList.add("is-revealed"));
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    navLinks.classList.toggle("open", !open);
  });
}

const copyEmailButton = document.querySelector("[data-copy-email]");
if (copyEmailButton) {
  copyEmailButton.addEventListener("click", async () => {
    const email = copyEmailButton.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(email);
      copyEmailButton.textContent = "Email copied";
    } catch (error) {
      copyEmailButton.textContent = email;
    }
    window.setTimeout(() => {
      copyEmailButton.textContent = "Copy email";
    }, 1800);
  });
}
