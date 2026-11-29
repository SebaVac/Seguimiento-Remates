import { useEffect, useState } from "react";
import {
  actualizarPublicacion,
  crearPublicacion,
  eliminarPublicacion,
  listarPublicaciones,
} from "./api.js";
import PublicacionForm from "./components/PublicacionForm.jsx";
import PublicacionesTabla from "./components/PublicacionesTabla.jsx";

export default function App() {
  const [publicaciones, setPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [editando, setEditando] = useState(null); // publicación en edición o null
  const [idEliminando, setIdEliminando] = useState(null);

  async function recargar() {
    setCargando(true);
    setError(null);
    try {
      setPublicaciones(await listarPublicaciones());
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // Carga inicial al abrir la página
  useEffect(() => {
    recargar();
  }, []);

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

        {error && (
          <div className="alerta alerta-error">
            <span>{error}</span>
            <button type="button" onClick={recargar}>Reintentar</button>
          </div>
        )}

        {(publicaciones.length > 0 || (!cargando && !error)) && (
          <PublicacionesTabla
            publicaciones={publicaciones}
            idEditando={editando?.id}
            idEliminando={idEliminando}
            onEditar={setEditando}
            onEliminar={eliminar}
          />
        )}
      </section>
    </main>
  );
}
