import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useSesion } from '../../context/SesionContexto';
import FormularioAgenda from './FormularioAgenda';

function Navbar() {
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [agendaAbierta, setAgendaAbierta] = useState(false);
    const cerrarMenu = () => setMenuAbierto(false);
    const { usuario, cerrarSesion, esAdmin } = useSesion();
    const navegar = useNavigate();

    useEffect(() => {
        if (!agendaAbierta) return;

        const overflowOriginal = document.body.style.overflow;
        const manejarTecla = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setAgendaAbierta(false);
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', manejarTecla);
        return () => {
            document.body.style.overflow = overflowOriginal;
            document.removeEventListener('keydown', manejarTecla);
        };
    }, [agendaAbierta]);

    const abrirAgenda = () => {
        cerrarMenu();
        setAgendaAbierta(true);
    };

    const manejarCierreSesion = () => {
        cerrarSesion();
        cerrarMenu();
        navegar('/');
    };

    return (
        <nav className="site-navbar">
            <div className="site-navbar-inner">
                <Link className="site-brand" to="/" onClick={cerrarMenu}>Veterinaria <span>San Marcos</span></Link>
                <button
                    className="nav-toggle"
                    type="button"
                    aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                    aria-expanded={menuAbierto}
                    aria-controls="navegacion-principal"
                    onClick={() => setMenuAbierto(!menuAbierto)}
                >
                    <span />
                    <span />
                    <span />
                </button>
                <div id="navegacion-principal" className={`site-nav-content${menuAbierto ? ' is-open' : ''}`}>
                    <div className="site-nav-links">
                        <Link className="site-nav-link" to="/" onClick={cerrarMenu}>Inicio</Link>
                        <Link className="site-nav-link" to="/novedades" onClick={cerrarMenu}>Novedades</Link>
                        <Link className="site-nav-link" to="/servicios" onClick={cerrarMenu}>Servicios</Link>
                        <Link className="site-nav-link" to="/productos" onClick={cerrarMenu}>Productos</Link>
                        <Link className="site-nav-link" to="/info" onClick={cerrarMenu}>Quiénes somos</Link>
                        <Link className="site-nav-link" to="/contacto" onClick={cerrarMenu}>Contacto</Link>
                    </div>

                    <div className="site-nav-actions">
                        {usuario ? (
                            <>
                                {esAdmin ? (
                                    <Link to="/admin" className="btn btn-sm btn-warning fw-bold px-3 rounded-pill" onClick={cerrarMenu}>
                                        Administración
                                    </Link>
                                ) : (
                                    <>
                                        <button className="btn btn-sm btn-outline-light rounded-pill px-3" type="button" onClick={abrirAgenda}>
                                            Agendar hora
                                        </button>
                                        <Link to="/usuario" className="btn btn-sm btn-light text-success fw-bold px-3 rounded-pill site-login" onClick={cerrarMenu}>
                                            Mi cuenta
                                        </Link>
                                    </>
                                )}
                                <button type="button" className="btn btn-sm btn-outline-light" onClick={manejarCierreSesion}>
                                    Cerrar sesión
                                </button>
                            </>
                        ) : (
                            <Link to="/login" className="btn btn-sm btn-light text-success fw-bold px-3 rounded-pill site-login" onClick={cerrarMenu}>
                                Iniciar sesión
                            </Link>
                        )}
                    </div>
                    
                </div>
            </div>
            {agendaAbierta && createPortal(
                <div
                    className="modal d-block"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setAgendaAbierta(false);
                    }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                        <section className="modal-content" role="dialog" aria-modal="true" aria-labelledby="agenda-titulo">
                            <div className="modal-header">
                                <h2 className="modal-title fs-5" id="agenda-titulo">Agendar una hora</h2>
                                <button
                                    type="button"
                                    className="btn-close"
                                    aria-label="Cerrar"
                                    onClick={() => setAgendaAbierta(false)}
                                />
                            </div>
                            <FormularioAgenda
                                nombreUsuario={usuario?.nombre ?? ''}
                                onCerrar={() => setAgendaAbierta(false)}
                            />
                        </section>
                    </div>
                </div>,
                document.body,
            )}
            {agendaAbierta && createPortal(
                <div className="modal-backdrop show" onClick={() => setAgendaAbierta(false)} />,
                document.body,
            )}
        </nav>
    )
}

export default Navbar