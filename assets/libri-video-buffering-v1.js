/* LIBRI WEB | BUFFER INDICATOR V1.0 | event-driven, no libraries */
(() => {
  const video = document.getElementById("video");
  const tela = document.getElementById("videoTela");
  const quadro = tela && tela.querySelector(".quadro");
  if (!video || !quadro) return;

  const css = document.createElement("style");
  css.textContent =
    "#videoTela .libri-buffer-spinner{position:absolute;left:50%;top:50%;width:42px;height:42px;margin:-21px 0 0 -21px;box-sizing:border-box;border:3px solid rgba(255,255,255,.28);border-top-color:#fff;border-radius:50%;filter:drop-shadow(0 2px 6px rgba(0,0,0,.4));pointer-events:none;z-index:14;display:none;animation:libri-buffer-rodar .8s linear infinite}" +
    "#videoTela .libri-buffer-spinner.visivel{display:block}" +
    "@keyframes libri-buffer-rodar{to{transform:rotate(360deg)}}" +
    "@media(prefers-reduced-motion:reduce){#videoTela .libri-buffer-spinner{animation:none}}";
  document.head.appendChild(css);

  const spinner = document.createElement("div");
  spinner.className = "libri-buffer-spinner";
  spinner.setAttribute("role", "status");
  spinner.setAttribute("aria-label", "Carregando vídeo");
  spinner.setAttribute("aria-live", "polite");
  quadro.appendChild(spinner);

  let timer = null;
  let pulou = false;
  const ocultar = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    spinner.classList.remove("visivel");
  };
  const videoAtivo = () => !pulou && !document.hidden &&
    tela.classList.contains("ativo") && !tela.classList.contains("saindo") &&
    !video.paused && !video.ended && !video.error;
  const aguardar = () => {
    ocultar();
    timer = setTimeout(() => {
      timer = null;
      if (videoAtivo() && (video.readyState < 3 || video.seeking)) {
        spinner.classList.add("visivel");
      }
    }, 280);
  };

  for (const evento of ["waiting", "stalled"]) video.addEventListener(evento, aguardar);
  for (const evento of ["playing", "canplay", "seeked", "pause", "ended", "error", "emptied"])
    video.addEventListener(evento, ocultar);
  video.addEventListener("timeupdate", () => {
    if (video.readyState >= 3) ocultar();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) ocultar(); });
  const pular = document.getElementById("pular");
  if (pular) pular.addEventListener("click", () => { pulou = true; ocultar(); }, { capture: true });
  new MutationObserver(() => {
    if (!tela.classList.contains("ativo") || tela.classList.contains("saindo")) ocultar();
  }).observe(tela, { attributes: true, attributeFilter: ["class"] });
})();
