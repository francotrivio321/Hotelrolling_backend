import Habitacion from "../models/habitacion.js";
import Reserva from "../models/reserva.js";
import { enviarError } from "../utils/respuestasHttp.js";
import { procesarImagenHabitacion } from "../utils/subirImagen.js";

const IMAGEN_DEFECTO = "/images/simple-espacio-queen.jpg";

// Convierte los servicios que llegan por FormData (JSON o texto separado por comas) en un array
const leerServicios = (valor) => {
  if (valor === undefined || valor === null || valor === "") return undefined;
  let lista = valor;
  if (!Array.isArray(lista)) {
    try {
      lista = JSON.parse(valor);
    } catch {
      lista = String(valor).split(",");
    }
  }
  if (!Array.isArray(lista)) lista = [lista];
  return lista.map((s) => String(s).trim()).filter(Boolean);
};

// FormData envía "true"/"false" como texto
const leerBooleano = (valor) => valor === true || valor === "true";

// Escapa caracteres especiales para usar el texto del buscador dentro de una RegExp
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listarHabitaciones = async (req, res) => {
  try {
    const { termino = "", tipo = "", disponible, fechaEntrada, fechaSalida, pagina = 1, limite = 9 } = req.query;
    const pag = Math.max(1, parseInt(pagina, 10) || 1);
    const lim = Math.min(50, Math.max(1, parseInt(limite, 10) || 9));
    const filtro = {};

    const txt = String(termino).trim();
    if (txt) {
      const patron = { $regex: escaparRegex(txt), $options: "i" };
      filtro.$or = [
        { nombre: patron },
        { descripcion: patron },
        { tipo: patron },
        ...(Number.isInteger(Number(txt)) ? [{ numero: Number(txt) }] : []),
      ];
    }

    if (tipo && tipo !== "Todas") filtro.tipo = tipo;
    if (disponible === "true") filtro.disponible = true;
    if (disponible === "false") filtro.disponible = false;

    // Con rango de fechas: solo habitaciones habilitadas en esa temporada y sin reservas cruzadas
    if (fechaEntrada || fechaSalida) {
      const entrada = new Date(fechaEntrada);
      const salida = new Date(fechaSalida);
      if (isNaN(entrada) || isNaN(salida) || salida <= entrada) {
        return enviarError(
          res,
          400,
          "Rango de fechas inválido.",
          "Indica fecha de entrada y de salida, con la salida posterior a la entrada."
        );
      }

      const ocupadas = await Reserva.find({
        estado: { $ne: "cancelada" },
        fechaEntrada: { $lt: salida },
        fechaSalida: { $gt: entrada },
      }).distinct("habitacion");

      filtro.disponible = true;
      filtro.fechaInicioDisponible = { $lte: entrada };
      filtro.fechaFinDisponible = { $gte: salida };
      if (ocupadas.length > 0) filtro._id = { $nin: ocupadas };
    }

    // Consulta paginada y conteo total en paralelo
    const [habitaciones, cantidadHabitaciones] = await Promise.all([
      Habitacion.find(filtro).sort({ numero: 1 }).skip((pag - 1) * lim).limit(lim),
      Habitacion.countDocuments(filtro),
    ]);

    res.status(200).json({
      habitaciones,
      cantidadHabitaciones,
      paginaActual: pag,
      totalPaginas: Math.ceil(cantidadHabitaciones / lim) || 1,
    });
  } catch (error) {
    console.error("Error en listarHabitaciones:", error.message);
    return enviarError(res, 500, "No se pudo obtener el catálogo de habitaciones.");
  }
};

export const obtenerHabitacionPorId = async (req, res) => {
  try {
    const habitacion = await Habitacion.findById(req.params.id);
    if (!habitacion) {
      return enviarError(
        res,
        404,
        "La habitación solicitada no existe.",
        "Regresa al catálogo y elige otra habitación."
      );
    }

    const hoy = new Date();
    hoy.setUTCHours(0, 0, 0, 0);

    // Fechas ya reservadas desde hoy, para mostrarlas en el detalle
    const fechasReservadas = await Reserva.find({
      habitacion: habitacion._id,
      estado: { $ne: "cancelada" },
      fechaSalida: { $gte: hoy },
    })
      .select("fechaEntrada fechaSalida estado")
      .sort({ fechaEntrada: 1 });

    res.status(200).json({ habitacion, fechasReservadas });
  } catch (error) {
    console.error("Error en obtenerHabitacionPorId:", error.message);
    return enviarError(res, 500, "Error al consultar la habitación.");
  }
};

export const crearHabitacion = async (req, res) => {
  try {
    const { numero, nombre, tipo, precio, capacidad, descripcion, disponible, fechaInicioDisponible, fechaFinDisponible, imagenUrl, servicios } = req.body;

    // Archivo subido (Cloudinary o carpeta local), URL ingresada o imagen por defecto
    const imagen = req.file
      ? await procesarImagenHabitacion(req.file, req)
      : imagenUrl?.trim() || IMAGEN_DEFECTO;
    const listaServicios = leerServicios(servicios);

    const habitacion = await Habitacion.create({
      numero: Number(numero),
      nombre: nombre.trim(),
      tipo,
      precio: Number(precio),
      capacidad: Number(capacidad),
      descripcion: descripcion.trim(),
      disponible: disponible === undefined ? true : leerBooleano(disponible),
      fechaInicioDisponible: new Date(fechaInicioDisponible),
      fechaFinDisponible: new Date(fechaFinDisponible),
      imagen,
      ...(listaServicios ? { servicios: listaServicios } : {}),
    });

    res.status(201).json({
      mensaje: `Habitación #${habitacion.numero} ("${habitacion.nombre}") creada correctamente.`,
      habitacion,
    });
  } catch (error) {
    console.error("Error en crearHabitacion:", error.message);
    if (error.code === 11000) {
      return enviarError(res, 409, "Ya existe una habitación con ese número.", "Elige otro número de habitación.");
    }
    return enviarError(res, 500, "No se pudo crear la habitación.");
  }
};

export const editarHabitacion = async (req, res) => {
  try {
    const { numero, nombre, tipo, precio, capacidad, descripcion, disponible, fechaInicioDisponible, fechaFinDisponible, imagenUrl, servicios } = req.body;

    const datos = {
      numero: Number(numero),
      nombre: nombre.trim(),
      tipo,
      precio: Number(precio),
      capacidad: Number(capacidad),
      descripcion: descripcion.trim(),
      fechaInicioDisponible: new Date(fechaInicioDisponible),
      fechaFinDisponible: new Date(fechaFinDisponible),
    };

    if (disponible !== undefined) datos.disponible = leerBooleano(disponible);
    const listaServicios = leerServicios(servicios);
    if (listaServicios) datos.servicios = listaServicios;

    // Si no llega archivo ni URL nueva, se conserva la imagen actual
    if (req.file) datos.imagen = await procesarImagenHabitacion(req.file, req);
    else if (imagenUrl?.trim()) datos.imagen = imagenUrl.trim();

    const editada = await Habitacion.findByIdAndUpdate(req.params.id, datos, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!editada) {
      return enviarError(res, 404, "Habitación no encontrada.", "Actualiza el panel de administración.");
    }

    res.status(200).json({ mensaje: `Habitación #${editada.numero} actualizada correctamente.`, habitacion: editada });
  } catch (error) {
    console.error("Error en editarHabitacion:", error.message);
    if (error.code === 11000) {
      return enviarError(res, 409, "Ese número de habitación ya existe.", "Elige un número distinto.");
    }
    return enviarError(res, 500, "No se pudo actualizar la habitación.");
  }
};

export const borrarHabitacion = async (req, res) => {
  try {
    const habitacion = await Habitacion.findById(req.params.id);
    if (!habitacion) {
      return enviarError(res, 404, "Habitación no encontrada.", "Actualiza el panel de administración.");
    }

    const hoy = new Date();
    hoy.setUTCHours(0, 0, 0, 0);

    // No se borra una habitación con huéspedes por venir: primero hay que cancelar esas reservas
    const reservasActivas = await Reserva.countDocuments({
      habitacion: habitacion._id,
      estado: { $ne: "cancelada" },
      fechaSalida: { $gte: hoy },
    });
    if (reservasActivas > 0) {
      return enviarError(
        res,
        409,
        `La habitación #${habitacion.numero} tiene ${reservasActivas} reserva(s) activa(s).`,
        "Cancela esas reservas o marca la habitación como no disponible antes de eliminarla."
      );
    }

    await habitacion.deleteOne();
    res.status(200).json({ mensaje: `La habitación #${habitacion.numero} ("${habitacion.nombre}") fue eliminada.` });
  } catch (error) {
    console.error("Error en borrarHabitacion:", error.message);
    return enviarError(res, 500, "Error al eliminar la habitación.");
  }
};
