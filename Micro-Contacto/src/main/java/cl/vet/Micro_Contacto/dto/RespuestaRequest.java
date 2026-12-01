package cl.vet.Micro_Contacto.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RespuestaRequest(
        @NotBlank(message = "Escribe una respuesta.")
        @Size(max = 2000, message = "La respuesta no puede superar los 2000 caracteres.")
        String respuesta) {
}
