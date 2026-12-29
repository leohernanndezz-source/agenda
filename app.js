// Pinta las pantallas y atiende cada botón. Los datos salen de Hoja y las cuentas de Calc.
globalThis.App = (() => {
  const C = Calc, V = Vistas, H = Hoja, e = V.e, $ = s => document.querySelector(s);
  const st = { v: "hoy", dia: C.hoy(), hoy: C.hoy(), abierto: new Set(), ficha: null, instalar: null, motivo: "", paso: null };
  const caja = $("#hoja"), num = C.num, fila = f => H.fila(/^\d+$/.test(f) ? +f : f);
  let S = C.leer(H.filas()), espera = 0;
  const lee = () => S = C.leer(H.filas());
  const busca = (lista, f) => S[lista].find(x => x.f === fila(f));

  // ---------- pintar ----------
  const pedir = () => { clearTimeout(espera); espera = setTimeout(pintar, 0); };
  const clave = n => n?.dataset?.a ? `[data-a="${n.dataset.a}"]` + ["f", "i", "dia", "v", "meta"].map(k => n.dataset[k] ? `[data-${k}="${CSS.escape(n.dataset[k])}"]` : "").join("") : "";
  const pintar = () => {
    lee();
    const h = C.hoy();
    if (h !== st.hoy) { if (st.dia === st.hoy) st.dia = h; st.hoy = h; }
    const foco = clave(document.activeElement), dentro = caja.contains(document.activeElement);
    if (H.hayDatos()) {
      $("#cab").innerHTML = V.cabecera(S, st.v, st.dia, h);
        const v = $("#vista"); v.className = st.v;
        v.innerHTML = st.v === "hoy" ? V.hoy(S, st.dia, h, st.abierto) : st.v === "semana" ? V.semana(S, C.lunes(st.dia), h) : V[st.v](S, h, st.abierto);
        if (st.v === "hoy" && st.paso) v.insertAdjacentHTML("afterbegin", `<section class="c pregunta"><span>${st.paso.t}</span><button type="button" class="bot" data-a="${st.paso.a}">${st.paso.b}</button></section>`);
        $("#todo").classList.toggle("ancho", st.v === "semana");
    } else $("#vista").innerHTML = `<p class="espera">${H.est.fase === "error" ? "Tu agenda no se ha podido abrir." : "Abriendo tu agenda…"}</p>`;
    $("#tabs").innerHTML = V.pestanas(st.v);
    pintarEstado();
    if (st.ficha && caja.open) { const y = caja.scrollTop; caja.innerHTML = st.ficha(); caja.scrollTop = y; }
    if (foco) (dentro ? caja : document).querySelector(foco)?.focus({ preventScroll: true });
  };
  const pintarEstado = () => {
    const x = H.est.error, n = $("#estado");
    n.hidden = !x;
    const p = H.est.guardando;
    if (x) n.innerHTML = `<span>${e(x.t)}${p ? ` ${p === 1 ? "Hay 1 cambio" : `Hay ${p} cambios`} sin enviar.` : ""}</span><button type="button" class="bot" data-a="reintentar">${e(x.b)}</button>`;
  };
  let reloj = 0, deshacer = null;
  const avisa = (t, volver) => {
    const n = $("#tostada"); deshacer = volver || null;
    n.innerHTML = `<span>${e(t)}</span>${volver ? `<button type="button" data-a="deshacer">Deshacer</button>` : ""}`;
    n.classList.add("si"); clearTimeout(reloj); reloj = setTimeout(() => n.classList.remove("si"), volver ? 6000 : 2600);
  };

  // ---------- cambios con consecuencias ----------
  const hechas = () => new Set(C.metas(S, st.hoy).filter(m => m.objetivo && !m.falta).map(m => m.id));
  const cambiar = fn => {   // si con el cambio se logra una meta, va sola a Logros; si se deshace, sale
    lee(); const antes = hechas(); fn(); lee();
    const ahora = hechas();
    for (const m of S.metas) {
      if (ahora.has(m.id) && !antes.has(m.id)) { logro(m.nombre, m.area, "meta:" + m.id); avisa(`Meta conseguida: ${m.nombre}`); }
      if (!ahora.has(m.id) && antes.has(m.id)) sinLogro("meta:" + m.id);
    }
    lee();
  };
  const logro = (t, area, origen) => H.anadir("Logros", [st.hoy, t, area, origen, ""]);
  const sinLogro = origen => { const l = S.logros.find(x => x.origen === origen); if (l) H.poner("Logros", l.f, 4, ["borrada"]); };
  const ponRutina = (i, dia, val) => {
    if (dia > st.hoy) return avisa("Ese día aún no ha llegado.");
    if (dia < C.PRIMER_DIA || dia > C.ULTIMO_DIA) return;
    cambiar(() => { H.poner("Dias", C.filaDia(dia), i + 2, [val]); cuadraLibros(); });
  };
  // Las páginas marcadas en «Leer», aquí o en el widget del iPhone, avanzan el libro que toca. La hoja recuerda cuántas van ya sumadas.
  const cuadraLibros = () => {
    lee(); const r = S.rutinas.find(x => x.id === "leer"); if (!r) return;
    let total = 0; for (const f in S.dias) total += C.valor(S, f, r.i) || 0;
    if (total === S.sumadas) return;
    paginas(total - S.sumadas); H.poner("Ajustes", 5, 0, ["paginas sumadas", total]);
  };
  const paginas = n => {
    lee();
    const l = n > 0 ? S.libros.filter(x => x.leidas < x.paginas) : S.libros.filter(x => x.leidas > 0).reverse();
    for (const x of l) { if (!n) break; const a = Math.max(0, Math.min(x.paginas, x.leidas + n)); n -= a - x.leidas; ponPagina(x, a); }
  };
  const ponPagina = (l, p) => {
    const fin = p >= l.paginas;
    H.poner("Libros", l.f, 3, [p, fin ? l.terminado || st.hoy : ""]);
    if (fin && !l.terminado) { logro(`Terminar «${l.titulo}»`, "vida", "libro:" + l.titulo); avisa(`Libro terminado: ${l.titulo}`); }
    if (!fin && l.terminado) sinLogro("libro:" + l.titulo);
  };
  const borra = (h, f, col, texto) => { H.poner(h, f, col, ["borrada"]); avisa(texto, () => cambiar(() => H.poner(h, f, col, [""]))); };

  // ---------- fichas y formularios ----------
  const cab = t => `<header><h2 id="hojaT">${e(t)}</h2><button type="button" data-a="cerrar" aria-label="Cerrar">${V.ic("x")}</button></header>`;
  const abrir = () => { if (!caja.open) caja.showModal(); caja.scrollTop = 0; };
  const cerrar = () => { st.ficha = null; st.enviar = null; if (caja.open) caja.close(); };
  const ficha = f => { st.enviar = null; st.ficha = () => { const c = f(); return c ? `<div class="den">${c}</div>` : (setTimeout(cerrar), ""); }; caja.innerHTML = st.ficha(); abrir(); };
  const formulario = (titulo, campos, enviar, o = {}) => {
    st.ficha = null; st.enviar = enviar;
    caja.innerHTML = `<form novalidate>${cab(titulo)}${o.antes || ""}${campos}<p class="fallo" role="alert" hidden></p><div class="pie"><button type="submit" class="bot">${o.boton || "Guardar"}</button>${o.extra || ""}</div></form>`;
    abrir();
    caja.querySelector("[data-foco]")?.focus();
  };
  const falla = (t, n) => { const p = caja.querySelector(".fallo"); p.textContent = t; p.hidden = false; const c = n && caja.querySelector(`[name="${n}"]`); if (c) { c.setAttribute("aria-invalid", "true"); c.focus(); } return false; };
  const campo = (n, t, val = "", o = {}) => `<div class="campo"><label for="c-${n}">${t}</label>${o.largo ? `<textarea id="c-${n}" name="${n}" rows="${o.largo}" maxlength="600" ${o.foco ? "data-foco" : ""}>${e(val)}</textarea>` : `<input id="c-${n}" name="${n}" type="${o.tipo || "text"}" value="${e(val)}" autocomplete="off" ${o.tipo ? "" : 'maxlength="200"'} ${o.num ? 'inputmode="decimal"' : ""} ${o.tipo === "date" && !o.libre ? `min="2026-12-28" max="2027-12-31"` : ""} ${o.foco ? "data-foco" : ""}>`}${o.nota ? `<small>${o.nota}</small>` : ""}</div>`;
  const chips = (n, t, ops, val, multi) => `<fieldset class="campo"><legend>${t}</legend><div class="chips">${ops.map(([k, x]) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${n}" value="${e(k)}" ${(multi ? val.includes(k) : val === k) ? "checked" : ""}><span>${e(x)}</span></label>`).join("")}</div></fieldset>`;
  const boton = (a, t, datos = "", clase = "bot sua") => `<button type="button" class="${clase}" data-a="${a}" ${datos}>${t}</button>`;
  const cifraCampo = n => n ? String(n).replace(".", ",") : "";
  const importe = (d, n, t) => { const s = String(d[n] || "").trim(), x = num(s); if (!s || (!x && !/^0+([.,]0+)?\s*€?$/.test(s))) { falla(`Escribe ${t} con números.`, n); return null; } return x; };

  const TIPOS = [["tarea", "Tarea"], ["venta", "Venta"], ["ahorro", "Ahorro"], ["logro", "Logro"], ["error", "Error"], ["meta", "Meta"]];
  const elegir = t => `<div class="chips tipos" role="group" aria-label="Qué quieres añadir">${TIPOS.map(([k, x]) => `<button type="button" data-a="tipo" data-v="${k}" aria-pressed="${k === t}"><span>${x}</span></button>`).join("")}</div>`;
  const NUEVO = { tarea: () => formTarea(null, { elegir: true }), venta: () => formVenta(null, true), ahorro: () => formAvance("ahorro", null, true), logro: () => formLogro(null, true), error: () => formError(null, true), meta: () => formMeta(null, true) };

  const formTarea = (t, o = {}) => {
    const dia = t?.fecha || o.dia || (["hoy", "semana"].includes(st.v) && st.dia > st.hoy ? st.dia : st.hoy), atajos = [["Hoy", st.hoy], ["Mañana", C.suma(st.hoy, 1)], ["En una semana", C.suma(st.hoy, 7)]].filter(x => x[1] <= C.ULTIMO_DIA);
    formulario(t ? "Cambiar tarea" : "Nueva tarea", campo("texto", "Qué tienes que hacer", t?.texto || o.texto || "", { foco: !t }) +
      `<div class="campo"><div class="chips">${atajos.map(x => boton("ponDia", x[0], `data-dia="${x[1]}"`)).join("")}</div></div><div class="par">${campo("fecha", "Día", dia, { tipo: "date" })}${campo("hora", "Hora, si tiene", t?.hora || "", { tipo: "time" })}</div>
      <details class="mas" ${t?.meta || t?.imp ? "open" : ""}><summary>Más opciones</summary><div class="den2">${chips("imp", "Prioridad", [["sí", "Es lo más importante del día"]], t?.imp ? ["sí"] : [], true)}<div class="campo"><label for="c-meta">Te acerca a la meta</label><select id="c-meta" name="meta"><option value="">Ninguna</option>${S.metas.filter(m => m.estado === "activa").map(m => `<option value="${e(m.id)}" ${m.id === (t?.meta || o.meta) ? "selected" : ""}>${e(m.nombre)}</option>`).join("")}</select></div></div></details>`,
      d => {
        if (!d.texto.trim()) return falla("Escribe la tarea.", "texto");
        if (!C.esFecha(d.fecha) || d.fecha < C.PRIMER_DIA || d.fecha > C.ULTIMO_DIA) return falla("Elige un día de 2027.", "fecha");
        const area = S.metas.find(m => m.id === d.meta)?.area || t?.area || "vida", c = [d.fecha, d.hora, d.texto.trim(), area, d.meta, d.imp ? "sí" : ""];
        if (t) H.poner("Tareas", t.f, 0, c); else H.anadir("Tareas", [...c, "", "", "tarea", ""]);
        avisa(t ? "Tarea cambiada" : d.fecha === st.hoy ? "Apuntada para hoy" : `Apuntada para el ${C.larga(d.fecha)}`);
      }, { antes: o.elegir ? elegir("tarea") : "", extra: t ? boton("borrarTarea", "Borrar", `data-f="${t.f}"`) : "" });
  };
  const formVenta = (v, elige) => formulario(v ? "Cambiar venta" : "Nueva venta", campo("cliente", "Cliente", v?.cliente || "", { foco: !v }) + chips("tipo", "Qué has vendido", [["web", "Web"], ["auto", "Automatización"], ["otro", "Otra cosa"]], v?.tipo || "web") +
    `<div class="par">${campo("precio", "Precio en €", cifraCampo(v?.precio), { num: true })}${campo("cobrado", "Ya cobrado en €", cifraCampo(v?.cobrado), { num: true })}</div>${campo("fecha", "Día", v?.fecha || st.hoy, { tipo: "date" })}`,
    d => {
      if (!d.cliente.trim()) return falla("Escribe el nombre del cliente.", "cliente");
      const p = importe(d, "precio", "el precio"); if (p === null) return false;
      if (p <= 0) return falla("El precio tiene que ser mayor que cero.", "precio");
      const c = d.cobrado.trim() ? importe(d, "cobrado", "lo cobrado") : 0; if (c === null) return false;
      if (c < 0 || c > p) return falla("Lo cobrado no puede pasar del precio.", "cobrado");
      if (!C.esFecha(d.fecha)) return falla("Elige el día.", "fecha");
      const l = [d.fecha, d.cliente.trim(), d.tipo, p, c];
      avisa(v ? "Venta cambiada" : c < p ? `Venta apuntada. Te deben ${C.euros(p - c)}` : "Venta apuntada");
      cambiar(() => v ? H.poner("Ventas", v.f, 0, l) : H.anadir("Ventas", [...l, "", ""]));
    }, { antes: elige ? elegir("venta") : "", extra: v ? boton("borrarVenta", "Borrar", `data-f="${v.f}"`) : "" });
  const formAvance = (id, a, elige) => {
    const m = S.metas.find(x => x.id === id); if (!m) return avisa("Esa meta ya no está.");
    formulario(a ? "Cambiar apunte" : id === "ahorro" ? "Nuevo ahorro" : m.nombre, campo("cantidad", id === "ahorro" ? "Cuánto has ahorrado, en €" : `Cuánto sumas${m.unidad ? `, en ${e(m.unidad)}` : ""}`, cifraCampo(a?.cantidad), { num: true, foco: !a, nota: id === "ahorro" ? "Si has sacado dinero, ponlo con un menos delante." : "" }) + campo("fecha", "Día", a?.fecha || st.hoy, { tipo: "date" }),
      d => {
        const n = importe(d, "cantidad", "la cantidad"); if (n === null) return false;
        if (!n) return falla("La cantidad no puede ser cero.", "cantidad");
        if (!C.esFecha(d.fecha)) return falla("Elige el día.", "fecha");
        avisa("Apuntado"); cambiar(() => a ? H.poner("Avances", a.f, 0, [d.fecha, id, n]) : H.anadir("Avances", [d.fecha, id, n, "", ""]));
      }, { antes: elige ? elegir("ahorro") : "", extra: a ? boton("borrarAvance", "Borrar", `data-f="${a.f}"`) : "" });
  };
  const formLogro = (l, elige) => formulario(l ? "Cambiar logro" : "Nuevo logro", campo("texto", "Qué has conseguido", l?.texto || "", { foco: !l, largo: 2 }) + (l && !C.esFecha(l.fecha) ? "" : campo("fecha", "Día", l?.fecha || st.hoy, { tipo: "date" })),
    d => { if (!d.texto.trim()) return falla("Escribe el logro.", "texto"); const c = [d.fecha || l?.fecha || st.hoy, d.texto.trim()]; l ? H.poner("Logros", l.f, 0, c) : H.anadir("Logros", [...c, "vida", "mio", ""]); avisa(l ? "Logro cambiado" : "Logro apuntado"); },
    { antes: elige ? elegir("logro") : "", extra: l ? boton("borrarLogro", "Borrar", `data-f="${l.f}"`) : "" });
  const formError = (x, elige) => formulario(x ? "Error" : "Nuevo error", campo("paso", "Qué pasó", x?.paso || "", { largo: 2, foco: !x }) + campo("aprendi", "Qué aprendí", x?.aprendi || "", { largo: 2 }) + campo("distinto", "La próxima vez", x?.distinto || "", { largo: 2 }) + chips("freno", "Por qué pasó", Web.frenos().map(f => [f, f]), x?.freno || ""),
    d => { if (!d.paso.trim()) return falla("Escribe qué pasó.", "paso"); const c = [x?.fecha || st.hoy, d.paso.trim(), d.aprendi.trim(), d.distinto.trim(), d.freno || ""]; x ? H.poner("Errores", x.f, 0, c) : H.anadir("Errores", [...c, ""]); avisa(x ? "Error cambiado" : "Apuntado. La próxima vez, mejor."); },
    { antes: elige ? elegir("error") : "", extra: x ? boton("errorTarea", "Hacer tarea", `data-f="${x.f}"`) + boton("borrarError", "Borrar", `data-f="${x.f}"`) : "" });
  const formMeta = (m, elige) => {
    const auto = m && C.meta(S, m, st.hoy).forma, conNumero = !m || (m.tipo === "numero" && auto !== "libros");
    formulario(m ? "Cambiar meta" : "Nueva meta", campo("nombre", "Qué quieres conseguir", m?.nombre || "", { foco: !m }) + (m ? "" : chips("tipo", "Cómo la mides", [["numero", "Con un número"], ["pasos", "Con pasos"]], "numero")) +
      (conNumero ? `<div class="par" data-si="numero">${campo("objetivo", "Hasta cuánto", cifraCampo(m?.objetivo), { num: true })}${campo("unidad", "De qué", m?.unidad || "", { nota: "Euros, clientes, días…" })}</div>` : "") + campo("limite", "Para cuándo", m?.limite || C.ULTIMO_DIA, { tipo: "date" }) + campo("porque", "Para qué", m?.porque || "") +
      (m && m.id !== S.principal ? chips("principal", "Lugar", [["sí", "Ponerla como meta principal"]], [], true) : ""),
      d => {
        if (!d.nombre.trim()) return falla("Escribe la meta.", "nombre");
        const tipo = m?.tipo || d.tipo; let o = m?.objetivo || 0;
        if (conNumero && tipo === "numero") { o = importe(d, "objetivo", "el objetivo"); if (o === null) return false; if (o <= 0) return falla("El objetivo tiene que ser mayor que cero.", "objetivo"); }
        if (!C.esFecha(d.limite)) return falla("Elige una fecha.", "limite");
        const u = tipo === "pasos" ? "pasos" : (d.unidad ?? m?.unidad ?? "").trim().replace(/^euros?$/i, "€");
        cambiar(() => {
          if (m) {
            H.poner("Metas", m.f, 1, [d.nombre.trim()]);
            if (conNumero) H.poner("Metas", m.f, 4, [u, o]);
            H.poner("Metas", m.f, 7, [d.limite]); H.poner("Metas", m.f, 11, [d.porque.trim()]);
            if (d.principal) H.poner("Ajustes", 4, 1, [m.id]);
          } else {
            const f = libre("Metas"), r = "A" + f;
            H.poner("Metas", f, 0, ["m" + Date.now().toString(36), d.nombre.trim(), "vida", tipo, u,
              tipo === "pasos" ? { formula: `=COUNTIFS(Pasos!A$1:A;${r};Pasos!B$1:B;"<>")` } : o,
              { formula: tipo === "pasos" ? `=COUNTIFS(Pasos!A$1:A;${r};Pasos!C$1:C;"<>")` : `=SUMIFS(Avances!C$1:C;Avances!B$1:B;${r};Avances!E$1:E;"<>borrada")` },
              d.limite, "", "activa", Math.max(0, ...S.metas.map(x => x.orden)) + 1, d.porque.trim()]);
          }
        });
        avisa(m ? "Meta cambiada" : tipo === "pasos" ? "Meta creada. Ahora ponle pasos." : "Meta creada");
        if (!m && st.v !== "metas") ir("metas");
      }, { antes: elige ? elegir("meta") : "", extra: m && m.id !== S.principal ? boton("borrarMeta", "Quitar", `data-meta="${e(m.id)}"`) : "" });
  };
  const libre = h => { const l = H.filas()[h]; let f = 2; for (const x of l) if (typeof x.f === "number" && x.c.some((v, i) => v && i !== 5 && i !== 6)) f = x.f + 1; return f; };
  const formPaso = (p, meta) => formulario(p ? "Cambiar paso" : "Nuevo paso", campo("texto", "El paso", p?.texto || "", { foco: !p }) + campo("para", "Para cuándo, si tiene fecha", p?.para || "", { tipo: "date" }),
    d => { if (!d.texto.trim()) return falla("Escribe el paso.", "texto"); cambiar(() => { if (p) { H.poner("Pasos", p.f, 1, [d.texto.trim()]); H.poner("Pasos", p.f, 3, [d.para]); } else H.anadir("Pasos", [meta, d.texto.trim(), "", d.para, Math.max(0, ...S.pasos.filter(x => x.meta === meta).map(x => x.orden)) + 1]); }); avisa(p ? "Paso cambiado" : "Paso añadido"); if (!p) { fichaMeta(meta); return false; } },
    { extra: p ? boton("borrarPaso", "Borrar", `data-f="${p.f}"`) : "" });
  const formLibro = l => formulario(l.titulo, campo("p", `Página por la que vas, de ${l.paginas}`, String(l.leidas), { num: true, foco: true }), d => { const n = importe(d, "p", "la página"); if (n === null) return false; if (n < 0 || n > l.paginas) return falla(`Tiene que estar entre 0 y ${l.paginas}.`, "p"); avisa("Página guardada"); cambiar(() => ponPagina(l, Math.round(n))); });
  const formRepaso = l => {
    const s = S.semanas.find(x => x.lunes === l) || {}, f = 2 + C.entre(C.PRIMER_DIA, l) / 7, sig = C.suma(l, 7);
    formulario("Repaso de la semana", campo("bien", "Qué ha salido bien", s.bien || "", { largo: 2 }) + campo("costo", "Qué ha costado", s.costo || "", { largo: 2 }) + campo("foco", "Lo primero de la semana que viene", s.foco || "", { nota: "Se apunta sola como tarea del lunes." }),
      d => {
        const g = Object.fromEntries(["bien", "costo", "foco"].map(k => [k, d[k].trim()]));
        if (!g.bien && !g.costo && !g.foco) return falla("Escribe al menos una respuesta.", "bien");
        H.poner("Semanas", f, 1, [g.bien, g.costo, g.foco]);
        const ya = s.foco && S.tareas.find(t => t.fecha === sig && t.texto === s.foco && !t.hecha);
        if (ya && g.foco) { if (g.foco !== s.foco) H.poner("Tareas", ya.f, 2, [g.foco]); }
        else if (g.foco && g.foco !== s.foco && sig <= C.ULTIMO_DIA) H.anadir("Tareas", [sig, "", g.foco, "vida", "", "sí", "", "", "tarea", ""]);
        const r = S.rutinas.find(x => x.id === "semana"), dom = C.suma(l, 6);
        if (r && dom <= st.hoy && !C.valor(S, dom, r.i)) ponRutina(r.i, dom, 1);
        avisa("Semana guardada");
      });
  };
  const DIAS = [["L", "L"], ["M", "M"], ["X", "X"], ["J", "J"], ["V", "V"], ["S", "S"], ["D", "D"]];
  const formRutina = r => {
    const b = r && H.filas().Rutinas.find(x => x.f === r.f)?.c;
    formulario(r ? "Cambiar rutina" : "Nueva rutina", campo("nombre", "Rutina", r?.nombre || "", { foco: !r }) + chips("dias", "Qué días", DIAS, r ? [...r.dias] : [], true) + `<div class="par">${campo("hora", "Hora", b?.[3] || "", { tipo: "time" })}${campo("cantidad", "Cuántas veces al día", b?.[5] || "1", { num: true, nota: "O páginas, horas, contactos…" })}</div>
      <details class="mas"><summary>Desde el ${C.corta(S.abril)}</summary><div class="par den2">${campo("hora2", "Hora", b?.[10] || "", { tipo: "time" })}${campo("cantidad2", "Cantidad", b?.[11] || "", { num: true })}</div></details>`,
      d => {
        if (!d.nombre.trim()) return falla("Escribe la rutina.", "nombre");
        const dias = DIAS.map(x => x[0]).filter(x => [].concat(d.dias || []).includes(x)).join("");
        if (!dias) return falla("Elige al menos un día.");
        const c = num(d.cantidad) || 1, c2 = d.cantidad2.trim() ? num(d.cantidad2) : "", h2 = d.hora2 || "";
        if (c <= 0 || (c2 !== "" && c2 <= 0)) return falla("La cantidad tiene que ser mayor que cero.", "cantidad");
        if (r) { H.poner("Rutinas", r.f, 1, [d.nombre.trim(), dias, d.hora]); H.poner("Rutinas", r.f, 5, [c]); H.poner("Rutinas", r.f, 10, [h2, c2]); }
        else { const f = libre("Rutinas"); if (f > 23) return falla("Ya tienes 22 rutinas, que es el máximo."); H.poner("Rutinas", f, 0, ["r" + f, d.nombre.trim(), dias, d.hora, "vida", c, "", "", st.hoy, "", h2, c2, "sí", f]); }
        avisa(r ? "Rutina cambiada" : "Rutina creada"); fichaAjustes(); return false;
      }, { extra: r ? boton("quitarRutina", "Quitar", `data-f="${r.f}"`) : "" });
  };

  const fichaMeta = id => ficha(() => {
    const m = C.metas(S, st.hoy).find(x => x.id === id); if (!m) return "";
    const d = f => C.esFecha(f) ? C.corta(f) : "", item = (a, x, t, v) => `<button type="button" class="item" data-a="${a}" data-f="${x.f}"><b>${e(t)}</b><time>${v}</time></button>`;
    const ap = m.forma === "avances" ? S.avances.filter(a => a.meta === id).map(a => [a.fecha, item("editarAvance", a, d(a.fecha), C.uni(a.cantidad, m.unidad))]) : m.forma === "ventas" ? S.ventas.filter(v => id === "facturar" || v.tipo === { webs: "web", auto: "auto" }[id]).map(v => [v.fecha, item("editarVenta", v, v.cliente, C.euros(v.precio))]) : [];
    const mas = { avances: ["avance", id === "ahorro" ? "Apuntar ahorro" : "Sumar"], ventas: ["nuevaVenta", "Apuntar venta"], pasos: ["nuevoPaso", "Añadir paso"] }[m.forma];
    return `${cab(m.nombre)}<div class="dato"><b>${C.uni(m.llevas, m.unidad)}</b><span>de ${C.uni(m.objetivo, m.unidad)}</span></div>${V.via(m.pct)}
      <p>${[m.ritmo + ".", m.falta && m.forma !== "pasos" ? `Faltan ${C.uni(m.falta, m.unidad)}${m.alMes && m.alMes < m.falta ? `, unos ${C.uni(Math.ceil(m.alMes), m.unidad)} al mes` : ""}.` : "", m.forma === "rutina" ? "Suma sola al marcar la rutina." : ""].filter(Boolean).join(" ")}</p>
      ${m.porque ? `<p class="gris">Para qué: ${e(m.porque)}</p>` : ""}${mas ? boton(mas[0], mas[1], `data-meta="${e(id)}"`, "bot") : ""}
      ${m.forma === "pasos" ? `<div>${m.pasos.map(V.paso).join("")}</div>` : ""}${m.forma === "libros" ? `<div>${S.libros.map(l => `<button type="button" class="item" data-a="libro" data-f="${l.f}"><b>${e(l.titulo)}</b><time>${l.leidas}/${l.paginas}</time></button>`).join("")}</div><p class="gris">Al marcar «Leer», las páginas se suman solas.</p>` : ""}
      ${ap.length ? `<div>${ap.sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 40).map(x => x[1]).join("")}</div>` : ""}${boton("editarMeta", "Cambiar meta", `data-meta="${e(id)}"`)}`;
  });
  const fichaCobros = () => ficha(() => { const v = C.cobros(S); return `${cab("Te deben")}${v.length ? v.map(x => `<div class="fila"><button type="button" class="txt" data-a="editarVenta" data-f="${x.f}"><span>${e(x.cliente)}</span><small>${C.euros(x.precio - x.cobrado)}${C.esFecha(x.fecha) && x.fecha < st.hoy ? `, desde el ${C.corta(x.fecha)}` : ""}</small></button>${boton("cobrar", "Cobrado", `data-f="${x.f}"`)}</div>`).join("") : `<p class="gris">Nadie te debe nada.</p>`}`; });
  const fichaAjustes = () => ficha(() => {
    const L = "LMXJVSD", dias = r => r.dias === L ? "Todos los días" : r.dias === "LMXJV" ? "De lunes a viernes" : [...r.dias].join(", "), i = st.instalar;
    return `${cab("Ajustes")}<div><h3>Tus rutinas</h3>${S.rutinas.filter(r => r.activa).map(r => `<button type="button" class="item" data-a="editarRutina" data-f="${r.f}"><b>${e(r.nombre)}</b><time>${e(st.hoy >= S.abril && r.hora2 || r.hora)}</time><small>${dias(r)}</small></button>`).join("")}</div>${boton("nuevaRutina", "Nueva rutina")}${boton("porque", "Cambiar tu porqué")}
      ${i ? boton("instalar", i === "installed" ? "Abrir la agenda del PC" : "Ponerla en el PC", "", "bot") : st.motivo && innerWidth > 700 ? `<p class="gris">Aquí no se puede instalar en el PC (${e(st.motivo)}). Ábrela en la app de Claude del ordenador.</p>` : ""}${boton("actualizar", "Actualizar ahora")}${boton("salir", "Cerrar la sesión en este aparato")}
      <p class="gris">${H.est.guardando ? `${H.est.guardando} sin guardar.` : "Todo guardado."}${H.est.leida ? ` Leída a las ${new Date(H.est.leida).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}.` : ""}</p>`;
  });

  // ---------- botones ----------
  const ir = v => { st.v = v; if (v === "hoy") st.dia = st.hoy; pintar(); scrollTo(0, 0); };
  const mover = n => { const d = C.suma(st.dia, st.v === "semana" ? n * 7 : n), t = st.v === "semana" ? C.suma(C.lunes(d), 6) : d; if (t < C.PRIMER_DIA || (st.v === "semana" ? C.lunes(d) : d) > C.ULTIMO_DIA) return avisa("La agenda va del 28 de diciembre de 2026 al 31 de diciembre de 2027."); st.dia = d < C.PRIMER_DIA ? C.PRIMER_DIA : d > C.ULTIMO_DIA ? C.ULTIMO_DIA : d; pintar(); };
  const marcaTarea = f => { const t = busca("tareas", f); if (!t) return; H.poner("Tareas", t.f, 6, [t.hecha ? "" : st.v === "hoy" && st.dia < st.hoy ? st.dia : st.hoy]); if (!t.hecha) avisa("Hecha", () => H.poner("Tareas", t.f, 6, [""])); };
  const A = {
    ir: d => ir(d.v), antes: () => mover(-1), despues: () => mover(1), volver: () => { st.dia = st.hoy; pintar(); },
    dia: d => { if (d.dia < C.PRIMER_DIA || d.dia > C.ULTIMO_DIA) return; st.v = "hoy"; st.dia = d.dia; pintar(); scrollTo(0, 0); },
    tarea: d => marcaTarea(d.f), editarTarea: d => { const t = busca("tareas", d.f); if (t) formTarea(t); }, nuevaTarea: d => formTarea(null, { dia: d.dia }),
    borrarTarea: d => { cerrar(); borra("Tareas", fila(d.f), 9, "Tarea borrada"); },
    ponDia: d => { caja.querySelector('[name="fecha"]').value = d.dia; },
    rutina: d => { const r = C.rutinasDe(S, d.dia).find(x => x.i === +d.i); if (r) ponRutina(r.i, d.dia, r.hecha ? "" : r.cantidad); },
    sumar: d => ponRutina(+d.i, d.dia, (C.valor(S, d.dia, +d.i) || 0) + 1),
    anoche: d => ponRutina(+d.i, d.dia, +d.v),
    mas: () => NUEVO[st.v === "diario" ? "logro" : "tarea"](), tipo: d => NUEVO[d.v](), cerrar,
    paso: d => { const p = busca("pasos", d.f); if (!p) return; const m = S.metas.find(x => x.id === p.meta); cambiar(() => { H.poner("Pasos", p.f, 2, [p.hecho ? "" : st.hoy]); if (p.hecho) sinLogro("paso:" + p.texto); else logro(p.texto, m?.area || "vida", "paso:" + p.texto); }); if (!p.hecho) avisa("Paso hecho. Va a tus logros."); },
    editarPaso: d => { const p = busca("pasos", d.f); if (p) formPaso(p); }, nuevoPaso: d => formPaso(null, d.meta),
    borrarPaso: d => { const p = busca("pasos", d.f); cerrar(); if (!p) return; cambiar(() => H.poner("Pasos", p.f, 1, ["", ""])); avisa("Paso borrado", () => cambiar(() => H.poner("Pasos", p.f, 1, [p.texto, p.hecho]))); },
    verMeta: d => fichaMeta(d.meta), editarMeta: d => { const m = S.metas.find(x => x.id === d.meta); if (m) formMeta(m); },
    borrarMeta: d => { const m = S.metas.find(x => x.id === d.meta); cerrar(); if (m) borraEstado(m); },
    avance: d => formAvance(d.meta), editarAvance: d => { const a = busca("avances", d.f); if (a) formAvance(a.meta, a); }, borrarAvance: d => { cerrar(); cambiar(() => borra("Avances", fila(d.f), 4, "Apunte borrado")); },
    nuevaVenta: () => formVenta(), editarVenta: d => { const v = busca("ventas", d.f); if (v) formVenta(v); }, borrarVenta: d => { cerrar(); cambiar(() => borra("Ventas", fila(d.f), 6, "Venta borrada")); },
    cobros: fichaCobros, cobrar: d => { const v = busca("ventas", d.f); if (!v) return; H.poner("Ventas", v.f, 4, [v.precio]); avisa(`${v.cliente}: cobrado`, () => H.poner("Ventas", v.f, 4, [v.cobrado])); },
    libro: d => { const l = busca("libros", d.f); if (l) formLibro(l); },
    editarLogro: d => { const l = busca("logros", d.f); if (l) formLogro(l); }, borrarLogro: d => { cerrar(); borra("Logros", fila(d.f), 4, "Logro borrado"); },
    editarError: d => { const x = busca("errores", d.f); if (x) formError(x); }, borrarError: d => { cerrar(); borra("Errores", fila(d.f), 5, "Error borrado"); },
    errorTarea: d => { const x = busca("errores", d.f); if (x) formTarea(null, { texto: x.distinto || x.paso }); },
    repaso: d => formRepaso(d.dia < C.PRIMER_DIA ? C.PRIMER_DIA : d.dia),
    aviso: () => { const a = C.aviso(S, st.hoy); if (a.tarea) A.editarTarea({ f: String(a.tarea) }); else if (a.meta) fichaMeta(a.meta); else if (a.ir === "cobros") fichaCobros(); else if (a.ir === "errores") ir("diario"); },
    ajustes: fichaAjustes, nuevaRutina: () => formRutina(), editarRutina: d => { const r = busca("rutinas", d.f); if (r) formRutina(r); },
    quitarRutina: d => { const f = fila(d.f); H.poner("Rutinas", f, 12, ["no"]); fichaAjustes(); avisa("Rutina quitada", () => H.poner("Rutinas", f, 12, ["sí"])); },
    porque: () => formulario("Tu porqué", campo("t", "Por qué haces todo esto", S.porque, { largo: 3, foco: true }), d => { H.poner("Ajustes", 2, 1, [d.t.trim()]); avisa("Guardado"); }),
    salir: () => Web.salir(), actualizar: () => { H.reintentar(); avisa("Actualizando…"); }, reintentar: () => H.reintentar(),
    deshacer: () => { $("#tostada").classList.remove("si"); deshacer?.(); deshacer = null; },
  };
  const borraEstado = m => { H.poner("Metas", m.f, 9, ["archivada"]); avisa("Meta quitada", () => H.poner("Metas", m.f, 9, ["activa"])); };

  document.addEventListener("click", ev => {
    if (ev.target === caja && caja.open) { const f = caja.querySelector("form"); if (!f || !f.dataset.tocado) cerrar(); return; }
    const b = ev.target.closest("[data-a]"); if (!b || b.disabled) return;
    if (A[b.dataset.a]) A[b.dataset.a](b.dataset);
  });
  caja.addEventListener("input", ev => { const f = ev.target.form; if (!f) return; f.dataset.tocado = 1; ev.target.removeAttribute("aria-invalid"); const s = f.querySelector("[data-si]"); if (s && f.elements.tipo) s.hidden = f.elements.tipo.value !== s.dataset.si; });
  // Volver a tocar un «por qué» ya elegido lo quita
  caja.addEventListener("pointerdown", ev => { const r = ev.target.closest("label")?.querySelector('input[name="freno"]'); if (r?.checked) setTimeout(() => { r.checked = false; }, 60); });
  caja.addEventListener("submit", ev => {
    ev.preventDefault();
    if (!st.enviar || !caja.open) return;
    const d = {}; for (const [k, v] of new FormData(ev.target)) d[k] = k in d ? [].concat(d[k], v) : v;
    if (st.enviar(d) !== false) cerrar();
  });
  caja.addEventListener("close", () => { st.ficha = null; st.enviar = null; });
  document.addEventListener("toggle", ev => { const g = ev.target.dataset?.guarda; if (g) ev.target.open ? st.abierto.add(g) : st.abierto.delete(g); }, true);
  // En la semana, en el PC, una tarea se arrastra a otro día
  let lleva = null;
  document.addEventListener("dragstart", ev => { lleva = ev.target.closest?.("[data-tarea]")?.dataset.tarea || null; if (lleva) ev.dataTransfer.setData("text/plain", lleva); });
  document.addEventListener("dragover", ev => { const s = lleva && ev.target.closest?.("[data-soltar]"); document.querySelectorAll(".cae").forEach(n => n !== s && n.classList.remove("cae")); if (s) { ev.preventDefault(); s.classList.add("cae"); } });
  document.addEventListener("drop", ev => { const s = lleva && ev.target.closest?.("[data-soltar]"), t = lleva && busca("tareas", lleva); if (!s || !t) return; ev.preventDefault(); const a = t.fecha, n = s.dataset.soltar; if (n !== a && n >= C.PRIMER_DIA && n <= C.ULTIMO_DIA) { H.poner("Tareas", t.f, 0, [n]); avisa(`Pasada al ${C.larga(n)}`, () => H.poner("Tareas", t.f, 0, [a])); } });
  document.addEventListener("dragend", () => { lleva = null; document.querySelectorAll(".cae").forEach(n => n.classList.remove("cae")); });
  setInterval(() => { if (C.hoy() !== st.hoy) pedir(); }, 30000);

  let leida = 0;
  H.alCambiar(() => { if (H.est.fase === "lista" && H.est.leida !== leida) { leida = H.est.leida; cuadraLibros(); } pedir(); });
  pintar(); H.conectar();
  return { st, A, pintar, avisa, ir, cuadraLibros, tarea: f => busca("tareas", String(f)), rutina: i => S.rutinas.find(r => r.i === i) };
})();
