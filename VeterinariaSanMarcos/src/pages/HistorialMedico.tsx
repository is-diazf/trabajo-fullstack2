// src/paginas/HistorialMedico.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSesion } from "../context/SesionContexto";
import {
  listarHistorialesDeUsuario,
  mensajeErrorServicio,
  type HistorialMedico,
} from "../servicios/panelAdmin";

/**
 * Vista de solo lectura para el cliente: los registros los ingresa la veterinaria
 * desde el panel de administración después de cada atención.
 */
export default function HistorialMedicoVista() {
  const { usuario } = useSesion();
  const [historial, setHistorial] = useState<HistorialMedico[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!usuario) return;
    let activo = true;
    listarHistorialesDeUsuario(usuario.id)
      .then((lista) => {
        if (!activo) return;
        setHistorial(lista);
        setCargando(false);
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setError(mensajeErrorServicio(err, "el servicio de veterinaria"));
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [usuario]);

  return (
    <div className="container py-5">
      <h1 className="fw-bold text-success mb-2">Historial Médico de Mascotas</h1>
      <p className="text-muted mb-4">
        Aquí verás las atenciones de tus mascotas. La veterinaria las registra después de cada visita.
      </p>

      {error && <p className="alert alert-danger" role="alert">{error}</p>}

      <div className="card shadow-sm border-0">
        <div className="card-body">
          {cargando ? (
            <p className="text-center text-muted my-4">Cargando historial...</p>
          ) : historial.length === 0 ? (
            <p className="text-center text-muted my-4">Aún no hay atenciones registradas para tus mascotas.</p>
          ) : (
            <div className="table-responsive">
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
                      <td>{registro.fecha ?? "—"}</td>
                      <td className="fw-bold">{registro.mascota ?? "—"}</td>
                      <td>{registro.motivo ?? "—"}</td>
                      <td>{registro.veterinario ?? "—"}</td>
                      <td>
                        {registro.estado ? (
                          <span className={`badge ${registro.estado === "Completado" ? "bg-success" : "bg-warning text-dark"}`}>
                            {registro.estado}
                          </span>
                        ) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Link to="/usuario" className="btn btn-secondary">Volver a Mi Cuenta</Link>
      </div>
    </div>
  );
}
