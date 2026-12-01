package cl.veterinaria.sm.dto;

import cl.veterinaria.sm.model.EstadoCita;
import jakarta.validation.constraints.NotNull;

/** El admin confirma o rechaza una cita. */
public record EstadoCitaRequest(@NotNull(message = "Indica el nuevo estado.") EstadoCita estado) {
}
