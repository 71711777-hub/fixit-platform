import { useState } from 'react'
import { calificarServicio } from '../services/api'
import './Servicio.css'

export function CierreServicio({ guardar, ocupado }) {
  const [abierto, abrir] = useState(false)
  const [diagnostico, diagnosticar] = useState('')
  const [solucion, resolver] = useState('')
  if (!abierto) return <button type="button" className="ts-primary" style={{ marginTop: 16 }}
    onClick={() => abrir(true)}>Registrar diagnóstico y solución</button>

  return (
    <form className="fx-servicio" onSubmit={event => {
      event.preventDefault()
      if (!ocupado && diagnostico.trim() && solucion.trim()) guardar({ diagnostico, solucion })
    }}>
      <h3>Informe de servicio</h3>
      <p>El cliente verá este informe al finalizar la atención. Una vez enviado, no podrás editarlo.</p>
      <label>Diagnóstico
        <textarea required rows={3} maxLength={3000} value={diagnostico} disabled={ocupado}
          placeholder="¿Qué falla encontraste y cuál fue la causa?" onChange={e => diagnosticar(e.target.value)} />
      </label>
      <label>Solución aplicada
        <textarea required rows={3} maxLength={3000} value={solucion} disabled={ocupado}
          placeholder="Describe el trabajo realizado y cómo verificaste el resultado." onChange={e => resolver(e.target.value)} />
      </label>
      <div>
        <button className="ts-primary" disabled={ocupado || !diagnostico.trim() || !solucion.trim()}>
          {ocupado ? 'Guardando…' : 'Enviar informe y finalizar servicio'}
        </button>
        <button type="button" className="fx-cancelar" disabled={ocupado} onClick={() => abrir(false)}>Cancelar</button>
      </div>
    </form>
  )
}

export function ResultadoServicio({ cita, actualizar }) {
  const [nota, elegir] = useState(0)
  const [comentario, escribir] = useState('')
  const [error, avisar] = useState('')
  const [enviando, enviar] = useState(false)

  async function guardar(event) {
    event.preventDefault()
    if (!nota || enviando) return
    enviar(true)
    avisar('')
    try {
      const datos = await calificarServicio(cita.id, nota, comentario)
      actualizar(datos)
    } catch (err) {
      avisar(err.message)
    } finally {
      enviar(false)
    }
  }

  return (
    <section className="fx-servicio">
      <h3>Informe de servicio</h3>
      {cita.diagnostico ? <>
        <div><strong>Diagnóstico</strong><p>{cita.diagnostico}</p></div>
        <div><strong>Solución aplicada</strong><p>{cita.solucion}</p></div>
      </> : <p>Esta reserva se cerró sin informe técnico.</p>}
      {cita.calificacion != null ? (
        <div role="status">
          <strong>{actualizar ? 'Tu calificación' : 'Calificación del cliente'} · {cita.calificacion}/5 </strong>
          <span aria-hidden="true" className="fx-nota">{'★'.repeat(cita.calificacion)}</span>
          {cita.comentario && <p>{cita.comentario}</p>}
        </div>
      ) : cita.puede_calificar && actualizar ? (
        <form onSubmit={guardar}>
          <fieldset disabled={enviando}>
            <legend>¿Cómo fue la atención de {cita.tecnico_nombre}?</legend>
            {[1, 2, 3, 4, 5].map(n => (
              <label key={n} className="fx-estrella">
                <input type="radio" name="calificacion" required aria-label={n === 1 ? '1 estrella' : n + ' estrellas'}
                  checked={nota === n} onChange={() => elegir(n)} />
                <span aria-hidden="true" className={n <= nota ? 'fx-nota' : ''}>{n <= nota ? '★' : '☆'}</span>
              </label>
            ))}
          </fieldset>
          <label>Comentario público (opcional)
            <textarea rows={3} maxLength={1000} value={comentario} disabled={enviando}
              placeholder="Tu opinión aparecerá sin tu nombre. Evita incluir datos personales." onChange={e => escribir(e.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="fx-enviar" disabled={!nota || enviando}>{enviando ? 'Enviando…' : 'Enviar calificación'}</button>
        </form>
      ) : <p>Pendiente de calificación.</p>}
    </section>
  )
}
