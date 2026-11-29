import { useEffect, useState } from "react";
import {
  actualizarPublicacion,
  crearPublicacion,
  eliminarPublicacion,
  listarPublicaciones,
  obtenerPublicacion,
} from "./api.js";
import FiltrosForm, { FILTROS_VACIOS } from "./components/FiltrosForm.jsx";
import PublicacionDetalle from "./components/PublicacionDetalle.jsx";
import PublicacionForm from "./components/PublicacionForm.jsx";
import PublicacionesTabla from "./components/PublicacionesTabla.jsx";

export default function App() {
  const [publicaciones, setPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS); // filtros aplicados
  const [editando, setEditando] = useState(null); // publicación en edición o null
  const [idEliminando, setIdEliminando] = useState(null);
  const [detalle, setDetalle] = useState(null); // { id, cargando, datos, error } o null

  // Siempre carga con los filtros aplicados, así se mantienen al crear, editar o eliminar.
  // esVigente: permite descartar la respuesta si mientras tanto se pidió otra carga.
  async function recargar(esVigente = () => true) {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarPublicaciones(filtros);
      if (esVigente()) setPublicaciones(lista);
    } catch (e) {
      if (esVigente()) setError(e.message);
    } finally {
      if (esVigente()) setCargando(false);
    }
  }

  // Carga al abrir la página y cada vez que se aplican filtros nuevos
  useEffect(() => {
    let vigente = true;
    recargar(() => vigente);
    return () => {
      vigente = false;
    };
  }, [filtros]);

  // Lo llama el formulario. Si falla, el error vuelve al formulario para mostrarlo.
  async function guardar(datos) {
    if (editando) {
      await actualizarPublicacion(editando.id, datos);
      setEditando(null);
    } else {
      await crearPublicacion(datos);
    }
    await recargar();
  }

  async function eliminar(publicacion) {
    if (!window.confirm(`¿Eliminar "${publicacion.titulo}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    setIdEliminando(publicacion.id);
    setError(null);
    try {
      await eliminarPublicacion(publicacion.id);
      if (editando?.id === publicacion.id) setEditando(null);
      await recargar();
    } catch (e) {
      setError(`No se pudo eliminar: ${e.message}`);
    } finally {
      setIdEliminando(null);
    }
  }

  async function ver(id) {
    setDetalle({ id, cargando: true, datos: null, error: null });
    // Solo se actualiza si el panel sigue mostrando esta misma publicación
    const siSigueAbierto = (cambios) =>
      setDetalle((actual) => (actual?.id === id ? { ...actual, ...cambios } : actual));
    try {
      siSigueAbierto({ cargando: false, datos: await obtenerPublicacion(id) });
    } catch (e) {
      siSigueAbierto({ cargando: false, error: e.message });
    }
  }

  const hayFiltros = Object.values(filtros).some((v) => String(v).trim() !== "");

  return (
    <main className="contenedor">
      <header>
        <h1>Seguimiento de remates</h1>
        <p className="subtitulo">Propiedades y autos en remate</p>
      </header>

      {/* key: al cambiar entre crear y editar, el formulario se reinicia con los datos correctos */}
      <PublicacionForm
        key={editando ? editando.id : "nueva"}
        inicial={editando}
        onGuardar={guardar}
        onCancelar={() => setEditando(null)}
      />

      <section>
        <div className="encabezado-seccion">
          <h2>Publicaciones</h2>
          {cargando && <span className="cargando">Cargando…</span>}
        </div>

        <FiltrosForm onFiltrar={(nuevos) => setFiltros({ ...nuevos })} />

        {error && (
          <div className="alerta alerta-error">
            <span>{error}</span>
            <button type="button" onClick={() => recargar()}>Reintentar</button>
          </div>
        )}

        {(publicaciones.length > 0 || (!cargando && !error)) && (
          <PublicacionesTabla
            publicaciones={publicaciones}
            mensajeVacio={
              hayFiltros
                ? "No hay publicaciones que coincidan con los filtros."
                : "Todavía no hay publicaciones."
            }
            idEditando={editando?.id}
            idEliminando={idEliminando}
            onVer={ver}
            onEditar={setEditando}
            onEliminar={eliminar}
          />
        )}
      </section>

      {detalle && <PublicacionDetalle detalle={detalle} onCerrar={() => setDetalle(null)} />}
    </main>
  );
}
