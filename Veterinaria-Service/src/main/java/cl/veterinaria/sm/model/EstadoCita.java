package cl.veterinaria.sm.model;

/** Ciclo de vida de una cita: el cliente la solicita y el admin la confirma o rechaza. */
public enum EstadoCita {
    PENDIENTE,
    CONFIRMADA,
    RECHAZADA,
    CANCELADA;

    /** Una cita activa ocupa su bloque horario; las rechazadas o canceladas lo liberan. */
    public boolean ocupaBloque() {
        return this == PENDIENTE || this == CONFIRMADA;
    }
}
