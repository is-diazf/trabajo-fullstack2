import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useServicios } from '../../context/ServiciosContexto';
import {
  consultarDisponibilidad,
  formatoFechaCita,
  mensajeErrorCita,
  solicitarCita,
  type Cita,
  type Disponibilidad,
} from '../../servicios/veterinaria';

const DIAS_ANTICIPACION = 60;

const fechaLocal = (fecha: Date) => fecha.toLocaleDateString('en-CA'); // "YYYY-MM-DD"

interface FormularioAgendaProps {
  nombreUsuario: string;
  onCerrar: () => void;
}

/** Formulario del modal "Agendar hora": guarda la cita en Veterinaria-Service. */
function FormularioAgenda({ nombreUsuario, onCerrar }: FormularioAgendaProps) {
  const { servicios } = useServicios();

  const [mascota, setMascota] = useState('');
  const [servicio, setServicio] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');

  const [disponibilidad, setDisponibilidad] = useState<Disponibilidad | null>(null);
  const [cargandoHoras, setCargandoHoras] = useState(false);
  const [version, setVersion] = useState(0); // para volver a pedir las horas tras un choque
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [citaCreada, setCitaCreada] = useState<Cita | null>(null);

  const hoy = new Date();
  const maximo = new Date();
  maximo.setDate(hoy.getDate() + DIAS_ANTICIPACION);

  // Cada vez que cambia la fecha, pedimos al backend las horas que siguen libres.
  // (cargandoHoras se activa en quien cambia la fecha, no aquí, para no re-renderizar en cascada)
  useEffect(() => {
    if (!fecha) return;
    let activo = true;
    consultarDisponibilidad(fecha)
      .then((datos) => {
        if (!activo) return;
        setDisponibilidad(datos);
        setCargandoHoras(false);
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setDisponibilidad(null);
        setError(mensajeErrorCita(err));
        setCargandoHoras(false);
      });
    return () => {
      activo = false;
    };
  }, [fecha, version]);

  const cambiarFecha = (valor: string) => {
    setFecha(valor);
    setHora('');
    setError('');
    setDisponibilidad(null);
    setCargandoHoras(Boolean(valor));
  };

  const manejarEnvio = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setEnviando(true);
    try {
      setCitaCreada(await solicitarCita({ mascota: mascota.trim(), servicio, fecha, hora }));
    } catch (err) {
      setError(mensajeErrorCita(err));
      setHora('');
      setCargandoHoras(true);
      setVersion((v) => v + 1); // alguien pudo tomar esa hora: refrescamos la lista
    } finally {
      setEnviando(false);
    }
  };

  if (citaCreada) {
    return (
      <>
        <div className="modal-body">
          <p className="mb-2" role="status">
            <strong>¡Solicitud enviada!</strong> La hora de <strong>{citaCreada.mascota}</strong> para{' '}
            {citaCreada.servicio} el {formatoFechaCita(citaCreada.fecha)} a las {citaCreada.hora} quedó{' '}
            <span className="badge bg-warning text-dark">PENDIENTE</span> de confirmación.
          </p>
          <p className="text-muted mb-0">La veterinaria la revisará y podrás ver si fue confirmada en "Mis citas".</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onCerrar}>Cerrar</button>
          <Link to="/mis-citas" className="btn btn-success" onClick={onCerrar}>Ver mis citas</Link>
        </div>
      </>
    );
  }

  const cerrado = disponibilidad !== null && !disponibilidad.abierto;
  const sinHoras = disponibilidad !== null && disponibilidad.abierto && disponibilidad.horas.length === 0;

  return (
    <form onSubmit={(e) => void manejarEnvio(e)}>
      <div className="modal-body">
        <p className="mb-1">Agendando como <strong>{nombreUsuario}</strong>.</p>
        <p className="text-muted small">Atendemos de lunes a sábado, de 9:00 a 21:00. La veterinaria confirmará tu hora.</p>

        <div className="mb-3">
          <label className="form-label" htmlFor="agenda-mascota">Nombre de tu mascota</label>
          <input className="form-control" id="agenda-mascota" value={mascota} onChange={(e) => setMascota(e.target.value)} required maxLength={100} />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="agenda-servicio">Servicio</label>
          <select className="form-select" id="agenda-servicio" value={servicio} onChange={(e) => setServicio(e.target.value)} required>
            <option value="" disabled>Selecciona un servicio</option>
            {servicios.map((s) => (
              <option key={s.id} value={s.titulo}>{s.titulo}</option>
            ))}
          </select>
        </div>
        <div className="row g-3">
          <div className="col-12 col-sm-6">
            <label className="form-label" htmlFor="agenda-fecha">Fecha</label>
            <input
              className="form-control"
              id="agenda-fecha"
              type="date"
              min={fechaLocal(hoy)}
              max={fechaLocal(maximo)}
              value={fecha}
              onChange={(e) => cambiarFecha(e.target.value)}
              required
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label" htmlFor="agenda-hora">Hora</label>
            <select
              className="form-select"
              id="agenda-hora"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              disabled={!disponibilidad || cargandoHoras || cerrado || sinHoras}
              required
            >
              <option value="" disabled>
                {!fecha ? 'Primero elige una fecha' : cargandoHoras ? 'Buscando horas...' : 'Selecciona una hora'}
              </option>
              {disponibilidad?.horas.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>

        {cerrado && <p className="alert alert-info py-2 mt-3 mb-0">Los domingos no atendemos. Elige otro día.</p>}
        {sinHoras && <p className="alert alert-info py-2 mt-3 mb-0">No quedan horas libres ese día. Prueba con otra fecha.</p>}
        {error && <p className="alert alert-danger py-2 mt-3 mb-0" role="alert">{error}</p>}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-outline-secondary" onClick={onCerrar}>Cancelar</button>
        <button type="submit" className="btn btn-success" disabled={enviando || !hora}>
          {enviando ? 'Enviando...' : 'Solicitar hora'}
        </button>
      </div>
    </form>
  );
}

export default FormularioAgenda;
