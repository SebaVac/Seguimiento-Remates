import { useState } from "react";
import { ESTADOS, TIPOS } from "../opciones.js";

export const FILTROS_VACIOS = {
  tipo: "",
  estado: "",
  comuna: "",
  precio_min: "",
  precio_max: "",
};

// Lo que escribes aquí es un borrador: solo se aplica al presionar "Filtrar".
export default function FiltrosForm({ onFiltrar }) {
  const [valores, setValores] = useState(FILTROS_VACIOS);

  function cambiar(evento) {
    const { name, value } = evento.target;
    setValores((anteriores) => ({ ...anteriores, [name]: value }));
  }

  function filtrar(evento) {
    evento.preventDefault();
    onFiltrar(valores);
  }

  function limpiar() {
    setValores(FILTROS_VACIOS);
    onFiltrar(FILTROS_VACIOS);
  }

  return (
    <form className="filtros" onSubmit={filtrar}>
      <label className="campo">
        <span>Tipo</span>
        <select name="tipo" value={valores.tipo} onChange={cambiar}>
          <option value="">Todos</option>
          {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.texto}</option>)}
        </select>
      </label>
      <label className="campo">
        <span>Estado</span>
        <select name="estado" value={valores.estado} onChange={cambiar}>
          <option value="">Todos</option>
          {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.texto}</option>)}
        </select>
      </label>
      <label className="campo">
        <span>Comuna</span>
        <input name="comuna" value={valores.comuna} onChange={cambiar}
          maxLength={60} placeholder="Ej.: condes" />
      </label>
      <label className="campo">
        <span>Precio mínimo</span>
        <input name="precio_min" type="number" min={0} step={1}
          value={valores.precio_min} onChange={cambiar} />
      </label>
      <label className="campo">
        <span>Precio máximo</span>
        <input name="precio_max" type="number" min={0} step={1}
          value={valores.precio_max} onChange={cambiar} />
      </label>
      <div className="acciones">
        <button type="submit" className="boton-primario">Filtrar</button>
        <button type="button" onClick={limpiar}>Limpiar</button>
      </div>
    </form>
  );
}
