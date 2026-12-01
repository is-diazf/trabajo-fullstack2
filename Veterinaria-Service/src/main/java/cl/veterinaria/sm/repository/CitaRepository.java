package cl.veterinaria.sm.repository;

import cl.veterinaria.sm.model.Cita;
import cl.veterinaria.sm.model.EstadoCita;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CitaRepository extends JpaRepository<Cita, Long> {

    List<Cita> findAllByOrderByFechaAscHoraAsc();

    List<Cita> findByUsuarioIdOrderByFechaAscHoraAsc(Long usuarioId);

    List<Cita> findByFechaAndEstadoIn(LocalDate fecha, Collection<EstadoCita> estados);

    boolean existsByFechaAndHoraAndEstadoIn(LocalDate fecha, LocalTime hora, Collection<EstadoCita> estados);
}
