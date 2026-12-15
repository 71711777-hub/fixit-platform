import { useState } from 'react'

export default function Opiniones({ opiniones }) {
  const [limite, mostrar] = useState(3)
  return (
    <section className="content-section fx-opiniones">
      <h3>Opiniones de clientes ({opiniones.length})</h3>
      {!opiniones.length && <p>Este técnico aún no ha recibido reseñas.</p>}
      {opiniones.slice(0, limite).map(({ calificacion, comentario, fecha }, i) => (
        <article key={i}>
          <header>
            <strong>Cliente de FixIT</strong>
            <time dateTime={fecha}>{new Date(fecha + 'T12:00:00').toLocaleDateString('es-PE', {day:'numeric', month:'short', year:'numeric'})}</time>
          </header>
          <div aria-label={calificacion + ' de 5 estrellas'} role="img">
            <span aria-hidden="true">{'★'.repeat(calificacion)}{'☆'.repeat(5-calificacion)}</span> {calificacion}/5
          </div>
          {comentario && <p>{comentario}</p>}
        </article>
      ))}
      {limite < opiniones.length && <button type="button" onClick={() => mostrar(limite + 3)}>Ver más opiniones</button>}
    </section>
  )
}
