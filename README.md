# 🏫 Dashboard Educativo — I.E. Juan Guerrero Quimper

**Docente:** Keisy Miranda Casqui  
**Acceso:** Usuario `keisy.miranda` / Contraseña `1234`

---

## 📁 Estructura del proyecto

```
proyecto-educativo/
├── index.html              ← Página principal (punto de entrada)
├── css/
│   ├── variables.css       ← Colores, fuentes y tokens de diseño
│   ├── layout.css          ← Sidebar, topbar y estructura
│   ├── components.css      ← Botones, cards, tablas, modales
│   └── views.css           ← Estilos específicos de cada sección
├── js/
│   ├── db.js               ← Base de datos local (localStorage)
│   ├── helpers.js          ← Funciones de ayuda reutilizables
│   ├── router.js           ← Navegación entre vistas
│   ├── components.js       ← Modal, chips de secciones
│   ├── app.js              ← Director principal
│   └── views/
│       ├── dashboard.js    ← Vista estadísticas
│       ├── alumnos.js      ← Vista gestión de alumnos
│       ├── notas.js        ← Vista cuadrícula de notas
│       ├── asistencia.js   ← Vista control de asistencia
│       └── configuracion.js← Vistas config + reportes + años
└── database/
    └── schema.sql          ← Estructura de base de datos MySQL
```

---

## 🚀 Cómo subir a GitHub Pages (paso a paso)

### Paso 1 — Crear repositorio en GitHub
1. Ve a [github.com](https://github.com) e inicia sesión
2. Haz clic en el botón verde **"New"** (o el **+** arriba a la derecha)
3. Ponle un nombre al repositorio, por ejemplo: `dashboard-educativo`
4. Marca la opción **"Public"** (para que GitHub Pages funcione gratis)
5. Haz clic en **"Create repository"**

### Paso 2 — Subir los archivos
**Opción A — Desde el navegador (más fácil):**
1. Dentro del repositorio recién creado, haz clic en **"uploading an existing file"**
2. Arrastra TODOS los archivos del proyecto a esa ventana
3. Escribe un mensaje como "Subir proyecto inicial"
4. Haz clic en **"Commit changes"**

**Opción B — Desde la terminal (para desarrolladores):**
```bash
git init
git add .
git commit -m "Dashboard educativo inicial"
git remote add origin https://github.com/TU_USUARIO/dashboard-educativo.git
git push -u origin main
```

### Paso 3 — Activar GitHub Pages
1. En tu repositorio, ve a **Settings** (configuración)
2. En el menú izquierdo, haz clic en **Pages**
3. En "Source", selecciona **"Deploy from a branch"**
4. En "Branch", selecciona **"main"** y la carpeta **"/ (root)"**
5. Haz clic en **"Save"**
6. Espera 1-2 minutos
7. Aparecerá tu URL: `https://TU_USUARIO.github.io/dashboard-educativo/`

---

## 🗄️ Base de datos MySQL (para backend futuro)

El archivo `database/schema.sql` contiene la estructura completa.

**Para importarla:**
1. Abre phpMyAdmin o MySQL Workbench
2. Crea una base de datos llamada `dashboard_educativo`
3. Selecciónala y ejecuta el archivo `schema.sql`

**Actualmente** el sistema usa `localStorage` (memoria del navegador).  
**En el futuro**, conecta un backend (PHP o Node.js) y cambia las funciones en `js/db.js` para que hagan peticiones `fetch()` a tu servidor.

---

## 🔑 Credenciales de acceso

| Campo | Valor |
|-------|-------|
| Usuario | `keisy.miranda` |
| Contraseña | `1234` |

---

## 📋 Funcionalidades

| Módulo | Descripción |
|--------|-------------|
| 📊 Dashboard | Estadísticas, gráficos y tabla de ranking |
| 👨‍🎓 Alumnos | Agregar, editar, eliminar y buscar |
| 📝 Notas | Cuadrícula tipo Excel con escala C/B/A/AD |
| 📅 Asistencia | Registro diario con % y alertas al 70% |
| ⚙️ Configuración | Promedio simple/ponderado y nota mínima |
| 📄 Reportes | General, individual y exportar a CSV |
| 🗂️ Años/Secciones | Crear y organizar la estructura académica |

---

## 💾 Sobre los datos

Los datos se guardan en el navegador (`localStorage`).  
Esto significa que:
- ✅ Los datos persisten aunque cierres y reabras el navegador
- ⚠️ Los datos son locales a cada navegador/dispositivo
- 💡 Para compartir datos entre dispositivos, necesitas el backend con MySQL
