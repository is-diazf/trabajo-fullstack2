package cl.vet.Micro_Contacto.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import cl.vet.Micro_Contacto.model.Contacto;
import cl.vet.Micro_Contacto.repository.ContactoRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ContactoService {
    private final ContactoRepository repository;

    public ContactoService(ContactoRepository repository) {
        this.repository = repository;
    }

    public Contacto guardar(Contacto contacto) {
        contacto.setId(null);
        contacto.setEstado("PENDIENTE");
        return repository.save(contacto);
    }

    public List<Contacto> listar() {
        return repository.findAll();
    }

    /** Guarda la respuesta del administrador y marca el mensaje como RESPONDIDO. */
    public Contacto responder(Long id, String respuesta) {
        Contacto contacto = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el mensaje " + id));
        contacto.setRespuesta(respuesta.trim());
        contacto.setFechaRespuesta(LocalDateTime.now());
        contacto.setEstado("RESPONDIDO");
        return repository.save(contacto);
    }
}
