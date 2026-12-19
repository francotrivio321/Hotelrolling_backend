import mongoose, { Schema } from "mongoose";

const contactoSchema = new Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
      maxLength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    asunto: {
      type: String,
      required: true,
      trim: true,
      minLength: 4,
      maxLength: 120,
    },
    mensaje: {
      type: String,
      required: true,
      trim: true,
      minLength: 10,
      maxLength: 1000,
    },
    leido: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Contacto", contactoSchema);
