package cl.veterinaria.sm.dto;

import java.time.LocalDate;
import java.util.List;

/** Horas libres de un día ("HH:mm"); {@code abierto} es false los domingos. */
public record DisponibilidadResponse(LocalDate fecha, boolean abierto, List<String> horas) {
}
