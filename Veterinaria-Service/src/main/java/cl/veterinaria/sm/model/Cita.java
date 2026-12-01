package cl.veterinaria.sm.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "citas")
public class Cita {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Datos del cliente: salen del JWT, no del cuerpo de la petición.
    @Column(nullable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 100)
    private String nombreCliente;

    @Column(length = 150)
    private String correoCliente;

    @Column(nullable = false, length = 100)
    private String mascota;

    @Column(nullable = false, length = 150)
    private String servicio;

    @Column(nullable = false)
    private LocalDate fecha;

    @JsonFormat(pattern = "HH:mm")
    @Column(nullable = false)
    private LocalTime hora;

    // VARCHAR y no ENUM de MySQL: así agregar un estado nuevo no obliga a alterar la tabla.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "VARCHAR(20)")
    private EstadoCita estado = EstadoCita.PENDIENTE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime creadaEn;

    /**
     * "fecha hora" mientras la cita está activa y null cuando se rechaza o cancela.
     * El índice único impide que dos citas activas ocupen el mismo bloque,
     * incluso si llegan dos solicitudes al mismo tiempo (MySQL permite varios null).
     */
    @JsonIgnore
    @Column(unique = true, length = 20)
    private String bloqueOcupado;

    @PrePersist
    protected void alCrear() {
        creadaEn = LocalDateTime.now();
    }

    /** Cambia el estado y libera o reserva el bloque horario según corresponda. */
    public void cambiarEstado(EstadoCita nuevo) {
        this.estado = nuevo;
        this.bloqueOcupado = nuevo.ocupaBloque() ? fecha + " " + hora : null;
    }

    public Long getId() { return id; }
    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }
    public String getNombreCliente() { return nombreCliente; }
    public void setNombreCliente(String nombreCliente) { this.nombreCliente = nombreCliente; }
    public String getCorreoCliente() { return correoCliente; }
    public void setCorreoCliente(String correoCliente) { this.correoCliente = correoCliente; }
    public String getMascota() { return mascota; }
    public void setMascota(String mascota) { this.mascota = mascota; }
    public String getServicio() { return servicio; }
    public void setServicio(String servicio) { this.servicio = servicio; }
    public LocalDate getFecha() { return fecha; }
    public void setFecha(LocalDate fecha) { this.fecha = fecha; }
    public LocalTime getHora() { return hora; }
    public void setHora(LocalTime hora) { this.hora = hora; }
    public EstadoCita getEstado() { return estado; }
    public LocalDateTime getCreadaEn() { return creadaEn; }
}
