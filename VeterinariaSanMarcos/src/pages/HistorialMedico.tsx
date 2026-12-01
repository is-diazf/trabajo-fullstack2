// src/paginas/HistorialMedico.tsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useSesion } from "../context/SesionContexto";

interface HistorialMedico {
  id: number;
  usuarioId: number;
  mascota: string;
  fecha: string;
  motivo: string;
  veterinario: string;
  estado: string;
}

export default function HistorialMedicoVista() {
  const { usuario } = useSesion();
  const [historial, setHistorial] = useState<HistorialMedico[]>([]);
  const [cargando, setCargando] = useState(true);

  // Estados para el formulario
  const [mascota, setMascota] = useState("");
  const [fecha, setFecha] = useState("");
  const [motivo, setMotivo] = useState("");
  const [veterinario, setVeterinario] = useState("");
  const [mensaje, setMensaje] = useState("");

  const cargarHistorial = () => {
    if (!usuario) return;
    const token = localStorage.getItem('token_vet');
    
    axios.get(`http://localhost:8084/api/historiales/usuario/${usuario.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then((respuesta) => {
      setHistorial(respuesta.data);
      setCargando(false);
    }).catch((error) => {
      console.error("Error al cargar historial:", error);
      setCargando(false);
    });
  };

  useEffect(() => {
    cargarHistorial();
  }, [usuario]);

  const manejarEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario) return;

    const token = localStorage.getItem('token_vet');
    const nuevoHistorial = {
      usuarioId: usuario.id,
      mascota,
      fecha,
      motivo,
      veterinario,
      estado: "Pendiente"
    };

    axios.post("http://localhost:8084/api/historiales", nuevoHistorial, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(() => {
      setMensaje("¡Mascota registrada con éxito!");
      setMascota(""); setFecha(""); setMotivo(""); setVeterinario("");
      cargarHistorial();
      setTimeout(() => setMensaje(""), 3000);
    }).catch((error) => {
      console.error("Error al guardar:", error);
      setMensaje("Hubo un error al registrar la mascota.");
    });
  };

  return (
    <div className="container py-5">
      <h1 className="fw-bold text-success mb-4">Historial Médico de Mascotas</h1>
      
      <div className="row g-4">
        <div className="col-12 col-md-4">
          <div className="card shadow-sm border-0 bg-light">
            <div className="card-body">
              <h5 className="card-title fw-bold mb-3">Registrar Mascota</h5>
              
              {mensaje && <div className="alert alert-info py-2">{mensaje}</div>}
              
              <form onSubmit={manejarEnvio}>
                <div className="mb-2">
                  <label className="form-label small fw-bold">Nombre Mascota</label>
                  <input type="text" className="form-control form-control-sm" value={mascota} onChange={(e) => setMascota(e.target.value)} required />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-bold">Fecha</label>
                  <input type="date" className="form-control form-control-sm" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-bold">Motivo</label>
                  <input type="text" className="form-control form-control-sm" value={motivo} onChange={(e) => setMotivo(e.target.value)} required />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-bold">Veterinario</label>
                  <input type="text" className="form-control form-control-sm" value={veterinario} onChange={(e) => setVeterinario(e.target.value)} required />
                </div>
                <button type="submit" className="btn btn-success btn-sm w-100 fw-bold">Agregar Mascota</button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-8">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              {cargando ? (
                <p className="text-center text-muted my-4">Cargando historial...</p>
              ) : historial.length === 0 ? (
                <p className="text-center text-muted my-4">No tienes mascotas registradas aún.</p>
              ) : (
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Fecha</th>
                      <th>Mascota</th>
                      <th>Motivo</th>
                      <th>Veterinario</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historial.map((registro) => (
                      <tr key={registro.id}>
                        <td>{registro.fecha}</td>
                        <td className="fw-bold">{registro.mascota}</td>
                        <td>{registro.motivo}</td>
                        <td>{registro.veterinario}</td>
                        <td>
                          <span className={`badge ${registro.estado === 'Completado' ? 'bg-success' : 'bg-warning text-dark'}`}>
                            {registro.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-4">
        <Link to="/usuario" className="btn btn-secondary">Volver a Mi Cuenta</Link>
      </div>
    </div>
  );
}