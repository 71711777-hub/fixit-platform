import { PagoYape, ConstanciaYape } from '../components/Yape'
import { ResultadoServicio } from '../components/Servicio'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import './DashboardCliente.css'

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
const BASE_URL = RAW_API_URL.replace(/\/api$/, '')

function resolverUrlArchivo(url) {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/')) return `${BASE_URL}${url}`
  return `${BASE_URL}/${url}`
}

function DetalleReserva() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [reserva, setReserva] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [metodoPago, setMetodoPago] = useState('YAPE')
  const [confirmandoPago, setConfirmandoPago] = useState(false)
  const [rechazandoCotizacion, setRechazandoCotizacion] = useState(false)
  const [comprobante, setComprobante] = useState(null)
  const [mensajeExito, setMensajeExito] = useState('')

  const refrescarDetalle = async () => {
    try {
      setError('')
      const token = localStorage.getItem('fixit_token')
      if (!token) {
        navigate('/login', { replace: true })
        return
      }

      const resp = await fetch(`${RAW_API_URL}/citas/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await resp.json()
      if (!resp.ok || !json.ok) {
        throw new Error(json.message || 'No se pudo cargar el detalle de la reserva.')
      }
      setReserva(json.data)
    } catch (err) {
      setError(err.message || 'Ocurrió un error al cargar la reserva.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let activo = true

    async function cargarInicial() {
      try {
        const token = localStorage.getItem('fixit_token')
        if (!token) {
          navigate('/login', { replace: true })
          return
        }

        const resp = await fetch(`${RAW_API_URL}/citas/${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const json = await resp.json()
        if (!resp.ok || !json.ok) {
          throw new Error(json.message || 'No se pudo cargar el detalle de la reserva.')
        }
        if (activo) {
          setReserva(json.data)
          setError('')
        }
      } catch (err) {
        if (activo) {
          setError(err.message || 'Ocurrió un error al cargar la reserva.')
        }
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    cargarInicial()

    return () => {
      activo = false
    }
  }, [id, navigate])

  const ocupado = confirmandoPago || rechazandoCotizacion

  const handleAceptarYPagar = async (e) => {
    e.preventDefault()
    if (ocupado || !reserva) return
    try {
      setConfirmandoPago(true)
      setMensajeExito('')
      setError('')
      const token = localStorage.getItem('fixit_token')
      const esYape = metodoPago === 'YAPE'
      const datos = new FormData(e.currentTarget)
      datos.set('metodo_pago', metodoPago)
      const resp = await fetch(
        `${RAW_API_URL}/citas/${encodeURIComponent(reserva.id)}/aceptar-cotizacion`,
        {
          method: 'POST',
          headers: {
            ...(!esYape && { 'Content-Type': 'application/json' }),
            Authorization: `Bearer ${token}`,
          },
          body: esYape ? datos : JSON.stringify({ metodo_pago: metodoPago }),
        }
      )
      const json = await resp.json()
      if (!resp.ok || !json.ok) {
        throw new Error(json.message || 'No se pudo confirmar el pago de la cotización.')
      }
      setComprobante(json.data)
      await refrescarDetalle()
      setMensajeExito(
        'Cotización aceptada. El pago es simulado y los datos del técnico ya están disponibles.'
      )
    } catch (err) {
      setError(err.message || 'No se pudo confirmar el pago de la cotización.')
    } finally {
      setConfirmandoPago(false)
    }
  }

  const handleRechazarCotizacion = async () => {
    if (ocupado || !reserva) return
    if (!window.confirm('¿Seguro que deseas rechazar esta cotización? La reserva pasará a RECHAZADA.')) {
      return
    }

    try {
      setRechazandoCotizacion(true)
      setMensajeExito('')
      setComprobante(null)
      setError('')
      const token = localStorage.getItem('fixit_token')
      const resp = await fetch(
        `${RAW_API_URL}/citas/${encodeURIComponent(reserva.id)}/rechazar-cotizacion`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      const json = await resp.json()
      if (!resp.ok || !json.ok) {
        throw new Error(json.message || 'No se pudo rechazar la cotización.')
      }
      await refrescarDetalle()
      setMensajeExito('Cotización rechazada. La reserva quedó marcada como RECHAZADA.')
    } catch (err) {
      setError(err.message || 'No se pudo rechazar la cotización.')
    } finally {
      setRechazandoCotizacion(false)
    }
  }

  const formatearFechaCorta = (valor) => {
    if (!valor || typeof valor !== 'string') return 'No disponible'
    const partes = valor.slice(0, 10).split('-')
    if (partes.length !== 3) return valor
    return `${partes[2]}/${partes[1]}/${partes[0]}`
  }

  const formatearHora = (valor) => {
    if (!valor || typeof valor !== 'string') return '--:--'
    return valor.slice(11, 16)
  }

  const formatearFechaHora = (valor) => {
    if (!valor) return ''
    const d = new Date(valor)
    if (Number.isNaN(d.getTime())) return String(valor)
    return d.toLocaleString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (cargando) {
    return (
      <div className="dashboard-cliente">
        <div className="dashboard-vacio">
          <h3>Cargando detalle de la reserva...</h3>
          <p>Estamos recuperando la información de tu solicitud y su historial.</p>
        </div>
      </div>
    )
  }

  if (error && !reserva) {
    return (
      <div className="dashboard-cliente">
        <div className="dashboard-vacio">
          <h3>No se pudo mostrar la reserva</h3>
          <p>{error}</p>
          <Link to="/dashboard-cliente" className="dashboard-boton-secundario">
            ← Volver a Mis reservas
          </Link>
        </div>
      </div>
    )
  }

  if (!reserva) return null

  const estadoActual = reserva.estado_reserva ?? reserva.estado
  const montoFinal = Number(reserva.precio_acordado ?? reserva.precio_est_min ?? 0)
  const fotos = Array.isArray(reserva.fotos) ? reserva.fotos : []

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '1.25rem 1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  }

  return (
    <div className="dashboard-cliente">
      <section className="dashboard-bienvenida">
        <div>
          <span className="dashboard-etiqueta">DETALLE DE RESERVA</span>
          <h1>Reserva #{String(reserva.id).slice(0, 8)}</h1>
          <p>Técnico asignado: <strong>{reserva.tecnico_nombre}</strong></p>
        </div>

        <Link to="/dashboard-cliente" className="dashboard-boton-principal">
          ← Volver al panel
        </Link>
      </section>

      {(mensajeExito || comprobante) && (
        <div
          role="status"
          style={{
            marginTop: '1rem',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            background: '#ecfdf5',
            border: '1px solid #6ee7b7',
            color: '#065f46',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}
        >
          {mensajeExito && <span>✓ {mensajeExito}</span>}
          {comprobante && (
            <span style={{ fontSize: '0.92rem' }}>
              <strong>Comprobante simulado:</strong> Operación #{comprobante.codigo_operacion} · Método: {comprobante.metodo_pago} · Monto simulado: <strong>S/ {Number(comprobante.precio_acordado).toFixed(2)}</strong>
            </span>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            marginTop: '1rem',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#991b1b',
          }}
        >
          {error}
        </div>
      )}

      {estadoActual === 'COMPLETADA' && (
        <ResultadoServicio key={reserva.id} cita={reserva}
          actualizar={datos => setReserva(prev => prev.id === reserva.id ? { ...prev, ...datos } : prev)} />
      )}

      <section className="dashboard-incidencias" style={{ marginTop: '1.5rem' }}>
        <div className="dashboard-seccion-header" style={{ marginBottom: '1.25rem' }}>
          <div>
            <h2>Resumen de la cita</h2>
            <p>
              Estado actual: <strong style={{ color: '#1d4ed8' }}>{estadoActual}</strong>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <article style={cardStyle}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.08rem', color: '#111827' }}>
              Datos del servicio
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem 1.25rem', fontSize: '0.95rem', color: '#374151' }}>
              <p style={{ margin: '0.2rem 0' }}><strong>Técnico:</strong> {reserva.tecnico_nombre}</p>
              <p style={{ margin: '0.2rem 0' }}><strong>Modalidad:</strong> {reserva.modalidad}</p>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Fecha y horario:</strong> {formatearFechaCorta(reserva.inicia_en)} · {formatearHora(reserva.inicia_en)} - {formatearHora(reserva.termina_en)}
              </p>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Tarifa estimada:</strong> S/ {Number(reserva.precio_est_min).toFixed(2)} – S/ {Number(reserva.precio_est_max).toFixed(2)}
              </p>
              {reserva.precio_acordado != null && (
                <p style={{ margin: '0.2rem 0' }}>
                  <strong>
                    {estadoActual === 'COTIZADA' ? 'Cotización propuesta:' : 'Monto acordado:'}
                  </strong>{' '}
                  <strong>S/ {Number(reserva.precio_acordado).toFixed(2)}</strong>
                </p>
              )}
            </div>

            {reserva.datos_tecnico_desbloqueados && (
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.9rem 1.1rem',
                  borderRadius: '10px',
                  background: '#f0fdf4',
                  border: '1px solid #86efac',
                  color: '#14532d',
                }}
              >
                <strong style={{ display: 'block', marginBottom: '0.35rem' }}>
                  ✓ Contacto del técnico desbloqueado
                </strong>
                <p style={{ margin: '0.2rem 0', fontSize: '0.92rem' }}>
                  <strong>Teléfono:</strong> {reserva.tecnico_telefono || 'No registrado'}
                </p>
                <p style={{ margin: '0.2rem 0', fontSize: '0.92rem' }}>
                  <strong>Correo:</strong> {reserva.tecnico_correo || 'No registrado'}
                </p>
              </div>
            )}
          </article>

          {reserva.tiene_constancia && <ConstanciaYape api={RAW_API_URL} id={reserva.id} />}

          {estadoActual === 'COTIZADA' && (
            <article style={{ ...cardStyle, borderColor: '#93c5fd', background: '#f8fbff' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.08rem', color: '#1e3a8a' }}>
                Revisar cotización y simular pago
              </h3>
              <p style={{ margin: '0 0 0.9rem', color: '#374151', fontSize: '0.95rem' }}>
                El técnico ha cotizado el servicio en <strong>S/ {montoFinal.toFixed(2)}</strong>. Puedes aceptar y pagar con tu método preferido o rechazar la cotización si no estás de acuerdo:
              </p>

              <form onSubmit={handleAceptarYPagar}>
                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {[
                    ['YAPE', 'Yape'],
                    ['PLIN', 'Plin'],
                    ['TARJETA', 'Tarjeta (Crédito / Débito)'],
                  ].map(([val, etiqueta]) => (
                    <label
                      key={val}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        cursor: 'pointer',
                        fontSize: '0.94rem',
                        color: '#1f2937',
                      }}
                    >
                      <input
                        type="radio"
                        name="metodo_pago" disabled={ocupado}
                        value={val}
                        checked={metodoPago === val}
                        onChange={() => setMetodoPago(val)}
                      />
                      {etiqueta}
                    </label>
                  ))}
                </div>

                {metodoPago === 'YAPE' && <PagoYape key={reserva.id} monto={montoFinal} ocupado={ocupado} />}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="submit"
                    className="dashboard-boton-principal"
                    disabled={ocupado}
                  >
                    {confirmandoPago
                      ? 'Procesando pago...'
                      : `Aceptar y simular pago de S/ ${montoFinal.toFixed(2)}`}
                  </button>

                  <button
                    type="button"
                    className="dashboard-boton-secundario"
                    disabled={ocupado}
                    onClick={handleRechazarCotizacion}
                  >
                    {rechazandoCotizacion ? 'Rechazando...' : 'Rechazar cotización'}
                  </button>
                </div>
              </form>
            </article>
          )}

          <article style={cardStyle}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.08rem', color: '#111827' }}>
              Incidencia asociada
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.95rem', color: '#374151' }}>
              {reserva.tipo_equipo && (
                <p style={{ margin: 0 }}><strong>Equipo:</strong> {reserva.tipo_equipo}</p>
              )}
              {reserva.categoria && (
                <p style={{ margin: 0 }}><strong>Categoría:</strong> {reserva.categoria}</p>
              )}
              <p style={{ margin: 0 }}><strong>Descripción:</strong> {reserva.incidencia_descripcion || 'Sin descripción'}</p>
            </div>

            {fotos.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', fontWeight: '600', color: '#374151' }}>
                  Fotos adjuntas ({fotos.length}):
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {fotos.map((url, idx) => {
                    const src = resolverUrlArchivo(url)
                    return (
                      <a key={idx} href={src} target="_blank" rel="noreferrer" title="Ver imagen completa">
                        <img
                          src={src}
                          alt={`Evidencia ${idx + 1} de la incidencia`}
                          style={{
                            width: '130px',
                            height: '130px',
                            objectFit: 'cover',
                            borderRadius: '10px',
                            border: '1px solid #d1d5db',
                          }}
                        />
                      </a>
                    )
                  })}
                </div>
              </div>
            )}

            <div style={{ marginTop: '1rem' }}>
              <Link to={`/incidencias/${reserva.incidencia_id}`} className="dashboard-enlace">
                Ver ficha completa de la incidencia →
              </Link>
            </div>
          </article>

          <article style={cardStyle}>
            <h3 style={{ margin: '0 0 0.65rem', fontSize: '1.08rem', color: '#111827' }}>
              Historial de estados
            </h3>
            {Array.isArray(reserva.historial) && reserva.historial.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#374151', fontSize: '0.93rem' }}>
                {reserva.historial.map((item) => (
                  <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                    <strong>{item.estado_nuevo}</strong>
                    {item.estado_anterior ? ` (antes: ${item.estado_anterior})` : ''} —{' '}
                    <span>{formatearFechaHora(item.cambiado_en)}</span>
                    {item.cambiado_por_nombre ? ` por ${item.cambiado_por_nombre}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, color: '#4b5563', fontSize: '0.93rem' }}>
                Creada el {formatearFechaHora(reserva.creado_en)}
              </p>
            )}
          </article>
        </div>
      </section>
    </div>
  )
}

export default DetalleReserva