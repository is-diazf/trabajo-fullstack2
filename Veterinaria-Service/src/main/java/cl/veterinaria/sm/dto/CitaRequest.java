package cl.veterinaria.sm.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

/** Lo que envía el cliente al pedir una hora (sus datos personales salen del JWT). */
public record CitaRequest(
        @NotBlank(message = "Indica el nombre de tu mascota.")
        @Size(max = 100, message = "El nombre de la mascota no puede superar los 100 caracteres.")
        String mascota,

        @NotBlank(message = "Selecciona un servicio.")
        @Size(max = 150, message = "El servicio no puede superar los 150 caracteres.")
        String servicio,

        @NotNull(message = "Selecciona una fecha.")
        LocalDate fecha,

        @NotNull(message = "Selecciona una hora.")
        @JsonFormat(pattern = "HH:mm")
        LocalTime hora) {
}
