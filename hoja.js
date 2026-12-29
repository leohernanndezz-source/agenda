// Lee y guarda en la hoja de Google «Agenda 2027», con la cuenta de quien abre la página.
// Cada cambio se ve al momento, entra en una cola y se envía de uno en uno. La cola sobrevive a un cierre.
globalThis.Hoja = (() => {
  const ID = "", SRV = "Google Sheets";
  const PEQUENAS = { Rutinas: "A2:N23", Metas: "A2:L40", Pasos: "A2:E300", Avances: "A2:E", Ventas: "A2:G", Libros: "A2:E60", Logros: "A2:E", Errores: "A2:F", Semanas: "A2:D54", Ajustes: "A2:B30" };
  const GRANDES = { Tareas: "A2:J", Dias: "A2:X370" };
  const GUARDA = "agenda2027.v1";
  let mcp, bruto = null, cola = [], enviando = false, leyendo = false, version = 0, repetir = false, reloj = 0, intentos = 0, temporal = 0;
  const est = { fase: "cargando", error: null, guardando: 0, leida: 0 };
  const oyentes = new Set();
  const avisar = () => { est.guardando = cola.length; oyentes.forEach(f => f()); };
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify({ bruto, cola, leida: est.leida })); } catch {} };
  try { const g = JSON.parse(localStorage.getItem(GUARDA) || "null"); if (g?.bruto) { bruto = g.bruto; cola = (g.cola || []).map(o => ({ ...o, duda: o.k === "n" && o.duda })); est.leida = g.leida || 0; est.fase = "guardada"; } } catch {}

  const col = n => String.fromCharCode(65 + n);
  const visible = v => v && typeof v === "object" ? "0" : v === null || v === undefined ? "" : String(v);
  const celda = v => v && typeof v === "object" ? v.formula : typeof v === "string" && /^[=+']/.test(v) ? "'" + v : v ?? "";
  const cuerpo = r => { let p = r?.payload ?? r?.structuredContent; if (typeof p === "string") p = JSON.parse(p); if (p && p.content && !Array.isArray(p.content)) p = p.content; if (!p || typeof p !== "object") throw { code: "forma", message: "Google ha contestado algo que no entiendo." }; return p; };
  const llamar = async (tool, input) => cuerpo(await mcp.callTool(SRV, tool, { spreadsheetId: ID, ...input }));

  // Datos leídos con los cambios pendientes encima
  const filas = () => {
    const r = {};
    for (const h in { ...GRANDES, ...PEQUENAS }) r[h] = (bruto?.[h] || []).map((c, i) => ({ f: i + 2, c: [...c] }));
    for (const o of cola) {
      if (o.k === "n") { r[o.h].push({ f: o.f, c: o.c.map(visible) }); continue; }
      let x = r[o.h].find(y => y.f === o.f);
      if (!x && typeof o.f === "number") { while (r[o.h].length < o.f - 1) r[o.h].push({ f: r[o.h].length + 2, c: [] }); x = r[o.h].find(y => y.f === o.f); }
      if (x) o.vs.forEach((v, i) => { while (x.c.length < o.col + i) x.c.push(""); x.c[o.col + i] = visible(v); });
    }
    return r;
  };
  const ponerEnBruto = (h, f, c0, vs) => { const t = bruto[h] ??= []; while (t.length < f - 1) t.push([]); const x = t[f - 2]; vs.forEach((v, i) => { while (x.length < c0 + i) x.push(""); x[c0 + i] = visible(v); }); };

  const leer = async () => {
    if (!mcp) return;
    if (leyendo || enviando) { repetir = true; return; }
    leyendo = true;
    const v = version;
    try {
      const [chicas, ...g] = await Promise.all([
        llamar("get_spreadsheet", { includeGridData: true, ranges: Object.entries(PEQUENAS).map(([h, r]) => `${h}!${r}`), fields: ["sheets.properties.title", "sheets.data.rowData.values.formattedValue"] }),
        ...Object.entries(GRANDES).map(([h, r]) => llamar("get_values", { range: `${h}!${r}` })),
      ]);
      const n = {};
      if (!Array.isArray(chicas.sheets)) throw { code: "forma", message: "Falta información en la respuesta de Google." };
      for (const s of chicas.sheets) n[s.properties.title] = (s.data?.[0]?.rowData || []).map(f => (f.values || []).map(c => c.formattedValue ?? ""));
      Object.keys(GRANDES).forEach((h, i) => { if (!g[i].range) throw { code: "forma", message: "Falta información en la respuesta de Google." }; n[h] = g[i].values || []; });
      if (v !== version) { repetir = true; return; }           // se guardó algo mientras leía: esa lectura ya es vieja
      // Una fila nueva cuyo envío quedó en duda: si ya está en la hoja, no se repite
      for (const o of cola.filter(o => o.duda)) {
        const igual = c => o.c.every((x, i) => visible(x) === (c[i] ?? "") || typeof x === "number" && Calc.num(c[i]) === x || x && typeof x === "object");
        const i = n[o.h].findIndex((c, k) => k >= (bruto?.[o.h]?.length || 0) && igual(c));
        if (i >= 0) { colocada(o, i + 2); cola = cola.filter(x => x !== o); } else o.duda = false;
      }
      bruto = n; est.leida = Date.now(); est.fase = "lista";
      if (!cola.length || est.error?.lectura) est.error = null;
      guardar();
    } catch (e) { if (est.fase === "cargando") est.fase = "error"; est.error = { ...explicar(e), lectura: true }; }
    finally { leyendo = false; avisar(); if (repetir) { repetir = false; setTimeout(leer, 400); } if (cola.length && !est.error) enviar(); }
  };
  const colocada = (o, fila) => { for (const x of cola) if (x.f === o.f && x !== o) x.f = fila; movidas.set(o.f, fila); };
  const movidas = new Map();

  const enviar = async () => {
    if (!mcp || enviando || leyendo || !cola.length) return;
    if (cola[0].duda) return leer();
    enviando = true;
    const o = cola[0]; o.va = true;
    try {
      if (o.k === "r" && typeof (movidas.get(o.f) ?? o.f) !== "number") { cola = cola.filter(x => x !== o); repetir = true; return; }   // su fila nunca llegó a la hoja
      if (o.k === "r") {
        const f = movidas.get(o.f) ?? o.f;
        await llamar("update_values", { range: `${o.h}!${col(o.col)}${f}:${col(o.col + o.vs.length - 1)}${f}`, values: [o.vs.map(celda)] });
        ponerEnBruto(o.h, f, o.col, o.vs);
      } else {
        const r = await llamar("append_values", { range: `${o.h}!A1:${col(o.c.length - 1)}1`, values: [o.c.map(celda)] });
        const f = Number(/![A-Z]+(\d+)/.exec(r.updates?.updatedRange || "")?.[1]);
        if (f) { ponerEnBruto(o.h, f, 0, o.c); colocada(o, f); } else repetir = true;
      }
      cola = cola.filter(x => x !== o); version++; intentos = 0; est.error = null;
    } catch (e) {
      o.va = false; intentos++;
      if (o.k === "n" && ["server_unavailable", "upstream_error", "cancelled", "response_too_large", "forma"].includes(e?.code)) o.duda = true;
      est.error = explicar(e);
      if (e?.retryable && intentos < 4) { clearTimeout(reloj); reloj = setTimeout(() => { est.error = null; enviar(); }, e.retryAfterMs || 2000 * intentos); }
    } finally {
      enviando = false; guardar(); avisar();
      if (repetir) { repetir = false; leer(); } else if (cola.length && !est.error) enviar();
    }
  };

  const explicar = e => {
    const c = e?.code || "?", m = String(e?.message || "").slice(0, 160);
    if (["approval_required", "consent_required", "not_in_manifest"].includes(c)) return { t: "Falta tu permiso para usar la hoja de Google.", b: "Dar permiso" };
    if (c === "needs_reauth") return { t: "Google ha cerrado la sesión. Vuelve a conectar «Google Sheets» en los ajustes de Claude, en Conectores.", b: "Ya está" };
    if (["server_not_connected", "server_not_found"].includes(c)) return { t: "«Google Sheets» no está conectado en esta cuenta de Claude. Actívalo en Ajustes, en Conectores.", b: "Ya está" };
    if (c === "selection_required") return { t: "Tienes dos conexiones de Google Sheets. Elige una cuando Claude te lo pregunte.", b: "Reintentar" };
    if (["server_unavailable", "rate_limited", "upstream_error"].includes(c)) return { t: "Google no contesta ahora. Lo que apuntes se queda guardado aquí y se enviará después.", b: "Reintentar" };
    if (c === "blocked_by_policy") return { t: "Esta cuenta no deja usar Google Sheets desde aquí.", b: "Reintentar" };
    return { t: "No se ha podido completar. " + m, b: "Reintentar" };
  };

  const conectar = async () => {
    if (mcp === undefined) { const c = globalThis.claude; mcp = c?.use ? await c.use("mcp").catch(() => null) : null; }
    if (!mcp) { mcp = undefined; est.fase = bruto ? "guardada" : "error"; est.error = { t: bruto ? "Sin conexión con tu hoja. Ves lo último guardado en este aparato." : "Abre la agenda desde Claude, con tu cuenta, para ver tus datos.", b: "Reintentar" }; return avisar(); }
    await leer();
  };
  // Cambia celdas seguidas de una fila / añade una fila nueva
  const poner = (h, f, c0, vs) => {
    f = movidas.get(f) ?? f;
    const ya = cola.find(o => o.k === "r" && !o.va && o.h === h && o.f === f && o.col === c0 && o.vs.length === vs.length);
    if (ya) ya.vs = vs; else cola.push({ k: "r", h, f, col: c0, vs });
    trasCambio();
  };
  const anadir = (h, c) => { const f = `t${Date.now()}.${temporal++}`; cola.push({ k: "n", h, f, c }); trasCambio(); return f; };
  let agrupado = 0;
  const trasCambio = () => { guardar(); avisar(); clearTimeout(agrupado); agrupado = setTimeout(() => { if (!est.error || est.error.lectura) enviar(); }, 250); };
  const reintentar = () => { est.error = null; intentos = 0; avisar(); if (!mcp) return conectar(); return cola.length ? enviar() : leer(); };
  const descartar = () => { cola.shift(); est.error = null; guardar(); avisar(); leer(); };

  setInterval(() => { if (document.visibilityState === "visible" || globalThis.enEscritorio) leer(); }, 90000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - est.leida > 15000) mcp ? leer() : conectar(); });
  return { ID, est, filas, conectar, leer, poner, anadir, reintentar, descartar, fila: f => movidas.get(f) ?? f, alCambiar: f => oyentes.add(f), hayDatos: () => !!bruto };
})();
