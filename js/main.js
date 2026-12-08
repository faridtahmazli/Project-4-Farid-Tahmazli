const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    navLinks.classList.toggle("open", !open);
  });
}

function initializeProjectVideos(triggers) {
  const modal = document.createElement("div");
  modal.className = "video-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Project video");
  modal.innerHTML = `
    <div class="video-modal-card">
      <div class="video-modal-head">
        <h2 id="video-modal-title">Project video</h2>
        <button class="video-modal-close" type="button" aria-label="Close video">×</button>
      </div>
      <div class="video-modal-body">
        <div class="video-player-column">
          <p class="video-modal-notice" role="status" hidden></p>
          <div class="video-modal-frame">
            <iframe title="Project video" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
          </div>
        </div>
        <aside class="video-preview-card">
          <img class="video-thumbnail" alt="" width="480" height="270">
          <div class="video-preview-copy">
            <p>Original project video</p>
            <h3 class="video-preview-title">Watch on YouTube</h3>
            <span class="video-preview-description">If embedded playback is blocked, open the original video directly.</span>
            <a class="video-direct-link" target="_blank" rel="noopener noreferrer">Watch directly on YouTube ↗</a>
          </div>
        </aside>
      </div>
    </div>`;
  document.body.append(modal);

  const iframe = modal.querySelector("iframe");
  const modalNotice = modal.querySelector(".video-modal-notice");
  const videoThumbnail = modal.querySelector(".video-thumbnail");
  const directVideoLink = modal.querySelector(".video-direct-link");
  const previewTitle = modal.querySelector(".video-preview-title");
  const closeButton = modal.querySelector(".video-modal-close");
  let previouslyFocused = null;

  const closeModal = () => {
    modal.classList.remove("open");
    iframe.src = "";
    if (previouslyFocused) previouslyFocused.focus();
  };

  window.openProjectVideo = (video, fallbackUrl, title) => {
    previouslyFocused = document.activeElement;
    modal.querySelector("#video-modal-title").textContent = title || "Project video";
    iframe.title = title || "Project video";
    previewTitle.textContent = title || "Project video";
    directVideoLink.href = fallbackUrl;
    modalNotice.hidden = true;
    modal.classList.remove("file-fallback", "embed-unavailable");
    const embedUrl = new URL(video);
    embedUrl.searchParams.set("rel", "0");
    const videoId = embedUrl.pathname.split("/").filter(Boolean).pop();
    videoThumbnail.src = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

    if (window.location.protocol === "file:") {
      modal.classList.add("file-fallback");
      iframe.removeAttribute("src");
      iframe.hidden = true;
      modalNotice.textContent = "YouTube embeds cannot play from file://. Open the original video directly below.";
      modalNotice.hidden = false;
    } else {
      iframe.hidden = false;
      if (window.location.protocol === "http:" || window.location.protocol === "https:") {
        embedUrl.searchParams.set("origin", window.location.origin);
      }
      iframe.src = embedUrl.toString();
    }

    modal.classList.add("open");
    closeButton.focus();
  };

  iframe.addEventListener("error", () => {
    modal.classList.add("embed-unavailable");
    iframe.hidden = true;
    modalNotice.textContent = "The embedded player could not load. Open the original video directly below.";
    modalNotice.hidden = false;
  });
  videoThumbnail.addEventListener("error", () => {
    videoThumbnail.hidden = true;
  });
  triggers.forEach(trigger => {
    trigger.addEventListener("click", () => {
      window.openProjectVideo(trigger.dataset.video, trigger.dataset.fallback, trigger.dataset.title);
    });
  });
  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal.classList.contains("open")) closeModal();
  });
}

const videoTriggers = document.querySelectorAll(".video-trigger");
if (videoTriggers.length > 0) initializeProjectVideos(videoTriggers);
