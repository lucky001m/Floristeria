import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const VERIFY_TOKEN    = "floristeriaAlegria";
const WA_TOKEN        = "EAAOHfZBGohM0BR4Fz0ntFAZBeOI9ZAQYve0P2FXdZANnBWcCX8AZBoGgB9JbZCzvO3oOlF8ggyC0qdmfxIQmjweC67Dcv5hcNJYJXt5jKzdVJ73qSmZCikaLV0iPbq4ZAQPcKZA6gWu0s7jAZCpY93yAU8NwpuAgecLzJd043IpRqTVVdTYd4Q0kx99MmzB7Md1eaaIG3cFSwtJ9ZCrhgyeqnG9Bzw1x17wHVUYF4SeT6M65PxY6hKpibxdnIMfqC6nck0x6sKXhk18d9SZCcZBGIZAv7xcKwWGrsZD";
const PHONE_NUMBER_ID = "1151856228016532";

async function enviarMensaje(to: string, texto: string) {
  await fetch(`https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`, {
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
      const entry  = body.entry?.[0];
      const value  = entry?.changes?.[0]?.value;
      const msgs   = value?.messages;

      if (msgs && msgs.length > 0) {
        const msg  = msgs[0];
        const from = msg.from;
        const text = msg.text?.body ?? "";

        const respuesta = respuestaAutomatica(text);
        await enviarMensaje(from, respuesta);
      }
    } catch (e) {
      console.error("Error procesando mensaje:", e);
    }

    // Meta exige siempre un 200 rápido
    return new Response("ok", { status: 200 });
  }

  return new Response("Method not allowed", { status: 405 });
});
