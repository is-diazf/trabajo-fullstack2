package cl.veterinaria.sm.service;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Horario de la veterinaria: lunes a sábado de 9:00 a 21:00, en bloques de 30 minutos
 * (el último bloque empieza a las 20:30). Se puede reservar hasta {@value #DIAS_ANTICIPACION} días antes.
 */
@Component
public class HorarioAtencion {

    public static final LocalTime APERTURA = LocalTime.of(9, 0);
    public static final LocalTime CIERRE = LocalTime.of(21, 0);
    public static final int MINUTOS_POR_BLOQUE = 30;
    public static final int DIAS_ANTICIPACION = 60;

    private final Clock reloj;

    public HorarioAtencion(Clock reloj) {
        this.reloj = reloj;
    }

    public boolean atiende(LocalDate fecha) {
        return fecha.getDayOfWeek() != DayOfWeek.SUNDAY;
    }

    /** Todos los bloques del día, sin importar si ya pasaron o están ocupados. */
    public List<LocalTime> bloques(LocalDate fecha) {
        List<LocalTime> bloques = new ArrayList<>();
        if (!atiende(fecha)) return bloques;
        for (LocalTime hora = APERTURA; hora.isBefore(CIERRE); hora = hora.plusMinutes(MINUTOS_POR_BLOQUE)) {
            bloques.add(hora);
        }
        return bloques;
    }

    public boolean esBloqueValido(LocalDate fecha, LocalTime hora) {
        return bloques(fecha).contains(hora);
    }

    public boolean esFuturo(LocalDate fecha, LocalTime hora) {
        return LocalDateTime.of(fecha, hora).isAfter(LocalDateTime.now(reloj));
    }

    public boolean dentroDeAnticipacion(LocalDate fecha) {
        return !fecha.isAfter(hoy().plusDays(DIAS_ANTICIPACION));
    }

    public LocalDate hoy() {
        return LocalDate.now(reloj);
    }
}
