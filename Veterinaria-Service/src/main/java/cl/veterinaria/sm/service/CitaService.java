package cl.veterinaria.sm.service;

import cl.veterinaria.sm.dto.CitaRequest;
import cl.veterinaria.sm.dto.DisponibilidadResponse;
import cl.veterinaria.sm.model.Cita;
import cl.veterinaria.sm.model.EstadoCita;
import cl.veterinaria.sm.repository.CitaRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CitaService {

    private static final Set<EstadoCita> ACTIVAS = EnumSet.of(EstadoCita.PENDIENTE, EstadoCita.CONFIRMADA);

    private final CitaRepository repository;
    private final HorarioAtencion horario;

    public CitaService(CitaRepository repository, HorarioAtencion horario) {
        this.repository = repository;
        this.horario = horario;
    }

    /** Bloques del día que no han pasado y que nadie tiene reservados. */
    public DisponibilidadResponse disponibilidad(LocalDate fecha) {
        if (!horario.atiende(fecha)) {
            return new DisponibilidadResponse(fecha, false, List.of());
        }
        Set<LocalTime> ocupadas = repository.findByFechaAndEstadoIn(fecha, ACTIVAS).stream()
                .map(Cita::getHora)
                .collect(Collectors.toSet());
        List<String> libres = horario.bloques(fecha).stream()
                .filter(hora -> !ocupadas.contains(hora))
                .filter(hora -> horario.esFuturo(fecha, hora))
                .filter(hora -> horario.dentroDeAnticipacion(fecha))
                .map(hora -> hora.toString())
                .toList();
        return new DisponibilidadResponse(fecha, true, libres);
    }

    public Cita solicitar(CitaRequest request, Long usuarioId, String nombre, String correo) {
        LocalDate fecha = request.fecha();
        LocalTime hora = request.hora();

        if (!horario.atiende(fecha)) {
            throw error(HttpStatus.BAD_REQUEST, "La veterinaria atiende de lunes a sábado.");
        }
        if (!horario.esBloqueValido(fecha, hora)) {
            throw error(HttpStatus.BAD_REQUEST, "Elige una hora entre las 9:00 y las 20:30, en bloques de 30 minutos.");
        }
        if (!horario.esFuturo(fecha, hora)) {
            throw error(HttpStatus.BAD_REQUEST, "Esa hora ya pasó. Elige una hora futura.");
        }
        if (!horario.dentroDeAnticipacion(fecha)) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Solo se puede reservar con hasta " + HorarioAtencion.DIAS_ANTICIPACION + " días de anticipación.");
        }
        if (repository.existsByFechaAndHoraAndEstadoIn(fecha, hora, ACTIVAS)) {
            throw horaOcupada();
        }

        Cita cita = new Cita();
        cita.setUsuarioId(usuarioId);
        cita.setNombreCliente(nombre != null && !nombre.isBlank() ? nombre : "Usuario #" + usuarioId);
        cita.setCorreoCliente(correo);
        cita.setMascota(request.mascota().trim());
        cita.setServicio(request.servicio().trim());
        cita.setFecha(fecha);
        cita.setHora(hora);
        cita.cambiarEstado(EstadoCita.PENDIENTE);
        try {
            // saveAndFlush para que el índice único salte aquí si otra solicitud ganó el bloque.
            return repository.saveAndFlush(cita);
        } catch (DataIntegrityViolationException e) {
            throw horaOcupada();
        }
    }

    public List<Cita> listarTodas() {
        return repository.findAllByOrderByFechaAscHoraAsc();
    }

    public List<Cita> listarDeUsuario(Long usuarioId) {
        return repository.findByUsuarioIdOrderByFechaAscHoraAsc(usuarioId);
    }

    /** El admin confirma o rechaza una cita activa. */
    public Cita cambiarEstado(Long id, EstadoCita nuevo) {
        if (nuevo != EstadoCita.CONFIRMADA && nuevo != EstadoCita.RECHAZADA) {
            throw error(HttpStatus.BAD_REQUEST, "Solo puedes confirmar o rechazar una cita.");
        }
        Cita cita = buscar(id);
        if (!cita.getEstado().ocupaBloque()) {
            throw error(HttpStatus.CONFLICT, "La cita ya está " + cita.getEstado().name().toLowerCase() + ".");
        }
        cita.cambiarEstado(nuevo);
        return repository.save(cita);
    }

    /** El propio cliente cancela una cita activa que todavía no ocurre. */
    public Cita cancelar(Long id, Long usuarioId) {
        Cita cita = buscar(id);
        if (!cita.getUsuarioId().equals(usuarioId)) {
            // 404 y no 403: no revelamos que la cita de otro cliente existe.
            throw error(HttpStatus.NOT_FOUND, "No existe la cita " + id);
        }
        if (!cita.getEstado().ocupaBloque()) {
            throw error(HttpStatus.CONFLICT, "La cita ya está " + cita.getEstado().name().toLowerCase() + ".");
        }
        if (!horario.esFuturo(cita.getFecha(), cita.getHora())) {
            throw error(HttpStatus.CONFLICT, "No puedes cancelar una cita que ya pasó.");
        }
        cita.cambiarEstado(EstadoCita.CANCELADA);
        return repository.save(cita);
    }

    private Cita buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "No existe la cita " + id));
    }

    private static ResponseStatusException horaOcupada() {
        return error(HttpStatus.CONFLICT, "Esa hora ya está reservada. Elige otra.");
    }

    private static ResponseStatusException error(HttpStatus estado, String mensaje) {
        return new ResponseStatusException(estado, mensaje);
    }
}
