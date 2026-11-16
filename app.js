/* ===== SUPABASE ===== */
const SUPABASE_URL = "https://tdhwfyiwwwiymurkshlm.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkaHdmeWl3d3dpeW11cmtzaGxtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2NzE4NTUsImV4cCI6MjA5ODI0Nzg1NX0.30ZNz9DrD3yVDNIkG58PCfkdNxUa54xjUkbn-XNs_98";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ===== NAVBAR scroll ===== */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
});

/* ===== MENÚ BURGER (móvil) ===== */
const burger = document.getElementById('burger');
const navLinks = document.querySelector('.nav-links');
burger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

/* ===== REVEAL ON SCROLL ===== */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      // pequeño escalonado para elementos en la misma fila
      setTimeout(() => e.target.classList.add('visible'), i * 80);
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });
revealEls.forEach(el => revealObserver.observe(el));

/* ===== MODAL AUTH (Supabase Auth) ===== */
const overlay = document.getElementById('modalOverlay');
let usuarioLogueado = false;

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (session) {
    usuarioLogueado = true;
    actualizarNavAuth();
  }
});

function abrirModal(panel) {
  cambiarPanel(panel);
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function cerrarModal() {
  overlay.classList.remove('open');
  document.body.style.overflow = '';
}
function cambiarPanel(nombre) {
  document.getElementById('panelLogin').style.display      = nombre === 'login'      ? '' : 'none';
  document.getElementById('panelRegistro').style.display   = nombre === 'registro'   ? '' : 'none';
  document.getElementById('panelExito').style.display      = nombre === 'exito'      ? '' : 'none';
  document.getElementById('panelPerfil').style.display     = nombre === 'perfil'     ? '' : 'none';
  document.getElementById('panelRecuperar').style.display  = nombre === 'recuperar'  ? '' : 'none';
}

function traducirErrorAuth(mensaje) {
  if (/Invalid login credentials/i.test(mensaje)) return 'Correo o contraseña incorrectos.';
  if (/User already registered/i.test(mensaje))   return 'Ya existe una cuenta con ese correo.';
  if (/Password should be at least/i.test(mensaje)) return 'La contraseña debe tener al menos 8 caracteres.';
  if (/Unable to validate email address/i.test(mensaje)) return 'Ese correo no es válido.';
  return 'Algo ha ido mal. Inténtalo de nuevo.';
}

async function loginExito() {
  const email = document.getElementById('loginEmail').value.trim();
  const errEl = document.getElementById('loginError');
  const btn   = document.getElementById('loginBtn');
  errEl.textContent = '';
  if (!email) { errEl.textContent = 'Escribe tu correo electrónico.'; return; }
  btn.disabled = true;

  const { error } = await supabaseClient.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin }
  });

  btn.disabled = false;
  if (error) { errEl.textContent = traducirErrorAuth(error.message); return; }

  cambiarPanel('recuperar');
}

async function registroExito() {
  const nombre = document.getElementById('registroNombre').value.trim();
  const email  = document.getElementById('registroEmail').value.trim();
  const errEl  = document.getElementById('registroError');
  const btn    = document.getElementById('registroBtn');
  errEl.textContent = '';
  btn.disabled = true;

  const { data, error } = await supabaseClient.auth.signInWithOtp({
    email,
    options: { data: { full_name: nombre }, emailRedirectTo: window.location.origin }
  });

  btn.disabled = false;
  if (error) { errEl.textContent = traducirErrorAuth(error.message); return; }

  cambiarPanel('recuperar');
}

function actualizarNavAuth() {
  const navAuth = document.querySelector('.nav-auth');
  navAuth.innerHTML = `<button class="btn-outline" onclick="abrirPerfil()">🌸 Mi cuenta</button>
    <button class="btn-outline" onclick="cerrarSesion()">Cerrar sesión</button>`;
}

async function abrirPerfil() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return;

  document.getElementById('perfilEmail').value       = user.email;
  document.getElementById('perfilError').textContent = '';
  document.getElementById('perfilOk').textContent    = '';

  const nombre = user.user_metadata?.full_name || '';
  document.getElementById('perfilBienvenida').textContent = nombre ? `Hola, ${nombre} 👋` : 'Gestiona tus datos personales.';

  const { data } = await supabaseClient
    .from('perfiles')
    .select('nombre, telefono, direccion_envio')
    .eq('user_id', user.id)
    .maybeSingle();

  if (data) {
    document.getElementById('perfilNombre').value    = data.nombre || nombre;
    document.getElementById('perfilTelefono').value  = data.telefono || '';
    document.getElementById('perfilDireccion').value = data.direccion_envio || '';
  } else {
    document.getElementById('perfilNombre').value    = nombre;
    document.getElementById('perfilTelefono').value  = '';
    document.getElementById('perfilDireccion').value = '';
  }

  // Cargar pedidos
  const { data: pedidos } = await supabaseClient
    .from('pedidos')
    .select('created_at, producto, estado')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  const lista = document.getElementById('perfilPedidosList');
  if (pedidos && pedidos.length > 0) {
    lista.innerHTML = pedidos.map(p => {
      const fecha = new Date(p.created_at).toLocaleDateString('es-ES');
      return `<div class="perfil-pedido-item"><span>🌷 ${p.producto || 'Pedido'}</span><span class="perfil-pedido-fecha">${fecha}</span><span class="perfil-pedido-estado">${p.estado || 'En proceso'}</span></div>`;
    }).join('');
  } else {
    lista.innerHTML = '<p class="perfil-vacio">Aún no tienes pedidos.</p>';
  }

  abrirModal('perfil');
}

async function guardarPerfil() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return;

  const nombre    = document.getElementById('perfilNombre').value.trim();
  const telefono  = document.getElementById('perfilTelefono').value.trim();
  const direccion = document.getElementById('perfilDireccion').value.trim();
  const errEl     = document.getElementById('perfilError');
  const okEl      = document.getElementById('perfilOk');
  const btn       = document.getElementById('perfilBtn');
  errEl.textContent = '';
  okEl.textContent  = '';
  btn.disabled = true;

  const { error } = await supabaseClient
    .from('perfiles')
    .upsert({ user_id: user.id, nombre, telefono, direccion_envio: direccion, updated_at: new Date().toISOString() });

  btn.disabled = false;
  if (error) { errEl.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; return; }
  okEl.textContent = '¡Guardado! 🌸';
  document.getElementById('perfilBienvenida').textContent = nombre ? `Hola, ${nombre} 👋` : 'Gestiona tus datos personales.';
}

async function cerrarSesion() {
  await supabaseClient.auth.signOut();
  usuarioLogueado = false;
  const navAuth = document.querySelector('.nav-auth');
  navAuth.innerHTML = `<button class="btn-outline" onclick="abrirModal('login')">Iniciar sesión</button>
    <button class="btn-solid" onclick="abrirModal('registro')">Registrarse</button>`;
}

/* Restaura la sesión si ya había una activa (recarga de página) */
supabaseClient.auth.getSession().then(({ data }) => {
  if (data.session) {
    usuarioLogueado = true;
    actualizarNavAuth();
  }
});

function encargar() {
  if (usuarioLogueado) {
    // Abre el chatbot directamente
    cerrarModal();
    const floraToggle = document.getElementById('floraToggle');
    floraToggle.click();
  } else {
    abrirModal('login');
  }
}

/* cerrar modal con Escape */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cerrarModal();
});

/* exponer funciones globales al HTML inline */
window.abrirModal     = abrirModal;
window.cerrarModal    = cerrarModal;
window.cambiarPanel   = cambiarPanel;
window.loginExito     = loginExito;
window.registroExito  = registroExito;
window.cerrarSesion   = cerrarSesion;
window.encargar       = encargar;
window.abrirPerfil    = abrirPerfil;
window.guardarPerfil  = guardarPerfil;

/* ===== CHATBOT ===== */
(function () {
  const CONFIG = {
    nombreTienda: "Floristería Chabe",
    whatsapp: "34614386123",
    horario: { apertura: 10, cierre: 20 },
    diasCerrado: [0],
  };

  const $ = (id) => document.getElementById(id);
  const chat = $("floraChat"), body = $("floraBody"), toggle = $("floraToggle");
  $("floraNombre").textContent = CONFIG.nombreTienda;

  let pedido = {};
  let abierto = false;

  function scrollAbajo() { body.scrollTop = body.scrollHeight; }

  function burbuja(texto, quien = "bot") {
    const div = document.createElement("div");
    div.className = "flora-msg flora-" + quien;
    div.innerHTML = texto;
    body.appendChild(div);
    scrollAbajo();
    return div;
  }

  function botEscribe(callback, ms = 650) {
    const t = document.createElement("div");
    t.className = "flora-typing";
    t.innerHTML = "<span></span><span></span><span></span>";
    body.appendChild(t); scrollAbajo();
    setTimeout(() => { t.remove(); callback(); }, ms);
  }

  function botDice(texto, despues, ms) {
    botEscribe(() => { burbuja(texto, "bot"); if (despues) despues(); }, ms);
  }

  function opciones(lista, onPick) {
    const cont = document.createElement("div");
    cont.className = "flora-options";
    lista.forEach((op) => {
      const b = document.createElement("button");
      b.className = "flora-chip"; b.type = "button"; b.textContent = op;
      b.onclick = () => { cont.remove(); burbuja(op, "user"); onPick(op); };
      cont.appendChild(b);
    });
    body.appendChild(cont); scrollAbajo();
  }

  function pedirTexto({ label, placeholder, multilinea, validar, onOk }) {
    const form = document.createElement("div");
    form.className = "flora-form";
    const campo = multilinea
      ? `<textarea class="flora-input" id="floraTmp" placeholder="${placeholder || ''}"></textarea>`
      : `<input class="flora-input" id="floraTmp" placeholder="${placeholder || ''}">`;
    form.innerHTML = `<label>${label}</label>${campo}<div class="flora-error" id="floraErr"></div><button class="flora-send" type="button">Enviar</button>`;
    body.appendChild(form); scrollAbajo();
    const input = form.querySelector("#floraTmp");
    const err   = form.querySelector("#floraErr");
    input.focus();
    const enviar = () => {
      const val  = input.value.trim();
      const fallo = validar ? validar(val) : (val ? null : "Escribe algo, porfa 🙂");
      if (fallo) { err.textContent = fallo; return; }
      form.remove(); burbuja(val.replace(/\n/g, "<br>"), "user"); onOk(val);
    };
    form.querySelector(".flora-send").onclick = enviar;
    if (!multilinea) input.addEventListener("keydown", (e) => { if (e.key === "Enter") enviar(); });
  }

  function pedirFecha(onOk) {
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const min = hoy.toISOString().split("T")[0];
    const form = document.createElement("div");
    form.className = "flora-form";
    form.innerHTML = `<label>Elige el día de recogida</label>
      <input class="flora-input" type="date" id="floraTmp" min="${min}">
      <div class="flora-error" id="floraErr"></div>
      <button class="flora-send" type="button">Confirmar día</button>`;
    body.appendChild(form); scrollAbajo();
    const input = form.querySelector("#floraTmp");
    const err   = form.querySelector("#floraErr");
    form.querySelector(".flora-send").onclick = () => {
      if (!input.value) { err.textContent = "Elige una fecha 📅"; return; }
      const d = new Date(input.value + "T00:00:00");
      if (CONFIG.diasCerrado.includes(d.getDay())) { err.textContent = "Ese día estamos cerrados, elige otro 🌿"; return; }
      const txt = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      form.remove(); burbuja(txt.charAt(0).toUpperCase() + txt.slice(1), "user");
      onOk(input.value, txt);
    };
  }

  function pedirHora(onOk) {
    const franjas = [];
    for (let h = CONFIG.horario.apertura; h < CONFIG.horario.cierre; h++) {
      franjas.push(`${String(h).padStart(2,"0")}:00`);
      franjas.push(`${String(h).padStart(2,"0")}:30`);
    }
    opciones(franjas, (hora) => onOk(hora));
  }

  /* --- Flujo conversacional --- */
  function iniciar() {
    pedido = {};
    botDice(`¡Hola! 🌷 Soy el asistente de <b>${CONFIG.nombreTienda}</b>. ¿En qué te ayudo?`, () => {
      botDice("Elige una opción 👇", () => {
        opciones(["🌸 Encargar un ramo", "🕒 Reservar recogida", "💬 Hablar por WhatsApp"], (op) => {
          if (op.includes("ramo"))     { pedido.tipo = "Encargo de ramo personalizado"; ramoOcasion(); }
          else if (op.includes("Reservar")) { pedido.tipo = "Reserva de recogida"; reservaFecha(); }
          else abrirWhatsAppDirecto();
        });
      });
    });
  }

  function ramoOcasion() {
    botDice("¡Genial! ¿Para qué ocasión es el ramo?", () => {
      opciones(["Cumpleaños", "Aniversario", "Condolencias", "Solo porque sí", "Otra"], (op) => {
        pedido.ocasion = op; ramoFlores();
      });
    });
  }
  function ramoFlores() {
    botDice("¿Tienes alguna flor en mente?", () => {
      opciones(["Rosas", "Tulipanes", "Girasoles", "Sorpréndeme", "Otras"], (op) => {
        if (op === "Otras") {
          pedirTexto({ label: "¿Qué flores te gustaría?", placeholder: "Ej: peonías y eucalipto", onOk: (v) => { pedido.flores = v; ramoColores(); } });
        } else { pedido.flores = op; ramoColores(); }
      });
    });
  }
  function ramoColores() {
    botDice("¿Y algún color o gama que prefieras?", () => {
      opciones(["Tonos rojos", "Tonos rosas", "Blancos", "Amarillos", "Variado"], (op) => {
        pedido.colores = op; ramoPresupuesto();
      });
    });
  }
  function ramoPresupuesto() {
    botDice("¿Qué presupuesto aproximado tienes en mente?", () => {
      opciones(["Menos de 20€", "20–40€", "40–60€", "Más de 60€"], (op) => {
        pedido.presupuesto = op; ramoTarjeta();
      });
    });
  }
  function ramoTarjeta() {
    botDice("¿Quieres añadir un mensaje en una tarjeta? 💌", () => {
      opciones(["Sí, escribir mensaje", "Sin tarjeta"], (op) => {
        if (op.startsWith("Sí")) {
          pedirTexto({ label: "Mensaje para la tarjeta", placeholder: "Ej: Feliz cumpleaños, mamá ❤️", multilinea: true, onOk: (v) => { pedido.tarjeta = v; ramoEntrega(); } });
        } else { pedido.tarjeta = "Sin tarjeta"; ramoEntrega(); }
      });
    });
  }
  function ramoEntrega() {
    botDice("¿Cómo prefieres recibir el ramo?", () => {
      opciones(["🏪 Recogida en tienda", "🚚 Entrega a domicilio"], (op) => {
        if (op.includes("Recogida")) { pedido.modo = "Recogida en tienda"; ramoCuando(); }
        else { pedido.modo = "Entrega a domicilio"; ramoDireccion(); }
      });
    });
  }
  function ramoDireccion() {
    botDice("¡Genial! ¿A qué dirección te lo llevamos? 🚚", () => {
      pedirTexto({ label: "Dirección de entrega", placeholder: "Calle, número, piso, CP y población", multilinea: true, onOk: (v) => { pedido.direccion = v; ramoCuandoEntrega(); } });
    });
  }
  function ramoCuandoEntrega() {
    botDice("¿Qué día quieres recibirlo?", () => {
      pedirFecha((iso, txt) => {
        pedido.fechaISO = iso; pedido.fecha = txt;
        botDice("¿En qué franja horaria te viene bien? 🕒", () => pedirHora((h) => { pedido.hora = h; datosContacto(); }));
      });
    });
  }
  function ramoCuando() {
    botDice("Perfecto. ¿Qué día lo quieres recoger?", () => {
      pedirFecha((iso, txt) => {
        pedido.fechaISO = iso; pedido.fecha = txt;
        botDice("¿A qué hora te viene bien? 🕒", () => pedirHora((h) => { pedido.hora = h; datosContacto(); }));
      });
    });
  }

  function reservaFecha() {
    pedido.modo = "Recogida en tienda";
    botDice("Vale, vamos a reservar tu recogida. ¿Qué día quieres pasar?", () => {
      pedirFecha((iso, txt) => {
        pedido.fechaISO = iso; pedido.fecha = txt;
        botDice("¿A qué hora? 🕒", () => pedirHora((h) => {
          pedido.hora = h;
          botDice("¿Tienes un número de pedido o algo que contarme? (si no, escribe «no»)", () => {
            pedirTexto({ label: "Detalle del pedido", placeholder: "Ej: Pedido #123 / ramo de rosas", onOk: (v) => { if (v.toLowerCase() !== "no") pedido.detalle = v; datosContacto(); } });
          });
        }));
      });
    });
  }

  function datosContacto() {
    botDice("Ya casi está 🌿 ¿Cómo te llamas?", () => {
      pedirTexto({ label: "Tu nombre", placeholder: "Nombre y apellido", onOk: (v) => {
        pedido.nombre = v;
        botDice("¿Y un teléfono de contacto?", () => {
          pedirTexto({
            label: "Teléfono", placeholder: "600 11 22 33",
            validar: (v) => /^[0-9 +]{9,15}$/.test(v) ? null : "Pon un teléfono válido (9 dígitos) 📞",
            onOk: (v) => { pedido.telefono = v; resumen(); }
          });
        });
      }});
    });
  }

  async function guardarPedido() {
    try {
      await supabaseClient.from("pedidos").insert({
        tipo: pedido.tipo || null, ocasion: pedido.ocasion || null,
        flores: pedido.flores || null, colores: pedido.colores || null,
        presupuesto: pedido.presupuesto || null, tarjeta: pedido.tarjeta || null,
        detalle: pedido.detalle || null, modo: pedido.modo || null,
        direccion: pedido.direccion || null, fecha: pedido.fecha || null,
        hora: pedido.hora || null, nombre: pedido.nombre || null,
        telefono: pedido.telefono || null
      });
    } catch (e) { console.error("No se pudo guardar el pedido:", e); }
  }

  function resumen() {
    guardarPedido();
    let txt = "¡Genial! Este es tu resumen 👇<br><br>";
    txt += `<b>${pedido.tipo}</b><br>`;
    if (pedido.ocasion)    txt += `🎀 Ocasión: ${pedido.ocasion}<br>`;
    if (pedido.flores)     txt += `🌸 Flores: ${pedido.flores}<br>`;
    if (pedido.colores)    txt += `🎨 Colores: ${pedido.colores}<br>`;
    if (pedido.presupuesto) txt += `💶 Presupuesto: ${pedido.presupuesto}<br>`;
    if (pedido.tarjeta)    txt += `💌 Tarjeta: ${pedido.tarjeta}<br>`;
    if (pedido.detalle)    txt += `📦 Detalle: ${pedido.detalle}<br>`;
    if (pedido.modo === "Entrega a domicilio") {
      txt += `🚚 Entrega a domicilio<br>📍 ${pedido.direccion}<br>📅 Día: ${pedido.fecha} (franja ${pedido.hora})<br>`;
    } else {
      txt += `🏪 Recogida en tienda<br>📅 Recogida: ${pedido.fecha} a las ${pedido.hora}<br>`;
    }
    txt += `👤 ${pedido.nombre} · 📞 ${pedido.telefono}`;
    botDice(txt, () => {
      botDice("Para confirmarlo, envíamelo por WhatsApp y te respondo enseguida 🌷", () => {
        botonWhatsApp();
        if (pedido.modo === "Recogida en tienda" && pedido.fechaISO && pedido.hora) {
          body.appendChild(botonCalendario());
        }
        const reiniciar = document.createElement("button");
        reiniciar.className = "flora-restart"; reiniciar.textContent = "↺ Empezar de nuevo";
        reiniciar.onclick = () => { body.innerHTML = ""; iniciar(); };
        body.appendChild(reiniciar); scrollAbajo();
      });
    });
  }

  function botonCalendario() {
    const horaInicio = pedido.hora.replace(":", "");
    const [h, m] = pedido.hora.split(":").map(Number);
    const horaFin = `${String(h + 1).padStart(2, "0")}${String(m).padStart(2, "0")}`;
    const fecha = pedido.fechaISO.replace(/-/g, "");

    let detalle = `Recogida en Floristería Chabe (Calle Jesús y María 23, Madrid)`;
    if (pedido.flores)      detalle += `\nFlores: ${pedido.flores}`;
    if (pedido.colores)     detalle += `\nColores: ${pedido.colores}`;
    if (pedido.presupuesto) detalle += `\nPresupuesto: ${pedido.presupuesto}`;
    if (pedido.detalle)     detalle += `\nDetalle: ${pedido.detalle}`;
    detalle += `\nCliente: ${pedido.nombre} · ${pedido.telefono}`;
    detalle += `\nPago: en tienda`;

    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `🌸 Recogida ${pedido.nombre} – Floristería Chabe`,
      dates: `${fecha}T${horaInicio}00/${fecha}T${horaFin}00`,
      details: detalle,
      location: "Calle Jesús y María 23, Madrid"
    });

    const a = document.createElement("a");
    a.className = "flora-wasap-btn";
    a.href = `https://calendar.google.com/calendar/render?${params.toString()}`;
    a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = `📅 Añadir al calendario`;
    return a;
  }

  function construirMensaje() {
    let m = `¡Hola ${CONFIG.nombreTienda}! Quiero hacer un pedido:\n\n`;
    m += `• ${pedido.tipo}\n`;
    if (pedido.ocasion)    m += `• Ocasión: ${pedido.ocasion}\n`;
    if (pedido.flores)     m += `• Flores: ${pedido.flores}\n`;
    if (pedido.colores)    m += `• Colores: ${pedido.colores}\n`;
    if (pedido.presupuesto) m += `• Presupuesto: ${pedido.presupuesto}\n`;
    if (pedido.tarjeta)    m += `• Tarjeta: ${pedido.tarjeta}\n`;
    if (pedido.detalle)    m += `• Detalle: ${pedido.detalle}\n`;
    if (pedido.modo === "Entrega a domicilio") {
      m += `• Entrega a domicilio\n• Dirección: ${pedido.direccion}\n• Día: ${pedido.fecha} (franja ${pedido.hora})\n`;
    } else {
      m += `• Recogida en tienda\n• Día: ${pedido.fecha} a las ${pedido.hora}\n`;
    }
    m += `• Nombre: ${pedido.nombre}\n• Teléfono: ${pedido.telefono}\n`;
    return m;
  }

  function botonWhatsApp() {
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(construirMensaje())}`;
    const a = document.createElement("a");
    a.className = "flora-wasap-btn"; a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.788-.711zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg> Enviar pedido por WhatsApp`;
    body.appendChild(a); scrollAbajo();
  }

  function abrirWhatsAppDirecto() {
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("¡Hola! Quería hacer una consulta sobre las flores 🌷")}`;
    const a = document.createElement("a");
    a.className = "flora-wasap-btn"; a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = "💬 Abrir WhatsApp";
    botDice("¡Sin problema! Te abro WhatsApp para escribirnos directamente 👇", () => { body.appendChild(a); scrollAbajo(); });
  }

  function abrir() {
    abierto = true; chat.classList.add("flora-open");
    $("floraBadge").style.display = "none";
    body.innerHTML = "";
    iniciar();
  }
  function cerrar() { abierto = false; chat.classList.remove("flora-open"); }

  toggle.onclick = () => abierto ? cerrar() : abrir();
  $("floraClose").onclick = cerrar;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && abierto) cerrar(); });
})();
