import { useEffect } from "react";
import { formatearFecha, formatearPrecio } from "../formato.js";
import { ESTADOS, TIPOS, textoDe } from "../opciones.js";

// detalle: { id, cargando, datos, error }
export default function PublicacionDetalle({ detalle, onCerrar }) {
  // Cerrar con la tecla Escape
  useEffect(() => {
    function alPresionar(evento) {
      if (evento.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [onCerrar]);

  const { cargando, datos, error } = detalle;

  return (
    <div className="fondo-panel" onClick={onCerrar}>
      <aside
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-detalle"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="panel-encabezado">
          <h2 id="titulo-detalle">Publicación #{detalle.id}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>

        {cargando && <p className="cargando">Cargando…</p>}
        {error && <p className="alerta alerta-error">{error}</p>}
        {datos && (
          <dl className="detalle">
            <dt>Título</dt>
            <dd>{datos.titulo}</dd>
            <dt>Tipo</dt>
            <dd>{textoDe(TIPOS, datos.tipo)}</dd>
            <dt>Precio</dt>
            <dd>{formatearPrecio(datos.precio)}</dd>
            <dt>Comuna</dt>
            <dd>{datos.comuna}</dd>
            <dt>Estado</dt>
            <dd>
              <span className={`estado estado-${datos.estado}`}>{textoDe(ESTADOS, datos.estado)}</span>
            </dd>
            <dt>Fecha de remate</dt>
            <dd>{formatearFecha(datos.fecha_remate)}</dd>
          </dl>
        )}

        <div className="acciones">
          <button type="button" onClick={onCerrar}>Cerrar</button>
        </div>
      </aside>
    </div>
  );
}
