import mongoose, { Schema } from "mongoose";

export const ESTADOS_RESERVA = ["confirmada", "pendiente", "cancelada"];
export const ESTADOS_PAGO = ["sin_pagar", "en_proceso", "aprobado", "rechazado"];

// Datos del cobro con Mercado Pago: la reserva se confirma recién cuando el pago queda aprobado
const pagoSchema = new Schema(
  {
    estado: { type: String, enum: ESTADOS_PAGO, default: "sin_pagar" },
    preferenciaId: { type: String, default: "" },
    pagoId: { type: String, default: "" },
    fechaPago: { type: Date, default: null },
  },
  { _id: false }
);

const reservaSchema = new Schema(
  {
    usuario: {
      type: Schema.Types.ObjectId,
      ref: "Usuario",
      required: [true, "El usuario es obligatorio"],
    },
    habitacion: {
      type: Schema.Types.ObjectId,
      ref: "Habitacion",
      required: [true, "La habitación es obligatoria"],
    },
    fechaEntrada: {
      type: Date,
      required: [true, "La fecha de entrada (check-in) es obligatoria"],
    },
    fechaSalida: {
      type: Date,
      required: [true, "La fecha de salida (check-out) es obligatoria"],
    },
    huespedes: {
      type: Number,
      required: [true, "La cantidad de huéspedes es obligatoria"],
      min: [1, "Debe haber al menos 1 huésped"],
      max: [10, "Máximo 10 huéspedes por reserva"],
    },
    noches: {
      type: Number,
      required: true,
      min: [1, "La estadía mínima es de 1 noche"],
    },
    precioTotal: {
      type: Number,
      required: true,
      min: [50, "El monto total no es válido"],
    },
    estado: {
      type: String,
      enum: ESTADOS_RESERVA,
      default: "pendiente",
    },
    comentarios: {
      type: String,
      trim: true,
      maxLength: [300, "Los comentarios no pueden superar los 300 caracteres"],
      default: "",
    },
    pago: {
      type: pagoSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

export default mongoose.model("Reserva", reservaSchema);
