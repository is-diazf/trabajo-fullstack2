import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useSesion } from '../context/SesionContexto';
import {
  cancelarCita,
  ESTILO_ESTADO_CITA,
  formatoFechaCita,
  listarMisCitas,
  mensajeErrorCita,
  type Cita,
} from '../servicios/veterinaria';

const TEXTO_ESTADO: Record<Cita['estado'], string> = {
  PENDIENTE: 'Esperando confirmación de la veterinaria.',
  CONFIRMADA: '¡Confirmada! Te esperamos.',
  RECHAZADA: 'La veterinaria no pudo tomar esta hora. Agenda otra.',
  CANCELADA: 'Cancelaste esta cita.',
};

function MisCitas() {
  const { usuario, cargando: cargandoSesion } = useSesion();
  const [citas, setCitas] = useState<Cita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // se incrementa para recargar la lista

  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    listarMisCitas()
      .then((lista) => {
        if (!activo) return;
        setCitas(lista);
        setError('');
        setCargando(false);
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setError(mensajeErrorCita(err));
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [usuario, version]);

  const manejarCancelar = async (cita: Cita) => {
    if (!window.confirm(`¿Cancelar la cita de ${cita.mascota} del ${formatoFechaCita(cita.fecha)} a las ${cita.hora}?`)) return;
    setError('');
    try {
      await cancelarCita(cita.id);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(mensajeErrorCita(err));
    }
  };

  if (cargandoSesion) return null;
  if (!usuario) return <Navigate to="/login" replace />;

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h1 className="fw-bold text-success mb-0">Mis citas</h1>
        <Link to="/usuario" className="btn btn-outline-secondary">← Volver a mi cuenta</Link>
      </div>

      {error && <p className="alert alert-danger" role="alert">{error}</p>}

      {cargando ? (
        <p className="text-muted text-center my-4" role="status">Cargando citas...</p>
      ) : citas.length === 0 ? (
        <p className="text-muted text-center my-4">
          Aún no has agendado ninguna hora. Usa el botón "Agendar hora" del menú.
        </p>
      ) : (
        <div className="row g-3">
          {citas.map((cita) => (
            <div className="col-12 col-md-6 col-lg-4" key={cita.id}>
              <article className="card shadow-sm border-0 h-100" aria-label={`Cita de ${cita.mascota}`}>
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h2 className="h5 fw-bold mb-0">{cita.mascota}</h2>
                    <span className={`badge ${ESTILO_ESTADO_CITA[cita.estado]}`}>{cita.estado}</span>
                  </div>
                  <p className="mb-1">{cita.servicio}</p>
                  <p className="mb-1 text-capitalize">{formatoFechaCita(cita.fecha)}</p>
                  <p className="fw-semibold mb-2">{cita.hora} hrs</p>
                  <p className="small text-muted mb-3">{TEXTO_ESTADO[cita.estado]}</p>
                  {(cita.estado === 'PENDIENTE' || cita.estado === 'CONFIRMADA') && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger mt-auto align-self-start"
                      onClick={() => void manejarCancelar(cita)}
                    >
                      Cancelar cita
                    </button>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default MisCitas;
