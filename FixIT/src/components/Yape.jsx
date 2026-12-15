import { useEffect, useState } from 'react'
import './Yape.css'

export function PagoYape({ monto, ocupado }) {
  const [error, avisar] = useState('')
  const [vista, mostrar] = useState('')
  useEffect(() => () => {
    if (vista) URL.revokeObjectURL(vista)
  }, [vista])

  function cambiar(e) {
    const input = e.target
    const file = input.files[0]
    const invalido = file && (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 3 * 1024 * 1024)
    if (invalido) input.value = ''
    avisar(invalido ? 'Elige una imagen JPG o PNG de hasta 3 MB.' : '')
    mostrar(file && !invalido ? URL.createObjectURL(file) : '')
  }

  return (
    <div className="fx-yape">
      <div className="fx-yape-info">
        <img src="/yape-demo.svg" width="154" height="154" alt="QR de demostración sin valor de pago" />
        <div>
          <strong>Yape · Simulación</strong>
          <b>S/ {monto.toFixed(2)}</b>
          <p>Este QR es de prueba. No envíes dinero ni uses datos reales.</p>
        </div>
      </div>
      <label>Adjuntar captura del yapeo
        <input name="constancia" type="file" required disabled={ocupado} accept="image/jpeg,image/png" onChange={cambiar} />
      </label>
      <small>JPG o PNG · Máximo 3 MB. Solo tú podrás descargarla desde tu reserva.</small>
      {error && <p role="alert">{error}</p>}
      {vista && <img className="fx-captura" src={vista} alt="Vista previa de la constancia" />}
    </div>
  )
}

export function ConstanciaYape({ api, id }) {
  const [error, avisar] = useState('')
  async function descargar() {
    avisar('')
    try {
      const res = await fetch(api + '/citas/' + encodeURIComponent(id) + '/constancia-yape', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('fixit_token') }
      })
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const enlace = document.createElement('a')
      enlace.href = URL.createObjectURL(blob)
      enlace.download = blob.type === 'image/png' ? 'constancia.png' : 'constancia.jpg'
      enlace.click()
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10000)
    } catch {
      avisar('No se pudo descargar la constancia. Vuelve a iniciar sesión e inténtalo otra vez.')
    }
  }
  return <div className="fx-yape">
    <strong>Yape · Constancia de prueba adjunta</strong>
    <button type="button" onClick={descargar}>Descargar captura</button>
    {error && <p role="alert">{error}</p>}
  </div>
}
