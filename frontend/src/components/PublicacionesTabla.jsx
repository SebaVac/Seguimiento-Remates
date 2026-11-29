import { ESTADOS, TIPOS, textoDe } from "../opciones.js";

const formatoPesos = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
});

// "2026-12-15" -> "15-12-2026" (sin pasar por Date, para evitar desfases de zona horaria)
function formatearFecha(iso) {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}-${mes}-${anio}`;
}

export default function PublicacionesTabla({
  publicaciones,
  idEditando,
  idEliminando,
  onEditar,
  onEliminar,
}) {
  if (publicaciones.length === 0) {
    return <p className="vacio">Todavía no hay publicaciones.</p>;
  }

  return (
    <div className="tabla-contenedor">
      <table>
        <thead>
          <tr>
            <th>Título</th>
            <th>Tipo</th>
            <th className="numero">Precio</th>
            <th>Comuna</th>
            <th>Estado</th>
            <th>Fecha remate</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {publicaciones.map((p) => (
            <tr key={p.id} className={p.id === idEditando ? "fila-editando" : undefined}>
              <td>{p.titulo}</td>
              <td>{textoDe(TIPOS, p.tipo)}</td>
              <td className="numero">{formatoPesos.format(p.precio)}</td>
              <td>{p.comuna}</td>
              <td>
                <span className={`estado estado-${p.estado}`}>{textoDe(ESTADOS, p.estado)}</span>
              </td>
              <td>{formatearFecha(p.fecha_remate)}</td>
              <td className="acciones-fila">
                <button type="button" onClick={() => onEditar(p)} disabled={idEliminando === p.id}>
                  Editar
                </button>
                <button
                  type="button"
                  className="boton-peligro"
                  onClick={() => onEliminar(p)}
                  disabled={idEliminando === p.id}
                >
                  {idEliminando === p.id ? "Eliminando…" : "Eliminar"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
