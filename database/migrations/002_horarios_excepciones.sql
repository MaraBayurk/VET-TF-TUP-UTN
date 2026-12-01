-- Excepciones puntuales a la agenda semanal recurrente.
-- Aplicar una sola vez sobre una base que ya tenga HorarioAtencion.
CREATE TABLE IF NOT EXISTS HorarioAtencionExcepcion (
  id_excepcion INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_veterinario INT UNSIGNED NOT NULL,
  fecha DATE NOT NULL,
  cerrado TINYINT(1) NOT NULL DEFAULT 0,
  intervalo_minutos SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  PRIMARY KEY (id_excepcion),
  UNIQUE KEY uq_horario_excepcion_veterinario_fecha (id_veterinario, fecha),
  CONSTRAINT fk_horario_excepcion_veterinario
    FOREIGN KEY (id_veterinario) REFERENCES Veterinario (id_veterinario)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS HorarioAtencionExcepcionFranja (
  id_franja INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_excepcion INT UNSIGNED NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  PRIMARY KEY (id_franja),
  INDEX idx_horario_excepcion_franja (id_excepcion, hora_inicio),
  CONSTRAINT fk_horario_excepcion_franja
    FOREIGN KEY (id_excepcion) REFERENCES HorarioAtencionExcepcion (id_excepcion)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
