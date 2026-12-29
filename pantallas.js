// Dibuja cada pantalla a partir de los datos. Solo devuelve texto HTML: los botones los atiende app.js.
globalThis.Vistas = (() => {
  const C = Calc;
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const T = { izq: "M15 5l-7 7 7 7", der: "M9 5l7 7-7 7", si: "M5 12.500 10 17.500 19.500 7", mas: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6 6 18", hoy: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", semana: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", metas: "M6 21V4h11l-2.500 4L17 12H6", diario: "M5 4h14v16H5zM9 4v16", grande: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7", baja: "M5 19h14", tipos: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" };
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${T[n]}"/></svg>`;
  const may = s => s[0].toUpperCase() + s.slice(1);
  const anillo = v => { const l = 2 * Math.PI * 42; return `<svg class="anillo" viewBox="0 0 100 100" role="img" aria-label="${v} de 100"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="9"/>${v ? `<circle cx="50" cy="50" r="42" class="hecho" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="${l * v / 100} ${l}" transform="rotate(-90 50 50)"/>` : ""}<text x="50" y="51" text-anchor="middle" dominant-baseline="central">${v}</text></svg>`; };
  const via = p => `<div class="via"><i style="width:${p.toFixed(1)}%"></i></div>`;
  const pct = m => m.pct > 0 && m.pct < 1 ? "<1 %" : Math.floor(m.pct) + " %";
  const check = (a, on, nombre, datos) => `<button type="button" class="ch" data-a="${a}" ${datos} aria-pressed="${!!on}" aria-label="${on ? "Quitar hecha" : "Marcar hecha"}: ${e(nombre)}"><i>${ic("si")}</i></button>`;
  const fila = (o) => `<div class="fila${o.hecha ? " hecha" : ""}" ${o.datos || ""}>${o.check}${o.a ? `<button type="button" class="txt" ${o.a}>` : `<div class="txt">`}<span>${e(o.texto)}</span>${o.sub ? `<small>${o.sub}</small>` : ""}${o.a ? "</button>" : "</div>"}${o.fin || ""}</div>`;

  const tarea = (t, h, mover) => fila({ texto: t.texto, hecha: t.hecha, datos: mover ? `draggable="true" data-tarea="${t.f}"` : "", check: check("tarea", t.hecha, t.texto, `data-f="${t.f}"`), a: `data-a="editarTarea" data-f="${t.f}"`, sub: h && t.fecha < h && !t.hecha ? `<em>${C.entre(t.fecha, h) === 1 ? "De ayer" : `Del ${C.corta(t.fecha)}`}</em>` : "", fin: t.hora ? `<time>${e(t.hora)}</time>` : "" });
  const rutina = (r, dia) => { const d = `data-i="${r.i}" data-dia="${dia}"`; return fila({ texto: r.nombre, hecha: r.hecha, check: check("rutina", r.hecha, r.nombre, d), fin: r.cantidad > 1 && r.unidad !== "páginas" && !r.hecha ? `<button type="button" class="suma" data-a="sumar" ${d} aria-label="Sumar uno a ${e(r.nombre)}, llevas ${r.val || 0} de ${r.cantidad}">${C.cifra(r.val || 0)}/${r.cantidad}${ic("mas")}</button>` : `<time>${e(r.hora)}</time>` }); };
  // Tareas y rutinas en una sola lista: atrasadas, sin hora y después por hora
  const lista = (S, dia, h) => {
    const v = dia === h ? C.atrasadas(S, h).map(t => ({ k: -1, x: tarea(t, h) })) : [];
    const t = C.tareasDe(S, dia).map(t => ({ k: t.hora ? C.clave(t.hora) : 0, hecha: t.hecha, x: tarea(t, h) }));
    const r = C.rutinasDe(S, dia).map(r => ({ k: C.clave(r.hora), hecha: r.hecha, x: rutina(r, dia) }));
    const todo = [...v, ...t, ...r].sort((a, b) => a.k - b.k), une = l => l.map(o => o.x).join("");
    return { pend: une(todo.filter(o => !o.hecha)), hechas: une(todo.filter(o => o.hecha)), n: todo.filter(o => o.hecha).length };
  };

  const hoy = (S, dia, h, abierto) => {
    const l = lista(S, dia, h), an = dia === h && C.anoche(S, h), m = C.metas(S, h).find(x => x.id === S.principal), d = an ? `data-a="anoche" data-i="${an.r.i}" data-dia="${an.f}"` : "";
    return `${an ? `<section class="c pregunta"><span>¿Anoche te acostaste a las ${e(an.r.hora)}?</span><button type="button" class="bot" ${d} data-v="1">Sí</button><button type="button" class="bot sua" ${d} data-v="0">No</button></section>` : ""}
    <section class="c">${l.pend || `<p class="vacio">${l.n ? "Todo hecho." : "Nada apuntado. Pon al menos una cosa importante."}</p>`}${l.n ? `<details class="mas" data-guarda="hechas" ${abierto?.has("hechas") ? "open" : ""}><summary>${l.n === 1 ? "1 hecha" : `${l.n} hechas`}</summary>${l.hechas}</details>` : ""}</section>
    ${m ? `<button type="button" class="c linea" data-a="ir" data-v="metas"><span>${e(m.nombre)}</span><span>${pct(m)}</span>${via(m.pct)}</button>` : ""}`;
  };

  const semana = (S, l, h) => `<section class="c sem">${Array.from({ length: 7 }, (_, i) => { const f = C.suma(l, i), ts = C.tareasDe(S, f); return `<div class="d${f === h ? " esHoy" : ""}" data-soltar="${f}"><button type="button" class="nom" data-a="dia" data-dia="${f}" aria-label="${C.larga(f)}">${may(C.DIAS[(i + 1) % 7]).slice(0, 3)}<b>${C.fecha(f).getDate()}</b></button><div>${ts.map(t => tarea({ ...t, hora: "" }, "", true)).join("") || `<button type="button" class="libre" data-a="nuevaTarea" data-dia="${f}">Libre</button>`}</div></div>`; }).join("")}</section>
    <button type="button" class="c linea" data-a="repaso" data-dia="${l}"><span>Repaso del domingo</span><span class="gris">${S.semanas.find(s => s.lunes === l)?.bien ? "Hecho" : "3 preguntas"}</span></button>`;

  const paso = p => fila({ texto: p.texto, hecha: p.hecho, check: check("paso", p.hecho, p.texto, `data-f="${p.f}"`), a: `data-a="editarPaso" data-f="${p.f}"`, sub: p.para && !p.hecho ? `Antes del ${C.corta(p.para)}` : "" });
  const metas = (S, h, abierto) => {
    const ms = C.metas(S, h).filter(m => m.estado !== "archivada"), g = ms.find(m => m.id === S.principal), debe = C.cobros(S), otras = ms.filter(m => m !== g), ver = otras.filter((m, i) => i < 4 || m.mal), resto = otras.filter(m => !ver.includes(m));
    const una = m => `<button type="button" class="linea meta" data-a="verMeta" data-meta="${e(m.id)}"><span>${e(m.nombre)}</span><span>${pct(m)}</span>${via(m.pct)}${m.mal ? `<small>${e(m.ritmo)}</small>` : ""}</button>`;
    return `${g ? `<section class="c grande"><div class="cabeza"><h2><button type="button" data-a="verMeta" data-meta="${e(g.id)}">${e(g.nombre)}</button></h2><b>${pct(g)}</b></div>${via(g.pct)}<p>Quedan ${Math.max(0, g.quedan)} días</p>${g.siguiente ? paso(g.siguiente) : ""}<details class="mas" data-guarda="pasos" ${abierto?.has("pasos") ? "open" : ""}><summary>Ver los ${g.pasos.length} pasos</summary>${g.pasos.filter(p => p !== g.siguiente).map(paso).join("")}</details></section>` : ""}
    <section class="c">${ver.map(una).join("")}${resto.length ? `<details class="mas" data-guarda="metas" ${abierto?.has("metas") ? "open" : ""}><summary>Ver ${resto.length} más</summary>${resto.map(una).join("")}</details>` : ""}</section>
    ${debe.length ? `<button type="button" class="c linea" data-a="cobros"><span>Te deben</span><span>${C.euros(debe.reduce((s, x) => s + x.precio - x.cobrado, 0))}</span></button>` : ""}
    <button type="button" class="enlace" data-a="ajustes">Ajustes y rutinas</button>`;
  };

  const diario = (S, h, abierto) => {
    const orden = l => [...l].sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0), d = f => C.esFecha(f) ? C.corta(f) : f, fr = C.frenosRepetidos(S, h)[0];
    const caja = (id, t, l, uno, vacio, extra = "") => `<section class="c"><h2 class="tit">${t}</h2>${extra}${l.slice(0, 3).map(uno).join("") || `<p class="vacio">${vacio}</p>`}${l.length > 3 ? `<details class="mas" data-guarda="${id}" ${abierto?.has(id) ? "open" : ""}><summary>Ver ${l.length - 3} más</summary>${l.slice(3).map(uno).join("")}</details>` : ""}</section>`;
    return caja("logros", "Logros", orden(S.logros), l => `<button type="button" class="item" data-a="editarLogro" data-f="${l.f}"><b>${e(l.texto)}</b><time>${e(d(l.fecha))}</time></button>`, "Lo que consigas saldrá aquí.")
      + caja("errores", "Errores", orden(S.errores), x => `<button type="button" class="item" data-a="editarError" data-f="${x.f}"><b>${e(x.paso)}</b><time>${e(d(x.fecha))}</time>${x.distinto ? `<small>La próxima vez: ${e(x.distinto)}</small>` : ""}</button>`, "Cuando algo salga mal, apunta qué harás distinto.", fr ? `<p class="ojo">«${e(fr[0])}» se ha repetido ${fr[1]} veces este mes.</p>` : "");
  };

  const cabecera = (S, v, dia, h) => {
    const l = C.lunes(dia), nav = (t, fuera) => `<div class="dia"><button type="button" data-a="antes" aria-label="Anterior">${ic("izq")}</button><span>${t}</span><button type="button" data-a="despues" aria-label="Siguiente">${ic("der")}</button>${fuera ? `<button type="button" class="volver" data-a="volver">Volver a hoy</button>` : ""}</div>`;
    if (v === "hoy") { const n = C.entre(h, dia), a = n ? null : C.aviso(S, h); return `<div><h1>${{ 0: "Hoy", 1: "Mañana", [-1]: "Ayer" }[n] || may(C.DIAS[C.fecha(dia).getDay()])}</h1>${nav(may(C.larga(dia)), n)}</div>${anillo(C.puntos(S, dia, h).nota)}${a ? `<p>${a.tarea || a.meta || a.ir ? `<button type="button" data-a="aviso">${e(a.t)}</button>` : e(a.t)}</p>` : ""}`; }
    if (v === "semana") return `<div><h1>Semana</h1>${nav(`Del ${C.corta(l)} al ${C.corta(C.suma(l, 6))}`, l !== C.lunes(h))}</div>`;
    return `<div><h1>${v === "metas" ? "Metas" : "Diario"}</h1>${v === "metas" && S.porque ? `<p>${e(S.porque)}</p>` : ""}</div>`;
  };
  const pestanas = v => [["hoy", "Hoy"], ["semana", "Semana"], ["metas", "Metas"], ["diario", "Diario"]].map(([k, t]) => `<button type="button" data-a="ir" data-v="${k}" ${k === v ? 'aria-current="page"' : ""}>${ic(k)}${t}</button>`).join("");

  // Ventana flotante del PC. Tiene cuatro tipos; un clic en cualquier texto abre la agenda.
  const TIPOS = [["hoy", "Hoy"], ["semana", "Semana"], ["metas", "Metas"], ["meta", "Meta principal"]];
  const widgetPC = (S, h, tipo = "hoy") => {
    const p = C.puntos(S, h, h), ms = C.metas(S, h).filter(m => m.estado === "activa"), m = ms.find(x => x.id === S.principal) || ms[0], b = (a, n, t, x = "") => `<button type="button" data-a="${a}" ${x} aria-label="${t}" title="${t}">${ic(n)}</button>`;
    const cab = (t, nota = "") => `<div class="cabw"><h1>${e(t)}</h1><span>${nota}</span><div>${b("nuevaTarea", "mas", "Añadir tarea", `data-dia="${h}"`)}${b("tipoWidget", "tipos", "Cambiar tipo de widget")}${b("agrandar", "grande", "Abrir la agenda")}</div></div>`;
    const linea = m => `<button type="button" class="linea" data-a="agrandar" data-v="metas"><span>${e(m.nombre)}</span><span>${pct(m)}</span>${via(m.pct)}</button>`;
    if (tipo === "semana") return `${cab("Semana")}<div class="listaw">${Array.from({ length: 7 }, (_, n) => { const f = C.suma(h, n), ts = [...(n ? [] : C.atrasadas(S, h)), ...C.tareasDe(S, f).filter(t => !t.hecha)]; return `<button type="button" class="diaw${n ? "" : " esHoy"}" data-a="agrandar" data-v="semana"><b>${n ? may(C.DIAS[C.fecha(f).getDay()]).slice(0, 3) + " " + C.fecha(f).getDate() : "Hoy"}</b><span>${ts.length ? ts.map(t => e(t.texto)).join("<br>") : `<i>Libre</i>`}</span></button>`; }).join("")}</div>`;
    if (tipo === "metas") return `${cab("Metas")}<div class="listaw">${ms.map(linea).join("")}</div>`;
    if (tipo === "meta" && m) return `${cab(m.nombre)}<button type="button" class="metaw" data-a="agrandar" data-v="metas"><b>${pct(m)}</b>${via(m.pct)}<span>${C.cifra(m.llevas)} de ${C.uni(m.objetivo, m.unidad)}</span><span>${m.quedan > 0 ? `Quedan ${m.quedan} ${m.quedan === 1 ? "día" : "días"}` : "El plazo ha llegado"}</span></button>`;
    return `${cab("Hoy", p.total - p.hechas ? `Quedan ${p.total - p.hechas}` : "Todo hecho")}<div class="listaw">${lista(S, h, h).pend || `<p class="vacio">Has cumplido.</p>`}</div>${m ? linea(m) : ""}`;
  };
  return { e, ic, may, via, pct, paso, hoy, semana, metas, diario, cabecera, pestanas, widgetPC, TIPOS };
})();
