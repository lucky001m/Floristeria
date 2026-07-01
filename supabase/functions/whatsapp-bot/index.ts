import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const VERIFY_TOKEN     = Deno.env.get("VERIFY_TOKEN") ?? "";
const WA_TOKEN         = Deno.env.get("WA_TOKEN") ?? "";
const PHONE_NUMBER_ID  = Deno.env.get("PHONE_NUMBER_ID") ?? "1151856228016532";
const FLORIST_WHATSAPP = Deno.env.get("FLORIST_WHATSAPP") ?? "34685695303";

async function enviarMensaje(to: string, texto: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${WA_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: texto },
    }),
  });
  if (!res.ok) {
    console.error(`Error enviando mensaje a ${to}: ${res.status} ${await res.text()}`);
  }
}

function respuestaAutomatica(texto: string): string {
  const t = texto.toLowerCase();

  if (/hola|buenas|buenos|hey|hi|hello|ola|buen/.test(t)) {
    return (
      "¡Hola! 🌷 Bienvenida/o a *Floral Bloom*.\n\n" +
      "¿En qué puedo ayudarte?\n\n" +
      "🌸 Escribe *precio* — ver nuestros ramos\n" +
      "🕒 Escribe *horario* — cuándo estamos abiertos\n" +
      "📦 Escribe *pedido* — encargar flores\n" +
      "📍 Escribe *ubicacion* — dónde encontrarnos"
    );
  }

  if (/precio|coste|cuesta|cuanto|cuánto|€|euro/.test(t)) {
    return (
      "💐 Nuestros ramos desde:\n\n" +
      "🌹 Ramo Romántico — desde *35€*\n" +
      "🌸 Ramo Primaveral — desde *25€*\n" +
      "🌿 Ramo Minimalista — desde *20€*\n" +
      "💐 Ramo Clásico — desde *30€*\n\n" +
      "Todos hechos a mano con flores frescas 🌿\n\n" +
      "¿Quieres encargar uno? Escribe *pedido* 👇"
    );
  }

  if (/horario|hora|abierto|abri|cuando|cuándo/.test(t)) {
    return (
      "🕐 Nuestro horario:\n\n" +
      "📅 Lunes a Sábado: *10:00 – 20:00*\n" +
      "❌ Domingos: cerrado\n\n" +
      "¡Te esperamos! 🌷"
    );
  }

  if (/pedido|encargar|quiero|comprar|reservar|ramo/.test(t)) {
    return (
      "¡Perfecto! 🌸 Para hacer tu pedido visita nuestra web:\n\n" +
      "🌐 *floralbloom.netlify.app*\n\n" +
      "O cuéntame aquí qué necesitas:\n\n" +
      "• ¿Qué ocasión es? (cumpleaños, aniversario...)\n" +
      "• ¿Qué flores te gustan?\n" +
      "• ¿Cuál es tu presupuesto?"
    );
  }

  if (/ubicacion|ubicación|donde|dónde|direccion|dirección|lugar|mapa/.test(t)) {
    return (
      "📍 Nos encontramos en:\n\n" +
      "*Calle de las Flores 12, Madrid*\n\n" +
      "🕐 Lun–Sáb: 10:00 – 20:00\n" +
      "📞 685 695 303\n\n" +
      "¡Te esperamos! 🌷"
    );
  }

  if (/gracias|thank|perfecto|genial|ok|vale|bien/.test(t)) {
    return "¡De nada! 🌸 Es un placer. Si necesitas algo más, aquí estamos 🌷";
  }

  // Respuesta por defecto
  return (
    "¡Hola! 🌷 Gracias por escribirnos.\n\n" +
    "Puedes preguntarme sobre:\n\n" +
    "🌸 *precio* — nuestros ramos\n" +
    "🕒 *horario* — cuándo estamos abiertos\n" +
    "📦 *pedido* — encargar flores\n" +
    "📍 *ubicacion* — dónde encontrarnos\n\n" +
    "O escríbenos y te respondemos enseguida 🌿"
  );
}

/* ===== Detección y confirmación de pedidos del chatbot web ===== */

const MESES: Record<string, number> = {
  enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5,
  julio: 6, agosto: 7, septiembre: 8, octubre: 9, noviembre: 10, diciembre: 11,
};

interface Pedido {
  tipo?: string; ocasion?: string; flores?: string; colores?: string;
  presupuesto?: string; tarjeta?: string; detalle?: string; modo?: string;
  direccion?: string; diaTexto?: string; hora?: string; nombre?: string; telefono?: string;
}

function esMensajePedido(texto: string): boolean {
  return /quiero hacer un pedido/i.test(texto) && texto.includes("•");
}

// El formato lo genera construirMensaje() en app.js — mismas etiquetas y viñetas "•"
function parsearPedido(texto: string): Pedido {
  const pedido: Pedido = {};
  const lineas = texto.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("•"));

  for (const raw of lineas) {
    const linea = raw.replace(/^•\s*/, "");
    const match = linea.match(/^([^:]+):\s*(.+)$/);

    if (match) {
      const clave = match[1].trim().toLowerCase();
      const valor = match[2].trim();
      if (clave === "ocasión" || clave === "ocasion") pedido.ocasion = valor;
      else if (clave === "flores") pedido.flores = valor;
      else if (clave === "colores") pedido.colores = valor;
      else if (clave === "presupuesto") pedido.presupuesto = valor;
      else if (clave === "tarjeta") pedido.tarjeta = valor;
      else if (clave === "detalle") pedido.detalle = valor;
      else if (clave === "dirección" || clave === "direccion") pedido.direccion = valor;
      else if (clave === "día" || clave === "dia") pedido.diaTexto = valor;
      else if (clave === "nombre") pedido.nombre = valor;
      else if (clave === "teléfono" || clave === "telefono") pedido.telefono = valor;
    } else if (/entrega a domicilio/i.test(linea)) {
      pedido.modo = "Entrega a domicilio";
    } else if (/recogida en tienda/i.test(linea)) {
      pedido.modo = "Recogida en tienda";
    } else if (!pedido.tipo) {
      pedido.tipo = linea;
    }
  }

  const horaMatch = pedido.diaTexto?.match(/(\d{1,2}:\d{2})/);
  if (horaMatch) pedido.hora = horaMatch[1];

  return pedido;
}

// pedido.diaTexto no trae año (p.ej. "martes, 14 de julio"); asumimos el año en curso
// y saltamos al siguiente si la fecha resultante ya quedó más de un día atrás.
function extraerFechaHora(pedido: Pedido): Date | null {
  if (!pedido.diaTexto || !pedido.hora) return null;
  const m = pedido.diaTexto.match(/(\d{1,2})\s+de\s+([a-zñáéíóú]+)/i);
  if (!m) return null;
  const dia = parseInt(m[1], 10);
  const mes = MESES[m[2].toLowerCase()];
  if (mes === undefined) return null;
  const [h, min] = pedido.hora.split(":").map(Number);

  const ahora = new Date();
  const anio = ahora.getFullYear();
  let fecha = new Date(anio, mes, dia, h, min);
  if (fecha.getTime() < ahora.getTime() - 24 * 60 * 60 * 1000) {
    fecha = new Date(anio + 1, mes, dia, h, min);
  }
  return fecha;
}

function formatoGCal(fecha: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}${p(fecha.getMonth() + 1)}${p(fecha.getDate())}T${p(fecha.getHours())}${p(fecha.getMinutes())}00`;
}

function enlaceCalendario(pedido: Pedido): string | null {
  const fecha = extraerFechaHora(pedido);
  if (!fecha) return null;

  const fin = new Date(fecha.getTime() + 60 * 60 * 1000);
  const titulo = `Pedido floristería: ${pedido.nombre ?? "cliente"} (${pedido.tipo ?? "pedido"})`;

  const detalles: string[] = [];
  if (pedido.ocasion) detalles.push(`Ocasión: ${pedido.ocasion}`);
  if (pedido.flores) detalles.push(`Flores: ${pedido.flores}`);
  if (pedido.colores) detalles.push(`Colores: ${pedido.colores}`);
  if (pedido.presupuesto) detalles.push(`Presupuesto: ${pedido.presupuesto}`);
  if (pedido.tarjeta) detalles.push(`Tarjeta: ${pedido.tarjeta}`);
  if (pedido.detalle) detalles.push(`Detalle: ${pedido.detalle}`);
  if (pedido.telefono) detalles.push(`Teléfono: ${pedido.telefono}`);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: titulo,
    dates: `${formatoGCal(fecha)}/${formatoGCal(fin)}`,
    details: detalles.join("\n"),
    ctz: "Europe/Madrid",
  });
  if (pedido.modo === "Entrega a domicilio" && pedido.direccion) {
    params.set("location", pedido.direccion);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function respuestaConfirmacionPedido(pedido: Pedido): string {
  let txt = `¡Muchas gracias${pedido.nombre ? " " + pedido.nombre : ""}! 🌷 `;
  txt += "Es un placer que hayas contado con nosotros.\n\n";
  txt += "📋 *Resumen de tu pedido:*\n";
  txt += `• ${pedido.tipo ?? "Pedido"}\n`;
  if (pedido.ocasion) txt += `• Ocasión: ${pedido.ocasion}\n`;
  if (pedido.flores) txt += `• Flores: ${pedido.flores}\n`;
  if (pedido.colores) txt += `• Colores: ${pedido.colores}\n`;
  if (pedido.presupuesto) txt += `• Presupuesto: ${pedido.presupuesto}\n`;
  if (pedido.tarjeta) txt += `• Tarjeta: ${pedido.tarjeta}\n`;
  if (pedido.detalle) txt += `• Detalle: ${pedido.detalle}\n`;
  if (pedido.modo === "Entrega a domicilio") {
    txt += "• Entrega a domicilio\n";
    if (pedido.direccion) txt += `• Dirección: ${pedido.direccion}\n`;
  } else if (pedido.modo) {
    txt += `• ${pedido.modo}\n`;
  }
  if (pedido.diaTexto) txt += `• Día: ${pedido.diaTexto}\n`;
  txt += "\n✅ Tu pedido ha quedado confirmado. ¡Nos vemos pronto! 🌸";
  return txt;
}

async function notificarFlorista(pedido: Pedido) {
  let txt = "🌸 *Nuevo pedido recibido*\n\n";
  if (pedido.nombre || pedido.telefono) {
    txt += `👤 ${pedido.nombre ?? "Sin nombre"}${pedido.telefono ? " · 📞 " + pedido.telefono : ""}\n`;
  }
  if (pedido.tipo) txt += `📦 ${pedido.tipo}\n`;
  if (pedido.modo) txt += `🚚 ${pedido.modo}\n`;
  if (pedido.diaTexto) txt += `📅 ${pedido.diaTexto}\n`;

  const enlace = enlaceCalendario(pedido);
  txt += enlace
    ? `\n📅 Añadir a mi Google Calendar:\n${enlace}`
    : "\n⚠️ No se pudo generar el enlace de calendario automáticamente, revisa la fecha a mano.";

  await enviarMensaje(FLORIST_WHATSAPP, txt);
}

serve(async (req) => {
  const url = new URL(req.url);

  // ── Verificación del webhook (Meta envía un GET la primera vez) ──
  if (req.method === "GET") {
    const mode      = url.searchParams.get("hub.mode");
    const token     = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return new Response(challenge, { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  // ── Mensajes entrantes (POST) ──
  if (req.method === "POST") {
    try {
      const body   = await req.json();
      console.log("Payload recibido:", JSON.stringify(body));
      const entry  = body.entry?.[0];
      const value  = entry?.changes?.[0]?.value;
      const msgs   = value?.messages;

      if (msgs && msgs.length > 0) {
        const msg  = msgs[0];
        const from = msg.from;
        const text = msg.text?.body ?? "";

        if (esMensajePedido(text)) {
          const pedido = parsearPedido(text);
          await enviarMensaje(from, respuestaConfirmacionPedido(pedido));
          await notificarFlorista(pedido);
        } else {
          const respuesta = respuestaAutomatica(text);
          await enviarMensaje(from, respuesta);
        }
      }
    } catch (e) {
      console.error("Error procesando mensaje:", e);
    }

    // Meta exige siempre un 200 rápido
    return new Response("ok", { status: 200 });
  }

  return new Response("Method not allowed", { status: 405 });
});
