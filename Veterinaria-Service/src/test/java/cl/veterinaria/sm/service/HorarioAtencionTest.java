package cl.veterinaria.sm.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.junit.jupiter.api.Test;

class HorarioAtencionTest {

    private static final ZoneId CHILE = ZoneId.of("America/Santiago");
    // Martes 1 de diciembre de 2026, 10:15 hora de Chile.
    private static final Clock RELOJ = Clock.fixed(
            ZonedDateTime.of(2026, 12, 1, 10, 15, 0, 0, CHILE).toInstant(), CHILE);

    private final HorarioAtencion horario = new HorarioAtencion(RELOJ);

    private static final LocalDate MIERCOLES = LocalDate.of(2026, 12, 2);
    private static final LocalDate SABADO = LocalDate.of(2026, 12, 5);
    private static final LocalDate DOMINGO = LocalDate.of(2026, 12, 6);

    @Test
    void atiendeDeLunesASabadoYNoLosDomingos() {
        assertTrue(horario.atiende(MIERCOLES));
        assertTrue(horario.atiende(SABADO));
        assertFalse(horario.atiende(DOMINGO));
        assertTrue(horario.bloques(DOMINGO).isEmpty());
    }

    @Test
    void ofreceBloquesDeMediaHoraDe9a2030() {
        var bloques = horario.bloques(MIERCOLES);
        assertEquals(24, bloques.size());
        assertEquals(LocalTime.of(9, 0), bloques.get(0));
        assertEquals(LocalTime.of(20, 30), bloques.get(bloques.size() - 1));
    }

    @Test
    void rechazaHorasFueraDelHorarioOQueNoCaenEnUnBloque() {
        assertTrue(horario.esBloqueValido(SABADO, LocalTime.of(20, 30)));
        assertFalse(horario.esBloqueValido(SABADO, LocalTime.of(21, 0)));
        assertFalse(horario.esBloqueValido(SABADO, LocalTime.of(8, 30)));
        assertFalse(horario.esBloqueValido(SABADO, LocalTime.of(10, 15)));
        assertFalse(horario.esBloqueValido(DOMINGO, LocalTime.of(10, 0)));
    }

    @Test
    void usaLaHoraDeChileParaSaberSiUnBloqueYaPaso() {
        LocalDate hoy = LocalDate.of(2026, 12, 1);
        assertEquals(hoy, horario.hoy());
        assertFalse(horario.esFuturo(hoy, LocalTime.of(10, 0)));
        assertTrue(horario.esFuturo(hoy, LocalTime.of(10, 30)));
    }

    @Test
    void permiteReservarHasta60DiasDespues() {
        assertTrue(horario.dentroDeAnticipacion(LocalDate.of(2027, 1, 30)));
        assertFalse(horario.dentroDeAnticipacion(LocalDate.of(2027, 1, 31)));
    }
}
