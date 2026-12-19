import { MercadoPagoConfig, Payment, Preference } from "mercadopago";

// Cliente de Mercado Pago (Checkout Pro). Se crea recién cuando se usa, así el servidor arranca aunque falte el token
let cliente = null;

export const pagosConfigurados = () => Boolean(process.env.MP_ACCESS_TOKEN);

const obtenerCliente = () => {
  if (!cliente) {
    cliente = new MercadoPagoConfig({
      accessToken: process.env.MP_ACCESS_TOKEN,
      options: { timeout: 10000 },
    });
  }
  return cliente;
};

// Mercado Pago solo acepta volver automáticamente y avisar por webhook a direcciones públicas con https
const esHttps = (url) => /^https:\/\//i.test(url || "");

/**
 * Crea la preferencia de pago de una reserva y devuelve { id, urlPago }.
 * external_reference guarda el id de la reserva para poder reconocer el pago después.
 */
export const crearPreferenciaPago = async ({ reserva, habitacion, urlNotificacion }) => {
  const frontend = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
  const urlRetorno = `${frontend}/mis-reservas`;

  const body = {
    items: [
      {
        id: String(reserva._id),
        title: `Habitación ${habitacion.numero} · ${habitacion.nombre}`,
        description: `${reserva.noches} noche(s) en Rolling Grand Hotel`,
        quantity: 1,
        unit_price: Number(reserva.precioTotal),
        currency_id: "ARS",
      },
    ],
    external_reference: String(reserva._id),
    back_urls: { success: urlRetorno, failure: urlRetorno, pending: urlRetorno },
    statement_descriptor: "ROLLING HOTEL",
  };
  if (esHttps(frontend)) body.auto_return = "approved";
  if (esHttps(urlNotificacion)) body.notification_url = urlNotificacion;

  const preferencia = await new Preference(obtenerCliente()).create({ body });
  return { id: preferencia.id, urlPago: preferencia.init_point };
};

// Devuelve null si Mercado Pago no tiene un pago con ese id
export const obtenerPago = async (pagoId) => {
  try {
    return await new Payment(obtenerCliente()).get({ id: pagoId });
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
};

// Último pago registrado para una reserva (sirve cuando el cliente vuelve sin el id del pago)
export const buscarPagoDeReserva = async (reservaId) => {
  const { results = [] } = await new Payment(obtenerCliente()).search({
    options: { external_reference: String(reservaId), sort: "date_created", criteria: "desc" },
  });
  return results.find((pago) => pago.status === "approved") || results[0] || null;
};
