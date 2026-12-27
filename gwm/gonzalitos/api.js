/* GWM Gonzalitos v2 — Puente entre la página (Index) y Supabase.
 * La página llama a las mismas funciones que antes (apiLogin, apiBundle, ...).
 * Aquí cada una se manda a Supabase. Si una sección todavía no está conectada, avisa. */
(function () {
  const DOMINIO = '@gwm-gonzalitos.app';
  /* Safari (iPad/iPhone) a veces se queda esperando el candado de la sesión cuando hay varias pestañas
     abiertas o la pestaña estuvo dormida, y las consultas no salen. Usamos un candado solo de esta pestaña. */
  const candado = async (nombre, espera, fn) => await fn();
  /* Sesión por pestaña: cada pestaña puede tener su propia cuenta (ej. Alejandro en una, Ivan en otra).
     Una pestaña nueva arranca con la última cuenta usada; las pestañas de la misma cuenta se mantienen sincronizadas. */
  const ALM=(()=>{const es=k=>/-auth-token$/.test(k),uid=v=>{try{return JSON.parse(v).user.id}catch(e){return ''}};
   try{addEventListener('storage',e=>{if(!e.key||!es(e.key)||!e.newValue)return;const m=uid(sessionStorage.getItem(e.key));if(m&&uid(e.newValue)===m)sessionStorage.setItem(e.key,e.newValue)})}catch(e){}
   return {getItem:k=>{try{const s=sessionStorage.getItem(k);if(s!=null||!es(k))return s;if(sessionStorage.getItem('ms_aparte'))return null;const l=localStorage.getItem(k);if(l!=null)sessionStorage.setItem(k,l);return l}catch(e){return null}},
    setItem:(k,v)=>{try{sessionStorage.setItem(k,v);if(!sessionStorage.getItem('ms_como'))localStorage.setItem(k,v)}catch(e){}},
    removeItem:k=>{try{const s=sessionStorage.getItem(k);sessionStorage.removeItem(k);if(sessionStorage.getItem('ms_como'))return;const l=localStorage.getItem(k);if(l!=null&&(!s||uid(l)===uid(s)))localStorage.removeItem(k)}catch(e){}}}})();
  
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { lock: candado, storage: ALM } });

  /* Avisos al instante entre teléfonos (Supabase Realtime, canal de difusión).
     Quien hace algo que genera un aviso manda una señal; los demás refrescan su campanita al momento. */
  let canal = null; const oyentes = [];
  function canalAv() {
    if (canal) return canal;
    try {
      canal = db.channel('gwm-avisos', { config: { broadcast: { self: false } } });
      canal.on('broadcast', { event: 'aviso' }, m => oyentes.forEach(f => { try { f((m && m.payload) || {}); } catch (e) {} }));
      canal.subscribe();
    } catch (e) { canal = null; }
    return canal;
  }
  window.GWM_AVISO = {
    on(f) { oyentes.push(f); canalAv(); },
    send(t) { try { const c = canalAv(); if (c) c.send({ type: 'broadcast', event: 'aviso', payload: { t: t, ts: Date.now() } }); } catch (e) {} }
  };
  window.GWM_DB = db;
  /* Bandeja de notificaciones: Realtime manda cada aviso nuevo al instante a quien le toca. */
  let canalN = null, uidN = '';
  window.GWM_NOTIF = {
    sub(uid, cb) {
      if (!uid) return; if (canalN && uidN === uid) return;
      try { if (canalN) db.removeChannel(canalN); } catch (e) {}
      uidN = uid;
      try {
        canalN = db.channel('ntf-' + uid)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'notifs', filter: 'para=eq.' + uid }, m => { try { cb(m); } catch (e) {} })
          .subscribe();
      } catch (e) { canalN = null; }
    },
    off() { try { if (canalN) db.removeChannel(canalN); } catch (e) {} canalN = null; uidN = ''; },
    uid() { return sessionStorage.getItem('gwm_uid') || ''; }
  };

  const correo = u => String(u || '').trim().toLowerCase().replace(/\s+/g, '') + DOMINIO;
  /* Morning Start: primero la cuenta nueva (usuario@morningstart.mx); si no, la de GWM de siempre. */
  const correos = u => { const x = String(u || '').trim().toLowerCase().replace(/\s+/g, ''); return [x + '@morningstart.mx', x + DOMINIO]; };
  async function entrarCon(cli, usuario, pass) {
    let last = null;
    for (const em of correos(usuario)) { const { error } = await cli.auth.signInWithPassword({ email: em, password: String(pass || '') }); if (!error) return null; last = error; if (/rate|too many/i.test(error.message)) break; }
    return last;
  }
  const err = m => new Error(String(m || 'Error').replace(/^.*?ERROR:\s*/, ''));

  /* Una sola sesión por navegador: si en otra pestaña se entró con otro usuario, esta pestaña ya no es válida. */
  async function checa() {
    const u = sessionStorage.getItem('gwm_uid'); if (!u) return;
    const { data } = await db.auth.getSession();
    if (!data.session || data.session.user.id !== u) throw new Error('Tu sesión venció. Inicia sesión nuevamente (se entró con otro usuario en este navegador).');
  }
  /* bloquear=true (tiene Face ID): solo se cierra la pantalla; la sesión queda guardada en este teléfono para volver a entrar con Face ID. */
  window.GWM_SALIR = async function (bloquear) {
    const u = sessionStorage.getItem('gwm_uid'); sessionStorage.removeItem('gwm_uid');
    if (bloquear) return;
    try { const { data } = await db.auth.getSession(); if (data.session && (!u || data.session.user.id === u)) await db.auth.signOut({ scope: 'local' }); } catch (e) {}
  };

  async function rpc(fn, args) {
    await checa();
    const { data, error } = await db.rpc(fn, args || {});
    if (error) throw err(error.message);
    return data;
  }

  /* Cliente aparte para revisar usuario y contraseña sin tocar la sesión abierta en este navegador. */
  function cliTemp() {
    return supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'gwm_tmp_' + Math.random() }
    });
  }
  async function entrarTemp(usuario, pass) {
    const c = cliTemp();
    const error = await entrarCon(c, usuario, pass);
    if (error) throw new Error(/rate|too many/i.test(error.message) ? 'Demasiados intentos. Espera 10 minutos.' : 'Usuario o contraseña incorrectos.');
    return c;
  }

  /* ---------- archivos del expediente (Supabase Storage, carpeta = id de la solicitud) ---------- */
  const EXP = () => db.storage.from('expedientes');
  /* Copia un documento del cliente a la solicitud; si la copia directa no se puede, lo baja y lo vuelve a subir */
  async function pasaDoc(de, a) {
    try { const { error } = await EXP().copy(de, a); if (!error) return true; } catch (e) {}
    try { const { data } = await EXP().download(de); if (!data) return false; const { error } = await EXP().upload(a, data, { contentType: data.type || mimeDe(de), upsert: true }); return !error; } catch (e) { return false; }
  }
  const mimeDe = n => /\.pdf$/i.test(n) ? 'application/pdf' : /\.png$/i.test(n) ? 'image/png' : /\.webp$/i.test(n) ? 'image/webp' : 'image/jpeg';
  const b64De = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = mal; r.readAsDataURL(blob); });
  const blobDe = (b64, mime) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: mime }); };
  /* Supabase no acepta acentos ni Ñ en el nombre del archivo: García → Garcia, Treviño → Trevino */
  const limpiaNom = n => String(n || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/[\\/:*?"<>|#%{}^~\[\]`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'archivo';
  async function listar(id) {
    await checa();
    const { data, error } = await EXP().list(String(id), { limit: 200, sortBy: { column: 'created_at', order: 'asc' } });
    if (error) throw new Error('No se pudieron leer los documentos.');
    return (data || []).filter(x => x.id).map(x => ({ id: id + '/' + x.name, name: x.name, m: (x.metadata && x.metadata.mimetype) || mimeDe(x.name) }));
  }
  /* Sube un archivo. Si ya existe uno con ese nombre: reemplaza (PDF de BBVA) o le agrega (2), (3)… */
  async function subir(id, nombre, mime, b64, reemplazar) {
    let n = limpiaNom(nombre);
    if (!/\.[a-z0-9]{2,5}$/i.test(n)) n += mime === 'application/pdf' ? '.pdf' : mime === 'image/png' ? '.png' : '.jpg';
    await checa();
    let blob = blobDe(b64, mime);
    ({ blob, ruta: n } = await asegura(blob, n)); mime = blob.type;
    for (let k = 1; k < 30; k++) {
      const nm = k === 1 ? n : n.replace(/(\.[^.]+)$/, ' (' + k + ')$1');
      const { error } = await EXP().upload(id + '/' + nm, blob, { contentType: mime, upsert: !!reemplazar });
      if (!error) return id + '/' + nm;
      if (reemplazar || !/exist|duplicate|409/i.test(error.message + (error.statusCode || ''))) throw new Error('No se pudo guardar el archivo: ' + error.message);
    }
    throw new Error('No se pudo guardar el archivo.');
  }

  /* Etiquetas del formulario de clientes, en el orden en que se muestran en el expediente */
  const ETIQ = [['nombre', 'NOMBRE COMPLETO'], ['telefono', 'TELEFONO'], ['rfc', 'RFC'], ['correo', 'CORREO ELECTRONICO'], ['estadoCivil', 'ESTADO CIVIL'],
    ['calle', 'CALLE Y NUMERO'], ['colonia', 'COLONIA'], ['ciudad', 'CIUDAD'], ['estado', 'ESTADO'], ['cp', 'CODIGO POSTAL'], ['antRes', 'ANTIGÜEDAD DE RESIDENCIA (AÑOS)'],
    ['empresa', 'NOMBRE DE EMPRESA'], ['giro', 'ACTIVIDAD O GIRO DE LA EMPRESA'], ['tipoEmpresa', 'TIPO DE EMPRESA'], ['ingreso', 'INGRESO MENSUAL'], ['origen', 'ORIGEN DE LOS RECURSOS'],
    ['puesto', 'PROFESIÓN / PUESTO'], ['eCalle', 'CALLE Y NUMERO DE LA EMPRESA'], ['eColonia', 'COLONIA DE LA EMPRESA'], ['eCiudad', 'CIUDAD DE LA EMPRESA'], ['eEstado', 'ESTADO DE LA EMPRESA'],
    ['eCp', 'CODIGO POSTAL DE LA EMPRESA'], ['antEmp', 'ANTIGÜEDAD EN EL EMPLEO (AÑOS)'], ['eTel', 'TELEFONO DE LA EMPRESA'],
    ['ref1', 'REFERENCIA 1 FAMILIAR'], ['tel1', 'TELEFONO 1 FAMILIAR'], ['ref2', 'REFERENCIA 2 CONOCIDO'], ['tel2', 'TELEFONO 2 CONOCIDO'], ['buro', 'AUTORIZA BURÓ DE CRÉDITO'], ['__ts', 'FECHA DEL FORMULARIO']];

  /* Igual que Emitir.gs: convierte la respuesta del formulario en los campos de la solicitud BBVA */
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  function partes(full) {
    const P = ['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y'], t = []; let pre = [];
    String(full).trim().split(/\s+/).filter(Boolean).forEach(w => { if (P.includes(norm(w))) pre.push(w); else { t.push(pre.concat(w).join(' ')); pre = []; } });
    if (pre.length) t.push(pre.join(' '));
    const n = t.length;
    if (n <= 1) return [t[0] || '', '', '', '']; if (n === 2) return [t[0], '', t[1], '']; if (n === 3) return [t[0], '', t[1], t[2]];
    return [t[0], t.slice(1, n - 2).join(' '), t[n - 2], t[n - 1]];
  }
  function nacDe(rfc) {
    const m = /^[A-ZÑ&]{4}(\d{2})(\d{2})(\d{2})/.exec(rfc); if (!m) return '';
    const cy = new Date().getFullYear() % 100, y = +m[1];
    return m[3] + '/' + m[2] + '/' + ((y <= cy - 18 ? 2000 : 1900) + y);
  }
  const dinero = s => { const n = parseFloat(String(s).replace(/[^\d.]/g, '')); return isNaN(n) ? String(s) : n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  const num = s => { const m = String(s).match(/\d+/); return m ? m[0] : String(s || ''); };
  function emiFields(d) {
    const rfc = String(d.rfc || '').toUpperCase().replace(/\s/g, ''), nm = partes(d.nombre || ''), ec = norm(d.estadoCivil), tp = norm(d.tipoEmpresa), og = norm(d.origen);
    return {
      rfc: rfc, nombre: nm[0], nombre2: nm[1], apellido1: nm[2], apellido2: nm[3], nac: nacDe(rfc),
      telefono: String(d.telefono || '').replace(/\D/g, ''), correo: d.correo || '', genero: '',
      estadocivil: /SOLTER/.test(ec) ? 'SOL' : /UNION/.test(ec) ? 'UL' : /SEPARAD/.test(ec) ? 'CASBS' : /MANCOMUN/.test(ec) ? 'CASBM' : '',
      calle: d.calle || '', colonia: d.colonia || '', cp: d.cp || '', ciudad: d.ciudad || '', estado: d.estado || '', antres: num(d.antRes),
      empresa: d.empresa || '', giro: d.giro || '', tipo: /PUBLIC/.test(tp) ? 'PUB' : /PRIV/.test(tp) ? 'PRIV' : '',
      origen: /ASALAR|NOMINA|FIJO/.test(og) ? 'AS' : /INDEP/.test(og) ? 'IND' : /JUBIL|PENSION/.test(og) ? 'JUB' : '',
      puesto: d.puesto || '', ingreso: dinero(d.ingreso),
      ecalle: d.eCalle || '', ecolonia: d.eColonia || '', ecp: d.eCp || '', eciudad: d.eCiudad || '', eestado: d.eEstado || '',
      eant: num(d.antEmp), etel: String(d.eTel || '').replace(/\D/g, ''),
      ref1: d.ref1 || '', tel1: String(d.tel1 || '').replace(/\D/g, ''), ref2: d.ref2 || '', tel2: String(d.tel2 || '').replace(/\D/g, '')
    };
  }

  /* ---------- archivos del Facturador (Supabase Storage) ----------
   * plantillas/ · f/<folio>/ (RECIBOS/, POST-VENTA/) · sueltos/ · apartados/ */
  const FAC = () => db.storage.from('facturador');
  const PLANT = { amdaPF: 'AMDA_PF.pdf', amdaPM: 'AMDA_PM.pdf', pedido: 'PED_COT_Y_SOL.pdf', bono: 'BONO.pdf', placas: 'PLACAS.pdf' };
  const plNom = c => PLANT[c] || (/^x[a-z0-9]{4,16}$/.test(String(c)) ? 'TPL_' + c + '.pdf' : '');
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
  /* Cotización del seguro: se sube junto con el recibo y se liga al seguro que se registró solo */
  async function segCot(pref, id) {
    const f = window.SEG_COT_FILE; if (!f) return; window.SEG_COT_FILE = null;
    try { const nm = limpiaNom(f.name || 'cotizacion'), ruta = await subirF(pref + (pref.endsWith('/') ? '' : id + '-') + nm, f, true); await rpc('api_seg_cot', { p_abono: id, p_ruta: ruta, p_nombre: f.name || nm }); } catch (e) { console.warn('cotización del seguro', e); }
  }
  /* Solo se guardan PDF, PNG y JPG. Otras fotos (WEBP, HEIC, GIF…) se pasan a JPG; cualquier otro archivo se rechaza. */
  async function asegura(blob, ruta) {
    const cab = new Uint8Array(await blob.slice(0, 1024).arrayBuffer()), h = (...b) => b.every((x, i) => cab[i] === x);
    const esPdf = String.fromCharCode.apply(null, Array.from(cab)).indexOf('%PDF-') >= 0;
    const real = esPdf ? 'application/pdf' : h(0x89, 0x50, 0x4E, 0x47) ? 'image/png' : h(0xFF, 0xD8, 0xFF) ? 'image/jpeg' : '';
    const ext = { 'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg' };
    const vale = { '.pdf': /\.pdf$/i, '.png': /\.png$/i, '.jpg': /\.jpe?g$/i };
    const pon = (r, e) => vale[e].test(r) ? r : /\.[a-z0-9]{2,5}$/i.test(r) ? r.replace(/\.[a-z0-9]{2,5}$/i, e) : r + e;
    if (real) return { blob: blob.type === real ? blob : new Blob([blob], { type: real }), ruta: pon(ruta, ext[real]) };
    if (!/^image\//.test(blob.type || '')) throw new Error('Solo se pueden subir archivos PDF, JPG o PNG.');
    let img; try { img = await createImageBitmap(blob); } catch (e) { throw new Error('Esa foto no se puede abrir. Súbela como JPG, PNG o PDF.'); }
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
    const jpg = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
    if (!jpg) throw new Error('Esa foto no se puede abrir. Súbela como JPG, PNG o PDF.');
    return { blob: jpg, ruta: pon(ruta, '.jpg') };
  }
  async function subirF(ruta, blob, reemplazar) {
    await checa();
    ({ blob, ruta } = await asegura(blob, ruta));
    const { error } = await FAC().upload(ruta, blob, { contentType: blob.type, upsert: !!reemplazar });
    if (error) throw new Error(/row-level|policy|403|Unauthorized/i.test(error.message + (error.statusCode || '')) ? 'No tienes permiso para guardar ese archivo.' : 'No se pudo guardar el archivo: ' + error.message);
    return ruta;
  }
  async function bajarF(ruta, siNoHay) {
    await checa();
    const { data, error } = await FAC().download(ruta);
    if (error) { if (siNoHay) return null; throw new Error('No se pudo abrir el archivo.'); }
    return { name: ruta.split('/').pop(), mime: data.type || mimeDe(ruta), b64: await b64De(data) };
  }
  async function listarF(dir) {
    await checa();
    /* Rápido: Supabase revisa el permiso solo de los archivos de esta carpeta (sql/15). */
    try {
      const r = await db.rpc('api_listar', { p_dir: dir });
      if (!r.error && Array.isArray(r.data)) return r.data.map(x => ({ id: dir + '/' + x.name, name: x.name, mime: x.mime || mimeDe(x.name) }));
    } catch (e) {}
    const { data, error } = await FAC().list(dir, { limit: 500, sortBy: { column: 'name', order: 'asc' } });
    if (error) return [];
    return (data || []).filter(x => x.id).map(x => ({ id: dir + '/' + x.name, name: x.name, mime: (x.metadata && x.metadata.mimetype) || mimeDe(x.name) }));
  }
  function borrarF(rutas) { rutas = (rutas || []).filter(Boolean); if (rutas.length) FAC().remove(rutas).catch(() => {}); }
  const sinImgs = ab => { const o = Object.assign({}, ab || {}); delete o.imgRec; delete o.imgFac; return o; };
  /* Sube el PDF del recibo y, si vienen, las fotos del recibo y de la factura. Devuelve dónde quedaron. */
  async function subirRecibo(dir, id, ab, pdf64) {
    if (String(pdf64 || '').length < 100 || String(pdf64).length > 14e6) throw new Error('El PDF del recibo no es válido o es muy pesado.');
    const base = limpiaNom((ab && ab.fechaIso || '') + ' ' + (ab && ab.cliente || '')).slice(0, 70) + ' ' + String(id).slice(0, 6), out = { pdf: '', imgRec: '', imgFac: '' };
    try {
      out.pdf = await subirF(dir + 'APLICACION RECIBO ' + base + '.pdf', blobDe(pdf64, 'application/pdf'), true);
      for (const [k, t] of [['imgRec', 'IMAGEN RECIBO '], ['imgFac', 'IMAGEN FACTURA ']]) {
        const b = String(ab && ab[k] || ''); if (!b) continue;
        if (b.length > 9e6) throw new Error('Una de las imágenes del recibo es muy pesada.');
        out[k] = await subirF(dir + t + base + '.jpg', blobDe(b, 'image/jpeg'), true);
      }
    } catch (e) { borrarF(Object.values(out)); throw e; }
    return out;
  }
  /* Inventario pegado desde el sistema de la agencia (con o sin renglón de encabezados). Igual que Facturador.gs. */
  function invParse(texto, opt) {
    opt = opt || {};
    const N = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    /* Excel pone entre comillas las celdas que traen un salto de renglón adentro (por ejemplo el nombre del vendedor
       en dos renglones). Hay que leerlas como una sola celda, si no esa unidad se pierde. */
    const tsv = t => { const R = []; let f = [], c = '', q = false; t = String(t || '').replace(/\r\n?/g, '\n');
      for (let i = 0; i < t.length; i++) { const ch = t[i];
        if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch === '\n' ? ' ' : ch; }
        else if (ch === '"' && c === '') q = true;
        else if (ch === '\t') { f.push(c); c = ''; }
        else if (ch === '\n') { f.push(c); R.push(f); f = []; c = ''; }
        else c += ch; }
      f.push(c); R.push(f); return R; };
    const filas = (Array.isArray(texto) ? texto : tsv(texto)).map(l => l.map(x => String(x).replace(/\s+/g, ' ').trim())).filter(c => c.some(x => x));
    if (!filas.length) throw new Error('No hay nada que importar.');
    let hi = -1, H = [], col;
    for (let i = 0; i < Math.min(filas.length, 15); i++) { const h = filas[i].map(N); if (h.some(x => /^inv(entario)?\.?$|^no\.? ?inv/.test(x)) && h.some(x => /^serie|^vin/.test(x))) { hi = i; H = h; break; } }
    /* Encabezados en dos renglones (por ejemplo «Color» arriba y «Exterior | Interior» abajo, o «Días» y «Inventario»):
       se juntan para que cada columna quede como «color interior», «dias inventario», etc. */
    let hdr2 = false;
    if (hi >= 0 && filas[hi + 1]) {
      const sub = filas[hi + 1].map(N), llenas = sub.filter(x => x).length;
      const pareceSub = llenas >= 2 && sub.every(x => !x || (/^[a-z][a-z .\/º°-]{0,24}$/.test(x) && !/^(nu|demo|nuevo)$/.test(x)));
      if (pareceSub) { let arriba = ''; H = H.map((x, i) => { if (x) arriba = x; const t = x || (sub[i] ? arriba : ''); return N((t + ' ' + (sub[i] || '')).trim()); }); hdr2 = true; }
    }
    if (hi >= 0) {
      const g = (re, desde) => { for (let i = desde || 0; i < H.length; i++) if (re.test(H[i])) return i; return -1; };
      const iDias = g(/^dias sep/), iFsep = g(/^fecha sep/);
      col = { clase: g(/^clase/), inv: g(/^inv(entario)?\.?$|^no\.? ?inv/), modelo: g(/^modelo$/), version: g(/^version/), unidad: g(/^(unidad|descripcion)/), anio: g(/^ano/), color: g(/^color( ext\w*)?$|^ext(erior)?\.?$|^color exterior/),
        interior: g(/^(color )?int\w*|^color (int|interior)|interior|vestidura|tapiceria/), serie: g(/^serie|^vin/), ubic: g(/^ubicacion/), vendedor: g(/^vendedor/, iDias >= 0 ? iDias : 0), gerente: g(/^gerente/, iFsep >= 0 ? iFsep : 0), fsep: iFsep, dias: iDias, diasInv: g(/^dias( en)? inv|^antig/) };
      /* Si no viene el encabezado del interior, es la columna que sigue del color cuando trae nombres de colores */
      const datos = filas.slice(hi + (hdr2 ? 2 : 1)).filter(c => { const v = String(c[col.serie] || '').replace(/\s/g, ''); return v.length >= 10; }).slice(0, 60);
      const pareceColor = k => { const v = datos.map(c => String(c[k] || '').trim()).filter(Boolean); return v.length >= Math.max(1, datos.length * 0.5) && v.every(x => /^[A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ .\/-]{1,30}$/.test(x)); };
      if (col.interior < 0 && col.color >= 0 && col.color + 1 !== col.serie && !Object.values(col).includes(col.color + 1) && pareceColor(col.color + 1)) col.interior = col.color + 1;
      const pareceDias = k => { const v = datos.map(c => String(c[k] || '').trim()).filter(Boolean); return v.length >= Math.max(1, datos.length * 0.5) && v.every(x => /^\d{1,4}$/.test(x)); };
      if (col.diasInv < 0) { const k0 = Math.max(col.color, col.interior) + 1; if (k0 > 0 && !Object.values(col).includes(k0) && pareceDias(k0)) col.diasInv = k0; }
      /* Columnas que la agencia ya acomodó a mano (por nombre de encabezado): mandan sobre lo detectado */
      const fijas = opt.cols || {};
      Object.keys(fijas).forEach(k => { if (!(k in col)) return; const nm = N(fijas[k]); if (!nm) { col[k] = -1; return; } const i = H.indexOf(nm); if (i >= 0) col[k] = i; });
      if (col.unidad < 0 && col.modelo < 0) throw new Error('No encontré la columna de la unidad (Modelo). Copia también el renglón de encabezados.');
    } else col = { clase: -1, inv: 0, unidad: 1, serie: 2, color: 3, anio: 4, interior: -1, vendedor: -1, gerente: -1, fsep: -1, dias: -1, diasInv: -1, modelo: -1, version: -1, ubic: -1 };
    const cel = (c, k) => col[k] >= 0 && col[k] < c.length ? String(c[col[k]] || '').trim() : '';
    const out = [], vistos = {}; let ign = 0;
    filas.slice(hi >= 0 ? hi + (hdr2 ? 2 : 1) : 0).forEach(c => {
      const inv = cel(c, 'inv').replace(/\D/g, '') || cel(c, 'inv'), serie = cel(c, 'serie').toUpperCase().replace(/\s/g, '');
      if (!inv || serie.length < 10) { ign++; return; }
      let uni = cel(c, 'unidad'); if (!uni) { const m = cel(c, 'modelo'), v = cel(c, 'version'); uni = v && m.split(' ').length < 3 && m.toUpperCase().indexOf(v.toUpperCase()) < 0 ? m + ' ' + v : (m || v); }
      let clase = cel(c, 'clase').toUpperCase(); if (/^NUEV/.test(clase)) clase = 'NU'; else if (/^DEM/.test(clase)) clase = 'DEMO';
      const fila = [inv, uni.toUpperCase(), serie, cel(c, 'color').toUpperCase(), cel(c, 'anio').replace(/\D/g, '').slice(0, 4), clase, cel(c, 'interior').toUpperCase(),
        /* Las separaciones del sistema de planta no cuentan (a veces solo marcan las de sala): solo valen las de la app. */
        '', '', '', '', cel(c, 'diasInv').replace(/\D/g, ''), cel(c, 'ubic').toUpperCase()];
      /* Una unidad = una serie. El mismo número puede existir en NU y en DEMO (NU-27-4 y DEMO-27-4). */
      if (vistos[serie] !== undefined) out[vistos[serie]] = fila; else { vistos[serie] = out.length; out.push(fila); }
    });
    /* Para la vista previa: qué encabezado se usó en cada dato */
    const enc = hi >= 0 ? H.map((x, i) => (hdr2 ? (filas[hi][i] || '') + ' ' + (filas[hi + 1][i] || '') : filas[hi][i] || '').replace(/\s+/g, ' ').trim() || ('Columna ' + (i + 1))) : [];
    return { filas: out, ign: ign, enc: hi >= 0, cols: hi >= 0 ? Object.assign({}, col) : null, heads: enc, hnorm: hi >= 0 ? H.slice() : [],
      ej: hi >= 0 ? (filas.slice(hi + (hdr2 ? 2 : 1)).find(c => String(c[col.serie] || '').replace(/\s/g, '').length >= 10) || []) : [] };
  }

  const API = {
    /* ---------- sesión ---------- */
    async apiLogin(usuario, pass) {
      const error = await entrarCon(db, usuario, pass);
      if (error) throw new Error(/rate|too many/i.test(error.message) ? 'Demasiados intentos. Espera 10 minutos.' : 'Usuario o contraseña incorrectos.');
      try { const { data } = await db.auth.getSession(); sessionStorage.setItem('gwm_uid', data.session.user.id); } catch (e) {}
      try { return await rpc('api_login'); }
      catch (e) { await db.auth.signOut({ scope: 'local' }); throw new Error('Tu usuario no tiene rol asignado. Pídele al gerente que lo active.'); }
    },
    apiBundle: (t, vr, va, all) => rpc('api_bundle', { vr: vr || '', va: va || '', p_all: !!all }),
    async apiCambiarClave(usuario, actual, nueva) {
      nueva = String(nueva || '');
      if (nueva.length < 6) throw new Error('La contraseña nueva debe tener al menos 6 caracteres.');
      if (nueva.length > 64) throw new Error('La contraseña es demasiado larga.');
      if (nueva === String(actual)) throw new Error('La contraseña nueva debe ser distinta a la actual.');
      const c = await entrarTemp(usuario, actual);
      const { error } = await c.auth.updateUser({ password: nueva });
      await c.auth.signOut({ scope: 'local' });
      if (error) throw new Error('No se pudo cambiar la contraseña: ' + error.message);
      return { ok: true };
    },

    /* ---------- público ---------- */
    apiGetPublicConfig: () => rpc('api_boot').then(b => b.cfg),
    apiCreateRecord: (d, tok, vr) => rpc('api_crear_registro', { d: d || {}, vr: vr || '' }),
    apiGetRol: fecha => rpc('api_get_rol', { p_fecha: String(fecha || '') }),

    /* ---------- asistencia con QR ---------- */
    async apiAsistencia(usuario, pass, scan) {
      if (!scan) throw new Error('Escanea el QR de hoy en la agencia para registrar tu asistencia.');
      const c = await entrarTemp(usuario, pass);
      const { data, error } = await c.rpc('api_asistencia', { p_scan: scan });
      await c.auth.signOut({ scope: 'local' });
      if (error) throw err(error.message);
      return data;
    },
    /* Asistencia desde la app ya abierta: lee el QR con la cámara y registra con la sesión actual (sin volver a escribir la contraseña). */
    async apiAsisQr(t, texto) {
      texto = String(texto || '').trim(); let tok = '';
      try { tok = new URL(texto, location.href).searchParams.get('a') || ''; } catch (e) {}
      if (!tok && /^[\w-]{8,}$/.test(texto)) tok = texto;
      if (!tok) throw new Error('Ese no es el QR de asistencia de la agencia.');
      const q = await rpc('qr_escanear', { a: tok });
      if (!q || q.state !== 'ok') throw new Error('Ese QR ya no es válido. Escanea el QR de hoy en recepción.');
      return rpc('api_asistencia', { p_scan: q.scan });
    },
    /* Morning Start: mis agencias (para el botón de la estrella) */
    apiMsYo: () => rpc('ms_yo'),
    /* Volver a entrar con Face ID: usa la sesión que ya estaba guardada en este teléfono. */
    async apiReentrar(uid) {
      let s = null; try { const { data } = await db.auth.getSession(); s = data.session; } catch (e) {}
      if (!s || (uid && s.user.id !== uid)) return null;
      sessionStorage.setItem('gwm_uid', s.user.id);
      try { return await rpc('api_login'); } catch (e) { sessionStorage.removeItem('gwm_uid'); return null; }
    },
    async apiQrUrl() {
      const tok = await rpc('api_qr');
      return location.origin + location.pathname + '?a=' + encodeURIComponent(tok);
    },

    /* ---------- clientes de piso ---------- */
    apiUpdateRecord: (t, id, ch, vr) => rpc('api_update_record', { p_id: id, ch: ch || {}, vr: vr || '' }),
    apiSetSubido: (t, id, val, vr) => rpc('api_set_subido', { p_id: id, val: !!val, vr: vr || '' }),
    apiAddComment: (t, id, texto, vr) => rpc('api_add_comment', { p_id: id, texto: String(texto || ''), vr: vr || '' }),
    apiDeleteRecord: (t, id) => rpc('api_delete_record', { p_id: id }),
    apiReasignar: (t, ids, nuevo) => rpc('api_reasignar', { ids: (ids || []).map(String), nuevo: String(nuevo || '') }),

    /* ---------- configuración y rol de piso ---------- */
    apiSaveConfig: (t, conf) => rpc('api_save_config', { conf: conf || {} }),
    apiSaveRol: (t, fecha, items) => rpc('api_save_rol', { p_fecha: String(fecha || ''), items: items || [] }),

    /* ---------- solicitudes ---------- */
    apiSolList: (t, v) => rpc('api_sol_list', { p_ver: v || '' }),
    apiSolBanco: (t, id, b, e) => rpc('api_sol_banco', { p_id: id, banco: String(b || ''), estatus: String(e || '') }),
    apiSolBancoLote: (t, id, c) => rpc('api_sol_banco_lote', { p_id: id, cambios: c || [] }),
    apiSolBancos: (t, l) => rpc('api_sol_bancos', { lista: l || [] }),
    apiSolComment: (t, id, x) => rpc('api_sol_comment', { p_id: id, texto: String(x || '') }),
    apiSolReasignar: (t, id, n) => rpc('api_sol_reasignar', { p_id: id, nuevo: String(n || '') }),
    /* Vincular una solicitud al perfil del cliente por su No. de cliente (p_ok=false solo pregunta de quién es) */
    apiSolCliente: (t, id, no, ok) => rpc('api_sol_cliente', { p_id: id, p_no: String(no || ''), p_ok: !!ok }),
    async apiSolBorrar(t, id) {
      const r = await rpc('api_sol_borrar', { p_id: id });
      try { const l = await listar(id); await EXP().remove(l.map(f => f.id).concat([id + '/ine/INE_FRENTE.jpg', id + '/ine/INE_REVERSO.jpg'])); } catch (e) {}
      return r;
    },
    async apiSolDetail(t, id) {
      const [d, files] = await Promise.all([rpc('api_sol_detalle', { p_id: id }), listar(id)]);
      let datos = [];
      if (d.resp && d.resp.__ts) d.resp.__ts = new Date(d.resp.__ts).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
      if (d.resp) datos = ETIQ.map(e => [e[1], String(d.resp[e[0]] || '').trim()]).filter(p => p[1]);
      if (!datos.length && Array.isArray(d.datos)) datos = d.datos;
      return { datos: datos, files: files };
    },
    async apiSolFile(t, id, fid) {
      await checa();
      const { data, error } = await EXP().download(fid);
      if (error) throw new Error('No se pudo abrir el archivo.');
      return { name: fid.split('/').pop(), mime: data.type || mimeDe(fid), b64: await b64De(data) };
    },
    async apiSolFileBorrar(t, id, fid) {
      await checa();
      if (String(fid).indexOf(String(id) + '/') !== 0) throw new Error('Ese archivo no es de esta solicitud.');
      const { error } = await EXP().remove([fid]);
      if (error) throw new Error('No se pudo borrar el archivo: ' + error.message);
      return { ok: true };
    },
    /* Guarda aparte las dos fotos recortadas de la INE (carpeta ine/, no salen en la lista) para pasarlas al alta */
    async apiSolIneFotos(t, id, f, r) {
      await checa();
      for (const [n, o] of [['INE_FRENTE.jpg', f], ['INE_REVERSO.jpg', r]]) {
        if (!o || !o.bytes) continue;
        await EXP().upload(id + '/ine/' + n, new Blob([o.bytes], { type: 'image/jpeg' }), { contentType: 'image/jpeg', upsert: true });
      }
      return { ok: true };
    },
    async apiSolIneGet(t, id) {
      await checa(); const o = {};
      for (const n of ['INE_FRENTE.jpg', 'INE_REVERSO.jpg']) { const { data } = await EXP().download(id + '/ine/' + n); if (data) o[n] = await b64De(data); }
      return o;
    },
    async apiSolUpload(t, id, nombre, mime, b64) {
      if (!/^(image\/|application\/pdf)/.test(String(mime))) throw new Error('Solo imágenes o PDF.');
      if (String(b64).length > 12e6) throw new Error('Archivo muy pesado (máximo ~9 MB).');
      await subir(id, nombre, mime, b64, false);
      return { ok: true };
    },
    apiVinculos: () => rpc('api_vinculos'),

    /* ---------- emitir solicitud BBVA ---------- */
    apiEmitList: () => rpc('api_emit_list'),
    async apiEmitPrev(t, i) { const r = await rpc('api_emit_prev', { p_i: +i }), f = emiFields(r); f._llave = r.llave || ''; f._docs = Array.isArray(r.docs) ? r.docs : []; return f; },
    /* Documentos que el cliente subió desde el link (carpeta resp/<llave>/) */
    async apiRespDoc(t, llave, nombre) {
      await checa(); const { data, error } = await EXP().download('resp/' + llave + '/' + nombre);
      if (error || !data) throw new Error('No se pudo abrir el documento.');
      return { name: nombre, mime: mimeDe(nombre), b64: await b64De(data) };
    },
    async apiEmitFondo() {
      /* la plantilla está en recursos/img/bbva/ */
      const baja = async n => { for (const u of ['recursos/img/bbva/' + n]) { const r = await fetch(u); if (r.ok) return b64De(await r.blob()); } throw new Error('Falta la plantilla de BBVA.'); };
      const [a, b] = await Promise.all([baja('fondo-a.jpg'), baja('fondo-b.jpg')]);
      return JSON.stringify({ a: a, b: b });
    },
    async apiEmitir(t, i, f, asesor, prep, p64) {
      if (!p64) throw new Error('No se pudo generar el PDF. Revisa tu internet e inténtalo de nuevo.');
      const sol = await rpc('api_emitir', { p_i: +i, f: f || {}, p_asesor: String(asesor || '') });
      const nombre = ('SOLICITUD BBVA - ' + sol.nombre).replace(/[\\/:*?"<>|]/g, ' ') + '.pdf';
      const id = await subir(sol.id, nombre, 'application/pdf', p64, true);
      /* Lo que subió el cliente desde el link pasa al expediente (y la INE también a ine/ para el Alta de cliente) */
      if (prep && prep.llave && (prep.docs || []).length) {
        for (const n of prep.docs) {
          const de = 'resp/' + prep.llave + '/' + n;
          /* con el nombre que usa el expediente para acomodarlo en su sección (INE, estados de cuenta, comprobante, CSF) */
          const dest = n.replace(/^INE_(FRENTE|REVERSO)/, 'INE - $1').replace(/^ESTADO_CUENTA_(\d+)/, 'ESTADO DE CUENTA - $1').replace(/^COMPROBANTE_DOMICILIO/, 'COMPROBANTE - DOMICILIO').replace(/^CSF\./, 'CSF - CONSTANCIA.');
          await pasaDoc(de, sol.id + '/' + dest);
          if (/^INE_(FRENTE|REVERSO)\.jpg$/.test(n)) await pasaDoc(de, sol.id + '/ine/' + n);
        }
      }
      return { sol: sol, pdf: { id: id, name: nombre, mime: 'application/pdf', b64: p64 } };
    },

    /* ---------- bitácora de entregas ---------- */
    apiBitEstado: (t, fecha) => rpc('api_bit_estado', { p_fecha: String(fecha || '') }),
    apiClienteRenombrar: (t, folios, o) => rpc('api_cliente_renombrar', { p_folios: (folios || []).map(String), p: o || {} }),
    apiReciboFirmas: (t, o) => rpc('api_recibo_firmas', { rc: o || {} }),
    apiBitBloqueo: (t, fecha, motivo, on) => rpc('api_bit_bloqueo', { p_fecha: String(fecha || ''), p_motivo: String(motivo || ''), p_on: !!on }),
    apiBitSolicitar: (t, d) => rpc('api_bit_solicitar', { d: d || {} }),
    apiBitAgregar: (t, d) => rpc('api_bit_agregar', { d: d || {} }),
    apiBitSerieMal: (t, id, serie) => rpc('api_bit_serie_mal', { p_id: String(id), p_serie: String(serie || '') }),
    apiBitAccItem: (t, id, item, si, total) => rpc('api_bit_acc_item', { p_id: String(id), p_item: String(item), p_si: !!si, p_total: +total || 0 }),
    apiBitAcc: (t, id, si) => rpc('api_bit_acc', { p_id: String(id), p_si: !!si }),
    apiBitLlego: (t, id, si) => rpc('api_bit_llego', { p_id: String(id), p_si: !!si }),
    apiSrvUnidades: () => rpc('api_srv_unidades', {}),
    apiSrvContacto: (t, id, tel, correo) => rpc('api_srv_contacto', { p_id: String(id), p_tel: String(tel || ''), p_correo: String(correo || '') }),
    apiSrvAgregar: (t, d) => rpc('api_srv_agregar', { d: d || {} }),
    apiSrvBaja: (t, id, si) => rpc('api_srv_baja', { p_id: String(id), p_si: !!si }),
    /* Servicio hecho con sus fotos: las fotos van al Facturador en srv/<unidad>/<fecha>/ */
    async apiSrvMant(t, id, hecho, fecha, fotos) {
      const f = String(fecha || ''), dir = 'srv/' + limpiaNom(id) + '/' + f; let n = 0;
      if (hecho && fotos && fotos.length) { for (let i = 0; i < fotos.length; i++) { const blob = await (await fetch(fotos[i])).blob(); await subirF(dir + '/' + String(i + 1).padStart(2, '0') + '.jpg', blob, true); n++; } }
      const r = await rpc('api_srv_mant', { p_id: String(id), p_hecho: !!hecho, p_fecha: f, p_nfotos: n });
      if (!hecho) { try { borrarF((await listarF(dir)).map(x => x.id)); } catch (e) {} }
      return r;
    },
    async apiSrvFotos(t, id, fecha) {
      const L = await listarF('srv/' + limpiaNom(id) + '/' + String(fecha || '')); if (!L.length) return [];
      const { data, error } = await FAC().createSignedUrls(L.map(x => x.id), 3600);
      if (error) throw new Error('No se pudieron abrir las fotos.');
      return (data || []).map(x => x.signedUrl).filter(Boolean);
    },
    apiSegLista: () => rpc('api_seg_lista', {}),
    apiSegMarcar: (t, id, ok) => rpc('api_seg_marcar', { p_id: String(id), p_ok: !!ok }),
    apiSegAseg: (t, id, aseg) => rpc('api_seg_aseg', { p_id: String(id), p_aseg: String(aseg || '') }),
    async apiSegBorrar(t, id) { const r = await rpc('api_seg_borrar', { p_id: String(id) }); if (r && r.rutas) borrarF(r.rutas); return r; },
    /* Póliza y factura del seguro: el PDF va al Facturador en seg/<id>/ */
    async apiSegPoliza(t, id, nombre, b64) {
      const ruta = await subirF('seg/' + id + '/POLIZA ' + limpiaNom(String(nombre || '').replace(/\.pdf$/i, '')).slice(0, 80) + '.pdf', blobDe(b64, 'application/pdf'), true);
      const r = await rpc('api_seg_poliza', { p_id: String(id), p_ruta: ruta, p_nombre: String(nombre || '') });
      if (r && r.__viejo) borrarF([r.__viejo]); if (r) delete r.__viejo; return r;
    },
    async apiSegPolizaArchivo(t, id) { const r = await rpc('api_seg_poliza_archivo', { p_id: String(id) }); if (!r || !r.ruta) return null; const f = await bajarF(r.ruta); return Object.assign(f, { name: r.name || f.name, aseg: r.aseg, cliente: r.cliente }); },
    apiSegPolizaDe: (t, folio) => rpc('api_seg_poliza_de', { p_folio: String(folio || '') }),
    apiKpiCliente: (t, folio) => rpc('api_kpi_cliente', { p_folio: String(folio || '') }),
    apiSegFacBuscar: (t, q) => rpc('api_seg_fac_buscar', { p_q: String(q || '') }),
    apiSegFacLigar: (t, id, folio) => rpc('api_seg_fac_ligar', { p_id: String(id), p_folio: String(folio || '') }),
    async apiSegFacSubir(t, id, nombre, b64) {
      const ruta = await subirF('seg/' + id + '/FACTURA ' + limpiaNom(String(nombre || '').replace(/\.pdf$/i, '')).slice(0, 80) + '.pdf', blobDe(b64, 'application/pdf'), true);
      const r = await rpc('api_seg_fac_subir', { p_id: String(id), p_ruta: ruta, p_nombre: String(nombre || '') });
      if (r && r.__viejo) borrarF([r.__viejo]); if (r) delete r.__viejo; return r;
    },
    async apiSegFacArchivo(t, id) { const r = await rpc('api_seg_fac_archivo', { p_id: String(id) }); if (!r || !r.ruta) return null; const f = await bajarF(r.ruta); return Object.assign(f, { name: r.name || f.name, cliente: r.cliente }); },
    async apiSegCotArchivo(t, id) { const r = await rpc('api_seg_cot_archivo', { p_id: String(id || '') }); if (!r || !r.ruta) return null; const f = await bajarF(r.ruta); return Object.assign(f, { name: r.name || f.name }); },
    apiBitDecidir: (t, id, ok) => rpc('api_bit_decidir', { p_id: String(id), p_ok: !!ok }),
    apiAjustes: () => rpc('ms_ajustes'),
    apiMiCuenta: () => rpc('ms_yo'),
    apiTelefonoSet: (t, tel) => rpc('ms_telefono_set', { p_tel: String(tel || '') }),
    async apiFn(t, body) { const { data, error } = await db.functions.invoke('ms-correo', { body: body || {} }); if (error) throw new Error('Sin conexión. Intenta de nuevo.'); if (data && data.error) throw new Error(data.error); return data; },
    apiAjustesSet: (t, o) => rpc('ms_ajustes_set', { p_aj: o || {} }),
    apiBitVb: (t, id, si) => rpc('api_bit_vb', { p_id: String(id), p_si: !!si }),
    apiBitBuscar: (t, q, mes) => rpc('api_bit_buscar', { p_q: String(q || ''), p_mes: String(mes || '') }),
    apiBitFactSerie: (t, serie) => rpc('api_bit_fact_serie', { p_serie: String(serie || '') }),
    apiBitPlacas: (t, serie, folio) => rpc('api_bit_placas', { p_serie: String(serie || ''), p_folio: String(folio || '') }),
    apiBitGuardar: (t, id, d) => rpc('api_bit_guardar', { p_id: String(id), d: d || {} }),
    apiBitBorrar: (t, id) => rpc('api_bit_borrar', { p_id: String(id) }),
    apiBitOrden: (t, fecha, ids) => rpc('api_bit_orden', { p_fecha: String(fecha || ''), ids: ids || [] }),

    /* ---------- placas (prueba de manejo) ---------- */
    apiPlacasEstado: () => rpc('api_placas_estado'),
    apiPlacasIniciar: (placa, d) => rpc('api_placas_iniciar', { p_placa: String(placa || ''), d: d || {} }),
    apiPlacasDetener: placa => rpc('api_placas_detener', { p_placa: String(placa || '') }),
    apiPlacasCancelar: (t, placa) => rpc('api_placas_cancelar', { p_placa: String(placa || '') }),
    apiPlacasHistorial: () => rpc('api_placas_historial'),
    apiPlacasMarcar: (t, id, v) => rpc('api_placas_marcar', { p_id: String(id), valor: !!v }),
    apiPlacasFolio: (t, id, folio) => rpc('api_placas_folio', { p_id: String(id), folio: String(folio || '') }),
    apiPlacasBorrar: (t, id) => rpc('api_placas_borrar', { p_id: String(id) }),
    apiPlacasEditar: (t, id, d) => rpc('api_placas_editar', { p_id: String(id), d: d || {} }),
    apiPlacasCfg: (t, c) => rpc('api_placas_cfg', { c: c || {} }),

    /* ---------- KPI's ---------- */
    apiKpi: (t, mes) => rpc('api_kpi', { p_mes: String(mes || '') }),
    apiKpiSet: (t, mes, asesor, campo, valor) => rpc('api_kpi_set', { p_mes: String(mes || ''), p_asesor: String(asesor || ''), campo: String(campo || ''), valor: valor == null ? '' : String(valor) }),
    apiKpiOrden: (t, lista) => rpc('api_kpi_orden', { lista: lista || [] }),
    apiKpiCopiar: (t, mes) => rpc('api_kpi_copiar', { p_mes: String(mes || '') }),
    apiKpiFacturas: (t, mes) => rpc('api_kpi_facturas', { p_mes: String(mes || '') }),
  apiKpiFacSet: (t, folio, campo, valor) => rpc('api_kpi_fac_set', { p_folio: String(folio || ''), p_campo: String(campo || ''), p_valor: valor == null ? '' : String(valor) }),
  apiKpiDiaGet: (t, fecha) => rpc('api_kpi_dia_get', { p_fecha: String(fecha || '') }),
    apiKpiDia: (t, fecha, tipo, mapa) => rpc('api_kpi_dia', { p_fecha: String(fecha || ''), tipo: String(tipo || ''), mapa: mapa || {} }),

    /* ---------- facturador ---------- */
    apiFactBoot: () => rpc('api_fact_boot'),
    async apiFactCatalogos() {
      const f = await rpc('api_mis_flags');
      if (!f.fact) throw new Error('Tu acceso a Facturador no está activo. Pídeselo al administrador de accesos.');
      const r = await fetch('recursos/catalogos.json'); if (!r.ok) throw new Error('Faltan los catálogos del Facturador.'); return r.json();
    },
    apiFactLista: () => rpc('api_fact_lista'),
    async apiFactGet(t, ref) {
      const r = await rpc('api_fact_get', { ref: String(ref || '') });
      r.files = await listarF('f/' + r.item.folio);
      return r;
    },
    apiFactGuardar: (t, d) => rpc('api_fact_guardar', { d: d || {} }),
    async apiFactSubir(t, folio, nombre, mime, b64) {
      if (String(b64).length > 20.9e6) throw new Error('El expediente pesa más de 15 MB, que es lo máximo que se puede guardar.');
      const blob = blobDe(b64, mime || 'application/octet-stream'), ruta = await subirF('f/' + folio + '/' + limpiaNom(nombre), blob, true), nm = ruta.split('/').pop();
      await rpc('api_fact_subido', { p_folio: String(folio), nombre: nm, ruta: ruta, tam: blob.size });
      return { id: ruta, url: '' };
    },
    /* Solicitudes de crédito del cliente de esta factura (por No. de cliente, RFC o nombre), con sus datos y documentos */
    async apiFactSolicitudes(t, folio) {
      const L = await rpc('api_fact_solicitudes', { p_folio: String(folio || '') }) || [];
      return L.map(x => {
        const r = x.resp || {}, datos = ETIQ.map(e => [e[1], String(r[e[0]] || '').trim()]).filter(p => p[1] && p[0] !== 'FECHA');
        const bancos = (x.bancos || []).filter(b => b && b.b), fecha = x.ts ? new Date(x.ts).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
        return { id: x.id, fecha: fecha, bancosTxt: bancos.map(b => b.b + (b.e ? ' ' + String(b.e).toLowerCase() : '')).join(', '), datos: datos, archivos: (x.archivos || []).map(f => ({ id: f.id, name: f.name, m: f.m || mimeDe(f.name) })) };
      });
    },
    /* Busca al cliente por su No. de cliente: su última compra (datos y documentos) o, si aún no compra, su Alta de cliente */
    async apiClienteNum(t, no) {
      const r = await rpc('api_cliente_num', { p_no: String(no || '').trim() });
      if (!r) return null;
      if (r.folio) { try { r.archivos = (await listarF('f/' + r.folio)).map(x => x.name); } catch (e) { r.archivos = []; } }
      return r;
    },
    /* Compartir la venta con otro asesor ('' = ya no se comparte) */
    apiFactVendedor: (t, folio, vendedor) => rpc('api_fact_vendedor', { p_folio: String(folio || ''), p_vendedor: String(vendedor || '') }),
    apiFactDocEdit: (t, folio, k, v) => rpc('api_fact_doc_edit', { p_folio: String(folio || ''), p_k: String(k || ''), p_v: v || {} }),
    apiFactSueltos: () => rpc('api_fact_sueltos'),
    apiFactUnirAsesor: (t, de, a) => rpc('api_fact_unir_asesor', { p_de: String(de || ''), p_a: String(a || '') }),
    apiFactSueltoOk: (t, nombre) => rpc('api_fact_suelto_ok', { p_nombre: String(nombre || '') }),
    async apiFactArchivoBorrar(t, folio, nombre) {
      await checa();
      const ruta = 'f/' + folio + '/' + limpiaNom(nombre), { error } = await FAC().remove([ruta]);
      if (error) throw new Error('No se pudo quitar el archivo: ' + error.message);
      try { await rpc('api_fact_borrado', { p_folio: String(folio), nombre: limpiaNom(nombre) }); } catch (e) {}
      return { ok: true };
    },
    async apiFactArchivo(t, folio, nombre) {
      const f = await bajarF('f/' + folio + '/' + limpiaNom(nombre), true);
      return f ? { mime: f.mime, b64: f.b64 } : null;
    },
    apiFactCancelar: (t, folio, o) => rpc('api_fact_cancelar', { p_folio: String(folio), o: o || {} }),
    apiFactNoFactura: (t, folio, nf, qid) => rpc('api_fact_no_factura', { p_folio: String(folio), nf: String(nf || ''), p_qid: qid == null ? null : String(qid) }),
    apiFactPlacasGuardar: (t, folio, nf, p) => rpc('api_fact_placas_guardar', { p_folio: String(folio), nf: String(nf || ''), pl: p || {} }),
    apiFactBorrar: (t, folio) => rpc('api_fact_borrar', { p_folio: String(folio) }),
    /* ---------- trámite de placas → Financiamiento ---------- */
    async apiPushPub() {
      let k = await rpc('api_push_pub');
      if (!k) { const { data, error } = await db.functions.invoke('push', { body: { init: true } }); if (error) throw err(error.message); k = data && data.pub; }
      if (!k) throw new Error('El servicio de avisos todavía no está listo.');
      return k;
    },
    apiPushGuardar: (t, sub, ua) => rpc('api_push_guardar', { s: sub, p_ua: String(ua || '') }),
    apiPushBorrar: (t, ep) => rpc('api_push_borrar', { p_endpoint: String(ep || '') }),
    apiNotifs: (t, lim) => rpc('api_notifs', { p_lim: lim || 40 }),
    apiNotifsLeer: (t, ids) => rpc('api_notifs_leer', { p_ids: ids && ids.length ? ids.map(Number) : null }),
    apiNotifsBorrar: (t, ids) => rpc('api_notifs_borrar', { p_ids: ids && ids.length ? ids.map(Number) : null }),
    apiPlacasFirma: () => rpc('api_placas_firma'),
    apiPlacasFirmaSet: (t, n) => rpc('api_placas_firma_set', { p_nombre: String(n || '') }),
    apiPtrEnviar: (t, folio, d) => rpc('api_ptr_enviar', { p_folio: String(folio), d: d || {} }),
    apiPtrMios: () => rpc('api_ptr_mios'),
    apiPtrBorrar: (t, id) => rpc('api_ptr_borrar', { p_id: String(id) }),
    apiPtrLista: (t, est) => rpc('api_ptr_lista', { p_est: String(est || '') }),
    apiPtrMarcar: (t, id, est, nota) => rpc('api_ptr_marcar', { p_id: String(id), p_est: String(est || ''), p_nota: String(nota || '') }),
    async apiPtrFactura(t, folio) { const f = await bajarF(await rpc('api_ptr_fac', { p_folio: String(folio) })); return { mime: f.mime, b64: f.b64, name: f.name }; },
    apiTplCfg: () => rpc('api_tpl_cfg'),
    apiTplCfgSet: (t, cfg) => rpc('api_tpl_cfg_set', { p_cfg: cfg || {} }),
    apiFactMapa: (t, mp) => rpc('api_fact_mapa', { mp: mp || {} }),
    apiFactAsesores: (t, l) => rpc('api_fact_asesores', { lista: l || [] }),
    async apiFactPlantilla(t, clave) {
      const nm = plNom(clave); if (!nm) throw new Error('Plantilla desconocida.');
      const f = await bajarF('plantillas/' + nm, true);
      if (!f) throw new Error('Falta subir una plantilla (' + clave + '): entra a Facturador > Ajustes y súbela.');
      return { nombre: nm, b64: f.b64 };
    },
    async apiFactPlantillasEstado(t, extra) {
      const l = await listarF('plantillas'), o = {};
      Object.keys(PLANT).concat(Array.isArray(extra) ? extra : []).forEach(k => { const nm = plNom(k); o[k] = nm && l.some(x => x.name === nm) ? nm : ''; });
      return o;
    },
    async apiFactPlantillaSubir(t, clave, b64) {
      const nm = plNom(clave); if (!nm) throw new Error('Plantilla desconocida.');
      if (String(b64).length > 14e6) throw new Error('El archivo es muy pesado.');
      const blob = blobDe(b64, 'application/pdf');
      if (blob.size < 1000 || atob(String(b64).slice(0, 8)).slice(0, 4) !== '%PDF') throw new Error('Ese archivo no es un PDF.');
      await subirF('plantillas/' + nm, blob, true);
      return { ok: true, nombre: nm };
    },
    async apiReciboHeader() {
      const f = await rpc('api_mis_flags');
      if (!f.rec) throw new Error('Tu acceso a Aplicación de recibo no está activo. Pídeselo al administrador de accesos.');
      return b64De(await (await fetch('recursos/img/recibo-header.jpg')).blob());
    },

    /* ---------- cuentas (recibos aplicados) ---------- */
    apiFactCuentas: () => rpc('api_fact_cuentas'),
    apiFactCuenta: (t, folio) => rpc('api_fact_cuenta', { p_folio: String(folio) }),
    async apiFactAbonar(t, folio, ab, pdf64) {
      const id = uuid(), arch = await subirRecibo('f/' + folio + '/RECIBOS/', id, ab, pdf64);
      let r; try { r = await rpc('api_fact_abonar', { p_folio: String(folio), ab: sinImgs(ab), p_id: id, archivos: arch }); }
      catch (e) { borrarF(Object.values(arch)); throw e; }
      await segCot('f/' + folio + '/SEGURO/', id); return r;
    },
    async apiFactReciboSuelto(t, ab, pdf64) {
      const id = uuid(), arch = await subirRecibo('sueltos/', id, ab, pdf64);
      let r; try { r = await rpc('api_fact_recibo_suelto', { ab: sinImgs(ab), p_id: id, archivos: arch }); }
      catch (e) { borrarF(Object.values(arch)); throw e; }
      await segCot('sueltos/SEGURO-', id); return r;
    },
    async apiFactAbono(t, folio, id) {
      const r = await rpc('api_fact_abono', { p_folio: String(folio), p_id: id });
      const [a, b] = await Promise.all([r.imgRecRuta, r.imgFacRuta].map(x => x ? bajarF(x, true).then(f => f ? f.b64 : '') : Promise.resolve('')));
      r.imgRec = a; r.imgFac = b; delete r.imgRecRuta; delete r.imgFacRuta; delete r.ts; delete r.por; delete r.tienePdf;
      return r;
    },
    async apiFactAbonoEditar(t, folio, id, ab, pdf64) {
      const arch = await subirRecibo('f/' + folio + '/RECIBOS/', id + '-' + Date.now().toString(36), ab, pdf64);
      let r; try { r = await rpc('api_fact_abono_editar', { p_folio: String(folio), p_id: id, ab: sinImgs(ab), archivos: arch }); }
      catch (e) { borrarF(Object.values(arch)); throw e; }
      borrarF((r.__viejos || []).filter(x => x && !Object.values(arch).includes(x))); delete r.__viejos;
      return r;
    },
    apiFactAbonoVincular: (t, folio, id) => rpc('api_fact_abono_vincular', { p_folio: String(folio), p_id: id }),
    async apiFactAbonoArchivo(t, folio, id) {
      const ruta = await rpc('api_fact_abono_ruta', { p_folio: String(folio), p_id: id }), f = await bajarF(ruta);
      return { name: f.name, b64: f.b64 };
    },
    async apiFactAbonoBorrar(t, folio, id) {
      const r = await rpc('api_fact_abono_borrar', { p_folio: String(folio), p_id: id });
      borrarF(r.__viejos || []); delete r.__viejos; return r;
    },
    async apiFactCfdiSubir(t, folio, nombre, b64, det, dp) {
      if (String(b64 || '').length > 14e6) throw new Error('El archivo es muy pesado.');
      const blob = blobDe(b64, 'application/pdf');
      if (blob.size < 1000 || atob(String(b64).slice(0, 8)).slice(0, 4) !== '%PDF') throw new Error('Ese archivo no es un PDF.');
      const ruta = 'f/' + folio + '/' + limpiaNom('FACTURA ' + (String(det || '').trim().toUpperCase() || folio) + '.pdf');
      await subirF(ruta, blob, true);
      const r = await rpc('api_fact_cfdi_set', { p_folio: String(folio), ruta: ruta, det: String(det || ''), p_fecha: String(dp && dp.fecha || ''), p_serie: String(dp && dp.serie || '') });
      if (r.__viejo) borrarF([r.__viejo]); delete r.__viejo;
      return r;
    },
    async apiBitFactura(t, serie, nombre, b64) {
      if (String(b64 || '').length > 14e6) throw new Error('El archivo es muy pesado.');
      if (atob(String(b64).slice(0, 8)).slice(0, 4) !== '%PDF') throw new Error('La factura debe ser el PDF.');
      const ruta = 'b/' + limpiaNom(String(serie || 'sin-serie').toUpperCase()) + '/' + limpiaNom(nombre || 'FACTURA.pdf');
      await subirF(ruta, blobDe(b64, 'application/pdf'), true); return ruta;
    },
    async apiArchivo(t, ruta) { const f = await bajarF(String(ruta || '')); return { name: f.name, b64: f.b64 }; },
    async apiFactCfdiArchivo(t, folio) {
      const f = await bajarF(await rpc('api_fact_cfdi_ruta', { p_folio: String(folio) }));
      return { name: f.name, b64: f.b64 };
    },

    /* ---------- inventario y apartados ---------- */
    apiInvVer: () => rpc('api_inv_ver'),
    apiBitUbicacion: (t, serie) => rpc('api_bit_ubicacion', { p_serie: String(serie || '') }),
    apiInvUbicacion: (t, inv, ub, serie) => rpc('api_inv_ubicacion', { p_inv: String(inv), p_ub: String(ub || ''), p_serie: String(serie || '') }),
    async apiInvPegar(t, texto, reemplazar, pre) {
      const x = pre && Array.isArray(pre.filas) ? { filas: pre.filas, ign: pre.ign || 0, enc: true } : invParse(texto);
      return rpc('api_inv_guardar', { filas: x.filas, reemplazar: !!reemplazar, ign: x.ign, encabezados: x.enc });
    },
    /* Correcciones de la agencia: cómo se lee cada descripción (d) y qué columna es cada dato (c) */
    apiInvMapa: (t, p) => rpc('api_inv_mapa', { p: p || {} }),
    apiInvBorrar: (t, inv, serie) => rpc('api_inv_borrar', { p_inv: String(inv), p_serie: String(serie || '') }),
    async apiInvApartar(t, inv, cliente, mime, b64, asesor) {
      b64 = String(b64 || ''); mime = String(mime || 'image/jpeg');
      if (String(cliente || '').trim().length < 3) throw new Error('Escribe el nombre del cliente.');
      if (b64.length < 200) throw new Error('Sube o toma la foto del recibo de apartado.');
      if (b64.length > 12e6) throw new Error('La foto pesa demasiado.');
      if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error('El recibo debe ser una foto.');
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const ruta = await subirF('apartados/' + limpiaNom('APARTADO ' + inv + ' ' + new Date().toISOString().slice(0, 10) + ' ' + String(cliente).slice(0, 40) + ' ' + uuid().slice(0, 6)) + '.' + ext, blobDe(b64, mime), false);
      mime = /\.png$/i.test(ruta) ? 'image/png' : 'image/jpeg';
      try { return await rpc('api_inv_apartar', { p_inv: String(inv), cliente: String(cliente), ruta: ruta, mime: mime, p_asesor: String(asesor || '') }); }
      catch (e) { borrarF([ruta]); throw e; }
    },
    apiInvLiberar: (t, inv) => rpc('api_inv_liberar', { p_inv: String(inv) }),
    async apiInvRecibo(t, id) {
      const r = await rpc('api_inv_recibo', { p_id: String(id) }); if (!r || !r.ruta) return null;
      const f = await bajarF(r.ruta, true); return f ? { mime: r.mime || f.mime, b64: f.b64 } : null;
    },

    /* ---------- post-venta ---------- */
    apiPvLista: () => rpc('api_pv_lista'),
    apiPvEntregar: (t, folio) => rpc('api_pv_entregar', { p_folio: String(folio) }),
    apiPvDeshacer: (t, folio) => rpc('api_pv_deshacer', { p_folio: String(folio) }),
    apiPvSeg: (t, folio, n, on) => rpc('api_pv_seg', { p_folio: String(folio), n: +n, p_on: on === true || on === 'true' }),
    apiPvTipo: (t, folio, tipo) => rpc('api_pv_tipo', { p_folio: String(folio), p_tipo: String(tipo || '') }),
    async apiPvDoc(t, folio, k, nombre, b64) {
      if (!b64 || String(b64).length > 14e6) throw new Error('Archivo vacío o muy pesado.');
      const nm = limpiaNom(nombre).replace(/(\.pdf)?$/i, '.pdf'), ruta = 'f/' + folio + '/POST-VENTA/' + nm, blob = blobDe(b64, 'application/pdf');
      await subirF(ruta, blob, true);
      const r = await rpc('api_pv_doc_set', { p_folio: String(folio), k: String(k), info: { id: ruta, name: nm, size: blob.size } });
      if (r.__viejo && r.__viejo !== ruta) borrarF([r.__viejo]); delete r.__viejo;
      return r;
    },
    async apiPvDocGet(t, folio, k) {
      const r = await rpc('api_pv_doc_ruta', { p_folio: String(folio), k: String(k) }), f = await bajarF(r.ruta);
      return { name: r.name || f.name, b64: f.b64 };
    },
    async apiPvDocDel(t, folio, k) {
      const r = await rpc('api_pv_doc_del', { p_folio: String(folio), k: String(k) });
      if (r.__viejo) borrarF([r.__viejo]); return { ok: true };
    },
    apiPvRecibos: (t, folio) => rpc('api_pv_recibos', { p_folio: String(folio) }),
    async apiPvReciboPdf(t, folio, id) {
      const f = await bajarF(await rpc('api_pv_recibo_ruta', { p_folio: String(folio), p_id: id }));
      return { name: f.name, b64: f.b64 };
    },

    /* ---------- accesos de asesores (solo Ivan) ---------- */
    apiAccLista: () => rpc('api_acc_lista'),
    apiAccPlan: (t, asesor, plan) => rpc('api_acc_plan', { p_asesor: String(asesor || ''), p_plan: String(plan || '') }),
    apiAccSet: (t, asesor, mod, on) => rpc('api_acc_set', { p_asesor: String(asesor || ''), modulo: String(mod || ''), p_on: on === true || on === 'true' }),

    /* ---------- bitácora: facturas pagadas para llenar la solicitud ---------- */
    apiBitFacturas: () => rpc('api_bit_facturas'),
    /* Alta de cliente: se guarda con sus documentos y el Facturador la reusa por nombre */
    /* Usuarios (gerente) */
    apiUsrLista: () => rpc('api_usr_lista'),
    apiUsrAlta: (t, u, c, r, a) => rpc('api_usr_alta', { p_usuario: u, p_clave: c, p_rol: r, p_asesor: a || '' }),
    apiUsrEditar: (t, u, r, a, act) => rpc('api_usr_editar', { p_usuario: u, p_rol: r, p_asesor: a || '', p_activo: !!act }),
    apiUsrClave: (t, u, c) => rpc('api_usr_clave', { p_usuario: u, p_clave: c }),
    /* Contratos por banco (F&I) */
    apiContratos: (t, banco, mes) => rpc('api_contratos', { p_banco: banco || '', p_mes: mes || '' }),
    apiContratosMeta: (t, banco, mes, n) => rpc('api_contratos_meta', { p_banco: banco || '', p_mes: mes, p_meta: n }),
    apiAltaPiso: () => rpc('api_alta_piso'),
    /* Pantalla de inicio: números de las tarjetas según el rol */
    apiInicio: () => rpc('api_inicio'),
    apiAltaBuscar: (t, nombre) => rpc('api_alta_buscar', { p_nombre: String(nombre || '') }),
    async apiAltaGuardar(t, d, archivos) {
      const r = await rpc('api_alta_guardar', { d: d }), id = r.id, ok = [];
      try {
        for (const f of (archivos || [])) { const r2 = await subirF('altas/' + id + '/' + f.name, blobDe(f.b64, f.mime), true); ok.push(r2.split('/').pop()); }
      } finally { await rpc('api_alta_archivos', { p_id: id, lista: ok }); }
      return { id: id, archivos: ok };
    },
    apiAltaArchivo: (t, id, nombre) => bajarF('altas/' + id + '/' + nombre, true),
    /* Anticipo sin factura desde un alta con No. de cliente: el PDF queda en la carpeta del alta */
    async apiAltaAnticipo(t, alta, ab, pdf64) {
      const id = uuid(), arch = await subirRecibo('altas/' + alta + '/', id, ab, pdf64);
      let r; try { r = await rpc('api_alta_anticipo', { p_alta: alta, ab: sinImgs(ab), p_id: id, archivos: arch }); }
      catch (e) { borrarF(Object.values(arch)); throw e; }
      return r;
    },
    /* Rechazos de leads (sql/18) */
    apiRechLista: () => rpc('api_rech_lista'),
    apiRechGuardar: (t, id, link, nota) => rpc('api_rech_guardar', { p_id: id || null, p_link: link || '', p_nota: nota || '' }),
    apiRechBorrar: (t, id) => rpc('api_rech_borrar', { p_id: id }),
    /* Alta de cliente → Administración (sql/16) */
    apiAltaMias: () => rpc('api_alta_mias'),
    apiAltaBorrar: (t, id) => rpc('api_alta_borrar', { p_id: id }),
    apiAltaRevLista: (t, est) => rpc('api_alta_rev_lista', { p_est: est || 'pend' }),
    apiAltaRev: (t, id, no, nota) => rpc('api_alta_rev', { p_id: id, p_no: no || '', p_nota: nota || '' }),

    /* ---------- diagnóstico ---------- */
    apiDiag: async () => ({ total: 0, pasos: [{ n: 'Servidor Supabase', ms: 0, e: '', sz: 0 }] })
  };

  /* Lo que la página usa en lugar de google.script.run */
  window.GWM_INVPARSE = invParse;
  window.GWM_CALL = function (name, args) {
    const f = API[name];
    if (!f) return Promise.reject(new Error('Esta sección todavía no está conectada al servidor nuevo.'));
    return Promise.resolve().then(() => f.apply(null, args));
  };

  /* Arranque: listas, fecha, rol de hoy y, si se abrió desde el QR, el escaneo. */
  window.GWM_BOOT = (async function () {
    const a = new URLSearchParams(location.search).get('a') || '';
    /* Si en esta pestaña había quedado otro usuario, se olvida y se arranca limpio (sale el inicio de sesión) en vez de quedarse en error */
    const arranque = () => rpc('api_boot').catch(e => { if (!/sesión venció/i.test(e.message)) throw e; try { sessionStorage.removeItem('gwm_uid'); sessionStorage.removeItem('gwm_s'); } catch (z) {} return rpc('api_boot'); });
    const [boot, qr] = await Promise.all([
      arranque(),
      a ? rpc('qr_escanear', { a: a }).catch(() => ({ state: 'bad', scan: '' })) : Promise.resolve({ state: '', scan: '' })
    ]);
    return { boot: boot, qrState: qr.state || '', scan: qr.scan || '' };
  })();
})();
