package cl.veterinaria.sm.controller;

import cl.veterinaria.sm.dto.CitaRequest;
import cl.veterinaria.sm.dto.DisponibilidadResponse;
import cl.veterinaria.sm.dto.EstadoCitaRequest;
import cl.veterinaria.sm.model.Cita;
import cl.veterinaria.sm.service.CitaService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/**
 * Citas: el cliente solicita, ve y cancela las suyas; el admin ve todas y las confirma o rechaza.
 * Los permisos por rol están en SecurityConfig.
 */
@RestController
@RequestMapping("/api/citas")
@CrossOrigin(origins = "*")
public class CitaController {

    private final CitaService service;

    public CitaController(CitaService service) {
        this.service = service;
    }

    @GetMapping("/disponibilidad")
    public DisponibilidadResponse disponibilidad(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return service.disponibilidad(fecha);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Cita solicitar(@AuthenticationPrincipal Jwt token, @Valid @RequestBody CitaRequest request) {
        return service.solicitar(request, usuarioId(token),
                token.getClaimAsString("nombre"), token.getClaimAsString("correo"));
    }

    @GetMapping("/mias")
    public List<Cita> misCitas(@AuthenticationPrincipal Jwt token) {
        return service.listarDeUsuario(usuarioId(token));
    }

    @PutMapping("/{id}/cancelar")
    public Cita cancelar(@AuthenticationPrincipal Jwt token, @PathVariable Long id) {
        return service.cancelar(id, usuarioId(token));
    }

    // ---- Solo admin ----

    @GetMapping
    public List<Cita> listarTodas() {
        return service.listarTodas();
    }

    @PutMapping("/{id}/estado")
    public Cita cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoCitaRequest request) {
        return service.cambiarEstado(id, request.estado());
    }

    private static Long usuarioId(Jwt token) {
        return Long.valueOf(token.getSubject());
    }
}
