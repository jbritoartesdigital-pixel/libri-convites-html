(() => {
  "use strict";

  const cfg = window.LIBRI_CENTRAL_CONFIG;
  const ids = ["modelos", "encomendar", "adicionais"];
  const copy = {
    modelos: "Assista ao vídeo e descubra os modelos e valores da Libri.",
    encomendar: "Assista ao vídeo e entenda como fazer seu pedido.",
    adicionais: "Assista ao vídeo e conheça os adicionais para sua festa."
  };
  const q = id => document.getElementById(id);
  const dlg = q("modal");
  const video = q("video");
  const videoArea = q("videoArea");
  const orderArea = q("orderArea");
  const priceArea = q("priceArea");
  const pricesButton = q("prices");
  const priceScroll = q("priceScroll");
  const scrollCue = q("scrollCue");
  const scrollCueText = q("scrollCueText");
  const otherFormats = q("otherFormatsHeading");
  const discovery = q("discovery");
  const fallback = q("playAgain");
  const error = q("videoError");
  const selector = q("product");
  const submit = q("goOrder");
  const next = q("next");
  const slugs = new Set([
    "cinematografico-video", "cinematografico-interativo",
    "interativo", "interativo-gif", "interativo-animado",
    "livro", "infinito"
  ]);
  let current = ids[0];
  let trigger = null;
  let orderOrigin = "video";

  function resetVideo() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    fallback.hidden = true;
    error.hidden = true;
  }

  function updateText(completed = false) {
    discovery.textContent = completed
      ? "Vídeo concluído! Que tal conhecer o próximo ou encomendar?"
      : copy[current];
    next.textContent = current === "adicionais"
      ? "Voltar ao 1º vídeo →"
      : "Próximo vídeo →";
  }

  function startVideo(id) {
    if (!ids.includes(id)) return;
    current = id;
    orderArea.hidden = true;
    priceArea.hidden = true;
    videoArea.hidden = false;
    pricesButton.hidden = id !== "modelos";
    fallback.hidden = true;
    error.hidden = true;
    selector.value = "";
    submit.disabled = true;
    updateText(false);
    video.pause();
    video.src = cfg.media[id];
    video.muted = false;
    video.load();

    // Autoplay iniciado pelo toque que abre ou troca o vídeo.
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        if (dlg.open && !videoArea.hidden && error.hidden) {
          fallback.hidden = false;
        }
      });
    }
  }

  document.querySelectorAll("[data-video]").forEach(button => {
    button.addEventListener("click", () => {
      trigger = button;
      if (!dlg.open) dlg.showModal();
      startVideo(button.dataset.video);
    });
  });

  q("close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", event => {
    if (event.target === dlg) dlg.close();
  });
  dlg.addEventListener("close", () => {
    resetVideo();
    trigger?.focus({ preventScroll: true });
  });

  video.addEventListener("ended", () => updateText(true));
  video.addEventListener("playing", () => {
    fallback.hidden = true;
    error.hidden = true;
  });
  video.addEventListener("error", () => {
    if (!video.getAttribute("src") || !dlg.open) return;
    error.hidden = false;
    fallback.hidden = true;
  });

  fallback.addEventListener("click", () => {
    const attempt = video.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => { fallback.hidden = true; })
        .catch(() => { fallback.hidden = false; });
    }
  });

  next.addEventListener("click", () => {
    const nextIndex = (ids.indexOf(current) + 1) % ids.length;
    startVideo(ids[nextIndex]);
  });

  function openOrder(slug = "", from = "video") {
    orderOrigin = from;
    video.pause();
    videoArea.hidden = true;
    priceArea.hidden = true;
    orderArea.hidden = false;
    q("extras").hidden = current !== "adicionais";
    selector.value = slugs.has(slug) ? slug : "";
    submit.disabled = !slugs.has(selector.value);
    selector.focus({preventScroll: true});
  }

  function updateScrollCue() {
    if (priceArea.hidden) return;
    const remaining = priceScroll.scrollHeight - priceScroll.clientHeight - priceScroll.scrollTop;
    const otherVisible = otherFormats.getBoundingClientRect().top < priceScroll.getBoundingClientRect().bottom - 44;
    scrollCue.hidden = remaining < 24;
    scrollCueText.textContent = (priceScroll.scrollTop > 30 && otherVisible) ? "Deslize para ver as explicações" : "Deslize para ver os outros formatos";
  }

  priceScroll.addEventListener("scroll", updateScrollCue, { passive: true });
  scrollCue.addEventListener("click", () => {
    if (priceArea.hidden) return;
    const target = otherFormats.getBoundingClientRect().top - priceScroll.getBoundingClientRect().top + priceScroll.scrollTop - 10;
    const nextTop = priceScroll.scrollTop < target - 28 ? target : priceScroll.scrollTop + priceScroll.clientHeight * .75;
    priceScroll.scrollTo({ top: nextTop, behavior: "smooth" });
  });

  pricesButton.addEventListener("click", () => {
    if (current !== "modelos") return;
    video.pause();
    videoArea.hidden = true;
    orderArea.hidden = true;
    priceArea.hidden = false;
    priceScroll.scrollTop = 0;
    updateScrollCue();
  });

  q("priceBack").addEventListener("click", () => {
    priceArea.hidden = true;
    videoArea.hidden = false;
    updateText(video.ended);
  });

  q("priceOrder").addEventListener("click", () => openOrder("", "prices"));
  priceArea.querySelectorAll("[data-price-product]").forEach(button => {
    button.addEventListener("click", () => openOrder(button.dataset.priceProduct, "prices"));
  });

  q("order").addEventListener("click", () => openOrder("", "video"));

  q("back").addEventListener("click", () => {
    orderArea.hidden = true;
    if (orderOrigin === "prices") {
      priceArea.hidden = false;
      updateScrollCue();
    } else {
      videoArea.hidden = false;
      updateText(video.ended);
    }
  });

  selector.addEventListener("change", () => {
    submit.disabled = !slugs.has(selector.value);
  });
  submit.addEventListener("click", () => {
    if (!slugs.has(selector.value)) return;
    window.location.assign(cfg.pedidosBase + "/pedido/" + selector.value);
  });
})();
