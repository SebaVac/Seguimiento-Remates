import { useState } from "react";
import { ApiError } from "../api.js";
import { ESTADOS, TIPOS } from "../opciones.js";

const VACIO = {
  titulo: "",
  tipo: "propiedad",
  precio: "",
  comuna: "",
  estado: "proximo",
  fecha_remate: "",
};

// Sirve para crear (inicial = null) y para editar (inicial = una publicación).
// onGuardar(datos) debe devolver una promesa; si falla con 422 se muestran los errores.
export default function PublicacionForm({ inicial, onGuardar, onCancelar }) {
  const [valores, setValores] = useState(() =>
    inicial ? { ...inicial, precio: String(inicial.precio) } : VACIO,
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [erroresCampo, setErroresCampo] = useState({});

  const editando = Boolean(inicial);

  function cambiar(evento) {
    const { name, value } = evento.target;
    setValores((anteriores) => ({ ...anteriores, [name]: value }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError(null);
    setErroresCampo({});

    // Se envían todos los campos: el PUT del backend es un reemplazo completo.
    const datos = {
      titulo: valores.titulo,
      tipo: valores.tipo,
      precio: Number(valores.precio),
      comuna: valores.comuna,
      estado: valores.estado,
      fecha_remate: valores.fecha_remate,
    };

    try {
      await onGuardar(datos);
      if (!editando) setValores(VACIO);
    } catch (e) {
      setError(e.message);
      if (e instanceof ApiError) setErroresCampo(e.fieldErrors);
    } finally {
      setGuardando(false);
    }
  }

  function campo(nombre, etiqueta, input) {
    const mensaje = erroresCampo[nombre];
    return (
      <label className={mensaje ? "campo campo-invalido" : "campo"}>
        <span>{etiqueta}</span>
        {input}
        {mensaje && <small className="error-campo">{mensaje}</small>}
      </label>
    );
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <h2>{editando ? `Editar publicación #${inicial.id}` : "Nueva publicación"}</h2>

      {error && <p className="alerta alerta-error">{error}</p>}

      {campo(
        "titulo",
        "Título",
        <input name="titulo" value={valores.titulo} onChange={cambiar}
          required minLength={3} maxLength={120} />,
      )}

      <div className="fila">
        {campo(
          "tipo",
          "Tipo",
          <select name="tipo" value={valores.tipo} onChange={cambiar}>
            {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
          </select>,
        )}
        {campo(
          "estado",
          "Estado",
          <select name="estado" value={valores.estado} onChange={cambiar}>
            {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.texto}</option>)}
          </select>,
        )}
      </div>

      <div className="fila">
        {campo(
          "precio",
          "Precio (CLP)",
          <input name="precio" type="number" value={valores.precio} onChange={cambiar}
            required min={1} step={1} />,
        )}
        {campo(
          "fecha_remate",
          "Fecha de remate",
          <input name="fecha_remate" type="date" value={valores.fecha_remate}
            onChange={cambiar} required />,
        )}
      </div>

      {campo(
        "comuna",
        "Comuna",
        <input name="comuna" value={valores.comuna} onChange={cambiar}
          required minLength={2} maxLength={60} />,
      )}

      <div className="acciones">
        <button type="submit" className="boton-primario" disabled={guardando}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Crear publicación"}
        </button>
        {editando && (
          <button type="button" onClick={onCancelar} disabled={guardando}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
