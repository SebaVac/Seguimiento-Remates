// Todas las llamadas al backend pasan por aquí.
// "/api" lo redirige el proxy de Vite a http://localhost:8000 (ver vite.config.js).
const BASE_URL = "/api/publicaciones";

const NOMBRES_CAMPO = {
  titulo: "Título",
  tipo: "Tipo",
  precio: "Precio",
  comuna: "Comuna",
  estado: "Estado",
  fecha_remate: "Fecha de remate",
  precio_min: "Precio mínimo",
  precio_max: "Precio máximo",
};

// Error con información útil para la interfaz.
// fieldErrors: { titulo: "mensaje", precio: "mensaje", ... } (solo en 422)
export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Traduce un error de validación de FastAPI/Pydantic a un mensaje en español.
function traducirError(error) {
  const ctx = error.ctx ?? {};
  switch (error.type) {
    case "missing":
      return "Es obligatorio.";
    case "string_too_short":
      return `Debe tener al menos ${ctx.min_length} caracteres.`;
    case "string_too_long":
      return `Debe tener como máximo ${ctx.max_length} caracteres.`;
    case "greater_than":
      return `Debe ser mayor que ${ctx.gt}.`;
    case "less_than_equal":
      return "El número es demasiado grande.";
    case "int_parsing":
    case "int_from_float":
      return "Debe ser un número entero.";
    case "literal_error":
      return `Valor no permitido. Opciones: ${ctx.expected}.`;
    case "date_parsing":
    case "date_from_datetime_parsing":
      return "Fecha inválida.";
    case "extra_forbidden":
      return "Campo no permitido.";
    default:
      return error.msg;
  }
}

// Convierte la respuesta 422 ({ detail: [{ loc, msg, type, ctx }] }) en errores por campo.
function erroresDeValidacion(detail) {
  const fieldErrors = {};
  const generales = [];
  for (const error of Array.isArray(detail) ? detail : []) {
    const campo = error.loc?.length > 1 ? error.loc[error.loc.length - 1] : null;
    const mensaje = traducirError(error);
    if (campo && !fieldErrors[campo]) {
      fieldErrors[campo] = mensaje;
    } else if (!campo) {
      generales.push(mensaje);
    }
  }
  const campos = Object.keys(fieldErrors).map((c) => NOMBRES_CAMPO[c] ?? c);
  const message =
    generales.join(" ") ||
    `Revisa los datos: ${campos.join(", ")}.`;
  return new ApiError(message, 422, fieldErrors);
}

async function request(path = "", options = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      ...options,
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor.", 0);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (response.ok) return data;
  if (response.status === 422) throw erroresDeValidacion(data?.detail);
  if (response.status === 404) {
    throw new ApiError("La publicación no existe (puede que ya se haya eliminado).", 404);
  }
  if (response.status >= 500 && data === null) {
    // Respuesta vacía del proxy de Vite: el backend no está corriendo.
    throw new ApiError("No se pudo conectar con la API. ¿Está corriendo el backend?", response.status);
  }
  const detalle = typeof data?.detail === "string" ? `: ${data.detail}` : ".";
  throw new ApiError(`Error inesperado del servidor (${response.status})${detalle}`, response.status);
}

// filtros: { tipo, estado, comuna, precio_min, precio_max }. Los vacíos no se envían.
// Ej.: { tipo: "auto", comuna: "maip" } -> /api/publicaciones?tipo=auto&comuna=maip
export function listarPublicaciones(filtros = {}) {
  const params = new URLSearchParams();
  for (const [nombre, valor] of Object.entries(filtros)) {
    const texto = String(valor ?? "").trim();
    if (texto !== "") params.append(nombre, texto);
  }
  const query = params.toString();
  return request(query ? `?${query}` : "");
}

export function obtenerPublicacion(id) {
  return request(`/${id}`);
}

export function crearPublicacion(datos) {
  return request("", { method: "POST", body: JSON.stringify(datos) });
}

export function actualizarPublicacion(id, datos) {
  return request(`/${id}`, { method: "PUT", body: JSON.stringify(datos) });
}

export function eliminarPublicacion(id) {
  return request(`/${id}`, { method: "DELETE" });
}
