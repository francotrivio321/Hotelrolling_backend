import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";

const usuarioSchema = new Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre completo es obligatorio"],
      minLength: [3, "El nombre debe tener al menos 3 caracteres"],
      maxLength: [100, "El nombre no puede superar los 100 caracteres"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "El correo electrónico es obligatorio"],
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (valor) => /^[\w.+%-]+@([\w-]+\.)+[\w-]{2,6}$/.test(valor),
        message: "El correo electrónico no tiene un formato válido",
      },
    },
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      trim: true,
      validate: {
        validator: (valor) =>
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,18}$/.test(valor),
        message:
          "La contraseña debe tener entre 8 y 18 caracteres, una mayúscula, una minúscula, un número y un símbolo",
      },
    },
    telefono: {
      type: String,
      trim: true,
      maxLength: [30, "El teléfono no puede superar los 30 caracteres"],
      default: "",
    },
    rol: {
      type: String,
      required: true,
      enum: ["admin", "cliente"],
      default: "cliente",
    },
    estado: {
      type: String,
      required: true,
      enum: ["activo", "suspendido"],
      default: "activo",
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    verificationCode: {
      type: String,
    },
    verificationExpires: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Mongoose ejecuta `validate` antes de `pre("save")`, validando la clave en texto plano antes del hash.
usuarioSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

export default mongoose.model("Usuario", usuarioSchema);
