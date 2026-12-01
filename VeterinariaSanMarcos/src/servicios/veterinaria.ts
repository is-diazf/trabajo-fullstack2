import axios from 'axios';
import { CLAVE_TOKEN } from './api';

/** Cliente de Veterinaria-Service: servicios, novedades e historiales médicos. */
export const veterinariaApi = axios.create({
  baseURL: import.meta.env.VITE_VETERINARIA_API_URL ?? 'http://localhost:8084/api',
});

// Valida el JWT de Micro-Usuario: leer es público, modificar requiere ser admin.
veterinariaApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface Servicio {
  id: number;
  titulo: string;
  descripcion: string;
  precio: number;
  imagen: string;
}

export interface Novedad {
  id: number;
  titulo: string;
  resumen: string;
  detalle: string;
  imagen: string;
}

export type DatosServicio = Omit<Servicio, 'id'>;
export type DatosNovedad = Omit<Novedad, 'id'>;

export async function listarServicios(): Promise<Servicio[]> {
  return (await veterinariaApi.get<Servicio[]>('/servicios')).data;
}

export async function crearServicio(datos: DatosServicio): Promise<Servicio> {
  return (await veterinariaApi.post<Servicio>('/servicios', datos)).data;
}

export async function actualizarServicio(id: number, datos: DatosServicio): Promise<Servicio> {
  return (await veterinariaApi.put<Servicio>(`/servicios/${id}`, datos)).data;
}

export async function borrarServicio(id: number): Promise<void> {
  await veterinariaApi.delete(`/servicios/${id}`);
}

export async function listarNovedades(): Promise<Novedad[]> {
  return (await veterinariaApi.get<Novedad[]>('/novedades')).data;
}

export async function crearNovedad(datos: DatosNovedad): Promise<Novedad> {
  return (await veterinariaApi.post<Novedad>('/novedades', datos)).data;
}

export async function actualizarNovedad(id: number, datos: DatosNovedad): Promise<Novedad> {
  return (await veterinariaApi.put<Novedad>(`/novedades/${id}`, datos)).data;
}

export async function borrarNovedad(id: number): Promise<void> {
  await veterinariaApi.delete(`/novedades/${id}`);
}

// ---------- Citas ----------

export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'RECHAZADA' | 'CANCELADA';

export interface Cita {
  id: number;
  usuarioId: number;
  nombreCliente: string;
  correoCliente: string | null;
  mascota: string;
  servicio: string;
  fecha: string; // "2026-12-02"
  hora: string; // "10:30"
  estado: EstadoCita;
  creadaEn: string;
}

export interface SolicitudCita {
  mascota: string;
  servicio: string;
  fecha: string;
  hora: string;
}

export interface Disponibilidad {
  fecha: string;
  abierto: boolean;
  horas: string[];
}

/** Horas libres de un día (la veterinaria atiende de lunes a sábado, 9:00 a 21:00). */
export async function consultarDisponibilidad(fecha: string): Promise<Disponibilidad> {
  return (await veterinariaApi.get<Disponibilidad>('/citas/disponibilidad', { params: { fecha } })).data;
}

/** Pide una hora a nombre del usuario de la sesión. */
export async function solicitarCita(datos: SolicitudCita): Promise<Cita> {
  return (await veterinariaApi.post<Cita>('/citas', datos)).data;
}

export async function listarMisCitas(): Promise<Cita[]> {
  return (await veterinariaApi.get<Cita[]>('/citas/mias')).data;
}

export async function cancelarCita(id: number): Promise<Cita> {
  return (await veterinariaApi.put<Cita>(`/citas/${id}/cancelar`)).data;
}

/** Todas las citas (solo admin). */
export async function listarCitas(): Promise<Cita[]> {
  return (await veterinariaApi.get<Cita[]>('/citas')).data;
}

/** Confirma o rechaza una cita (solo admin). */
export async function cambiarEstadoCita(id: number, estado: 'CONFIRMADA' | 'RECHAZADA'): Promise<Cita> {
  return (await veterinariaApi.put<Cita>(`/citas/${id}/estado`, { estado })).data;
}

/** Usa el mensaje del backend cuando lo hay (por ejemplo "Esa hora ya está reservada"). */
export function mensajeErrorCita(error: unknown): string {
  if (axios.isAxiosError(error) && error.response) {
    const datos: unknown = error.response.data;
    if (datos && typeof datos === 'object' && 'message' in datos && typeof datos.message === 'string') {
      return datos.message;
    }
  }
  return mensajeErrorVeterinaria(error);
}

const FORMATO_FECHA_CITA = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

/** "2026-12-02" → "miércoles, 2 de diciembre de 2026" (sin desfases de zona horaria). */
export function formatoFechaCita(fecha: string): string {
  const valor = new Date(`${fecha}T00:00:00Z`);
  return Number.isNaN(valor.getTime()) ? fecha : FORMATO_FECHA_CITA.format(valor);
}

export const ESTILO_ESTADO_CITA: Record<EstadoCita, string> = {
  PENDIENTE: 'bg-warning text-dark',
  CONFIRMADA: 'bg-success',
  RECHAZADA: 'bg-danger',
  CANCELADA: 'bg-secondary',
};

export function mensajeErrorVeterinaria(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'No se pudo conectar con el servicio de veterinaria. Inténtalo más tarde.';
    if (error.response.status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
    if (error.response.status === 403) return 'Necesitas una cuenta de administrador para hacer esto.';
  }
  return 'Ocurrió un error inesperado. Inténtalo nuevamente.';
}
