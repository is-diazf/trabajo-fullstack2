-- Permite que un administrador responda los mensajes de contacto.
ALTER TABLE contacto
    ADD COLUMN respuesta TEXT NULL,
    ADD COLUMN fecha_respuesta DATETIME(6) NULL;
