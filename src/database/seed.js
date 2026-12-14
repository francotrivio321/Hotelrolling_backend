import dns from "dns";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import Usuario from "../models/usuario.js";
import Habitacion from "../models/habitacion.js";

const hoy = new Date();
const inicioDisp = new Date(
  Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate())
);
const finDisp = new Date(
  Date.UTC(hoy.getUTCFullYear() + 1, hoy.getUTCMonth(), hoy.getUTCDate())
);

const USUARIOS_INICIALES = [
  {
    nombre: "Administrador Rolling Hotel",
    email: "admin@rollinghotel.com",
    password: "Admin123!",
    telefono: "+54 381 555-0100",
    rol: "admin",
    estado: "activo",
    isVerified: true,
  },
  {
    nombre: "Sofía Martínez",
    email: "cliente@rollinghotel.com",
    password: "Cliente123!",
    telefono: "+54 381 555-0199",
    rol: "cliente",
    estado: "activo",
    isVerified: true,
  },
];

const HABITACIONES_INICIALES = [
  {
    numero: 101,
    nombre: "Habitación Classic Individual",
    tipo: "Simple",
    precio: 68000,
    capacidad: 2,
    descripcion:
      "Espacio luminoso y sereno diseñado para viajeros ejecutivos o estadías en pareja. Cuenta con cama Queen de lino egipcio, escritorio ergonómico, ventanales insonorizados, cafetera Nespresso y acceso al desayuno buffet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Aire acondicionado",
      'Smart TV 55"',
    ],
    imagen: "/images/simple-espacio-queen.jpg",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
  {
    numero: 204,
    nombre: "Doble Deluxe Vista al Jardín",
    tipo: "Doble",
    precio: 95000,
    capacidad: 2,
    descripcion:
      "Habitación contemporánea con balcón privado hacia nuestros jardines internos. Equipada con cama King o dos camas Twin, baño en mármol con ducha lluvia, minibar curado, acceso al Spa y piscina climatizada, y acceso al desayuno buffet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Balcón privado",
      "Minibar",
      "Acceso al Spa y piscina",
    ],
    imagen:
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
  {
    numero: 305,
    nombre: "Junior Suite Terraza Dorada",
    tipo: "Suite",
    precio: 145000,
    capacidad: 3,
    descripcion:
      "Amplitud y sofisticación en 52 m² con sala de estar independiente, terraza soleada, bañera de hidromasaje y detalles artesanales en madera noble y bronce. Incluye acceso al Spa y gimnasio, además de acceso al desayuno buffet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Bañera de hidromasaje",
      "Acceso al Spa y piscina",
    ],
    imagen: "/images/suite-living-espacio.jpg",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
  {
    numero: 402,
    nombre: "Grand Familiar Panorámica",
    tipo: "Familiar",
    precio: 175000,
    capacidad: 4,
    descripcion:
      "Dos ambientes conectados con cama King y dos camas individuales, ideales para familias que buscan confort sin resignar diseño. Incluye bienvenida especial para niños, acceso a la piscina climatizada y acceso al desayuno buffet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Aire acondicionado",
      'Smart TV 55"',
      "Acceso al Spa y piscina",
    ],
    imagen:
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
  {
    numero: 501,
    nombre: "Suite Ejecutiva Boutique",
    tipo: "Suite",
    precio: 162000,
    capacidad: 2,
    descripcion:
      "Diseñada para estancias memorables en pisos altos con vistas despejadas de la ciudad. Combina tecnología domótica, iluminación cálida regulable, servicio de conserjería 24 hs, acceso preferencial al Spa y acceso al desayuno buffet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Conserjería 24 hs",
      "Estacionamiento cubierto",
    ],
    imagen:
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
  {
    numero: 601,
    nombre: "Suite Presidencial Rolling Grand",
    tipo: "Presidencial",
    precio: 290000,
    capacidad: 4,
    descripcion:
      "Nuestra insignia de 110 m² en el último piso. Comedor privado, terraza panorámica con jacuzzi exterior, vestidor walk-in, bodega seleccionada, acceso VIP al Spa, traslado privado y acceso al desayuno buffet y gourmet incluido.",
    servicios: [
      "Wi-Fi de alta velocidad",
      "Desayuno buffet incluido",
      "Bañera de hidromasaje",
      "Conserjería 24 hs",
      "Estacionamiento cubierto",
    ],
    imagen:
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    disponible: true,
    fechaInicioDisponible: inicioDisp,
    fechaFinDisponible: finDisp,
  },
];

// Carga usuarios y habitaciones iniciales solo si todavía no existen en MongoDB
export const cargarDatosIniciales = async () => {
  for (const usr of USUARIOS_INICIALES) {
    if (!(await Usuario.findOne({ email: usr.email }))) {
      await Usuario.create(usr);
    }
  }
  for (const hab of HABITACIONES_INICIALES) {
    if (!(await Habitacion.findOne({ numero: hab.numero }))) {
      await Habitacion.create(hab);
    }
  }
};

// Permite ejecutar `npm run seed` directamente desde la terminal
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.env.MONGO_URI) {
    console.error("Falta MONGO_URI en backend/.env");
    process.exit(1);
  }
  if (process.env.MONGO_URI.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
  mongoose
    .connect(process.env.MONGO_URI)
    .then(cargarDatosIniciales)
    .then(() => {
      console.info("Seed completado con éxito.");
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error("Error en seed:", err.message);
      process.exit(1);
    });
}
