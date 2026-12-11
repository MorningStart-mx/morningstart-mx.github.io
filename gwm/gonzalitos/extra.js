/* Secciones nuevas: Unidades en agencia, Mantenimientos (asesor de servicio) y Seguros (gerente de financiamiento) */
window.XTRA = (() => {
  const KS = ['srv', 'mant', 'seg'];
  let U = null, G = null, cargU = 0, cargG = 0, who = '', filt = {srv: '', mant: 'mes', mm: '', mq: '', vm: '', seg: 'pend', q: '', abierto: ''};
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const hoy = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0') };
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const loc = s => { s = String(s); if (s.length > 10 && s.includes('T')) { const t = new Date(s); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0') } return s.slice(0, 10) };
  const fd = s => { if (!s) return '—'; const p = loc(s).split('-'); return +p[2] + ' ' + MES[+p[1] - 1] + ' ' + p[0] };
  const dias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const addM = (f, n) => { const p = f.split('-').map(Number); let m = p[1] - 1 + n; const y = p[0] + Math.floor(m / 12); m = ((m % 12) + 12) % 12; const dd = Math.min(p[2], new Date(y, m + 1, 0).getDate()); return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0') };
  const ciclo = u => { const H = (u.mant && u.mant.hist) || [], b = H.length ? H[H.length - 1] : u.fac.fecha, v = addM(b, 6), gar = addM(u.fac.fecha, 84); return {hist: H, base: b, vence: v, aviso: addM(v, -1), n: H.length + 1, gar, fin: v > gar, baja: (u.mant && u.mant.baja) || '', activo: !(u.mant && u.mant.baja) && v <= gar} };
  const dM = (s, y) => { const p = loc(s).split('-'); return p[2] + '/' + MES[+p[1] - 1].toUpperCase() + (y || p[0] !== hoy().slice(0, 4) ? '/' + p[0].slice(2) : '') };
  const $m = c => '$' + (Number(c || 0) / 100).toLocaleString('es-MX', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const sv = (p, z) => '<svg width="' + (z || 18) + '" height="' + (z || 18) + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const I = {
    chk: sv('<circle cx="10" cy="10" r="7.5"/><path d="M6.6 10.2l2.3 2.3 4.6-4.8"/>', 22),
    pdf: sv('<path d="M5 2.5h7l4 4v11H5zM12 2.5v4h4"/><path d="M7.5 13.5h5M7.5 10.5h5"/>'),
    tel: sv('<path d="M5 3h3l1.5 4-2 1.2a10 10 0 0 0 4.3 4.3L13 10.5l4 1.5v3a2 2 0 0 1-2 2A14 14 0 0 1 3 5a2 2 0 0 1 2-2z"/>'),
    wa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2l-.4-.2z"/></svg>',
    mail: sv('<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="M3 5.5l7 5 7-5"/>'),
    x: sv('<path d="M5 5l10 10M15 5L5 15"/>'),
    undo: sv('<path d="M7 6L3.5 9.5 7 13"/><path d="M4 9.5h8a4.5 4.5 0 0 1 0 9H9"/>'),
    pen: sv('<path d="M4 14.5V16h1.5L14 7.5 12.5 6zM12.5 6l1.5-1.5 1.5 1.5L14 7.5"/>', 16),
    plus: sv('<path d="M10 4v12M4 10h12"/>'),
    srch: sv('<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>'),
    chev: sv('<path d="M7 5l5 5-5 5"/>', 16)
  };
  const css = `<style id="xcss">
  .xw{display:flex;flex-direction:column;gap:14px}.xh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.xh h3{margin:0;font-size:20px;flex:1}
  .xsub{color:#64748b;font-size:13.5px;margin:-6px 0 0}.xseg{display:inline-flex;background:#f1f5f9;border-radius:11px;padding:3px}.xseg button{border:0;background:none;padding:7px 13px;border-radius:9px;font:600 13px inherit;color:#475569;cursor:pointer}.xseg button.on{background:#fff;color:#0f1b2d;box-shadow:0 1px 3px #0002}.xseg em{font-style:normal;color:#94a3b8;margin-left:4px}
  .xs{display:flex;align-items:center;gap:8px;background:#f1f5f9;border-radius:11px;padding:0 12px;min-width:200px;flex:1;max-width:340px;color:#64748b}.xs input{border:0;background:none;padding:10px 0;font:inherit;font-size:15px;flex:1;outline:0;color:#0f1b2d}
  .xl{display:flex;flex-direction:column;gap:8px}.xc{border:1px solid #e2e8f0;border-radius:14px;background:#fff;overflow:hidden}.xr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;cursor:pointer}
  .xr b{display:block;font-size:15px}.xr small{color:#64748b;font-size:12.5px;display:block}.xmono{font-family:ui-monospace,Menlo,monospace;font-size:12px!important}
  .xtag{display:inline-block;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}.t-v{background:#dcfce7;color:#166534}.t-a{background:#fef3c7;color:#92400e}.t-r{background:#fee2e2;color:#991b1b}.t-g{background:#f1f5f9;color:#475569}.t-b{background:#e0e7ff;color:#3730a3}
  .xd{border-top:1px solid #eef2f7;padding:12px 14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 18px;background:#fafbfd}.xd div small{display:block;color:#94a3b8;font-size:11.5px;font-weight:600}.xd div b{font-size:14px}
  .xacc{grid-column:1/-1;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:9px 12px;font-size:14px}.xacc small{color:#9a3412!important}
  .xbt{display:inline-flex;align-items:center;gap:6px;border:1px solid #e2e8f0;background:#fff;border-radius:10px;padding:7px 12px;font:600 13px inherit;cursor:pointer;color:#0f1b2d}
  .xok{width:40px;height:40px;border-radius:50%;border:1.5px dashed #94a3b8;background:#fff;color:#94a3b8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex:none}.xok.on{border:0;background:#16a34a;color:#fff}
  .xemp{color:#64748b;padding:18px 4px}.xnote{font-size:12px;color:#94a3b8}.xtot{display:flex;gap:10px;flex-wrap:wrap}.xtot div{background:#f8fafc;border-radius:12px;padding:10px 14px;min-width:140px}.xtot b{font-size:20px;display:block}.xtot small{color:#64748b}
  .xbar{height:6px;border-radius:9px;background:#eef2f7;overflow:hidden;margin-top:6px}.xbar i{display:block;height:100%;background:#0f1b2d}
  @media(max-width:700px){.xr{grid-template-columns:minmax(0,1fr) auto}.xr>.x2{grid-column:1/-1;order:3}}
  </style>`;
  const api2 = (n, ...a) => api(n, sess.token, ...a);
  const refrescaU = () => { cargaU(true).then(() => { try { HOME.ref() } catch (z) {} }).catch(() => {}) };
  async function cargaU(f) { if (U && !f && Date.now() - cargU < 20000) return U; U = await api2('apiSrvUnidades'); cargU = Date.now(); return U }
  async function cargaG(f) { if (G && !f && Date.now() - cargG < 20000) return G; G = await api2('apiSegLista'); cargG = Date.now(); return G }
  function estM(u) { if (!u.mant) return ['Falta factura PDF', 't-r', 9]; const c = ciclo(u), h = hoy(); if (c.baja) return ['Ya no viene desde ' + dM(c.baja), 't-g', 8]; if (c.fin) return ['Garantía terminada', 't-g', 7]; const n = dias(h, c.vence); if (n < 0) return ['Vencido hace ' + (-n) + ' día' + (n === -1 ? '' : 's'), 't-r', 0]; if (c.aviso <= h) return [n === 0 ? 'Contactar · es hoy' : n === 1 ? 'Contactar · es mañana' : 'Contactar · faltan ' + n + ' días', 't-a', 1]; return ['Faltan ' + n + ' días', 't-g', 2] }
  const sinP = u => !u.fac || !u.fac.pdf, vinF = u => (u.fac && u.fac.serie) || u.serie, malS = u => u.fac && u.fac.pdf && u.fac.serie && u.serie && u.fac.serie !== u.serie;
  const ROJO = t => '<div style="grid-column:1/-1;display:flex;gap:10px;align-items:flex-start;background:#fef2f2;border:1.5px solid #ef4444;border-left:6px solid #dc2626;border-radius:10px;padding:10px 12px;color:#991b1b;font-size:13px"><b style="flex:none;width:24px;height:24px;border-radius:50%;background:#dc2626;color:#fff;display:grid;place-items:center">!</b><div>' + t + '</div></div>';
  /* ===== Unidades en agencia ===== */
  function srvHTML() {
    const q = filt.q.toLowerCase(), h = hoy(), L = (U || []).filter(u => !u.hist).filter(u => !q || [u.cliente, u.unidad, u.serie, u.asesor].join(' ').toLowerCase().includes(q));
    return css + '<div class="xw"><div class="xh"><h3>Unidades en agencia</h3><label class="xs">' + I.srch + '<input data-x="q" placeholder="Buscar cliente, unidad o serie" value="' + e(filt.q) + '"></label></div>' +
      '<p class="xsub">Cuando Previas marca que la unidad ya llegó de la bodega, aparece aquí con su factura y los accesorios que lleva, para que programes la instalación.</p>' +
      (U ? (L.length ? '<div class="xl">' + L.map(u => {
        const op = filt.abierto === u.id, nueva = dias(loc(u.llego), h) <= 2;
        const ft = window.FOTO_AUTO && FOTO_AUTO(u.unidad, u.color);
        return '<div class="xc"><div class="xr" data-x="ab" data-id="' + e(u.id) + '"><div style="display:flex;gap:12px;align-items:center">' + (ft ? '<img src="' + ft + '" alt="" style="width:96px;height:48px;object-fit:contain;flex:none">' : '') + '<div><b>' + e(u.unidad) + ' · ' + e(u.cliente) + '</b><small class="xmono">' + e([u.color, vinF(u)].filter(Boolean).join(' · ')) + '</small></div></div>' +
          '<div class="x2"><small>Llegó ' + fd(u.llego) + ' · entrega ' + fd(u.ent) + '</small><small>' + (sinP(u) ? '<b style="display:inline;font-size:12.5px;color:#b91c1c">No instalar: falta la factura</b>' : u.acc ? 'Accesorios: <b style="display:inline;font-size:12.5px;color:#9a3412">' + e(u.acc) + '</b>' : 'Sin accesorios') + '</small></div>' +
          '<div style="display:flex;gap:6px;align-items:center">' + (sinP(u) ? '<span class="xtag t-r">Sin factura PDF</span>' : malS(u) ? '<span class="xtag t-r">Serie no coincide</span>' : '') + (nueva ? '<span class="xtag t-b">Nueva</span>' : '') + (u.ej ? '<span class="xtag t-g">Ejemplo</span>' : '') + I.chev + '</div></div>' +
          (op ? '<div class="xd">' + (sinP(u) ? ROJO('<b style="display:block;font-size:14px;margin-bottom:2px">Falta el PDF de la factura</b>No se instalan accesorios ni se programa el servicio hasta que el asesor (' + e(u.asesor) + ') suba la factura en Facturas.') : malS(u) ? ROJO('<b style="display:block;font-size:14px;margin-bottom:2px">La serie de la factura no coincide con la bitácora</b>Factura: <b class="xmono" style="display:inline">' + e(u.fac.serie) + '</b> · Bitácora: <b class="xmono" style="display:inline">' + e(u.serie) + '</b>. Revisa la unidad antes de instalar.') : '') +
            '<div class="xacc"><small>ACCESORIOS POR INSTALAR</small><b>' + e(u.acc || 'Ninguno') + '</b></div>' +
            '<div><small>UNIDAD</small><b>' + e(u.fac && u.fac.unidad || u.unidad) + '</b></div><div><small>COLOR</small><b>' + e(u.color) + '</b></div><div><small>' + (sinP(u) ? 'SERIE (DE LA BITÁCORA)' : 'SERIE (DE LA FACTURA)') + '</small><b class="xmono">' + e(vinF(u)) + '</b></div>' +
            '<div><small>CLIENTE</small><b>' + e(u.cliente) + '</b></div><div><small>ASESOR DE VENTAS</small><b>' + e(u.asesor) + '</b></div><div><small>ENTREGA</small><b>' + fd(u.ent) + '</b></div>' +
            (!sinP(u) ? '<div><small>FACTURA</small><b>' + e(u.fac.noFactura || u.fac.folio) + '</b></div><div><small>FECHA DE FACTURA</small><b>' + fd(u.fac.fecha) + '</b></div><div><small>SERVICIO DE 6 MESES</small><b>' + fd(ciclo(u).vence) + '</b></div>' +
              '<div style="grid-column:1/-1"><button class="xbt" data-x="pdf" data-id="' + e(u.id) + '">' + I.pdf + 'Ver factura PDF</button></div>' : '') + '</div>' : '') + '</div>'
      }).join('') + '</div>' : '<div class="xemp">No hay unidades con ese filtro.</div>') : '<div class="xemp">Cargando…</div>') + '</div>';
  }
  /* ===== Mantenimientos ===== */
  const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const mesN = k => MESL[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4), mesC = k => MES[+k.slice(5, 7) - 1] + (k.slice(0, 4) !== hoy().slice(0, 4) ? ' ' + k.slice(2, 4) : '');
  const telF = t => { t = String(t || '').replace(/\D/g, ''); return t.length === 10 ? t.slice(0, 2) + ' ' + t.slice(2, 6) + ' ' + t.slice(6) : t };
  const waMsg = (u, f) => { const n = String(u.cliente || '').split(' ')[0]; return 'Hola ' + n.charAt(0) + n.slice(1).toLowerCase() + ', te saludamos de GWM Gonzalitos. A tu ' + u.unidad + ' le toca su servicio de 6 meses el ' + fd(f || ciclo(u).vence) + '. ¿Te agendamos tu cita en el taller?' };
  const servN = n => n === 1 ? '1er servicio' : n === 2 ? '2º servicio' : n === 3 ? '3er servicio' : n + 'º servicio';
  function mantHTML() {
    const h = hoy(), mh = h.slice(0, 7), fin = addM(mh + '-01', 12).slice(0, 7), q = filt.mq.toLowerCase();
    const A = (U || []).filter(u => u.mant && (u.hist || u.entOk)).filter(u => !q || [u.cliente, u.unidad, u.serie, u.tel, u.asesor].join(' ').toLowerCase().includes(q));
    /* renglones: servicio pendiente, servicios ya hechos y los que siguen (proyectados) */
    const R = [], venc = [], avis = [], hech = [];
    const bajas = [];
    A.forEach(u => { const c = ciclo(u);
      c.hist.forEach((d, k) => { const r = {u, t: 'h', f: d, n: k + 1}; hech.push(r); if (d.slice(0, 7) >= mh) R.push(r) });
      if (c.baja) { bajas.push({u, t: 'b', f: c.baja, n: c.n}); return }
      if (!c.activo) { bajas.push({u, t: 'g', f: c.gar, n: c.n}); return }
      const p = {u, t: 'p', f: c.vence, n: c.n}; if (c.vence < h) venc.push(p); else { if (c.aviso <= h) avis.push(p); R.push(p) }
      let f = c.vence < h ? addM(h, 6) : addM(c.vence, 6), k = c.n + 1; while (f.slice(0, 7) < fin && f <= c.gar) { R.push({u, t: 'x', f, n: k}); f = addM(f, 6); k++ } });
    const hechMes = hech.filter(r => r.f.slice(0, 7) === mh);
    const pm = {}; R.forEach(r => { const k = r.f.slice(0, 7); if (k >= mh && k < fin) (pm[k] = pm[k] || []).push(r) });
    const meses = []; for (let k = mh; k < fin; k = addM(k + '-01', 1).slice(0, 7)) meses.push(k);
    if (!filt.mm) filt.mm = mh;
    const chip = (k, t, n, c) => '<button data-x="mm" data-v="' + k + '" class="xmc' + (filt.mm === k ? ' on' : '') + (c ? ' ' + c : '') + '"><span>' + t + '</span><em>' + n + '</em></button>';
    const fila = r => { const u = r.u, ft = window.FOTO_AUTO && FOTO_AUTO(u.unidad, u.color), t = String(u.tel || '').replace(/\D/g, ''), s = r.t === 'p' ? estM(u) : r.t === 'h' ? ['Realizado ' + dM(r.f), 't-v'] : r.t === 'b' ? ['Ya no viene desde ' + dM(r.f), 't-g'] : r.t === 'g' ? ['Garantía terminó ' + dM(r.f, 1), 't-g'] : ['Proyectado', 't-g'];
      return '<div class="xmr' + (r.t === 'h' ? ' hecho' : r.t === 'x' || r.t === 'b' || r.t === 'g' ? ' proy' : '') + '" data-x="vm" data-id="' + e(u.id) + '"><div class="xmd"><b>' + (+r.f.slice(8, 10)) + '</b><small>' + MES[+r.f.slice(5, 7) - 1] + '</small></div>' +
        (ft ? '<img src="' + ft + '" alt="" class="xmi">' : '<span class="xmi"></span>') +
        '<div class="xmt"><b>' + e(u.cliente) + (u.origen === 'otra' ? ' <i class="xorg">Otra agencia</i>' : '') + '</b><small>' + e(u.unidad) + (u.color ? ' · ' + e(u.color) : '') + ' · ' + servN(r.n) + '</small><small>' + (t ? I.tel + ' ' + e(telF(t)) : '<i>Sin teléfono</i>') + '</small></div>' +
        '<span class="xtag ' + s[1] + '">' + e(s[0]) + '</span>' +
        '<div class="xma">' + (t && r.t !== 'h' && r.t !== 'b' && r.t !== 'g' ? '<a class="xca wa" data-x="nada" href="https://wa.me/52' + e(t) + '?text=' + encodeURIComponent(waMsg(u, r.f)) + '" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">' + I.wa + '</a><a class="xca tl" data-x="nada" href="tel:+52' + e(t) + '" title="Llamar" aria-label="Llamar">' + I.tel + '</a>' : '') +
        (r.t === 'p' && !((u.mant.hist || []).length && dias(u.mant.hist[u.mant.hist.length - 1], hoy()) < 30) ? '<button class="xok" data-x="mok" data-id="' + e(u.id) + '" title="Marcar servicio hecho" aria-label="Servicio hecho">' + I.chk + '</button>' : r.t === 'h' ? '<button class="xok on" data-x="mno" data-id="' + e(u.id) + '" data-f="' + e(r.f) + '" title="Hecho ' + dM(r.f) + ' (toca para quitar)" aria-label="Quitar servicio hecho">' + I.chk + '</button>' : '<span class="xok xph"></span>') + '</div></div>' };
    const ord = (a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : (a.t === 'h' ? -1 : 1);
    let cuerpo = '';
    if (filt.mm === 'venc') cuerpo = venc.length ? '<div class="xml">' + venc.sort(ord).map(fila).join('') + '</div>' : '<div class="xemp">Nadie con el servicio vencido.</div>';
    else if (filt.mm === 'hech') { const gm = {}; hech.forEach(r => { const k = r.f.slice(0, 7); (gm[k] = gm[k] || []).push(r) });
      cuerpo = Object.keys(gm).sort().reverse().map(k => '<div class="xmg"><div class="xmh"><b>' + mesN(k) + '</b><span>' + gm[k].length + ' hecho' + (gm[k].length === 1 ? '' : 's') + '</span>' + (k === mh ? '<em class="xtag t-v">Este mes</em>' : '') + '</div><div class="xml">' + gm[k].sort((a, b) => a.f > b.f ? -1 : 1).map(fila).join('') + '</div></div>').join('') || '<div class="xemp">Todavía no marcas ninguno.</div>'; }
    else if (filt.mm === 'avis') cuerpo = '<div class="xmg"><div class="xmh"><b>Por contactar</b><span>Su servicio es en menos de un mes · ' + avis.length + '</span></div>' + (avis.length ? '<div class="xml">' + avis.sort(ord).map(fila).join('') + '</div>' : '<div class="xemp">Nadie por contactar.</div>') + '</div>';
    else if (filt.mm === 'pmes') { const l = (pm[mh] || []).filter(r => r.t !== 'h').concat(venc.filter(r => r.f.slice(0, 7) === mh)).sort(ord); cuerpo = '<div class="xmg"><div class="xmh"><b>Pendientes de ' + mesN(mh).toLowerCase() + '</b><span>' + l.length + '</span></div>' + (l.length ? '<div class="xml">' + l.map(fila).join('') + '</div>' : '<div class="xemp">Sin pendientes este mes.</div>') + '</div>'; }
    else if (filt.mm === 'hmes') cuerpo = '<div class="xmg"><div class="xmh"><b>Realizados en ' + mesN(mh).toLowerCase() + '</b><span>' + hechMes.length + '</span></div>' + (hechMes.length ? '<div class="xml">' + hechMes.slice().sort((a, b) => a.f > b.f ? -1 : 1).map(fila).join('') + '</div>' : '<div class="xemp">Todavía no hay servicios realizados este mes.</div>') + '</div>';
    else if (filt.mm === 'bajas') cuerpo = '<div class="xmg"><div class="xmh"><b>Sin garantía</b><span>Ya no vienen a servicio o se les terminó la garantía · ' + bajas.length + '</span></div>' + (bajas.length ? '<div class="xml">' + bajas.sort((a, b) => a.f > b.f ? -1 : 1).map(fila).join('') + '</div>' : '<div class="xemp">Nadie dado de baja.</div>') + '</div>';
    else { const ks = filt.mm === 'todos' ? meses.filter(k => (pm[k] || []).length) : [filt.mm]; cuerpo = ks.map(k => { const l = (pm[k] || []).sort(ord), nh = l.filter(r => r.t === 'h').length, np = l.filter(r => r.t === 'x').length;
      return '<div class="xmg"><div class="xmh"><b>' + mesN(k) + '</b><span>' + l.length + ' servicio' + (l.length === 1 ? '' : 's') + (nh ? ' · ' + nh + ' hecho' + (nh === 1 ? '' : 's') : '') + (np ? ' · ' + np + ' proyectado' + (np === 1 ? '' : 's') : '') + '</span>' + (k === mh ? '<em class="xtag t-b">Este mes</em>' : '') + '</div>' + (l.length ? '<div class="xml">' + l.map(fila).join('') + '</div>' : '<div class="xemp">Sin servicios este mes.</div>') + '</div>' }).join(''); }
    const cuenta = k => (pm[k] || []).filter(r => r.t !== 'h').length;
    const kb = (k, c, n, t) => '<button data-x="mm" data-v="' + k + '" class="xkt' + (c ? ' k' + c : '') + (filt.mm === k ? ' on' : '') + '"><b>' + n + '</b><small>' + t + '</small></button>';
    return css + '<div class="xw"><div class="xh"><h3>Mantenimientos</h3><label class="xs">' + I.srch + '<input data-x="mq" placeholder="Buscar cliente, teléfono o serie" value="' + e(filt.mq) + '"></label><button class="xadd" data-x="agr">' + I.plus + 'Agregar cliente</button></div>' +
      '<p class="xsub">El cliente entra solo cuando el asesor marca <b>Unidad entregada</b> en Post-venta. Cada servicio es a los 6 meses: el primero desde la <b>fecha de la factura</b> y los siguientes desde el día que se hizo el anterior. Los meses lejanos muestran los servicios <b>proyectados</b>.</p>' +
      (U ? '<div class="xkp">' + kb('todos', '', meses.reduce((a, k) => a + cuenta(k), 0), 'Todo el año') + kb('venc', 'r', venc.length, 'Vencidos') + kb('avis', 'a', avis.length, 'Por contactar') + kb('pmes', '', cuenta(mh), 'Pendientes ' + MES[+mh.slice(5, 7) - 1]) + kb('hmes', 'v', hechMes.length, 'Realizados ' + MES[+mh.slice(5, 7) - 1]) + kb('bajas', 's', bajas.length, 'Sin garantía') + '</div>' +
        '<div class="xmcs">' + chip('venc', 'Vencidos', venc.length, 'r xal') + meses.map(k => chip(k, mesC(k), cuenta(k), 'cap')).join('') + chip('hech', 'Realizados', hechMes.length, 'v xal') + '</div>' +
        /* Teléfono: Vencidos y Realizados arriba, y los meses de 4 en 4 con puntitos */
        (() => { const pg = Math.max(0, Math.min(2, filt.mpg != null ? filt.mpg : Math.max(0, Math.floor(meses.indexOf(filt.mm) / 4)))); filt.mpg = pg;
          return '<div class="xmph"><div class="xmtop">' + chip('venc', 'Vencidos', venc.length, 'r') + chip('hech', 'Realizados', hechMes.length, 'v') + '</div><div class="xmcar" data-x="car"><div class="xmtrk" style="transform:translateX(' + (-pg * 100) + '%)">' +
            [0, 1, 2].map(p => '<div class="xmpage">' + meses.slice(p * 4, p * 4 + 4).map(k => chip(k, mesC(k), cuenta(k), 'cap')).join('') + '</div>').join('') + '</div></div><div class="xmdots">' + [0, 1, 2].map(p => '<button class="' + (p === pg ? 'on' : '') + '" data-x="mpg" data-v="' + p + '" aria-label="Meses ' + (p * 4 + 1) + ' a ' + (p * 4 + 4) + '"></button>').join('') + '</div></div>' })() +
        '<div class="xmbody">' + cuerpo + '</div>'
        : '<div class="xemp">Cargando…</div>') + '</div>' + (filt.vm ? fichaHTML((U || []).find(u => u.id === filt.vm)) : '') + (filt.agr ? agrHTML() : '');
  }
  function fichaHTML(u) {
    if (!u) return ''; const c = ciclo(u), s = estM(u), ft = window.FOTO_AUTO && FOTO_AUTO(u.unidad, u.color), t = String(u.tel || '').replace(/\D/g, '');
    const it = (k, v, cl) => '<div' + (cl ? ' class="' + cl + '"' : '') + '><small>' + k + '</small><b>' + v + '</b></div>';
    const sig = addM(c.vence < hoy() ? hoy() : c.vence, 6), lin = [[u.origen === 'otra' ? 'Compra (otra agencia)' : 'Factura', u.fac.fecha, 'f']].concat(c.hist.map((d, k) => [servN(k + 1), d, 'h']), c.activo ? [[servN(c.n), c.vence, 'p']].concat(sig <= c.gar ? [[servN(c.n + 1), sig, 'x']] : []) : [], [['Fin de garantía', c.gar, 'g']]);
    return '<div class="xov" data-x="cerrar"><div class="xfi" data-x="nada"><button class="xfx" data-x="cerrar" aria-label="Cerrar">' + I.x + '</button>' +
      '<div class="xfh">' + (ft ? '<img src="' + ft + '" alt="">' : '') + '<div><b>' + e(u.cliente) + '</b><small>' + e(u.unidad) + ' · ' + e(u.color) + '</small><span class="xtag ' + s[1] + '">' + e(s[0]) + '</span></div></div>' +
      '<div class="xfa">' + (t ? '<a class="xfb wa" href="https://wa.me/52' + e(t) + '?text=' + encodeURIComponent(waMsg(u, c.vence)) + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp</a><a class="xfb tl" href="tel:+52' + e(t) + '">' + I.tel + 'Llamar</a>' : '<span class="xnote">Sin teléfono registrado</span>') + (u.correo ? '<a class="xfb ml" href="mailto:' + e(u.correo) + '?subject=' + encodeURIComponent('Servicio de 6 meses de tu ' + u.unidad) + '">' + I.mail + 'Correo</a>' : '') + '</div>' +
      '<div class="xsv"><small>SERVICIOS</small>' + lin.map(x => '<div class="xsl ' + x[2] + '"><i></i><span>' + e(x[0]) + '</span><b>' + dM(x[1], 1) + '</b><em>' + (x[2] === 'h' ? 'Hecho' : x[2] === 'p' ? (c.vence < hoy() ? 'Vencido' : 'Próximo') : x[2] === 'x' ? 'Después' : x[2] === 'g' ? '7 años' : '') + '</em>' + (x[2] === 'h' ? '<button class="xsq" data-x="mno" data-id="' + e(u.id) + '" data-f="' + e(x[1]) + '" title="Quitar">' + I.x + '</button>' : '') + '</div>').join('') + '</div>' +
      (filt.edc === u.id ? '<div class="xedc"><label><span>Teléfono</span><input data-ec="tel" inputmode="tel" maxlength="14" value="' + e(t) + '" placeholder="10 dígitos"></label><label><span>Correo</span><input data-ec="correo" type="email" value="' + e(u.correo || '') + '" placeholder="cliente@correo.com"></label><div class="xedb"><button class="xsb" data-x="ecx">Cancelar</button><button class="xsb xsok" data-x="ecok" data-id="' + e(u.id) + '">Guardar</button></div><div class="xagm" data-ecm hidden></div></div>' : '') +
      '<div class="xfg">' + it('TELÉFONO', t ? e(telF(t)) : '—') + it('CORREO', u.correo ? e(u.correo) : '—') + (filt.edc === u.id ? '' : '<button class="xedit" data-x="ec" data-id="' + e(u.id) + '">' + I.pen + (t || u.correo ? 'Editar teléfono o correo' : 'Agregar teléfono o correo') + '</button>') +
      it(u.origen === 'otra' ? 'FECHA DE COMPRA' : 'FACTURA', u.origen === 'otra' ? fd(u.fac.fecha) : e(u.fac.noFactura || u.fac.folio || '—')) + it('SERIE (VIN)', '<span class="xmono">' + e((u.fac && u.fac.serie) || u.serie) + '</span>') + (u.origen === 'otra' ? it('ORIGEN', 'Otra agencia' + (u.agencia ? ' · ' + e(u.agencia) : '')) : it('ASESOR DE VENTAS', e(u.asesor || '—'))) + it('AVISAR DESDE', dM(c.aviso, 1)) + '</div>' +
      '<div class="xact">' + (c.activo && !(c.hist.length && dias(c.hist[c.hist.length - 1], hoy()) < 30) ? '<button class="xpri" data-x="mok" data-id="' + e(u.id) + '">' + I.chk + 'Registrar ' + servN(c.n) + ' realizado hoy</button>' : '') +
      '<div class="xsec">' + (u.origen !== 'otra' ? '<button class="xsb" data-x="pdf" data-id="' + e(u.id) + '">' + I.pdf + '<span>Factura</span></button>' : '') +
      (c.baja ? '<button class="xsb" data-x="baja" data-v="0" data-id="' + e(u.id) + '">' + I.undo + '<span>Volver a activar</span></button>' : !c.fin ? '<button class="xsb xdan" data-x="baja" data-v="1" data-id="' + e(u.id) + '">' + I.x + '<span>Ya no viene</span></button>' : '') + '</div></div></div></div>';
  }
  const AG = {o: 'aqui', dp: null, msg: '', busy: 0};
  function agrHTML() {
    const v = filt.agrV || {}, inp = (k, t, ty, ph) => '<label><span>' + t + '</span><input data-ag="' + k + '"' + (ty ? ' type="' + ty + '"' : '') + (ph ? ' placeholder="' + ph + '"' : '') + ' value="' + e(v[k] || '') + '"' + (v['_' + k] ? ' class="bfauto"' : '') + '></label>';
    const dz = AG.dp ? (AG.dp.serie ? 'ok' : 'er') : '';
    return '<div class="xov" data-x="agrx"><div class="xfi xag" data-x="nada"><button class="xfx" data-x="agrx" aria-label="Cerrar">' + I.x + '</button><h3 style="margin:0">Agregar cliente</h3>' +
      '<div class="xseg2"><button data-x="ago" data-v="aqui" class="' + (AG.o === 'aqui' ? 'on' : '') + '">Compró aquí antes del sistema</button><button data-x="ago" data-v="otra" class="' + (AG.o === 'otra' ? 'on' : '') + '">Viene de otra agencia</button></div>' +
      (AG.o === 'otra' ? '<label class="xagw"><span>Agencia donde compró</span><input data-ag="agencia" placeholder="Ej. GWM Cumbres" value="' + e(v.agencia || '') + '"></label>' : '') +
      (AG.o === 'otra' ? '<div class="xnote" style="background:#f5f3ff;color:#5b21b6;border-radius:10px;padding:10px 12px;font-size:13px">De otra agencia no tenemos su factura. Captura los datos de su <b>tarjeta de circulación</b> o su <b>póliza de garantía</b>; la fecha de compra es la que cuenta para la garantía.</div>' : '<label class="bdz ' + dz + '"><input type="file" accept="application/pdf,.pdf" data-x="agpdf"><span class="bdzi">' + I.pdf + '</span><span class="bdzt"><b>' + (AG.busy ? 'Leyendo la factura…' : !AG.dp ? 'Sube aquí la factura (PDF)' : AG.dp.serie ? 'Factura leída' : 'No pude leer esta factura') + '</b><small>' + (!AG.dp ? 'Obligatoria. Se llenan solos el cliente, la unidad, el color, la serie y la fecha.' : AG.dp.serie ? e([AG.dp.unidad, AG.dp.color, AG.dp.serie].filter(Boolean).join(' · ')) : 'Si es de otra agencia puede venir en otro formato: captura los datos a mano abajo.') + '</small></span><span class="bdzb">' + (AG.dp ? 'Cambiar' : 'Elegir PDF') + '</span></label>') +
      '<div class="xagg">' + inp('cliente', 'Cliente') + inp('tel', 'Teléfono', 'tel', '10 dígitos') + inp('unidad', 'Unidad') + inp('color', 'Color') + inp('serie', 'Serie (VIN)') + inp('fecha', AG.o === 'otra' ? 'Fecha de compra' : 'Fecha de la factura', 'date') + inp('correo', 'Correo', 'email', 'Opcional') + inp('ultimo', 'Último servicio realizado', 'date') + '</div>' +
      '<p class="xnote" style="margin:0">Si ya se le hizo algún servicio, pon la fecha del último para que el siguiente se calcule desde ahí. La garantía de 7 años siempre cuenta desde la fecha ' + (AG.o === 'otra' ? 'de compra' : 'de la factura') + '.</p>' +
      (AG.msg ? '<div class="xagm">' + e(AG.msg) + '</div>' : '') + '<div class="xact"><button class="xpri" style="background:#0f1b2d" data-x="agok">' + I.plus + 'Agregar a Mantenimientos</button></div></div></div>';
  }
  const agLee = () => { const v = filt.agrV = filt.agrV || {}; document.querySelectorAll('[data-ag]').forEach(i => { if (v[i.dataset.ag] !== i.value) { v[i.dataset.ag] = i.value; delete v['_' + i.dataset.ag] } }); return v };
  async function agGuardar() {
    const v = agLee(), vin = String(v.serie || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), tel = String(v.tel || '').replace(/\D/g, '');
    const otra = AG.o === 'otra', bad = !otra && !AG.dp ? 'Sube el PDF de la factura.' : AG.o === 'otra' && !String(v.agencia || '').trim() ? 'Escribe la agencia donde compró.' : !String(v.cliente || '').trim() ? 'Escribe el nombre del cliente.' : tel.length !== 10 ? 'El teléfono debe tener 10 dígitos.' : !String(v.unidad || '').trim() ? 'Escribe la unidad.' : vin.length !== 17 ? 'La serie debe tener 17 caracteres.' : !v.fecha ? 'Pon la fecha de la factura.' : v.fecha > hoy() ? 'La fecha no puede ser futura.' : v.ultimo && (v.ultimo < v.fecha || v.ultimo > hoy()) ? 'La fecha del último servicio debe estar entre la compra y hoy.' : !otra && AG.dp.serie && AG.dp.serie !== vin ? 'La serie escrita no coincide con la de la factura (' + AG.dp.serie + ').' : (U || []).some(u => vinF(u) === vin || u.serie === vin) ? 'Ese cliente ya está en Mantenimientos.' : '';
    if (bad) { AG.msg = bad; pinta(); return }
    AG.msg = ''; AG.busy = 1; pinta();
    try { let ruta = '';
      if (!otra) { const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(AG.dp.file) });
        ruta = await api2('apiBitFactura', vin, 'FACTURA ' + (((/[A-Z]{2,}[A-Z0-9]{4,}/i.exec(AG.dp.file.name) || [vin])[0]).toUpperCase()) + '.pdf', b64); }
      await api2('apiSrvAgregar', {origen: AG.o, agencia: AG.o === 'otra' ? v.agencia.trim() : '', cliente: v.cliente.trim().toUpperCase(), tel, correo: String(v.correo || '').trim(), unidad: v.unidad.trim().toUpperCase(), color: String(v.color || '').trim().toUpperCase(), serie: vin, fecha: v.fecha, ultimo: v.ultimo || '', ruta, noFactura: otra ? '' : (/GW[A-Z0-9]{5,}/i.exec(AG.dp.file.name) || [''])[0].toUpperCase()});
      AG.busy = 0; filt.agr = 0; filt.agrV = null; AG.dp = null; await cargaU(true); pinta(); toast('Cliente agregado a Mantenimientos.') } catch (z) { AG.busy = 0; AG.msg = z.message; pinta() }
  }
  /* ===== Seguros (gerente de financiamiento) ===== */
  function segHTML() {
    const L = G || [], g = {pend: L.filter(x => !x.pagado), pag: L.filter(x => x.pagado), todos: L}, cur2 = g[filt.seg] || g.pend;
    const sum = l => l.reduce((a, x) => a + (+x.monto || 0), 0), ord = cur2.slice().sort((a, b) => a.ts < b.ts ? 1 : -1);
    return css + css3 + '<div class="xw"><div class="xh"><h3>Seguros</h3><div class="xseg">' + [['pend', 'Por pagar'], ['pag', 'Pagados'], ['todos', 'Todos']].map(x => '<button data-x="fs" data-v="' + x[0] + '" class="' + (filt.seg === x[0] ? 'on' : '') + '">' + x[1] + '<em>' + g[x[0]].length + '</em></button>').join('') + '</div></div>' +
      '<p class="xsub">Cuando un asesor cobra un <b>Pago de Seguro de Auto</b> en la Aplicación de recibo, llega aquí con la factura del cliente y la cotización si la subió. Marca la palomita cuando ya se pagó a la aseguradora.</p>' +
      (G ? '<div class="xtot"><div class="a"><b>' + $m(sum(g.pend)) + '</b><small>Por pagar · ' + g.pend.length + '</small></div><div class="v"><b>' + $m(sum(g.pag)) + '</b><small>Pagados · ' + g.pag.length + '</small></div></div>' +
        (ord.length ? '<div class="xl">' + ord.map(x => '<div class="xc"><div class="xr" style="cursor:default"><div><b>' + e(x.cliente || '—') + '</b><small>Asesor: ' + e(x.asesor || '—') + ' · ' + fd(x.ts) + (x.ej ? ' · <span class="xtag t-g">Ejemplo</span>' : '') + '</small></div>' +
          '<div class="x2 xsg"><b class="xsm">' + $m(x.monto) + '</b>' + (x.folio ? '<button class="xbt" data-x="segpdf" data-f="' + e(x.folio) + '">' + I.pdf + 'Factura</button>' : '<span class="xtag t-g">Sin factura</span>') + (x.cot ? '<button class="xbt" data-x="segcot" data-c="' + e(x.cot) + '" data-r="' + e(x.cotRuta || '') + '">' + I.pdf + 'Cotización</button>' : '') + (x.pagado ? '<span class="xtag t-v">Pagado ' + fd(x.pagado) + '</span>' : '<span class="xtag t-a">Por pagar</span>') + '</div>' +
          '<button class="xok' + (x.pagado ? ' on' : '') + '" data-x="sok" data-id="' + e(x.id) + '" title="' + (x.pagado ? 'Pagado (toca para quitar)' : 'Marcar como pagado') + '" aria-label="Pagado">' + I.chk + '</button></div></div>').join('') + '</div>'
          : '<div class="xemp">' + (filt.seg === 'pag' ? 'Todavía no hay seguros pagados.' : 'No hay seguros por pagar.') + '</div>') : '<div class="xemp">Cargando…</div>') + '</div>';
  }
  const css3 = `<style>.xsg{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.xsm{font-size:16px;margin-right:4px}.xtot .a b{color:#d97706}.xtot .v b{color:#16a34a}@media(max-width:700px){.xtot{display:grid!important;grid-template-columns:1fr 1fr}.xtot div{min-width:0!important}.xr{grid-template-columns:minmax(0,1fr) auto!important}}</style>`;
  const css2 = `<style>.xedit{grid-column:1/-1;justify-self:start;display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:7px 12px;font:600 13px inherit;color:#0f1b2d;cursor:pointer}.xedit svg{width:15px;height:15px}
  .xedc{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px}.xedc label{display:flex;flex-direction:column;gap:4px;margin:0}.xedc span{font-size:12px;font-weight:700;color:#1e3a8a}.xedc input{border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;font:inherit;font-size:15px}.xedb{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}.xsok{background:#0f1b2d!important;color:#fff!important;border-color:#0f1b2d!important}.xedc .xagm{grid-column:1/-1}@media(max-width:700px){.xedc{grid-template-columns:1fr}}
  .xact{display:flex;flex-direction:column;gap:8px;border-top:1px solid #eef2f7;padding-top:14px}
  .xpri{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:12px;padding:13px;background:#16a34a;color:#fff;font:700 15px inherit;cursor:pointer}.xpri:hover{background:#15803d}.xpri svg{width:20px;height:20px}
  .xsec{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}.xsb{display:flex;align-items:center;justify-content:center;gap:7px;border:1px solid #e2e8f0;background:#fff;border-radius:12px;padding:11px;font:600 14px inherit;color:#0f1b2d;cursor:pointer}.xsb:hover{background:#f8fafc;border-color:#cbd5e1}.xsb svg{width:17px;height:17px;flex:none}
  .xdan{color:#b91c1c}.xdan:hover{background:#fef2f2;border-color:#fecaca}
  .xadd{display:inline-flex;align-items:center;gap:6px;border:0;background:#0f1b2d;color:#fff;border-radius:11px;padding:10px 14px;font:700 14px inherit;cursor:pointer}.xadd svg{width:16px;height:16px}
  .xag{max-width:640px}.xseg2{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f1f5f9;border-radius:12px;padding:4px}.xseg2 button{border:0;background:none;border-radius:9px;padding:10px;font:600 13.5px inherit;color:#475569;cursor:pointer}.xseg2 button.on{background:#fff;color:#0f1b2d;box-shadow:0 1px 3px #0002}
  .xagg{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}.xagg label,.xagw{display:flex;flex-direction:column;gap:4px;margin:0}.xagg span,.xagw span{font-size:12.5px;font-weight:700;color:#475569}.xagg input,.xagw input{border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;font:inherit;font-size:14.5px}
  .xagm{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;border-radius:10px;padding:9px 12px;font-weight:600;font-size:13.5px}.xorg{font-style:normal;font-size:11px;font-weight:700;background:#ede9fe;color:#5b21b6;border-radius:99px;padding:1px 8px;margin-left:6px;vertical-align:middle}
  @media(max-width:700px){.xagg{grid-template-columns:1fr}.xseg2{grid-template-columns:1fr}}
  .xtot .r b{color:#dc2626}.xtot .a b{color:#d97706}.xtot .v b{color:#16a34a}
  .xmcs{display:grid;grid-template-columns:1.25fr repeat(6,1fr) 1.25fr;grid-auto-flow:column;grid-template-rows:auto auto;gap:8px}.xmcs .xmc{min-width:0}
  .xmcs .xal{grid-row:span 2;justify-content:center}.xmcs .xal em{font-size:28px}.xmcs .xal span{font-size:14.5px}
  .xmcs .xmc:nth-child(2){grid-column:2;grid-row:1}.xmcs .xmc:nth-child(3){grid-column:3;grid-row:1}.xmcs .xmc:nth-child(4){grid-column:4;grid-row:1}.xmcs .xmc:nth-child(5){grid-column:5;grid-row:1}.xmcs .xmc:nth-child(6){grid-column:6;grid-row:1}.xmcs .xmc:nth-child(7){grid-column:7;grid-row:1}
  .xmcs .xmc:nth-child(8){grid-column:2;grid-row:2}.xmcs .xmc:nth-child(9){grid-column:3;grid-row:2}.xmcs .xmc:nth-child(10){grid-column:4;grid-row:2}.xmcs .xmc:nth-child(11){grid-column:5;grid-row:2}.xmcs .xmc:nth-child(12){grid-column:6;grid-row:2}.xmcs .xmc:nth-child(13){grid-column:7;grid-row:2}
  .xmcs .xmc:nth-child(1){grid-column:1;grid-row:1/3}.xmcs .xmc:nth-child(14){grid-column:8;grid-row:1/3}
  .xkp{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.xkp>*{display:flex;align-items:baseline;justify-content:center;gap:6px;min-width:0;white-space:nowrap;overflow:hidden;background:#f8fafc;border-radius:11px;padding:7px 14px;border:1.5px solid transparent;font:inherit;color:#0f1b2d}.xkp b{font-size:19px}.xkp small{color:#64748b;font-size:13px;overflow:hidden;text-overflow:ellipsis}@media(max-width:1500px) and (min-width:701px){.xkp>*{flex-direction:column;align-items:center;gap:0;padding:6px 8px}}
  .xkp .kr b{color:#dc2626}.xkp .ka b{color:#d97706}.xkp .kv b{color:#16a34a}.xkt{cursor:pointer;border-color:#e2e8f0!important;background:#fff!important;transition:.12s}.xkt:hover{border-color:#94a3b8!important;box-shadow:0 2px 6px #0f1b2d14}.xkt.on{background:#0f1b2d!important;border-color:#0f1b2d!important}.xkt.on b,.xkt.on small{color:#fff}.xkp .ks b{color:#64748b}.xmc{display:flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid #e2e8f0;background:#fff;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit;min-width:74px}
  .xmc span{font-weight:700;font-size:13.5px;color:#0f1b2d;white-space:nowrap}@media(max-width:1250px){.xmc span{font-size:12px}.xmc{padding:8px 2px}}.xmc.cap span{text-transform:capitalize}.xmc em{font-style:normal;font-size:18px;font-weight:800;color:#0f1b2d}.xmc.on{background:#0f1b2d;border-color:#0f1b2d}.xmc.on span,.xmc.on em{color:#fff}
  .xmc.r em{color:#dc2626}.xmc.v em{color:#16a34a}.xmc.r.on{background:#dc2626;border-color:#dc2626}.xmc.on em,.xmc.on span{color:#fff!important}.xmc.v.on{background:#16a34a;border-color:#16a34a}
.xmph{display:none}
  @media(max-width:700px){.xmcs{display:none!important}.xmph{display:flex;flex-direction:column;gap:8px}.xmtop{display:grid;grid-template-columns:1fr 1fr;gap:8px}.xmtop .xmc{flex-direction:row;justify-content:center;gap:10px}.xmtop .xmc em{font-size:22px}
  .xmcar{overflow:hidden;border-radius:12px;touch-action:pan-y}.xmtrk{display:flex;transition:transform .28s cubic-bezier(.2,.8,.2,1)}.xmpage{flex:0 0 100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:1px}
  .xmdots{display:flex;justify-content:center;gap:8px;padding:2px 0}.xmdots button{width:8px;height:8px;border-radius:99px;border:0;background:#cbd5e1;padding:0;cursor:pointer;transition:.2s}.xmdots button.on{width:22px;background:#0f1b2d}.xmt b{white-space:normal!important;overflow:visible!important;font-size:14px}.xmr{grid-template-columns:44px minmax(0,1fr) auto!important}.xma{grid-row:1 / span 2}}
  .xmg{display:flex;flex-direction:column;gap:8px}.xmh{display:flex;align-items:baseline;gap:10px;border-bottom:2px solid #0f1b2d;padding:6px 2px}.xmh b{font-size:17px}.xmh span{color:#64748b;font-size:13px}
  .xml{display:flex;flex-direction:column;gap:6px}.xmr{display:grid;grid-template-columns:48px 82px minmax(0,1fr) auto auto;gap:12px;align-items:center;border:1px solid #e2e8f0;border-radius:13px;background:#fff;padding:8px 12px;cursor:pointer;transition:.12s}.xmr:hover{border-color:#94a3b8;box-shadow:0 2px 8px #0f1b2d14}
  .xmr.hecho{background:#f0fdf4;border-color:#bbf7d0}.xmr.hecho .xmd{background:#dcfce7}.xmr.proy{background:#fafbfd;border-style:dashed}.xmr.proy .xmt b,.xmr.proy .xmd b{color:#64748b}.xph{border:0!important;background:none!important}
  .xsv{display:flex;flex-direction:column;gap:0;border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px}.xsv>small{color:#94a3b8;font-size:11.5px;font-weight:700;margin-bottom:4px}.xsl{display:grid;grid-template-columns:14px 1fr auto 64px 26px;gap:10px;align-items:center;padding:6px 0;border-top:1px dashed #eef2f7;font-size:14px}.xsl i{width:12px;height:12px;border-radius:50%;background:#cbd5e1}.xsl b{font-family:ui-monospace,Menlo,monospace;font-size:14px}.xsl em{font-style:normal;font-size:11.5px;font-weight:700;color:#64748b;text-align:right}.xsl.h i{background:#16a34a}.xsl.h em{color:#16a34a}.xsl.p i{background:#d97706;box-shadow:0 0 0 3px #fde68a}.xsl.p b,.xsl.p span{font-weight:800}.xsl.p em{color:#b45309}.xsl.x{color:#94a3b8}.xsq{border:0;background:none;color:#94a3b8;cursor:pointer;padding:2px;display:grid;place-items:center}.xsq svg{width:14px;height:14px}.xmd{text-align:center;background:#f1f5f9;border-radius:10px;padding:4px 0}.xmd b{display:block;font-size:19px;line-height:1.1}.xmd small{font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b}
  .xmi{width:82px;height:42px;object-fit:contain}.xmt{min-width:0}.xmt b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xmt small{display:flex;align-items:center;gap:4px;color:#64748b;font-size:12.5px}.xmt small svg{width:13px;height:13px}
  .xma{display:flex;gap:6px;align-items:center}.xca{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#fff;text-decoration:none}.xca.wa{background:#22c55e}.xca.tl{background:#2563eb}
  .xov{position:fixed;inset:0;background:#0f1b2d99;z-index:999;display:flex;align-items:center;justify-content:center;padding:16px}.xfi{position:relative;background:#fff;border-radius:18px;max-width:560px;width:100%;max-height:92vh;overflow:auto;padding:20px;display:flex;flex-direction:column;gap:14px;color:#0f1b2d}
  .xfx{position:absolute;top:12px;right:12px;border:0;background:#f1f5f9;border-radius:50%;width:34px;height:34px;display:grid;place-items:center;cursor:pointer}
  .xfh{display:flex;gap:14px;align-items:center;padding-right:30px}.xfh img{width:120px;height:62px;object-fit:contain}.xfh b{display:block;font-size:18px}.xfh small{display:block;color:#64748b;margin:2px 0 6px}
  .xfa{display:flex;gap:8px;flex-wrap:wrap}.xfb{flex:1;min-width:120px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:12px;font-weight:700;color:#fff;text-decoration:none;font-size:15px}.xfb.wa{background:#22c55e}.xfb.tl{background:#2563eb}.xfb.ml{background:#0f1b2d}
  .xfg{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px;background:#f8fafc;border-radius:12px;padding:14px}.xfg small{display:block;color:#94a3b8;font-size:11.5px;font-weight:700}.xfg b{font-size:14.5px;word-break:break-word}.xfg .w{grid-column:span 1}
  .xff{display:flex;gap:8px;flex-wrap:wrap}.xhb.on{background:#16a34a;color:#fff;border-color:#16a34a}.xbj{color:#b91c1c;border-color:#fecaca}.xbj svg{width:14px;height:14px}
  .xbl{align-self:flex-start;border:0;background:none;color:#64748b;font:600 13px inherit;text-decoration:underline;cursor:pointer;padding:0}.xbl.on{color:#0f1b2d}.xsl.g i{background:#0f1b2d}.xsl.g{color:#0f1b2d}
  @media(max-width:700px){.xw>.xsub{display:none}.xh{gap:8px}.xh h3{flex:1 1 100%}.xs{max-width:none;min-width:0}.xadd{padding:10px 12px}
  .xmcs{grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:auto!important}.xmcs .xmc{grid-column:auto!important;grid-row:auto!important}
  .xmcs .xmc:nth-child(1){grid-column:1/3!important;grid-row:1!important}.xmcs .xmc:nth-child(14){grid-column:3/5!important;grid-row:1!important}.xmcs .xal{flex-direction:row;gap:10px}.xmcs .xal em{font-size:22px}
  .xmcs .xmc:nth-child(2){grid-column:1!important;grid-row:2!important}.xmcs .xmc:nth-child(3){grid-column:2!important;grid-row:2!important}.xmcs .xmc:nth-child(4){grid-column:3!important;grid-row:2!important}.xmcs .xmc:nth-child(5){grid-column:4!important;grid-row:2!important}.xmcs .xmc:nth-child(6){grid-column:1!important;grid-row:3!important}.xmcs .xmc:nth-child(7){grid-column:2!important;grid-row:3!important}.xmcs .xmc:nth-child(8){grid-column:3!important;grid-row:3!important}.xmcs .xmc:nth-child(9){grid-column:4!important;grid-row:3!important}.xmcs .xmc:nth-child(10){grid-column:1!important;grid-row:4!important}.xmcs .xmc:nth-child(11){grid-column:2!important;grid-row:4!important}.xmcs .xmc:nth-child(12){grid-column:3!important;grid-row:4!important}.xmcs .xmc:nth-child(13){grid-column:4!important;grid-row:4!important}
  .xsl{grid-template-columns:10px 1fr auto 52px 20px;gap:7px;font-size:13px}.xsl b{font-size:12.5px}.xsl em{font-size:10.5px}.xfi{padding:16px}.xfh img{width:96px;height:50px}.xfh b{font-size:16px}
  .xfa .xfb{min-width:0;padding:11px 6px;font-size:14px}.xsb{font-size:13px;padding:10px 6px}.xpri{font-size:14px}
  .xkp{grid-template-columns:repeat(3,minmax(0,1fr))}.xkp>*{padding:6px 8px;flex-direction:column;align-items:center;gap:0}.xkp b{font-size:17px}.xkp small{font-size:12px}.xmcs{grid-template-columns:1.2fr repeat(3,1fr) 1.2fr;grid-template-rows:repeat(4,auto)}.xmcs .xmc{padding:7px 4px}
  .xmcs .xmc:nth-child(1){grid-column:1;grid-row:1/5}.xmcs .xmc:nth-child(14){grid-column:5;grid-row:1/5}.xmcs .xmc:nth-child(2){grid-column:2;grid-row:1}.xmcs .xmc:nth-child(3){grid-column:3;grid-row:1}.xmcs .xmc:nth-child(4){grid-column:4;grid-row:1}.xmcs .xmc:nth-child(5){grid-column:2;grid-row:2}.xmcs .xmc:nth-child(6){grid-column:3;grid-row:2}.xmcs .xmc:nth-child(7){grid-column:4;grid-row:2}.xmcs .xmc:nth-child(8){grid-column:2;grid-row:3}.xmcs .xmc:nth-child(9){grid-column:3;grid-row:3}.xmcs .xmc:nth-child(10){grid-column:4;grid-row:3}.xmcs .xmc:nth-child(11){grid-column:2;grid-row:4}.xmcs .xmc:nth-child(12){grid-column:3;grid-row:4}.xmcs .xmc:nth-child(13){grid-column:4;grid-row:4}
  .xmr{grid-template-columns:44px minmax(0,1fr) auto}.xmi{display:none}.xmr>.xtag{grid-column:2;justify-self:start}.xma{grid-column:3;grid-row:1/3}.xfg{grid-template-columns:1fr}}
  </style>`;
  let el = null, cur = '';
  const lock = () => {};
  const pinta = () => { if (!el || !document.body.contains(el)) return; lock(cur === 'mant' && !!(filt.vm || filt.agr)); const a = document.activeElement, foc = a && a.dataset && (a.dataset.x === 'q' || a.dataset.x === 'mq'), fk = foc ? a.dataset.x : '', pos = foc ? a.selectionStart : 0;
    const html = cur === 'srv' ? srvHTML() : cur === 'mant' ? css2 + mantHTML() : segHTML(); (window.sinSalto || ((b, f) => f()))(el, () => { el.innerHTML = html }); if (foc) { const i = el.querySelector('[data-x="' + fk + '"]'); if (i) { i.focus(); i.setSelectionRange(pos, pos) } } };
  function mount(t, box) {
    el = box; cur = t; pinta();
    (t === 'seg' ? cargaG() : cargaU()).then(pinta).catch(x => { box.innerHTML = '<div class="xemp">' + e(x.message) + '</div>' });
    box.onchange = async ev => { if (ev.target.dataset.x !== 'agpdf') return; const fl = ev.target.files[0]; if (!fl) return; agLee(); AG.busy = 1; AG.msg = ''; pinta();
      const dp = await datosPdf(fl); AG.busy = 0; AG.dp = Object.assign({file: fl}, dp); const v = filt.agrV;
      [['cliente', dp.cliente], ['unidad', dp.unidad], ['color', dp.color], ['serie', dp.serie], ['fecha', dp.fecha]].forEach(([k, val]) => { if (val) { v[k] = val; v['_' + k] = 1 } }); pinta() };
    box.oninput = ev => { if (ev.target.dataset.x === 'q') { filt.q = ev.target.value; pinta() } else if (ev.target.dataset.x === 'mq') { filt.mq = ev.target.value; pinta() } };
    box.onclick = async ev => {
      const b = ev.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'ec') { filt.edc = b.dataset.id; refresca(); const i = el.querySelector('[data-ec="tel"]'); if (i) i.focus(); return }
      if (x === 'ecx') { filt.edc = ''; refresca(); return }
      if (x === 'ecok') { const u = U.find(z => z.id === b.dataset.id), tel = String((el.querySelector('[data-ec="tel"]') || {}).value || '').replace(/\D/g, '').replace(/^52(?=\d{10}$)/, ''), co = String((el.querySelector('[data-ec="correo"]') || {}).value || '').trim(), m = el.querySelector('[data-ecm]');
        const bad = tel && tel.length !== 10 ? 'El teléfono debe tener 10 dígitos.' : co && !/^\S+@\S+\.\S+$/.test(co) ? 'El correo no es válido.' : ''; if (bad) { m.hidden = false; m.textContent = bad; return }
        u.tel = tel; u.correo = co; filt.edc = ''; refresca(); toast('Datos guardados.'); try { await api2('apiSrvContacto', u.id, tel, co) } catch (z) { toast(z.message) } return }
      if (x === 'nada') return;
      if (x === 'agr') { filt.agr = 1; filt.agrV = {}; AG.dp = null; AG.msg = ''; AG.o = 'aqui'; pinta(); return }
      if (x === 'agrx') { if (ev.target.closest('.xfi') && !ev.target.closest('.xfx')) return; filt.agr = 0; pinta(); return }
      if (x === 'ago') { agLee(); AG.o = b.dataset.v; pinta(); return }
      if (x === 'agok') { agGuardar(); return }
      if (x === 'agpdf') return;
      if (x === 'vm') { filt.vm = b.dataset.id; pinta(); return }
      if (x === 'cerrar') { filt.vm = ''; pinta(); return }
      if (x === 'mm') { filt.mm = b.dataset.v; const bd = el.querySelector('.xmbody'); if (bd && cur === 'mant') { const tmp = document.createElement('div'); tmp.innerHTML = mantHTML(); const nb = tmp.querySelector('.xmbody'); bd.innerHTML = nb ? nb.innerHTML : ''; el.querySelectorAll('[data-x="mm"]').forEach(c => c.classList.toggle('on', c.dataset.v === filt.mm)); } else pinta(); return }
      if (x === 'mpg') { filt.mpg = +b.dataset.v; carGo(); return }
      if (x === 'ab') { filt.abierto = filt.abierto === b.dataset.id ? '' : b.dataset.id; pinta() }
      else if (x === 'fm') { filt.mant = b.dataset.v; pinta() }
      else if (x === 'fs') { filt.seg = b.dataset.v; pinta() }
      else if (x === 'pdf') { ev.stopPropagation(); const u = (U || []).find(z => z.id === b.dataset.id); if (!u || u.ej || !u.fac) { toast('Este cliente no tiene la factura en PDF. En la app se abre la factura que subió el asesor.'); return }
        const w = window.open('', '_blank'); try { const f = u.fac.ruta ? await api2('apiArchivo', u.fac.ruta) : await api2('apiFactCfdiArchivo', u.fac.folio); const bl = await (await fetch('data:application/pdf;base64,' + f.b64)).blob(), url = URL.createObjectURL(bl); if (w) w.location = url; else location.href = url } catch (z) { if (w) w.close(); toast(z.message) } }
      else if (x === 'mok') { const u = U.find(z => z.id === b.dataset.id), d = hoy(), H0 = (u.mant && u.mant.hist) || [], ult = H0[H0.length - 1];
        if (ult === d) { toast('Ya se registró un servicio hoy para este cliente.'); return }
        if (ult && dias(ult, d) < 90 && !(await ask('Su último servicio fue el ' + dM(ult, 1) + ', hace ' + dias(ult, d) + ' días. ¿Seguro que quieres registrar otro?', 'Sí, registrar'))) return;
        if (b.disabled) return; b.disabled = true; b.classList.add('on'); u.mant.hist = (u.mant.hist || []).concat(d).sort(); refresca(); toast('Servicio hecho el ' + dM(d) + '. El siguiente queda para el ' + dM(addM(d, 6), 1) + '.'); try { await api2('apiSrvMant', u.id, true, d); try { HOME.ref() } catch (z) {} } catch (z) { toast(z.message) } }
      else if (x === 'baja') { const u = U.find(z => z.id === b.dataset.id), si = b.dataset.v === '1'; if (si && !(await ask('¿' + u.cliente + ' ya no viene a servicio? Deja de salir en vencidos y en los meses. Lo puedes volver a activar.', 'Sí, ya no viene'))) return; u.mant.baja = si ? hoy() : ''; refresca(); toast(si ? 'Listo, ya no sale en vencidos ni en los meses.' : 'Activado otra vez.'); try { await api2('apiSrvBaja', u.id, si) } catch (z) { toast(z.message) } }
      else if (x === 'mno') { ev.stopPropagation(); const u = U.find(z => z.id === b.dataset.id), d = b.dataset.f; if (!(await ask('¿Quitar el servicio del ' + dM(d, 1) + '?', 'Sí, quitar'))) return; u.mant.hist = (u.mant.hist || []).filter(z => z !== d); refresca(); try { await api2('apiSrvMant', u.id, false, d); try { HOME.ref() } catch (z) {} } catch (z) { toast(z.message) } }
      else if (x === 'segpdf') { const w = window.open('', '_blank'); try { const f = await api2('apiFactCfdiArchivo', b.dataset.f); const bl = await (await fetch('data:application/pdf;base64,' + f.b64)).blob(); w.location = URL.createObjectURL(bl) } catch (z) { if (w) w.close(); toast(z.message) } }
      else if (x === 'segcot') { if (!b.dataset.r) { toast('El asesor no adjuntó la cotización.'); return } const w = window.open('', '_blank'); try { const f = await api2('apiArchivo', b.dataset.r); const bl = await (await fetch('data:' + (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/*') + ';base64,' + f.b64)).blob(); w.location = URL.createObjectURL(bl) } catch (z) { if (w) w.close(); toast(z.message) } }
      else if (x === 'sok') { const g = G.find(z => z.id === b.dataset.id); const si = !g.pagado; g.pagado = si ? new Date().toISOString() : ''; pinta(); try { await api2('apiSegMarcar', g.id, si) } catch (z) { toast(z.message) } }
    };
  }
  /* Actualiza solo lo que cambia (números, meses, lista y ficha), sin redibujar todo */
  function refresca() { if (!el || cur !== 'mant' || !el.querySelector('.xmbody')) return pinta(); const tmp = document.createElement('div'); tmp.innerHTML = mantHTML();
    (window.sinSalto || ((b, f) => f()))(el, () => { ['.xkp', '.xmcs', '.xmtop', '.xmbody'].forEach(sel => { const a = el.querySelector(sel), b = tmp.querySelector(sel); if (a && b) a.innerHTML = b.innerHTML });
      const pg = tmp.querySelectorAll('.xmpage'), pa = el.querySelectorAll('.xmpage'); pa.forEach((p, i) => { if (pg[i]) p.innerHTML = pg[i].innerHTML });
      const oa = el.querySelector('.xov'), ob = tmp.querySelector('.xov'); if (oa && ob) { const fa = oa.querySelector('.xfi'), st = fa ? fa.scrollTop : 0; oa.replaceWith(ob); const fb = ob.querySelector('.xfi'); if (fb) fb.scrollTop = st } else if (oa && !ob) oa.remove(); else if (!oa && ob) el.querySelector('.xw').after(ob); }) }
  function carGo() { const t = el && el.querySelector('.xmtrk'); if (t) t.style.transform = 'translateX(' + (-filt.mpg * 100) + '%)'; el && el.querySelectorAll('.xmdots button').forEach((d, i) => d.classList.toggle('on', i === filt.mpg)) }
  let sw0 = null;
  document.addEventListener('touchstart', e => { const c = e.target.closest && e.target.closest('.xmcar'); sw0 = c ? {x: e.touches[0].clientX, y: e.touches[0].clientY} : null }, {passive: true});
  document.addEventListener('touchend', e => { if (!sw0) return; const t = e.changedTouches[0], dx = t.clientX - sw0.x, dy = t.clientY - sw0.y; sw0 = null; if (Math.abs(dx) < 35 || Math.abs(dx) < Math.abs(dy)) return; filt.mpg = ((filt.mpg || 0) + (dx < 0 ? 1 : -1) + 3) % 3; carGo() }, {passive: true});
  /* números para las tarjetas de Inicio */
  let pidio = '';
  function cnt() {
    const k = sess ? sess.u + '|' + sess.r : ''; if (k !== who) { who = k; U = null; G = null }
    if (sess && pidio !== k) { pidio = k; const p = sess.r === 'S' ? cargaU(true) : sess.seg ? cargaG(true) : null; if (p) p.then(() => { try { HOME.ref() } catch (z) {} }).catch(() => {}) }
    const h = hoy(), u = U || [], g = G || [];
    const sl = u.filter(x => !x.hist && x.llego && !x.entOk), sa = sl.filter(x => x.acc && !/^sin|^ningun/i.test(String(x.acc).trim()) && !x.accOk); return {sala: U ? sl.length : undefined, salaAcc: U ? sa.length : undefined, salaHoy: sl.filter(x => loc(x.llego) === h).length, srvN: U ? u.filter(x => !x.hist && dias(loc(x.llego), h) <= 7).length : undefined, srvT: u.filter(x => !x.hist).length,
      mantP: U ? u.filter(x => x.mant && ciclo(x).activo && ciclo(x).aviso <= h && ciclo(x).vence >= h).length : undefined, mantV: u.filter(x => x.mant && ciclo(x).activo && ciclo(x).vence < h).length,
      segP: G ? g.filter(x => !x.pagado).length : undefined, segM: g.filter(x => loc(x.ts).slice(0, 7) === h.slice(0, 7)).length};
  }
  return {has: t => KS.includes(t), mount, cnt, refrescaU};
})();
