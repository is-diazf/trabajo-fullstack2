import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSesion } from "../context/SesionContexto";
import {
  crearHistorial,
  listarHistoriales,
  listarMensajesContacto,
  mensajeErrorServicio,
  responderMensajeContacto,
  type HistorialMedico,
  type MensajeContacto,
} from "../servicios/panelAdmin";
import { listarCompras, type CompraRegistrada } from "../servicios/tienda";
import {
  cambiarEstadoCita,
  ESTILO_ESTADO_CITA,
  formatoFechaCita,
  listarCitas,
  mensajeErrorCita,
  type Cita,
} from "../servicios/veterinaria";

type Pestana = 'compras' | 'mensajes' | 'historiales' | 'citas';

interface EstadoCarga<T> {
  datos: T[];
  cargando: boolean;
  error: string;
}

// Carga una lista desde un microservicio y permite recargarla.
function useLista<T>(cargar: () => Promise<T[]>, servicio: string) {
  const [estado, setEstado] = useState<EstadoCarga<T>>({ datos: [], cargando: true, error: '' });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let activo = true;
    cargar()
      .then((datos) => {
        if (activo) setEstado({ datos, cargando: false, error: '' });
      })
      .catch((error: unknown) => {
        if (activo) setEstado({ datos: [], cargando: false, error: mensajeErrorServicio(error, servicio) });
      });
    return () => {
      activo = false;
    };
  }, [cargar, servicio, version]);

  const recargar = useCallback(() => {
    setEstado((actual) => ({ ...actual, cargando: true }));
    setVersion((v) => v + 1);
  }, []);

  return { ...estado, recargar };
}

function EstadoLista({ cargando, error, vacio, textoVacio, onReintentar }: {
  cargando: boolean;
  error: string;
  vacio: boolean;
  textoVacio: string;
  onReintentar: () => void;
}) {
  if (cargando) {
    return <p className="text-muted text-center my-4" role="status">Cargando...</p>;
  }
  if (error) {
    return (
      <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-0" role="alert">
        <span>{error}</span>
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={onReintentar}>Reintentar</button>
      </div>
    );
  }
  if (vacio) {
    return <p className="text-muted text-center my-4">{textoVacio}</p>;
  }
  return null;
}

const formatoFecha = (valor: string) => {
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? valor
    : new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' }).format(fecha);
};

// Abre el programa de correo del admin con la respuesta ya escrita.
const enlaceCorreo = (mensaje: MensajeContacto, respuesta: string) => {
  const asunto = 'Respuesta a tu mensaje - Veterinaria San Marcos';
  const cuerpo = `Hola ${mensaje.nombreCompleto},\n\n${respuesta}\n\nSaludos,\nVeterinaria San Marcos\n\n---\nTu mensaje:\n${mensaje.mensaje}`;
  return `mailto:${mensaje.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
};

function AdminPanel() {

  const [pestanaActiva, setPestanaActiva] = useState<Pestana>('mensajes');
  const { usuarios } = useSesion();

  const mensajes = useLista<MensajeContacto>(listarMensajesContacto, 'el servicio de contacto');
  const historiales = useLista<HistorialMedico>(listarHistoriales, 'el servicio de veterinaria');

  // Registrar atenciones: solo la veterinaria (admin) crea historiales médicos.
  const clientes = usuarios.filter((u) => !u.admin);
  const HISTORIAL_VACIO = { usuarioId: '', mascota: '', fecha: '', motivo: '', veterinario: '', estado: 'Completado' };
  const [nuevoHistorial, setNuevoHistorial] = useState(HISTORIAL_VACIO);
  const [guardandoHistorial, setGuardandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState('');

  const guardarHistorial = async (e: FormEvent) => {
    e.preventDefault();
    setErrorHistorial('');
    setGuardandoHistorial(true);
    try {
      await crearHistorial({ ...nuevoHistorial, usuarioId: Number(nuevoHistorial.usuarioId) });
      setNuevoHistorial(HISTORIAL_VACIO);
      historiales.recargar();
    } catch {
      setErrorHistorial('No se pudo registrar la atención. Inténtalo nuevamente.');
    } finally {
      setGuardandoHistorial(false);
    }
  };
  const compras = useLista<CompraRegistrada>(listarCompras, 'la tienda');
  const citas = useLista<Cita>(listarCitas, 'el servicio de veterinaria');
  const citasPendientes = citas.datos.filter((c) => c.estado === 'PENDIENTE').length;

  // Confirmar o rechazar citas.
  const [citaEnProceso, setCitaEnProceso] = useState<number | null>(null);
  const [errorCita, setErrorCita] = useState('');

  const decidirCita = async (cita: Cita, estado: 'CONFIRMADA' | 'RECHAZADA') => {
    if (estado === 'RECHAZADA' && !window.confirm(`¿Rechazar la cita de ${cita.mascota} (${cita.nombreCliente})?`)) return;
    setErrorCita('');
    setCitaEnProceso(cita.id);
    try {
      await cambiarEstadoCita(cita.id, estado);
      citas.recargar();
    } catch (err) {
      setErrorCita(mensajeErrorCita(err));
    } finally {
      setCitaEnProceso(null);
    }
  };

  // Responder mensajes de contacto: se abre un formulario bajo la fila del mensaje.
  const [respondiendoId, setRespondiendoId] = useState<number | null>(null);
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [guardandoRespuesta, setGuardandoRespuesta] = useState(false);
  const [errorRespuesta, setErrorRespuesta] = useState('');

  const abrirRespuesta = (mensaje: MensajeContacto) => {
    setErrorRespuesta('');
    if (respondiendoId === mensaje.id) {
      setRespondiendoId(null);
      return;
    }
    setRespondiendoId(mensaje.id);
    setTextoRespuesta(mensaje.respuesta ?? '');
  };

  const guardarRespuesta = async (e: FormEvent, mensaje: MensajeContacto) => {
    e.preventDefault();
    setErrorRespuesta('');
    setGuardandoRespuesta(true);
    try {
      await responderMensajeContacto(mensaje.id, textoRespuesta.trim());
      mensajes.recargar();
    } catch {
      setErrorRespuesta('No se pudo guardar la respuesta. Inténtalo nuevamente.');
    } finally {
      setGuardandoRespuesta(false);
    }
  };

  const formatoPrecio = (precio: number) => `$${precio.toLocaleString('es-CL')}`;

  const nombreDueno = (usuarioId: number | null) => {
    if (usuarioId === null) return '—';
    return usuarios.find((usuario) => usuario.id === usuarioId)?.nombre ?? `Usuario #${usuarioId}`;
  };

  return (
    <div className="container py-5">
      <h1 className="fw-bold text-success mb-4">Panel de Administración General</h1>


      <div className="mb-4 d-flex flex-wrap gap-2">
        <Link to="/admin/servicios" className="btn btn-outline-dark">Gestionar Servicios</Link>
        <Link to="/admin/novedades" className="btn btn-outline-dark">Gestionar Novedades</Link>
        <Link to="/admin/usuarios" className="btn btn-outline-dark">Gestionar Usuarios</Link>
        <Link to="/admin/productos" className="btn btn-outline-dark">Gestionar Productos</Link>
      </div>


      <div className="mb-4 d-flex flex-wrap gap-2">
        <button
          type="button"
          className={`btn ${pestanaActiva === 'mensajes' ? 'btn-success' : 'btn-outline-success'}`}
          onClick={() => setPestanaActiva('mensajes')}
        >
          ✉️ Mensajes de Contacto{!mensajes.cargando && !mensajes.error ? ` (${mensajes.datos.length})` : ''}
        </button>
        <button
          type="button"
          className={`btn ${pestanaActiva === 'historiales' ? 'btn-success' : 'btn-outline-success'}`}
          onClick={() => setPestanaActiva('historiales')}
        >
          🩺 Historiales Médicos
        </button>
        <button
          type="button"
          className={`btn ${pestanaActiva === 'compras' ? 'btn-success' : 'btn-outline-success'}`}
          onClick={() => setPestanaActiva('compras')}
        >
          🛒 Compras de Usuarios
        </button>
        <button
          type="button"
          className={`btn ${pestanaActiva === 'citas' ? 'btn-success' : 'btn-outline-success'}`}
          onClick={() => setPestanaActiva('citas')}
        >
          📅 Citas{citasPendientes > 0 ? ` (${citasPendientes} pendientes)` : ''}
        </button>
      </div>


      <div className="card shadow-sm border-0">
        <div className="card-body">

          {/* VISTA: MENSAJES DE CONTACTO (Micro-Contacto) */}
          {pestanaActiva === 'mensajes' && (
            <>
              <EstadoLista
                cargando={mensajes.cargando}
                error={mensajes.error}
                vacio={mensajes.datos.length === 0}
                textoVacio="Aún no hay mensajes de contacto."
                onReintentar={mensajes.recargar}
              />
              {!mensajes.cargando && !mensajes.error && mensajes.datos.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-dark">
                      <tr>
                        <th>Fecha</th>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Mensaje</th>
                        <th>Estado</th>
                        <th className="text-end">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...mensajes.datos]
                        .sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion))
                        .map(m => (
                          <Fragment key={m.id}>
                            <tr>
                              <td className="text-nowrap">{formatoFecha(m.fechaCreacion)}</td>
                              <td>{m.nombreCompleto}</td>
                              <td><a href={`mailto:${m.correo}`}>{m.correo}</a></td>
                              <td style={{ whiteSpace: 'pre-wrap' }}>{m.mensaje}</td>
                              <td>
                                <span className={`badge ${m.estado === 'PENDIENTE' ? 'bg-warning text-dark' : 'bg-success'}`}>
                                  {m.estado}
                                </span>
                              </td>
                              <td className="text-end">
                                <button
                                  type="button"
                                  className={`btn btn-sm ${m.respuesta ? 'btn-outline-secondary' : 'btn-outline-success'}`}
                                  onClick={() => abrirRespuesta(m)}
                                  aria-expanded={respondiendoId === m.id}
                                >
                                  {respondiendoId === m.id ? 'Cerrar' : m.respuesta ? 'Ver respuesta' : 'Responder'}
                                </button>
                              </td>
                            </tr>
                            {respondiendoId === m.id && (
                              <tr>
                                <td colSpan={6} className="bg-light">
                                  <form onSubmit={(e) => void guardarRespuesta(e, m)} className="p-2">
                                    {m.fechaRespuesta && (
                                      <p className="small text-muted mb-2">
                                        Respondido el {formatoFecha(m.fechaRespuesta)}
                                      </p>
                                    )}
                                    <label className="form-label fw-bold" htmlFor={`respuesta-${m.id}`}>
                                      Respuesta para {m.nombreCompleto}
                                    </label>
                                    <textarea
                                      id={`respuesta-${m.id}`}
                                      className="form-control mb-2"
                                      rows={3}
                                      maxLength={2000}
                                      value={textoRespuesta}
                                      onChange={(e) => setTextoRespuesta(e.target.value)}
                                      required
                                    />
                                    {errorRespuesta && (
                                      <p className="alert alert-danger py-2 mb-2" role="alert">{errorRespuesta}</p>
                                    )}
                                    <div className="d-flex flex-wrap gap-2">
                                      <button type="submit" className="btn btn-success btn-sm" disabled={guardandoRespuesta || !textoRespuesta.trim()}>
                                        {guardandoRespuesta ? 'Guardando...' : 'Guardar respuesta'}
                                      </button>
                                      {m.respuesta && (
                                        <a className="btn btn-outline-primary btn-sm" href={enlaceCorreo(m, m.respuesta)}>
                                          ✉️ Enviar por correo
                                        </a>
                                      )}
                                    </div>
                                  </form>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* VISTA: HISTORIALES MÉDICOS (Veterinaria-Service) */}
          {pestanaActiva === 'historiales' && (
            <>
              <form className="border rounded p-3 mb-4 bg-light" onSubmit={(e) => void guardarHistorial(e)}>
                <h2 className="h6 fw-bold mb-3">Registrar atención</h2>
                <div className="row g-2">
                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-cliente">Cliente</label>
                    <select
                      id="historial-cliente"
                      className="form-select form-select-sm"
                      value={nuevoHistorial.usuarioId}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, usuarioId: e.target.value })}
                      required
                    >
                      <option value="" disabled>Selecciona un cliente</option>
                      {clientes.map((c) => (
                        <option key={c.id} value={c.id}>{c.nombre} ({c.correo})</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-mascota">Mascota</label>
                    <input id="historial-mascota" className="form-control form-control-sm" maxLength={100} value={nuevoHistorial.mascota}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, mascota: e.target.value })} required />
                  </div>
                  <div className="col-6 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-fecha">Fecha</label>
                    <input id="historial-fecha" type="date" className="form-control form-control-sm" value={nuevoHistorial.fecha}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, fecha: e.target.value })} required />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-motivo">Motivo</label>
                    <input id="historial-motivo" className="form-control form-control-sm" maxLength={200} value={nuevoHistorial.motivo}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, motivo: e.target.value })} required />
                  </div>
                  <div className="col-6 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-veterinario">Veterinario</label>
                    <input id="historial-veterinario" className="form-control form-control-sm" maxLength={100} value={nuevoHistorial.veterinario}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, veterinario: e.target.value })} required />
                  </div>
                  <div className="col-6 col-md-4">
                    <label className="form-label small fw-bold" htmlFor="historial-estado">Estado</label>
                    <select id="historial-estado" className="form-select form-select-sm" value={nuevoHistorial.estado}
                      onChange={(e) => setNuevoHistorial({ ...nuevoHistorial, estado: e.target.value })}>
                      <option value="Completado">Completado</option>
                      <option value="Pendiente">Pendiente</option>
                    </select>
                  </div>
                </div>
                {errorHistorial && <p className="alert alert-danger py-2 mt-3 mb-0" role="alert">{errorHistorial}</p>}
                <button type="submit" className="btn btn-success btn-sm mt-3" disabled={guardandoHistorial}>
                  {guardandoHistorial ? 'Guardando...' : 'Registrar atención'}
                </button>
              </form>

              <EstadoLista
                cargando={historiales.cargando}
                error={historiales.error}
                vacio={historiales.datos.length === 0}
                textoVacio="Aún no hay historiales médicos registrados."
                onReintentar={historiales.recargar}
              />
              {!historiales.cargando && !historiales.error && historiales.datos.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-dark">
                      <tr>
                        <th>Mascota</th>
                        <th>Dueño</th>
                        <th>Fecha</th>
                        <th>Motivo</th>
                        <th>Veterinario</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historiales.datos.map(h => (
                        <tr key={h.id}>
                          <td className="fw-bold">{h.mascota ?? '—'}</td>
                          <td>{nombreDueno(h.usuarioId)}</td>
                          <td>{h.fecha ?? '—'}</td>
                          <td>{h.motivo ?? '—'}</td>
                          <td>{h.veterinario ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* VISTA: COMPRAS (shop-service) */}
          {pestanaActiva === 'compras' && (
            <>
              <EstadoLista
                cargando={compras.cargando}
                error={compras.error}
                vacio={compras.datos.length === 0}
                textoVacio="Aún no hay compras registradas."
                onReintentar={compras.recargar}
              />
              {!compras.cargando && !compras.error && compras.datos.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-dark">
                      <tr>
                        <th>ID</th>
                        <th>Cliente</th>
                        <th>Productos</th>
                        <th>Total</th>
                        <th>Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compras.datos.map(c => (
                        <tr key={c.id}>
                          <td>#{c.id}</td>
                          <td>{nombreDueno(c.usuarioId)}</td>
                          <td>
                            {c.items.map(item => `${item.nombreProducto} × ${item.cantidad}`).join(', ')}
                          </td>
                          <td className="fw-semibold">{formatoPrecio(c.total)}</td>
                          <td className="text-nowrap">{formatoFecha(c.creadaEn)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* VISTA: CITAS (Veterinaria-Service) */}
          {pestanaActiva === 'citas' && (
            <>
              <EstadoLista
                cargando={citas.cargando}
                error={citas.error}
                vacio={citas.datos.length === 0}
                textoVacio="Aún no hay citas agendadas."
                onReintentar={citas.recargar}
              />
              {errorCita && <p className="alert alert-danger" role="alert">{errorCita}</p>}
              {!citas.cargando && !citas.error && citas.datos.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-dark">
                      <tr>
                        <th>Fecha</th>
                        <th>Hora</th>
                        <th>Cliente</th>
                        <th>Mascota</th>
                        <th>Servicio</th>
                        <th>Estado</th>
                        <th className="text-end">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {citas.datos.map(c => (
                        <tr key={c.id}>
                          <td className="text-nowrap text-capitalize">{formatoFechaCita(c.fecha)}</td>
                          <td className="fw-semibold">{c.hora}</td>
                          <td>
                            {c.nombreCliente}
                            {c.correoCliente && <div className="small"><a href={`mailto:${c.correoCliente}`}>{c.correoCliente}</a></div>}
                          </td>
                          <td>{c.mascota}</td>
                          <td>{c.servicio}</td>
                          <td><span className={`badge ${ESTILO_ESTADO_CITA[c.estado]}`}>{c.estado}</span></td>
                          <td className="text-end text-nowrap">
                            {c.estado === 'PENDIENTE' && (
                              <button
                                type="button"
                                className="btn btn-sm btn-success me-2"
                                disabled={citaEnProceso === c.id}
                                onClick={() => void decidirCita(c, 'CONFIRMADA')}
                              >
                                Confirmar
                              </button>
                            )}
                            {(c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA') && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                disabled={citaEnProceso === c.id}
                                onClick={() => void decidirCita(c, 'RECHAZADA')}
                              >
                                Rechazar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
export default AdminPanel;
