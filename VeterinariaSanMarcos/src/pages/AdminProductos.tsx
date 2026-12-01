import { useState, type ChangeEvent, type FormEvent } from 'react';
import EncabezadoAdmin from '../componentes/molecules/EncabezadoAdmin';
import { useCarrito } from '../context/CarritoContexto';
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  mensajeErrorTienda,
  type DatosProducto,
  type Producto,
} from '../servicios/tienda';

const FORMULARIO_VACIO: DatosProducto = {
  nombre: '',
  descripcion: '',
  categoria: '',
  precio: 0,
  stock: 0,
  imagen: '/img/juguetes_mascotas.jpg',
};

function AdminProductos() {
  // Usamos los productos del carrito para que la tienda pública se actualice al guardar.
  const { productos, cargandoProductos, errorProductos, recargarProductos } = useCarrito();

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [formData, setFormData] = useState<DatosProducto>(FORMULARIO_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const manejarCambio = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'precio' || name === 'stock' ? Number(value) : value,
    });
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setFormData(FORMULARIO_VACIO);
  };

  const manejarEnvio = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    setGuardando(true);
    try {
      if (editandoId === null) {
        await crearProducto(formData);
        setAviso('Producto creado.');
      } else {
        await actualizarProducto(editandoId, formData);
        setAviso('Producto actualizado.');
      }
      limpiarFormulario();
      await recargarProductos();
    } catch (err) {
      setError(mensajeErrorTienda(err));
    } finally {
      setGuardando(false);
    }
  };

  const prepararEdicion = (producto: Producto) => {
    setEditandoId(producto.id);
    setAviso('');
    setFormData({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      categoria: producto.categoria,
      precio: producto.precio,
      stock: producto.stock,
      imagen: producto.imagen,
    });
  };

  const manejarEliminar = async (producto: Producto) => {
    if (!window.confirm(`¿Eliminar "${producto.nombre}" de la tienda?`)) return;
    setError('');
    setAviso('');
    try {
      await eliminarProducto(producto.id);
      if (editandoId === producto.id) limpiarFormulario();
      setAviso('Producto eliminado.');
      await recargarProductos();
    } catch (err) {
      setError(mensajeErrorTienda(err));
    }
  };

  const formatoPrecio = (precio: number) => `$${precio.toLocaleString('es-CL')}`;

  return (
    <div className="container py-5">
      <EncabezadoAdmin
        titulo="Panel de Administración: Productos"
        vistaPublica={{ ruta: '/productos', texto: 'Ver tienda' }}
      />

      {(error || errorProductos) && (
        <p className="alert alert-danger" role="alert">{error || errorProductos}</p>
      )}
      {aviso && <p className="alert alert-success" role="status">{aviso}</p>}

      <div className="row g-4">
        <div className="col-12 col-md-4">
          <div className="card shadow-sm border-0 bg-light">
            <div className="card-body">
              <h4 className="card-title fw-bold mb-3">
                {editandoId === null ? 'Crear Nuevo Producto' : 'Editar Producto'}
              </h4>

              <form onSubmit={manejarEnvio}>
                <div className="mb-3">
                  <label className="form-label fw-bold" htmlFor="producto-nombre">Nombre</label>
                  <input id="producto-nombre" type="text" className="form-control" name="nombre" maxLength={120} value={formData.nombre} onChange={manejarCambio} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold" htmlFor="producto-descripcion">Descripción</label>
                  <textarea id="producto-descripcion" className="form-control" name="descripcion" rows={3} maxLength={1000} value={formData.descripcion} onChange={manejarCambio}></textarea>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold" htmlFor="producto-categoria">Categoría</label>
                  <input id="producto-categoria" type="text" className="form-control" name="categoria" maxLength={60} placeholder="Juguetes, Accesorios, Cuidado..." value={formData.categoria} onChange={manejarCambio} />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-bold" htmlFor="producto-precio">Precio ($)</label>
                    <input id="producto-precio" type="number" min="1" step="1" className="form-control" name="precio" value={formData.precio} onChange={manejarCambio} required />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-bold" htmlFor="producto-stock">Stock</label>
                    <input id="producto-stock" type="number" min="0" step="1" className="form-control" name="stock" value={formData.stock} onChange={manejarCambio} required />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold" htmlFor="producto-imagen">Ruta de la Imagen</label>
                  <input id="producto-imagen" type="text" className="form-control" name="imagen" maxLength={255} value={formData.imagen} onChange={manejarCambio} />
                  <small className="text-muted">Ejemplo: /img/juguetes_mascotas.jpg</small>
                </div>

                <button type="submit" className="btn btn-success w-100 fw-bold" disabled={guardando}>
                  {guardando ? 'Guardando...' : editandoId === null ? 'Guardar Producto' : 'Actualizar Producto'}
                </button>

                {editandoId !== null && (
                  <button type="button" className="btn btn-secondary w-100 mt-2" onClick={limpiarFormulario}>
                    Cancelar Edición
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-8">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h4 className="card-title fw-bold mb-3">Listado de Productos</h4>
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Nombre</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargandoProductos && productos.length === 0 && (
                      <tr><td colSpan={5} className="text-center text-muted">Cargando productos...</td></tr>
                    )}
                    {!cargandoProductos && productos.length === 0 && !errorProductos && (
                      <tr><td colSpan={5} className="text-center text-muted">La tienda no tiene productos.</td></tr>
                    )}
                    {productos.map((producto) => (
                      <tr key={producto.id}>
                        <td className="fw-bold">{producto.nombre}</td>
                        <td>{producto.categoria}</td>
                        <td>{formatoPrecio(producto.precio)}</td>
                        <td>
                          <span className={`badge ${producto.stock === 0 ? 'bg-danger' : 'bg-secondary'}`}>
                            {producto.stock === 0 ? 'Agotado' : producto.stock}
                          </span>
                        </td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => prepararEdicion(producto)}>
                            Editar
                          </button>
                          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => void manejarEliminar(producto)}>
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminProductos;
