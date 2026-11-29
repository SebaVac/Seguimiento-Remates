import { formatearFecha, formatearPrecio } from "../formato.js";
import { ESTADOS, TIPOS, textoDe } from "../opciones.js";

export default function PublicacionesTabla({
  publicaciones,
  mensajeVacio,
  idEditando,
  idEliminando,
  onVer,
  onEditar,
  onEliminar,
}) {
  if (publicaciones.length === 0) {
    return <p className="vacio">{mensajeVacio}</p>;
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
              <td className="numero">{formatearPrecio(p.precio)}</td>
              <td>{p.comuna}</td>
              <td>
                <span className={`estado estado-${p.estado}`}>{textoDe(ESTADOS, p.estado)}</span>
              </td>
              <td>{formatearFecha(p.fecha_remate)}</td>
              <td className="acciones-fila">
                <button type="button" onClick={() => onVer(p.id)}>
                  Ver
                </button>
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
