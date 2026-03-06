-- ============================================================
-- SCHEMA.SQL — Base de Datos del Dashboard Educativo
-- I.E. Juan Guerrero Quimper — Keisy Miranda Casqui
-- ============================================================
--
-- INSTRUCCIONES DE USO:
-- 1. Abre phpMyAdmin, MySQL Workbench, o tu cliente SQL favorito
-- 2. Crea una base de datos llamada: dashboard_educativo
-- 3. Selecciona esa base de datos
-- 4. Ejecuta este archivo completo (import / run SQL)
--
-- Cuando el proyecto tenga un backend (PHP, Node.js, etc.),
-- reemplaza las funciones de db.js para que hagan peticiones
-- fetch() a ese backend en lugar de usar localStorage.
-- ============================================================

-- Crear la base de datos (si no existe)
CREATE DATABASE IF NOT EXISTS dashboard_educativo
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dashboard_educativo;

-- ============================================================
-- TABLA: usuarios
-- Guarda los usuarios con acceso al sistema
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
  id         INT          NOT NULL AUTO_INCREMENT,
  usuario    VARCHAR(50)  NOT NULL UNIQUE,        -- nombre de usuario (keisy.miranda)
  contrasena VARCHAR(255) NOT NULL,               -- contraseña hasheada con bcrypt
  nombre     VARCHAR(100) NOT NULL,               -- nombre completo del docente
  colegio    VARCHAR(150) NOT NULL,               -- nombre del colegio
  activo     TINYINT(1)   NOT NULL DEFAULT 1,     -- 1 = activo, 0 = bloqueado
  creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: anos_academicos
-- Los años que maneja el sistema (2024 al 2030)
-- ============================================================
CREATE TABLE IF NOT EXISTS anos_academicos (
  id        INT          NOT NULL AUTO_INCREMENT,
  ano       YEAR         NOT NULL UNIQUE,         -- 2024, 2025, ...
  activo    TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: secciones
-- Cada combinación de año + grado + letra es una sección única
-- Ej: 2025 + 1ro + A = "1ro A - 2025"
-- ============================================================
CREATE TABLE IF NOT EXISTS secciones (
  id         INT          NOT NULL AUTO_INCREMENT,
  ano        YEAR         NOT NULL,               -- año académico
  grado      VARCHAR(10)  NOT NULL,               -- 1ro, 2do, ... 6to
  letra      CHAR(1)      NOT NULL,               -- A, B, C, ...
  docente_id INT          NOT NULL,               -- quién gestiona esta sección
  creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uk_seccion (ano, grado, letra),      -- no puede repetirse
  CONSTRAINT fk_sec_docente FOREIGN KEY (docente_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: alumnos
-- Cada alumno pertenece a una sección
-- Si se traslada o retira, se cambia el estado (no se elimina)
-- ============================================================
CREATE TABLE IF NOT EXISTS alumnos (
  id         INT          NOT NULL AUTO_INCREMENT,
  seccion_id INT          NOT NULL,               -- a qué sección pertenece
  numero     INT          NOT NULL,               -- número de lista (1, 2, 3...)
  apellidos  VARCHAR(100) NOT NULL,
  nombres    VARCHAR(100) NOT NULL,
  estado     ENUM('Activo','Retirado','Trasladado','Observado')
             NOT NULL DEFAULT 'Activo',
  creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
             ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_alum_sec FOREIGN KEY (seccion_id) REFERENCES secciones(id) ON DELETE RESTRICT
  -- ON DELETE RESTRICT: no borramos alumnos si la sección se elimina (conserva historial)
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: evaluaciones
-- Columnas de notas dinámicas (cada sección tiene las suyas)
-- Ej: "Comprensión Lectora", "Matemática", "Arte"
-- ============================================================
CREATE TABLE IF NOT EXISTS evaluaciones (
  id         INT          NOT NULL AUTO_INCREMENT,
  seccion_id INT          NOT NULL,
  nombre     VARCHAR(100) NOT NULL,
  orden      INT          NOT NULL DEFAULT 0,     -- para ordenar las columnas
  creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_eval_sec FOREIGN KEY (seccion_id) REFERENCES secciones(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: notas
-- Una fila por cada combinación alumno + evaluación
-- Escala: C | B | A | AD
-- ============================================================
CREATE TABLE IF NOT EXISTS notas (
  id             INT  NOT NULL AUTO_INCREMENT,
  alumno_id      INT  NOT NULL,
  evaluacion_id  INT  NOT NULL,
  nota           ENUM('C','B','A','AD') NULL,     -- NULL = sin calificar aún
  registrado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uk_nota (alumno_id, evaluacion_id),  -- solo una nota por alumno/evaluación
  CONSTRAINT fk_nota_alum FOREIGN KEY (alumno_id)     REFERENCES alumnos(id)     ON DELETE CASCADE,
  CONSTRAINT fk_nota_eval FOREIGN KEY (evaluacion_id) REFERENCES evaluaciones(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: asistencia
-- Un registro por alumno por día
-- Estado: P=Presente, T=Tardanza, F=Falta, J=Justificada
-- ============================================================
CREATE TABLE IF NOT EXISTS asistencia (
  id        INT      NOT NULL AUTO_INCREMENT,
  alumno_id INT      NOT NULL,
  fecha     DATE     NOT NULL,
  estado    ENUM('P','T','F','J') NOT NULL DEFAULT 'P',

  PRIMARY KEY (id),
  UNIQUE KEY uk_asist (alumno_id, fecha),         -- solo un registro por día
  CONSTRAINT fk_asist_alum FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLA: configuracion
-- Ajustes del sistema por docente/usuario
-- ============================================================
CREATE TABLE IF NOT EXISTS configuracion (
  id             INT          NOT NULL AUTO_INCREMENT,
  usuario_id     INT          NOT NULL UNIQUE,
  tipo_promedio  ENUM('simple','ponderado') NOT NULL DEFAULT 'simple',
  nota_minima    ENUM('C','B','A','AD')     NOT NULL DEFAULT 'B',
  pesos_json     TEXT         NULL,               -- JSON: { "evId": 30, "evId2": 70 }
  actualizado_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                 ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_conf_user FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- VISTAS (VIEWS) — consultas preconstruidas para reportes
-- ============================================================

-- Vista: promedios por alumno (para el dashboard)
-- Calcula cuántas notas tiene cada alumno de cada valor
CREATE OR REPLACE VIEW vista_resumen_notas AS
SELECT
  a.id          AS alumno_id,
  a.apellidos,
  a.nombres,
  a.numero,
  a.estado,
  s.grado,
  s.letra,
  s.ano,
  COUNT(n.id)                              AS total_evaluaciones,
  SUM(CASE WHEN n.nota = 'C'  THEN 1 ELSE 0 END) AS total_c,
  SUM(CASE WHEN n.nota = 'B'  THEN 1 ELSE 0 END) AS total_b,
  SUM(CASE WHEN n.nota = 'A'  THEN 1 ELSE 0 END) AS total_a,
  SUM(CASE WHEN n.nota = 'AD' THEN 1 ELSE 0 END) AS total_ad,
  -- Valor numérico promedio (C=1, B=2, A=3, AD=4)
  AVG(CASE n.nota
    WHEN 'C'  THEN 1
    WHEN 'B'  THEN 2
    WHEN 'A'  THEN 3
    WHEN 'AD' THEN 4
    ELSE NULL
  END) AS promedio_numerico,
  -- Nota letra del promedio
  CASE
    WHEN AVG(CASE n.nota WHEN 'C' THEN 1 WHEN 'B' THEN 2 WHEN 'A' THEN 3 WHEN 'AD' THEN 4 ELSE NULL END) >= 3.5 THEN 'AD'
    WHEN AVG(CASE n.nota WHEN 'C' THEN 1 WHEN 'B' THEN 2 WHEN 'A' THEN 3 WHEN 'AD' THEN 4 ELSE NULL END) >= 2.5 THEN 'A'
    WHEN AVG(CASE n.nota WHEN 'C' THEN 1 WHEN 'B' THEN 2 WHEN 'A' THEN 3 WHEN 'AD' THEN 4 ELSE NULL END) >= 1.5 THEN 'B'
    WHEN AVG(CASE n.nota WHEN 'C' THEN 1 WHEN 'B' THEN 2 WHEN 'A' THEN 3 WHEN 'AD' THEN 4 ELSE NULL END) >  0   THEN 'C'
    ELSE NULL
  END AS promedio_letra
FROM alumnos a
JOIN secciones s  ON a.seccion_id = s.id
LEFT JOIN notas n ON n.alumno_id  = a.id
GROUP BY a.id, a.apellidos, a.nombres, a.numero, a.estado, s.grado, s.letra, s.ano;

-- Vista: porcentaje de asistencia por alumno
CREATE OR REPLACE VIEW vista_asistencia AS
SELECT
  a.id       AS alumno_id,
  a.apellidos,
  a.nombres,
  s.grado,
  s.letra,
  s.ano,
  COUNT(ast.id)                                                        AS total_dias,
  SUM(CASE WHEN ast.estado IN ('P','T','J') THEN 1 ELSE 0 END)        AS dias_presente,
  SUM(CASE WHEN ast.estado = 'F' THEN 1 ELSE 0 END)                   AS dias_falta,
  ROUND(
    SUM(CASE WHEN ast.estado IN ('P','T','J') THEN 1 ELSE 0 END)
    / NULLIF(COUNT(ast.id), 0) * 100
  , 1)                                                                  AS porcentaje_asistencia
FROM alumnos a
JOIN secciones s    ON a.seccion_id = s.id
LEFT JOIN asistencia ast ON ast.alumno_id = a.id
GROUP BY a.id, a.apellidos, a.nombres, s.grado, s.letra, s.ano;

-- ============================================================
-- DATOS INICIALES (SEED)
-- ============================================================

-- Usuario docente (contraseña: 1234 → hasheada con bcrypt)
-- En producción, usa bcrypt_hash('1234', 10) desde tu backend
INSERT IGNORE INTO usuarios (usuario, contrasena, nombre, colegio)
VALUES (
  'keisy.miranda',
  '$2b$10$example_hash_replace_with_real_bcrypt', -- ← Reemplazar con hash real
  'Keisy Miranda Casqui',
  'I.E. Juan Guerrero Quimper'
);

-- Años académicos 2024 al 2030
INSERT IGNORE INTO anos_academicos (ano) VALUES
  (2024), (2025), (2026), (2027), (2028), (2029), (2030);

-- Secciones de ejemplo para el año 2025
INSERT IGNORE INTO secciones (ano, grado, letra, docente_id)
SELECT 2025, '1ro', 'A', u.id FROM usuarios u WHERE u.usuario = 'keisy.miranda';

INSERT IGNORE INTO secciones (ano, grado, letra, docente_id)
SELECT 2025, '2do', 'B', u.id FROM usuarios u WHERE u.usuario = 'keisy.miranda';

INSERT IGNORE INTO secciones (ano, grado, letra, docente_id)
SELECT 2025, '3ro', 'A', u.id FROM usuarios u WHERE u.usuario = 'keisy.miranda';

-- Alumnos de ejemplo en la sección 1ro A - 2025
INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 1,  'Quispe Mamani',    'Ana Lucía',       'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 2,  'Torres Huanca',    'Carlos Eduardo',  'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 3,  'Flores Condori',   'María Fernanda',  'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 4,  'Mendoza Ríos',     'Luis Felipe',     'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 5,  'Vargas Cárdenas',  'Sofía Valentina', 'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 6,  'Chávez Morales',   'Diego Alejandro', 'Observado'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 7,  'Huamán Ccopa',     'Valentina Rosa',  'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 8,  'Ramos Delgado',    'Mateo Sebastián', 'Retirado'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 9,  'Soto Bernabé',     'Camila Andrea',   'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO alumnos (seccion_id, numero, apellidos, nombres, estado)
SELECT s.id, 10, 'Paredes Gutiérrez','Gabriel Enrique', 'Activo'
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

-- Evaluaciones de ejemplo
INSERT IGNORE INTO evaluaciones (seccion_id, nombre, orden)
SELECT s.id, 'Comprensión Lectora', 1
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

INSERT IGNORE INTO evaluaciones (seccion_id, nombre, orden)
SELECT s.id, 'Matemática', 2
FROM secciones s WHERE s.ano=2025 AND s.grado='1ro' AND s.letra='A';

-- Configuración inicial del docente
INSERT IGNORE INTO configuracion (usuario_id, tipo_promedio, nota_minima)
SELECT id, 'simple', 'B' FROM usuarios WHERE usuario = 'keisy.miranda';

-- ============================================================
-- CONSULTAS DE EJEMPLO (para usar desde el backend)
-- ============================================================

-- 1. Obtener todos los alumnos de una sección:
-- SELECT * FROM alumnos WHERE seccion_id = ? ORDER BY numero;

-- 2. Obtener las notas de una sección con alumno y evaluación:
-- SELECT a.apellidos, a.nombres, e.nombre AS evaluacion, n.nota
-- FROM notas n
-- JOIN alumnos a      ON n.alumno_id      = a.id
-- JOIN evaluaciones e ON n.evaluacion_id  = e.id
-- WHERE a.seccion_id = ?
-- ORDER BY a.numero, e.orden;

-- 3. Promedio general de una sección:
-- SELECT * FROM vista_resumen_notas WHERE grado='1ro' AND letra='A' AND ano=2025;

-- 4. Asistencia de un alumno:
-- SELECT * FROM asistencia WHERE alumno_id = ? ORDER BY fecha DESC;

-- 5. Porcentaje de asistencia de toda una sección:
-- SELECT * FROM vista_asistencia WHERE grado='1ro' AND letra='A' AND ano=2025;

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
