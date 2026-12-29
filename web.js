// La agenda con dirección propia: pone la entrada con código y hace de puente entre hoja.js y el script de la hoja (Codigo.gs).
globalThis.Web = (() => {
  const API = "https://script.google.com/macros/s/AKfycbw-mPeCB9iya3YXWazOhjJNSSeFiz_TUXy-_y4xHHiwp19-CbaVSniDZmgERT5Cmvej/exec", LLAVE = "agenda2027.llave", FRENOS = "agenda2027.frenos", DATOS = "agenda2027.v1";
  const saca = k => { try { return localStorage.getItem(k); } catch { return null; } }, mete = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const suelta = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), dentroDeOtra = ios && !suelta && !/Safari\//.test(navigator.userAgent);
  const fallo = (code, message = "", retryable = false) => Object.assign(new Error(message), { code, retryable });
  let llave = saca(LLAVE), frenos = ["Otro"], abrir, dentro;
  try { frenos = JSON.parse(saca(FRENOS)) || frenos; } catch {}
  const espera = () => { dentro = new Promise(r => { abrir = r; }); };
  espera(); if (llave) abrir();

  const pide = async (cuerpo, ms = 30000) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(API, { method: "POST", body: JSON.stringify(cuerpo), headers: { "content-type": "text/plain;charset=utf-8" }, credentials: "omit", referrerPolicy: "no-referrer", signal: c.signal });
      const j = await r.json(); if (!r.ok || !j || typeof j !== "object") throw 0; return j;
    } catch { throw fallo("server_unavailable", "sin respuesta", true); } finally { clearTimeout(t); }
  };

  // Lo que se pide a la vez va en un solo viaje
  let lote = null;
  const manda = op => {
    if (!lote) { const ops = []; lote = { ops, va: Promise.resolve().then(() => { lote = null; return opera(ops); }) }; }
    const l = lote, i = l.ops.push(op) - 1;
    return l.va.then(r => { const x = r[i]; if (!x || x.mal) throw fallo("tool_error", x?.mal || "respuesta incompleta"); return x; });
  };
  const opera = async ops => {
    await dentro;
    const con = llave, r = await pide({ a: "hoja", llave: con, ops });
    if (r.error === "entrar") { if (llave === con) { llave = null; mete(LLAVE, null); espera(); pinta(); } return opera(ops); }
    if (r.error === "ocupado") throw fallo("rate_limited", "", true);
    if (r.error || !Array.isArray(r.r)) throw fallo("upstream_error", r.error || "");
    if (Array.isArray(r.frenos)) { frenos = r.frenos; mete(FRENOS, JSON.stringify(frenos)); }
    return r.r;
  };
  const USA = {
    get_values: async i => { const v = (await manda({ lee: [i.range] })).v[0]; return v.length ? { range: i.range, values: v } : { range: i.range }; },
    get_spreadsheet: async i => { const { v } = await manda({ lee: i.ranges }); return { sheets: i.ranges.map((r, n) => ({ properties: { title: r.split("!")[0] }, data: [{ rowData: v[n].map(f => ({ values: f.map(x => ({ formattedValue: x })) })) }] })) }; },
    update_values: async i => { await manda({ pon: i.range, v: i.values[0] }); return { status: "success" }; },
    append_values: async i => { const h = i.range.split("!")[0], { fila } = await manda({ anade: h, v: i.values[0] }); return { updates: { updatedRange: `${h}!A${fila}` } }; },
  };
  const mcp = { callTool: async (_, tool, i) => ({ payload: await USA[tool](i) }) };
  globalThis.claude = { use: async n => n === "mcp" ? mcp : null };

  // ---------- pantallas de antes de entrar ----------
  const puerta = document.getElementById("puerta"), ERR = {
    mal: "Ese código no es. Míralo otra vez.", caducado: "Ese código ya no vale. Pide otro.", espera: "Te lo acabo de mandar. Espera un minuto antes de pedir otro.",
    muchos: "Demasiados intentos. Prueba dentro de una hora.", ocupado: "Está ocupado. Prueba otra vez.",
  };
  let paso = ios && !suelta && !llave ? "icono" : "pedir", ocupado = false, error = "";
  const compartir = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5v10h14V11h-1"/></svg>`, puntos = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/></svg>`, cuadro = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8"/></svg>`;
  const PASOS = {
    icono: () => dentroDeOtra
      ? `<h1>Ábrela en Safari</h1><p>Aquí no se puede poner el icono. Copia la dirección y pégala en Safari.</p><button type="button" class="bot" data-w="copiar">Copiar la dirección</button><button type="button" class="enlace" data-w="seguir">Usarla aquí</button>`
      : `<h1>Ponla en tu iPhone</h1><ol><li><i>${puntos}</i><span>Pulsa los <b>tres puntos</b> y luego <b>Compartir</b> ${compartir}</span></li><li><i>${cuadro}</i><span>Baja y pulsa <b>Añadir a pantalla de inicio</b></span></li><li><i class="logo"><img src="icono-192.png" alt=""></i><span>Abre el icono nuevo</span></li></ol><button type="button" class="enlace" data-w="seguir">Usarla aquí sin icono</button>`,
    pedir: () => `<img class="marca" src="icono-192.png" alt=""><h1>Mi agenda</h1><p>Te mando un código a tu correo. Solo hace falta la primera vez.</p><button type="button" class="bot" data-w="pedir" ${ocupado ? "disabled" : ""}>${ocupado ? "Enviando…" : "Enviarme el código"}</button>`,
    codigo: () => `<h1>Escribe el código</h1><p>Está en tu correo. Vale 10 minutos.</p><form novalidate><input id="codigo" name="codigo" aria-label="Código de 6 cifras" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" placeholder="000000" ${ocupado ? "readonly" : ""}><button class="bot" ${ocupado ? "disabled" : ""}>${ocupado ? "Entrando…" : "Entrar"}</button></form><button type="button" class="enlace" data-w="pedir" ${ocupado ? "disabled" : ""}>Mandarme otro</button>`,
  };
  const pinta = () => {
    const fuera = !llave; document.body.classList.toggle("fuera", fuera); puerta.hidden = !fuera;
    if (!fuera) { puerta.innerHTML = ""; return; }
    const antes = puerta.querySelector("#codigo")?.value || "";
    puerta.innerHTML = `<div>${PASOS[paso]()}<p class="fallo" role="alert"></p></div>`; puerta.querySelector(".fallo").textContent = error;
    const c = puerta.querySelector("#codigo"); if (c) { c.value = antes; if (!ocupado) c.focus(); }
  };
  const haz = async (cuerpo, bien) => {
    if (ocupado) return; ocupado = true; error = ""; pinta();
    let r; try { r = await pide(cuerpo); } catch { r = { error: "red" }; }
    ocupado = false;
    if (r.ok) bien(r); else { error = ERR[r.error] || "No hay conexión. Prueba otra vez."; if (r.error === "espera") paso = "codigo"; if (["mal", "caducado"].includes(r.error)) { const c = puerta.querySelector("#codigo"); if (c) c.value = ""; } }
    pinta();
  };
  const entrar = codigo => /^\d{6}$/.test(codigo) ? haz({ a: "entrar", codigo }, r => { llave = r.llave; mete(LLAVE, llave); paso = "pedir"; abrir(); }) : (error = "Son 6 cifras.", pinta());
  const W = {
    seguir: () => { paso = "pedir"; pinta(); }, pedir: () => haz({ a: "codigo" }, () => { paso = "codigo"; }),
    copiar: async b => { try { await navigator.clipboard.writeText(location.origin + location.pathname); b.textContent = "Copiada"; } catch { error = location.origin + location.pathname; pinta(); } },
  };
  puerta.addEventListener("click", ev => { const b = ev.target.closest("[data-w]"); if (b && !b.disabled) W[b.dataset.w](b); });
  puerta.addEventListener("submit", ev => { ev.preventDefault(); entrar(puerta.querySelector("#codigo").value.replace(/\D/g, "")); });
  puerta.addEventListener("input", ev => { const v = ev.target.value.replace(/\D/g, ""); if (v !== ev.target.value) ev.target.value = v; if (v.length === 6) entrar(v); });
  const salir = async () => {
    if (Hoja.est.guardando) return App.avisa("Espera: hay cambios sin guardar.");
    const l = llave; llave = null; for (const k of [LLAVE, FRENOS, DATOS]) mete(k, null);
    await pide({ a: "salir", llave: l }, 6000).catch(() => {}); location.reload();
  };

  if (top !== self) document.documentElement.hidden = true;   // nadie puede meterla dentro de otra página
  else pinta();
  if ("serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js").catch(() => {});
  return { frenos: () => frenos, salir };
})();
