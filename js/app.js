(function () {
  const config = window.PORTAFOLIO_CONFIG;
  const data = window.PORTAFOLIO_EVIDENCIAS;

  let activeUnit = "todas";
  let searchQuery = "";

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Solo devuelve actividades que ya tienen archivo real
  function getVisibleActivities(unidad) {
    return unidad.actividades.filter((a) => Boolean(a.archivo));
  }

  function getAllVisibleU1U4() {
    return data.unidades.flatMap(getVisibleActivities);
  }

  async function detectNewFilesOnServer() {
    if (!window.location.protocol.startsWith("http")) return;

    const checks = [];
    data.unidades.forEach((unidad) => {
      unidad.actividades.forEach((act) => {
        if (act.archivo) return;
        const candidates = [
          `${unidad.carpeta}/A${act.codigo}-LASS.pdf`,
          `${unidad.carpeta}/${act.codigo}.pdf`
        ];

        checks.push(
          (async () => {
            for (const url of candidates) {
              try {
                const res = await fetch(encodeURI(url), { method: "HEAD" });
                if (res.ok) {
                  act.archivo = url;
                  act.tipo = "pdf";
                  break;
                }
              } catch (_) {
                // Ignorar si no existe
              }
            }
          })()
        );
      });
    });

    if (checks.length > 0) {
      await Promise.all(checks);
      renderIndice();
      renderUnitPills();
      renderEvidencias();
    }
  }

  function renderPortada() {
    document.title = `${config.titulo} — ${config.materia}`;
    document.getElementById("heroMateria").textContent = config.materia;
    document.getElementById("heroTitle").textContent = config.titulo;

    document.getElementById("heroLogos").innerHTML = config.logos
      .map((logo) =>
        logo.usarImagen && logo.ruta
          ? `<span class="logo-chip"><img src="${escapeHtml(logo.ruta)}" alt="${escapeHtml(logo.etiqueta)}" /><span>${escapeHtml(logo.etiqueta)}</span></span>`
          : `<span class="logo-chip"><span>🏛</span><span>${escapeHtml(logo.etiqueta)}</span></span>`
      )
      .join("");

    const meta = [
      ["Estudiante", config.estudiante],
      ["No. Control", config.numeroControl],
      ["Institución", config.institucion],
      ["Carrera", config.carrera],
      ["Docente", config.docente],
      ["Fecha", config.fechaPortada]
    ];

    document.getElementById("portadaMeta").innerHTML = meta
      .map(
        ([k, v]) => `
        <div class="meta-item">
          <dt>${escapeHtml(k)}</dt>
          <dd>${escapeHtml(v)}</dd>
        </div>`
      )
      .join("");

    document.getElementById("sidebarFooter").innerHTML = `
      <strong>${escapeHtml(config.estudiante)}</strong><br />
      <span>${escapeHtml(config.carrera)}</span>
    `;
  }

  function renderIndice() {
    const cards = [
      {
        tag: "Inicio",
        titulo: "Introducción y Objetivos",
        desc: "Propósito del portafolio y competencias desarrolladas en el curso.",
        href: "#introduccion"
      },
      ...data.unidades.map((u) => {
        const count = getVisibleActivities(u).length;
        return {
          tag: `Unidad 0${u.numero} · ${count} evidencias`,
          titulo: u.titulo.replace(/^Unidad \d+\s—\s/, ""),
          desc: u.descripcion,
          href: `#${u.id}`
        };
      }),
      {
        tag: "Unidad 05 · Integración",
        titulo: "Diseño y desarrollo",
        desc: "Despliegue de aplicación CRUD en la nube",
        href: "#unidad-5"
      },
      {
        tag: "Cierre",
        titulo: "Reflexión Final y Conclusión",
        desc: "Aprendizajes clave, aplicación futura y anexos del curso.",
        href: "#reflexion-final"
      }
    ];

    document.getElementById("indiceGrid").innerHTML = cards
      .map(
        (c) => `
        <a class="index-card" href="${c.href}">
          <div>
            <span class="tag">${escapeHtml(c.tag)}</span>
            <h3>${escapeHtml(c.titulo)}</h3>
            <p>${escapeHtml(c.desc)}</p>
          </div>
        </a>`
      )
      .join("");
  }

  function renderIntroduccion() {
    document.getElementById("introduccionContent").innerHTML = config.introduccion
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");
  }

  function renderObjetivos() {
    document.getElementById("objetivosContent").innerHTML = `
      <article class="obj-card general">
        <h3>Objetivo General</h3>
        <p>${escapeHtml(config.objetivos.general)}</p>
      </article>
      <article class="obj-card">
        <h3>Objetivos Específicos</h3>
        <ul>
          ${config.objetivos.especificos.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
        </ul>
      </article>
    `;
  }

  function renderUnitPills() {
    const pills = [
      { id: "todas", label: `Todas (${getAllVisibleU1U4().length})` },
      ...data.unidades.map((u) => ({
        id: u.id,
        label: `U${u.numero} (${getVisibleActivities(u).length})`
      }))
    ];

    const container = document.getElementById("unitPills");
    container.innerHTML = pills
      .map(
        (p) => `
        <button type="button" class="pill-btn ${activeUnit === p.id ? "active" : ""}" data-unit="${p.id}">
          ${escapeHtml(p.label)}
        </button>`
      )
      .join("");

    container.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeUnit = btn.dataset.unit;
        renderUnitPills();
        renderEvidencias();
      });
    });
  }

  function buildCard(act) {
    const isVideo = act.tipo === "video" || act.archivo.toLowerCase().endsWith(".mp4");
    const typeLabel = isVideo ? "Video MP4" : "Documento PDF";
    const btnLabel = isVideo ? "Reproducir video" : "Ver documento";

    return `
      <article class="ev-card" id="${escapeHtml(act.id)}">
        <div class="ev-top">
          <span class="ev-code">${escapeHtml(act.codigo)}</span>
          <span class="ev-type">${typeLabel}</span>
        </div>
        <h4>${escapeHtml(act.titulo)}</h4>
        <p class="ev-desc">${escapeHtml(act.descripcion)}</p>
        <div class="ev-actions">
          <button
            type="button"
            class="btn btn-card"
            data-open-viewer="true"
            data-file="${escapeHtml(act.archivo)}"
            data-type="${isVideo ? "video" : "pdf"}"
            data-code="Actividad ${escapeHtml(act.codigo)}"
            data-title="${escapeHtml(act.titulo)}"
          >
            ${btnLabel}
          </button>
          <a class="btn btn-ghost" href="${encodeURI(act.archivo)}" target="_blank" rel="noopener noreferrer">
            Abrir aparte ↗
          </a>
        </div>
      </article>
    `;
  }

  function renderEvidencias() {
    const q = searchQuery.trim().toLowerCase();
    const container = document.getElementById("evidenciasContainer");

    const html = data.unidades
      .filter((u) => activeUnit === "todas" || u.id === activeUnit)
      .map((u) => {
        const list = getVisibleActivities(u).filter(
          (a) =>
            !q ||
            a.codigo.toLowerCase().includes(q) ||
            a.titulo.toLowerCase().includes(q) ||
            a.descripcion.toLowerCase().includes(q)
        );
        if (list.length === 0) return "";

        return `
          <div class="unit-block" id="${escapeHtml(u.id)}">
            <div class="unit-head">
              <h3>${escapeHtml(u.titulo)}</h3>
              <span class="unit-badge">${list.length} ${list.length === 1 ? "evidencia" : "evidencias"}</span>
            </div>
            <div class="cards-grid">
              ${list.map(buildCard).join("")}
            </div>
          </div>
        `;
      })
      .filter(Boolean)
      .join("");

    container.innerHTML =
      html || `<div class="panel"><p>No se encontraron evidencias para tu búsqueda.</p></div>`;

    bindViewerButtons(container);
  }

  function renderUnidad5() {
    const container = document.getElementById("unidad5Container");
    container.innerHTML = data.unidad5.elementos
      .map((item) => {
        const actions = item.archivo
          ? `
            <button
              type="button"
              class="btn btn-card"
              data-open-viewer="true"
              data-file="${escapeHtml(item.archivo)}"
              data-type="pdf"
              data-code="Unidad 5 · ${escapeHtml(item.codigo)}"
              data-title="${escapeHtml(item.titulo)}"
            >
              Ver documento
            </button>
            <a class="btn btn-ghost" href="${encodeURI(item.archivo)}" target="_blank" rel="noopener noreferrer">
              Abrir aparte ↗
            </a>`
          : `<span class="ev-type">Sitio web publicado en GitHub Pages</span>`;

        return `
          <article class="u5-card" id="${escapeHtml(item.id)}">
            <div class="ev-top">
              <span class="ev-code">${escapeHtml(item.codigo)}</span>
              <span class="ev-type">${item.archivo ? "Documento PDF" : "Proyecto Web"}</span>
            </div>
            <h3>${escapeHtml(item.titulo)}</h3>
            <p class="ev-desc">${escapeHtml(item.descripcion)}</p>
            <div class="ev-actions">${actions}</div>
          </article>
        `;
      })
      .join("");

    bindViewerButtons(container);
  }

  function renderCierre() {
    const rf = config.reflexionFinal;
    document.getElementById("closingContent").innerHTML = `
      <article class="closing-card">
        <h3>Reflexión Final</h3>
        <p><strong>Resumen de lo aprendido:</strong> ${escapeHtml(rf.resumen)}</p>
        <p><strong>Fortalezas y áreas de oportunidad:</strong> ${escapeHtml(rf.fortalezasYOportunidades)}</p>
        <p><strong>Aplicación futura:</strong> ${escapeHtml(rf.aplicacionFutura)}</p>
      </article>
      <article class="closing-card">
        <h3>Conclusión</h3>
        <p>${escapeHtml(config.conclusion)}</p>
      </article>
    `;
  }

  function renderAnexos() {
    document.getElementById("anexosContainer").innerHTML = config.anexos
      .map((a) => {
        const link = a.url
          ? `<a class="btn btn-card" href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.enlaceTexto || "Abrir")} ↗</a>`
          : "";
        return `
          <article class="anexo-card">
            <h3>${escapeHtml(a.titulo)}</h3>
            <p>${escapeHtml(a.descripcion)}</p>
            ${link}
          </article>
        `;
      })
      .join("");
  }

  function renderFooter() {
    document.getElementById("mainFooter").innerHTML = `
      <span>${escapeHtml(config.titulo)} · ${escapeHtml(config.materia)} · ${escapeHtml(config.estudiante)}</span>
      <span>${escapeHtml(config.institucion)}</span>
    `;
  }

  // Visor Modal (PDF y MP4)
  const modal = document.getElementById("viewerModal");
  const modalBody = document.getElementById("modalBody");
  const modalCode = document.getElementById("modalCode");
  const modalTitle = document.getElementById("modalTitle");
  const modalExternal = document.getElementById("modalExternal");

  function openViewer({ file, type, code, title }) {
    modalCode.textContent = code;
    modalTitle.textContent = title;
    modalExternal.href = encodeURI(file);

    if (type === "video") {
      modalBody.innerHTML = `<video controls autoplay playsinline src="${encodeURI(file)}">Tu navegador no soporta video HTML5.</video>`;
    } else {
      modalBody.innerHTML = `<iframe src="${encodeURI(file)}" title="${escapeHtml(title)}"></iframe>`;
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    modalBody.innerHTML = "";
    document.body.style.overflow = "";
  }

  function bindViewerButtons(scope) {
    scope.querySelectorAll('[data-open-viewer="true"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        openViewer({
          file: btn.dataset.file,
          type: btn.dataset.type,
          code: btn.dataset.code,
          title: btn.dataset.title
        });
      });
    });
  }

  function setupInteractions() {
    document.getElementById("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderEvidencias();
    });

    document.getElementById("modalClose").addEventListener("click", closeViewer);
    document.getElementById("modalBackdrop").addEventListener("click", closeViewer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) closeViewer();
    });

    // Tema claro / oscuro
    const savedTheme = localStorage.getItem("portafolio-theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);

    function toggleTheme() {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("portafolio-theme", next);
    }

    document.getElementById("themeToggle").addEventListener("click", toggleTheme);
    document.getElementById("themeToggleMobile").addEventListener("click", toggleTheme);

    // Menú lateral móvil
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    const menuBtn = document.getElementById("menuToggle");

    function closeMenu() {
      sidebar.classList.remove("open");
      overlay.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      overlay.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    overlay.addEventListener("click", closeMenu);
    sidebar.querySelectorAll(".nav-item").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
  }

  // Inicialización
  renderPortada();
  renderIndice();
  renderIntroduccion();
  renderObjetivos();
  renderUnitPills();
  renderEvidencias();
  renderUnidad5();
  renderCierre();
  renderAnexos();
  renderFooter();
  setupInteractions();
  detectNewFilesOnServer();
})();