// Las cuentas de la agenda. No toca la pantalla ni la red: lo usan la agenda, el widget del PC y las pruebas.
globalThis.Calc = (() => {
  const LETRAS = "DLMXJVS";
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const INICIO = "2027-01-01", PRIMER_DIA = "2026-12-28", ULTIMO_DIA = "2027-12-31";
  const dos = n => String(n).padStart(2, "0");
  const txt = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  const hoy = () => txt(new Date());
  const esFecha = t => /^\d{4}-\d\d-\d\d$/.test(t || "");
  const fecha = t => { const [a, m, d] = t.split("-").map(Number); return new Date(a, m - 1, d, 12); };
  const suma = (t, n) => { const d = fecha(t); d.setDate(d.getDate() + n); return txt(d); };
  const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
  const letra = t => LETRAS[fecha(t).getDay()];
  const lunes = t => suma(t, -((fecha(t).getDay() + 6) % 7));
  const larga = t => { const d = fecha(t); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const corta = t => { const d = fecha(t); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
  // Admite «1.200», «1.200,50», «1200,5», «1200.5» y «800 €»
  const num = v => {
    if (typeof v === "number") return v;
    let s = String(v ?? "").replace(/[€\s]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const n = Number(s);
    return s && Number.isFinite(n) ? n : 0;
  };
  const cifra = (n, dec = 2) => (Math.round(n * 10 ** dec) / 10 ** dec).toLocaleString("es-ES", { maximumFractionDigits: dec, useGrouping: "always" });
  const euros = n => cifra(n) + " €";
  const uni = (n, unidad) => unidad === "€" ? euros(n) : `${cifra(n)} ${n === 1 ? singular(unidad) : unidad}`;
  const UNO = { webs: "web", ventas: "venta", pasos: "paso", días: "día", noches: "noche", semanas: "semana", páginas: "página", contactos: "contacto", horas: "hora" };
  const singular = u => UNO[u] || u;
  const clave = h => { const [a, b] = (h || "99:99").split(":").map(Number); return (a < 5 ? a + 24 : a) * 60 + b; };

  // bruto: { Tareas: [{ f: fila, c: [celdas] }], ... } → datos con nombre
  const leer = bruto => {
    const h = n => bruto[n] || [];
    const aj = Object.fromEntries(h("Ajustes").map(r => [r.c[0], r.c[1]]));
    const dias = {};
    for (const r of h("Dias")) if (esFecha(r.c[0])) dias[r.c[0]] = r.c;
    return {
      tareas: h("Tareas").filter(r => r.c[2] && r.c[9] !== "borrada").map(({ f, c }) => ({ f, fecha: esFecha(c[0]) ? c[0] : "", hora: c[1] || "", texto: c[2], area: c[3] || "vida", meta: c[4] || "", imp: !!c[5], hecha: c[6] || "", nota: c[7] || "", tipo: c[8] || "tarea" })),
      rutinas: h("Rutinas").map(({ f, c }) => ({ f, i: f - 2, id: c[0] || "", nombre: c[1] || "", dias: c[2] || "", hora: c[3] || "", area: c[4] || "vida", cantidad: num(c[5]) || 1, unidad: c[6] || "", meta: c[7] || "", desde: c[8] || PRIMER_DIA, hasta: c[9] || "", hora2: c[10] || "", cantidad2: num(c[11]), activa: c[12] !== "no" })).filter(r => r.nombre),
      dias,
      metas: h("Metas").filter(r => r.c[0] && r.c[1] && r.c[9] !== "borrada").map(({ f, c }) => ({ f, id: c[0], nombre: c[1], area: c[2] || "vida", tipo: c[3] || "numero", unidad: c[4] || "", objetivo: num(c[5]), limite: esFecha(c[7]) ? c[7] : ULTIMO_DIA, marzo: num(c[8]), estado: c[9] || "activa", orden: num(c[10]) || 99, porque: c[11] || "" })).sort((a, b) => a.orden - b.orden),
      pasos: h("Pasos").filter(r => r.c[1]).map(({ f, c }) => ({ f, meta: c[0], texto: c[1], hecho: c[2] || "", para: esFecha(c[3]) ? c[3] : "", orden: num(c[4]) || 99 })).sort((a, b) => a.orden - b.orden),
      avances: h("Avances").filter(r => r.c[1] && r.c[4] !== "borrada").map(({ f, c }) => ({ f, fecha: c[0], meta: c[1], cantidad: num(c[2]), nota: c[3] || "" })),
      ventas: h("Ventas").filter(r => r.c[2] && r.c[6] !== "borrada").map(({ f, c }) => ({ f, fecha: c[0], cliente: c[1] || "Sin nombre", tipo: c[2], precio: num(c[3]), cobrado: num(c[4]), nota: c[5] || "" })),
      libros: h("Libros").filter(r => r.c[0]).map(({ f, c }) => ({ f, titulo: c[0], autor: c[1] || "", paginas: num(c[2]), leidas: num(c[3]), terminado: c[4] || "" })),
      logros: h("Logros").filter(r => r.c[1] && r.c[4] !== "borrada").map(({ f, c }) => ({ f, fecha: c[0], texto: c[1], area: c[2] || "vida", origen: c[3] || "" })),
      errores: h("Errores").filter(r => r.c[1] && r.c[5] !== "borrada").map(({ f, c }) => ({ f, fecha: c[0], paso: c[1], aprendi: c[2] || "", distinto: c[3] || "", freno: c[4] || "" })),
      semanas: h("Semanas").map(({ f, c }) => ({ f, lunes: c[0], bien: c[1] || "", costo: c[2] || "", foco: c[3] || "" })),
      porque: aj.porque || "", abril: esFecha(aj.abril) ? aj.abril : "2027-04-01", principal: aj["meta principal"] || "", sumadas: num(aj["paginas sumadas"]),
    };
  };

  const filaDia = f => entre(PRIMER_DIA, f) + 2;
  const valor = (S, f, i) => { const v = S.dias[f]?.[i + 2]; return v === undefined || v === "" ? null : num(v); };
  const rutinasDe = (S, f) => {
    const l = letra(f), segunda = f >= S.abril;
    return S.rutinas.filter(r => r.activa && r.dias.includes(l) && f >= r.desde && (!r.hasta || f <= r.hasta)).map(r => {
      const cantidad = segunda && r.cantidad2 ? r.cantidad2 : r.cantidad, val = valor(S, f, r.i);
      return { ...r, hora: segunda && r.hora2 ? r.hora2 : r.hora, cantidad, val, hecha: (val || 0) >= cantidad };
    }).sort((a, b) => clave(a.hora) - clave(b.hora));
  };
  // Lo de un día: sus tareas y las atrasadas que se hicieron ese día
  const tareasDe = (S, f) => S.tareas.filter(t => t.fecha === f || (t.hecha === f && t.fecha < f)).sort((a, b) => clave(a.hora) - clave(b.hora) || b.imp - a.imp);
  const atrasadas = (S, h) => S.tareas.filter(t => t.fecha && t.fecha < h && !t.hecha).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  // Si f es hoy, también cuentan las atrasadas: son parte de lo que queda
  const puntos = (S, f, h) => {
    const todo = [...(f === h ? atrasadas(S, h).map(() => false) : []), ...tareasDe(S, f).map(t => !!t.hecha), ...rutinasDe(S, f).map(r => r.hecha)], hechas = todo.filter(Boolean).length;
    return { hechas, total: todo.length, nota: todo.length ? Math.round(hechas / todo.length * 100) : 0 };
  };
  // Días seguidos programados en los que no se hizo nada, sin contar hoy
  const sinHacer = (S, r, h) => {
    let n = 0;
    for (let f = suma(h, -1); f >= r.desde && n < 60; f = suma(f, -1)) if (r.dias.includes(letra(f))) { if ((valor(S, f, r.i) || 0) > 0) break; n++; }
    return n;
  };
  const racha = (S, r, h) => {
    let n = 0;
    for (let f = h; f >= r.desde && n < 400; f = suma(f, -1)) if (r.dias.includes(letra(f))) {
      const x = rutinasDe(S, f).find(y => y.i === r.i);
      if (x?.hecha) n++; else if (f !== h) break;
    }
    return n;
  };

  const DE_VENTAS = { webs: "web", auto: "auto" }, DE_RUTINA = ["gym", "dormir", "gastos"];
  const forma = m => m.tipo === "pasos" ? "pasos" : m.id === "facturar" || DE_VENTAS[m.id] ? "ventas" : m.id === "libros" ? "libros" : DE_RUTINA.includes(m.id) ? "rutina" : "avances";
  const meta = (S, m, h) => {
    const t = forma(m), mios = S.pasos.filter(p => p.meta === m.id);
    let llevas = 0, objetivo = m.objetivo;
    if (t === "pasos") { llevas = mios.filter(p => p.hecho).length; objetivo = mios.length; }
    else if (m.id === "facturar") llevas = S.ventas.reduce((s, v) => s + v.precio, 0);
    else if (t === "ventas") llevas = S.ventas.filter(v => v.tipo === DE_VENTAS[m.id]).length;
    else if (t === "libros") { llevas = S.libros.reduce((s, l) => s + l.leidas, 0); objetivo = S.libros.reduce((s, l) => s + l.paginas, 0); }
    else if (t === "rutina") { const is = S.rutinas.filter(r => r.meta === m.id).map(r => r.i); for (const f in S.dias) if (f >= INICIO) for (const i of is) if (valor(S, f, i) > 0) llevas++; }
    else llevas = S.avances.filter(a => a.meta === m.id).reduce((s, a) => s + a.cantidad, 0);
    const falta = Math.max(0, objetivo - llevas), pct = objetivo ? Math.max(0, Math.min(100, llevas / objetivo * 100)) : 0;
    const quedan = entre(h, m.limite), siguiente = mios.find(p => !p.hecho);
    let esperado = 0, ritmo = "", mal = false;
    if (objetivo && falta === 0) ritmo = "Conseguida";
    else if (t === "pasos") {
      mal = !!(siguiente?.para && siguiente.para < h);
      ritmo = !siguiente ? "Sin pasos todavía" : mal ? `Vas tarde con el paso del ${corta(siguiente.para)}` : siguiente.para ? `Siguiente paso, antes del ${corta(siguiente.para)}` : "Siguiente paso";
    } else if (h < INICIO) ritmo = "Empieza a contar el 1 de enero";
    else if (quedan < 0) { ritmo = `El plazo acabó el ${corta(m.limite)}`; mal = true; }
    else {
      const corte = "2027-03-31", tramo = (a, b) => Math.max(0, Math.min(1, entre(a, h) / Math.max(1, entre(a, b))));
      esperado = m.marzo && m.limite > corte ? (h <= corte ? m.marzo * tramo(INICIO, corte) : m.marzo + (objetivo - m.marzo) * tramo(corte, m.limite)) : objetivo * tramo(INICIO, m.limite);
      const atras = m.unidad === "€" ? Math.round(esperado - llevas) : Math.floor(esperado - llevas);
      mal = atras >= 1 && atras > objetivo * .01;
      ritmo = mal ? `Vas ${uni(atras, m.unidad)} por detrás` : "Vas a tiempo";
    }
    const alMes = falta && quedan > 0 ? falta / Math.max(1, quedan / 30.4) : 0;
    return { ...m, forma: t, llevas, objetivo, falta, pct, esperado, ritmo, mal, quedan, siguiente, pasos: mios, alMes };
  };
  const metas = (S, h) => S.metas.map(m => meta(S, m, h));
  const cobros = S => S.ventas.filter(v => v.cobrado < v.precio).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  const libroActual = S => S.libros.find(l => !l.terminado && l.leidas < l.paginas) || null;
  const frenosRepetidos = (S, h) => {
    const n = {};
    for (const e of S.errores) if (e.freno && esFecha(e.fecha) && entre(e.fecha, h) <= 30 && e.fecha <= h) n[e.freno] = (n[e.freno] || 0) + 1;
    return Object.entries(n).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]);
  };
  const semana = (S, l, h) => {
    const fs = Array.from({ length: 7 }, (_, i) => suma(l, i)), fin = fs[6], en = t => t >= l && t <= fin;
    const ps = fs.map(f => ({ f, ...puntos(S, f) })), pasados = ps.filter(p => p.f <= h && p.total);
    const cuenta = id => { const r = S.rutinas.filter(x => x.id === id); return fs.reduce((s, f) => s + r.reduce((q, x) => q + (valor(S, f, x.i) || 0), 0), 0); };
    return {
      dias: ps, media: pasados.length ? Math.round(pasados.reduce((s, p) => s + p.nota, 0) / pasados.length) : 0,
      hechas: S.tareas.filter(t => en(t.hecha)).length, quedan: S.tareas.filter(t => en(t.fecha) && !t.hecha).length,
      vendido: S.ventas.filter(v => en(v.fecha)).reduce((s, v) => s + v.precio, 0), ventas: S.ventas.filter(v => en(v.fecha)).length,
      ahorrado: S.avances.filter(a => a.meta === "ahorro" && en(a.fecha)).reduce((s, a) => s + a.cantidad, 0),
      contactos: cuenta("clientes"), gym: cuenta("gym"), horas: cuenta("mio") + cuenta("miofinde"),
    };
  };

  // Una frase clara y directa: lo más urgente primero
  const aviso = (S, h) => {
    const p = puntos(S, h, h), debe = cobros(S).find(v => esFecha(v.fecha) && entre(v.fecha, h) >= 7);
    if (debe) return { t: `${debe.cliente} te debe ${euros(debe.precio - debe.cobrado)} desde hace ${entre(debe.fecha, h)} días. Reclámalo hoy.`, ir: "cobros" };
    const cli = S.rutinas.find(r => r.id === "clientes"), hoyCli = rutinasDe(S, h).find(r => r.id === "clientes");
    if (cli && hoyCli && !hoyCli.val) { const n = sinHacer(S, cli, h); if (n >= 2) return { t: `Llevas ${n} días sin buscar clientes. Hoy, ${hoyCli.cantidad} contactos.` }; }
    const vieja = atrasadas(S, h)[0];
    if (vieja && entre(vieja.fecha, h) >= 3) return { t: `«${vieja.texto}» lleva ${entre(vieja.fecha, h)} días esperando. Hazla hoy, cámbiala de día o bórrala.`, tarea: vieja.f };
    const ms = metas(S, h).filter(m => m.estado === "activa" && m.mal), peor = ms.find(m => m.id === S.principal) || ms[0];
    if (peor && h >= "2027-01-15") return { t: `${peor.nombre}: ${peor.ritmo[0].toLowerCase() + peor.ritmo.slice(1)}.` + (peor.forma !== "pasos" && peor.alMes ? ` Te tocan ${uni(Math.ceil(peor.alMes), peor.unidad)} al mes.` : ""), meta: peor.id };
    const fr = frenosRepetidos(S, h)[0];
    if (fr) return { t: `«${fr[0]}» se ha repetido ${fr[1]} veces en 30 días. Mira qué dijiste que harías distinto.`, ir: "errores" };
    if (p.total && p.hechas === p.total) return { t: "Todo hecho. Hoy has cumplido." };
    const primera = dificil(S, h);
    if (primera) return { t: `Te quedan ${p.total - p.hechas} de ${p.total}. Empieza por «${primera.texto}».`, tarea: primera.f };
    return { t: p.total ? (p.total - p.hechas === 1 ? "Te queda 1 cosa. Termínala." : `Te quedan ${p.total - p.hechas} de ${p.total}.`) : "Hoy no hay nada apuntado. Pon al menos una cosa importante." };
  };
  const dificil = (S, f) => { const t = tareasDe(S, f).filter(x => !x.hecha); return t.find(x => x.imp) || null; };
  // ¿Falta contestar si anoche se acostó a su hora?
  const anoche = (S, h) => { const a = suma(h, -1), r = rutinasDe(S, a).find(x => x.id === "cama"); return r && r.val === null ? { f: a, r } : null; };

  return { DIAS, MESES, INICIO, PRIMER_DIA, ULTIMO_DIA, txt, hoy, esFecha, fecha, suma, entre, letra, lunes, larga, corta, num, cifra, euros, uni, singular, clave, leer, filaDia, valor, rutinasDe, tareasDe, atrasadas, puntos, sinHacer, racha, meta, metas, cobros, libroActual, frenosRepetidos, semana, aviso, dificil, anoche };
})();
