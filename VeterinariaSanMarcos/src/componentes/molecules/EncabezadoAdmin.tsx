import { Link } from 'react-router-dom';

interface EncabezadoAdminProps {
  titulo: string;
  /** Enlace opcional a la página pública que administra este panel. */
  vistaPublica?: { ruta: string; texto: string };
}

/** Encabezado común de los subpaneles de administración: siempre permite volver al panel principal. */
function EncabezadoAdmin({ titulo, vistaPublica }: EncabezadoAdminProps) {
  return (
    <div className="mb-4">
      <Link to="/admin" className="btn btn-success btn-sm fw-semibold mb-3">
        ← Volver al panel principal
      </Link>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <h1 className="fw-bold text-success mb-0">{titulo}</h1>
        {vistaPublica && (
          <Link to={vistaPublica.ruta} className="btn btn-outline-secondary">
            {vistaPublica.texto}
          </Link>
        )}
      </div>
    </div>
  );
}

export default EncabezadoAdmin;
