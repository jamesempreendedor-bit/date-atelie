(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Rolagem que toca o filme ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carrega em passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
    carregar(0);
    if (!reduzir) {
      const fila = [], vistos = new Set([0]);
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!vistos.has(i)) { vistos.add(i); fila.push(i); }
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
      canvas.classList.add("pronto");
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    let ladoAtual = "";
    const atualizarMomentos = (p) => {
      let lado = "esquerda";
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        const ativo = p >= de && (p < ate || (ate >= 1 && p >= 1));
        m.classList.toggle("ativo", ativo);
        if (ativo) lado = m.dataset.lado || lado;
      }
      if (lado !== ladoAtual) { cine.dataset.lado = lado; ladoAtual = lado; }
    };

    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    ajustar();
    if (reduzir) atualizarMomentos(0);
    else requestAnimationFrame(quadro);
  }

  /* ── Topo, menu do celular, WhatsApp flutuante ────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    // Sobre o filme o menu fica transparente; com o menu do celular aberto, volta ao fundo sólido
    const menuAberto = document.querySelector(".menu.aberto");
    topo && topo.classList.toggle("topo--filme", !!cine && !menuAberto && cine.getBoundingClientRect().bottom > topo.offsetHeight);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const menu = document.querySelector(".menu");
  const menuBotao = document.querySelector(".menu-botao");
  if (menu && menuBotao) {
    const fechar = () => { menu.classList.remove("aberto"); menuBotao.setAttribute("aria-expanded", "false"); menuBotao.textContent = "Menu"; aoRolar(); };
    menuBotao.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      menuBotao.setAttribute("aria-expanded", String(abrir));
      menuBotao.textContent = abrir ? "Fechar" : "Menu";
      aoRolar();
      if (abrir) topo.classList.add("rolou");
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  }

  /* ── Entrada discreta das seções (uma vez) ────────────────────────────── */
  const alvos = document.querySelectorAll("[data-revelar]");
  if (reduzir || !("IntersectionObserver" in window)) alvos.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((el) => io.observe(el));
  }
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Links de WhatsApp (botão flutuante e qualquer [data-whats]) ──────── */
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = url; a.target = "_blank"; a.rel = "noopener"; });
  }

  /* ── Galeria: filtro por ocasião e pedido a partir de um projeto ─────── */
  const projetos = [...document.querySelectorAll(".projeto")];
  const caixaFiltros = document.querySelector(".filtros");
  const NOMES = { infantil: "Festas infantis", casamento: "Casamentos", corporativo: "Corporativos", celebracao: "Celebrações" };
  const cats = [...new Set(projetos.map((p) => p.dataset.categoria).filter(Boolean))];
  if (caixaFiltros && cats.length > 1) {
    for (const f of ["todas", ...cats]) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "filtro"; b.dataset.filtro = f;
      b.textContent = f === "todas" ? "Todas" : NOMES[f] || f;
      b.setAttribute("aria-pressed", String(f === "todas"));
      b.addEventListener("click", () => {
        caixaFiltros.querySelectorAll(".filtro").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        projetos.forEach((p) => { p.hidden = f !== "todas" && p.dataset.categoria !== f; });
      });
      caixaFiltros.append(b);
    }
    caixaFiltros.hidden = false;
  }

  /* ── Produtos: a bolsa fica fixa e as partes se juntam com a rolagem ──── */
  if (!reduzir && "IntersectionObserver" in window) document.querySelectorAll(".projeto").forEach((proj) => {
    const fig = proj.querySelector(".montagem");
    if (!fig) return;
    const TOTAL = 96, INICIO = 0.06, FIM = 0.8; // antes: peças paradas; depois: bolsa pronta para ver com calma
    const cv = fig.querySelector(".montagem-canvas"), g = cv.getContext("2d");
    const pasta = `${fig.dataset.quadros}/${matchMedia("(max-width: 900px)").matches ? "mobile" : "desktop"}`;
    fig.querySelector(".montagem-poster").src = `${pasta}/f_0001.webp`; // enquanto carrega, mostra as peças soltas
    const quadros = new Array(TOTAL);
    let iniciado = false, visivel = false, atual = 0, desenhado = -1;
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const carregar = () => {
      if (iniciado) return; iniciado = true;
      const ordem = [...new Set([12, 6, 3, 1].flatMap((passo) => Array.from({ length: Math.ceil(TOTAL / passo) }, (_, k) => k * passo)))];
      let k = 0;
      const proximo = () => {
        if (k >= ordem.length) return;
        const i = ordem[k++], im = new Image();
        im.decoding = "async"; quadros[i] = im;
        im.onload = () => { desenhar(true); proximo(); };
        im.onerror = proximo;
        im.src = `${pasta}/f_${String(i + 1).padStart(4, "0")}.webp`;
      };
      for (let n = 0; n < 6; n++) proximo();
    };
    function desenhar(forcar) {
      const i = Math.round(atual);
      let q = -1;
      for (let d = 0; d < TOTAL && q < 0; d++) q = pronto(i - d) ? i - d : pronto(i + d) ? i + d : -1;
      if (q < 0 || (q === desenhado && !forcar)) return;
      const im = quadros[q], e = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
      const w = im.naturalWidth * e, h = im.naturalHeight * e;
      g.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      desenhado = q; cv.classList.add("pronto");
    }
    const ajustar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      desenhar(true);
    };
    const alvo = () => {
      const p = -proj.getBoundingClientRect().top / (proj.offsetHeight - innerHeight || 1);
      return Math.min(1, Math.max(0, (p - INICIO) / (FIM - INICIO))) * (TOTAL - 1);
    };
    const laco = () => {
      if (!visivel) return;
      const a = alvo();
      atual += (a - atual) * 0.18; if (Math.abs(a - atual) < 0.05) atual = a;
      desenhar();
      requestAnimationFrame(laco);
    };
    addEventListener("resize", ajustar);
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); atual = alvo(); ajustar(); carregar(); } }, { rootMargin: "150% 0px" }).observe(proj);
    new IntersectionObserver(([e]) => {
      const antes = visivel; visivel = e.isIntersecting;
      if (visivel && !antes) requestAnimationFrame(laco);
    }).observe(proj);
  });

  /* Estrelas dos depoimentos: só quando a nota real estiver em data-nota */
  const ESTRELA = (fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="m${fill}"><stop offset="${fill}%" stop-color="currentColor"/><stop offset="${fill}%" stop-color="currentColor" stop-opacity="0.2"/></linearGradient></defs><path fill="url(#m${fill})" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>`;
  document.querySelectorAll(".estrelas[data-nota]").forEach((el) => {
    const n = parseFloat(String(el.dataset.nota).replace(",", "."));
    if (!(n > 0)) return;
    el.innerHTML = [0, 1, 2, 3, 4].map((i) => ESTRELA(Math.round(Math.max(0, Math.min(1, n - i)) * 100))).join("");
    el.setAttribute("role", "img"); el.setAttribute("aria-label", `Nota ${String(n).replace(".", ",")} de 5`);
  });
  document.querySelectorAll("[data-projeto]").forEach((a) => a.addEventListener("click", () => {
    const sel = document.getElementById("f-evento"), msg = document.getElementById("f-msg");
    if (sel && a.dataset.evento) sel.value = a.dataset.evento;
    if (msg && !msg.value.trim()) msg.value = `Quero um projeto parecido com: ${a.dataset.projeto}. `;
  }));

  /* ── Formulário → e-mail ──────────────────────────────────────────────── */
  if (formEl && S.contato) {
    const status = formEl.querySelector(".form-status");
    const botao = formEl.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (formEl.elements._honey.value) return; // robô
      let valido = true;
      formEl.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value)
          : c.tagName === "SELECT" ? c.value !== ""
          : c.name === "quantidade" ? Number.isInteger(Number(c.value)) && Number(c.value) >= 10
          : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        c.setAttribute("aria-invalid", String(!ok));
        if (!ok) valido = false;
      });
      const qtd = formEl.elements.quantidade;
      if (qtd && !(Number(qtd.value) >= 10)) { qtd.focus(); return avisar("O pedido mínimo é de 10 bolsas", "falha"); }
      if (!valido) return avisar("Confira os campos destacados", "falha");

      const fd = new FormData(formEl);
      fd.delete("_honey");
      const arquivo = formEl.elements.attachment && formEl.elements.attachment.files[0];
      if (arquivo && arquivo.size > 5 * 1024 * 1024) {
        formEl.elements.attachment.closest(".campo").classList.add("erro");
        return avisar("A imagem precisa ter até 5 MB", "falha");
      }
      if (!arquivo) fd.delete("attachment");
      ["com_nomes", "com_logomarca"].forEach((n) => { if (!fd.has(n)) fd.set(n, "Não"); });
      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      let url, opcoes;
      if (S.contato.web3formsChave && !arquivo) {
        url = "https://api.web3forms.com/submit";
        opcoes = { headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...Object.fromEntries(fd) }) };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        fd.set("_subject", assunto); fd.set("_template", "table"); fd.set("_captcha", "false");
        opcoes = { headers: { Accept: "application/json" }, body: fd };
      }

      botao.disabled = true;
      avisar("Enviando");
      try {
        const r = await fetch(url, { method: "POST", ...opcoes });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        formEl.reset();
        avisar(S.contato.sucesso || "Recebemos seu contato", "ok");
      } catch (e) {
        console.warn("Falha no envio do formulário:", e);
        avisar(S.contato.falha || "Não foi possível enviar agora", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
  /* ── Zíper real: o vídeo do zíper abre e fecha com a rolagem ─────────── */
  const zip = document.querySelector(".ziper");
  if (zip) {
    const cv = zip.querySelector(".ziper-canvas"), g = cv.getContext("2d");
    // logo impresso no forro: posição em fração do quadro (centro x, centro y, altura)
    const LOGO = celular ? { x: 0.5, y: 0.503, h: 0.18 } : { x: 0.3, y: 0.503, h: 0.21 };
    const marca = new Image(); marca.src = "assets/logo.png";
    marca.onload = () => { desenhado = -1; desenhar(Math.round(pAtual * (TOTAL - 1)), true); };
    const TOTAL = 96, pasta = celular ? "mobile" : "desktop";
    const quadros = new Array(TOTAL);
    let iniciado = false, pAtual = 0, desenhado = -1, visivel = false;
    const src = (i) => `assets/ziper/${pasta}/f_${String(i + 1).padStart(4, "0")}.webp`;
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const carregarTudo = () => {
      if (iniciado) return; iniciado = true;
      const ordem = []; const vistos = new Set();
      for (const passo of [12, 6, 3, 1]) for (let i = 0; i < TOTAL; i += passo) if (!vistos.has(i)) { vistos.add(i); ordem.push(i); }
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < ordem.length; n++) { const i = ordem[k++]; const im = new Image(); im.decoding = "async"; im.src = src(i); im.onload = () => { if (desenhado === -1) desenhar(Math.round(pAtual * (TOTAL - 1)), true); }; quadros[i] = im; } if (k < ordem.length) setTimeout(lote, 30); };
      lote();
    };
    const ajustar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      desenhado = -1; desenhar(Math.round(pAtual * (TOTAL - 1)), true);
    };
    function desenhar(i, forcar) {
      let j = -1;
      for (let d = 0; d < TOTAL; d++) { if (pronto(i - d)) { j = i - d; break; } if (pronto(i + d)) { j = i + d; break; } }
      if (j < 0 || (j === desenhado && !forcar)) return;
      const im = quadros[j], cw = cv.width, ch = cv.height;
      const e = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * e, h = im.naturalHeight * e;
      const ox = (cw - w) / 2, oy = (ch - h) / 2;
      g.drawImage(im, ox, oy, w, h);
      const v = Math.min(1, Math.max(0, (j / (TOTAL - 1) - 0.6) / 0.35));
      if (v > 0 && marca.naturalWidth) {
        const lh = LOGO.h * h * (0.9 + 0.1 * v), lw = lh * marca.naturalWidth / marca.naturalHeight;
        g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = v;
        g.drawImage(marca, ox + LOGO.x * w - lw / 2, oy + LOGO.y * h - lh / 2, lw, lh);
        g.restore();
      }
      desenhado = j; cv.classList.add("pronto");
    }
    const progresso = () => { const r = zip.getBoundingClientRect(), c = zip.offsetHeight - innerHeight; return Math.min(1, Math.max(0, -r.top / (c || 1))); };
    const laco = () => {
      if (!visivel) return;
      const alvo = progresso();
      pAtual += (alvo - pAtual) * 0.18; if (Math.abs(alvo - pAtual) < 0.0005) pAtual = alvo;
      desenhar(Math.round(pAtual * (TOTAL - 1)));
      requestAnimationFrame(laco);
    };
    addEventListener("resize", ajustar);
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { carregarTudo(); ajustar(); }
      const v = e.isIntersecting && !reduzir;
      if (v && !visivel) { visivel = true; requestAnimationFrame(laco); }
      visivel = v;
      if (reduzir) { pAtual = 1; desenhar(TOTAL - 1, true); }
    }, { rootMargin: "60% 0px" }).observe(zip);
  }
})();
