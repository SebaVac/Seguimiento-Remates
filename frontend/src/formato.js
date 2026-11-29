const formatoPesos = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

export function formatearPrecio(precio) {
  return formatoPesos.format(precio);
}

// "2026-12-15" -> "15-12-2026" (sin pasar por Date, para evitar desfases de zona horaria)
export function formatearFecha(iso) {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}-${mes}-${anio}`;
}
