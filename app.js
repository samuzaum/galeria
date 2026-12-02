(function () {
  "use strict";

  const app = document.getElementById("app");
  const status = document.getElementById("status");
  const pageTitle = document.getElementById("page-title");
  const pageWatermark = document.getElementById("page-watermark");
  const pageSubtitle = document.getElementById("page-subtitle");

  function setTitle(text) {
    pageTitle.textContent = text;
    pageWatermark.textContent = text;
  }

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbVideo = document.getElementById("lb-video");
  const lbCaption = document.getElementById("lb-caption");
  const lbClose = document.getElementById("lb-close");
  const lbPrev = document.getElementById("lb-prev");
  const lbNext = document.getElementById("lb-next");

  let currentImages = [];
  let currentIndex = 0;

  function fmtCount(n) {
    return n + (n === 1 ? " print" : " prints");
  }

  function openLightbox(images, index) {
    currentImages = images;
    currentIndex = index;
    showCurrent();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function stopVideo() {
    lbVideo.pause();
    lbVideo.removeAttribute("src");
    lbVideo.load();
  }

  function closeLightbox() {
    stopVideo();
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  function showCurrent() {
    const item = currentImages[currentIndex];
    stopVideo();
    if (item.type === "video") {
      lbImg.hidden = true;
      lbImg.removeAttribute("src");
      lbVideo.hidden = false;
      lbVideo.poster = item.thumb;
      lbVideo.src = item.file;
    } else {
      lbVideo.hidden = true;
      lbImg.hidden = false;
      lbImg.src = item.file;
      lbImg.alt = "";
    }
    lbCaption.textContent = `${currentIndex + 1} / ${currentImages.length}`;
  }

  function step(delta) {
    currentIndex = (currentIndex + delta + currentImages.length) % currentImages.length;
    showCurrent();
  }

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => step(-1));
  lbNext.addEventListener("click", () => step(1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  function renderPhotoGrid(album) {
    setTitle(album.title);
    pageSubtitle.textContent = "";
    // const bits = [fmtCount(album.images.length)];
    // if (album.date) bits.push(album.date);
    // pageSubtitle.textContent = bits.join(" · ");

    app.innerHTML = "";

    const back = document.createElement("a");
    back.href = "#";
    back.className = "back-link";
    back.textContent = "← Voltar";
    app.appendChild(back);

    // if (album.description) {
    //   const p = document.createElement("p");
    //   p.className = "muted";
    //   p.textContent = album.description;
    //   app.appendChild(p);
    // }

    const videos = album.images.filter((m) => m.type === "video");
    const photos = album.images.filter((m) => m.type !== "video");

    function buildGrid(items, extraClass) {
      const grid = document.createElement("div");
      grid.className = "photo-grid" + (extraClass ? " " + extraClass : "");
      items.forEach((item, i) => {
        const isVideo = item.type === "video";
        const btn = document.createElement("button");
        btn.type = "button";
        if (isVideo) btn.classList.add("is-video");
        btn.setAttribute("aria-label", `${isVideo ? "Abrir video" : "Abrir imagem"} ${i + 1}`);
        const im = document.createElement("img");
        im.src = item.thumb;
        im.loading = "lazy";
        im.decoding = "async";
        im.alt = "";
        im.addEventListener("load", () => im.classList.add("loaded"));
        btn.appendChild(im);
        btn.addEventListener("click", () => openLightbox(items, i));
        grid.appendChild(btn);
      });
      return grid;
    }

    function addSection(label, grid) {
      if (label) {
        const h = document.createElement("h2");
        h.className = "section-label";
        h.textContent = label;
        app.appendChild(h);
      }
      app.appendChild(grid);
    }

    const hasBoth = videos.length > 0 && photos.length > 0;
    if (videos.length) addSection(hasBoth ? "Vídeos" : "", buildGrid(videos, "video-grid"));
    if (photos.length) addSection(hasBoth ? "Prints" : "", buildGrid(photos));
  }

  function fmtGames(n) {
    return n + (n === 1 ? " jogo" : " jogos");
  }

  function renderAlbumPicker(albums) {
    setTitle("Prints");
    pageSubtitle.textContent = "";
    // const total = albums.reduce((n, a) => n + a.images.length, 0);
    // pageSubtitle.textContent = fmtCount(total) + " · " + fmtGames(albums.length);

    app.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "albums-grid";

    albums.forEach((album) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "album-card";
      const cover = album.images[0];
      card.innerHTML = `
        <img src="${cover.thumb}" loading="lazy" alt="" />
        <div class="album-meta">
          <h2>${album.title}</h2>
          <div class="muted">${fmtCount(album.images.length)}${album.date ? " · " + album.date : ""}</div>
        </div>
      `;
      card.addEventListener("click", () => {
        location.hash = "#" + encodeURIComponent(album.slug);
      });
      grid.appendChild(card);
    });

    app.appendChild(grid);
  }

  function route() {
    const albums = window.__ALBUMS__;
    const slug = decodeURIComponent(location.hash.replace(/^#/, ""));
    const album = albums.find((a) => a.slug === slug);

    if (album) {
      renderPhotoGrid(album);
    } else {
      renderAlbumPicker(albums);
    }
  }

  window.addEventListener("hashchange", route);

  fetch("data/albums.json")
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((data) => {
      const albums = data.albums || [];
      if (albums.length === 0) {
        status.textContent = "Nenhum album encontrado ainda.";
        return;
      }
      window.__ALBUMS__ = albums;
      status.remove();
      route();
    })
    .catch((err) => {
      status.textContent = "Erro ao carregar a galeria: " + err.message;
    });
})();
