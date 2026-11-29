// Mismos valores que acepta el backend (app/schemas.py), con su texto para mostrar.
export const TIPOS = [
  { valor: "propiedad", texto: "Propiedad" },
  { valor: "auto", texto: "Auto" },
];

export const ESTADOS = [
  { valor: "proximo", texto: "Próximo" },
  { valor: "realizado", texto: "Realizado" },
  { valor: "cancelado", texto: "Cancelado" },
];

export function textoDe(opciones, valor) {
  return opciones.find((o) => o.valor === valor)?.texto ?? valor;
}
