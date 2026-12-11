const TITULOS_HTTP = {
  400: "Solicitud inválida (400)",
  401: "Sesión requerida (401)",
  403: "Acceso denegado (403)",
  404: "Recurso no encontrado (404)",
  409: "Conflicto de datos (409)",
  500: "Error interno del servidor (500)",
};

// Responde errores HTTP siguiendo el contrato { codigo, titulo, mensaje, solucion, detalles? }
export const enviarError = (
  res,
  codigo,
  mensaje,
  solucion = "Verifica los datos ingresados e intenta nuevamente.",
  detalles = null
) => {
  const respuesta = {
    codigo,
    titulo: TITULOS_HTTP[codigo] || `Error HTTP (${codigo})`,
    mensaje,
    solucion,
  };

  if (Array.isArray(detalles) && detalles.length > 0) {
    respuesta.detalles = detalles;
  }

  return res.status(codigo).json(respuesta);
};
