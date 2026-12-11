import mongoose, { Schema } from "mongoose";

export const TIPOS_HABITACION = [
  "Simple",
  "Doble",
  "Suite",
  "Familiar",
  "Presidencial",
];

const REGEX_IMAGEN_VALIDA =
  /^(\/images\/.+\.(jpg|jpeg|png|webp|avif|svg)$|https?:\/\/((images\.unsplash\.com|images\.pexels\.com|res\.cloudinary\.com)\/.+|.+\.(jpg|jpeg|png|webp|avif|svg)(\?.*)?$))/i;

const habitacionSchema = new Schema(
  {
    numero: {
      type: Number,
      required: [true, "El número de habitación es obligatorio"],
      unique: true,
      min: [1, "El número de habitación debe ser mayor o igual a 1"],
      max: [9999, "El número de habitación no puede superar 9999"],
    },
    nombre: {
      type: String,
      required: [true, "El nombre de la habitación es obligatorio"],
      minLength: [4, "El nombre debe tener al menos 4 caracteres"],
      maxLength: [100, "El nombre no puede superar los 100 caracteres"],
      trim: true,
    },
    tipo: {
      type: String,
      required: [true, "El tipo de habitación es obligatorio"],
      enum: {
        values: TIPOS_HABITACION,
        message: "El tipo de habitación seleccionado no es válido",
      },
    },
    precio: {
      type: Number,
      required: [true, "El precio por noche es obligatorio"],
      min: [50, "El precio mínimo permitido es $50"],
      max: [5000000, "El precio máximo permitido es $5.000.000"],
    },
    capacidad: {
      type: Number,
      required: [true, "La capacidad de huéspedes es obligatoria"],
      min: [1, "La capacidad mínima es 1 huésped"],
      max: [10, "La capacidad máxima es 10 huéspedes"],
      default: 2,
    },
    descripcion: {
      type: String,
      required: [true, "La descripción es obligatoria"],
      minLength: [10, "La descripción debe tener al menos 10 caracteres"],
      maxLength: [600, "La descripción no puede superar los 600 caracteres"],
      trim: true,
    },
    servicios: {
      type: [String],
      default: ["Wi-Fi de alta velocidad", "Aire acondicionado", "TV Smart 55\""],
    },
    imagen: {
      type: String,
      required: [true, "La imagen representativa es obligatoria"],
      validate: {
        validator: (valor) => REGEX_IMAGEN_VALIDA.test(valor),
        message:
          "La imagen debe ser una URL válida de imagen (jpg, jpeg, png, webp, avif, svg) o de un proveedor autorizado",
      },
    },
    disponible: {
      type: Boolean,
      default: true,
    },
    fechaInicioDisponible: {
      type: Date,
      required: [true, "La fecha de inicio de disponibilidad es obligatoria"],
    },
    fechaFinDisponible: {
      type: Date,
      required: [true, "La fecha de fin de disponibilidad es obligatoria"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Habitacion", habitacionSchema);
