# VET-TF-TUP-UTN

## Información académica

- **Carrera:** Tecnicatura Universitaria en Programación
- **Institución:** Universidad Tecnológica Nacional
- **Trabajo:** Trabajo Final
- **Comisión:** 10
- **Grupo:** 216
- **Docente titular:** Sofía Raia
- **Fecha de actualización:** 1 de diciembre de 2026

### Integrantes

- Mara Valentina Bayurk
- Lina Lucía Berrone Lanza
- Erica Bustamante

## Descripción del proyecto

VET es un sistema de gestión veterinaria desarrollado como Trabajo Final
de la Tecnicatura Universitaria en Programación. Su propósito es centralizar
y facilitar la gestión de turnos, mascotas y su información sanitaria,
permitiendo una mejor organización de las tareas administrativas y clínicas.

## Tecnologías utilizadas

- **Frontend:** React, TypeScript y SCSS.
- **Backend:** Node.js y Express.
- **Base de datos:** MySQL.

## Índice de documentación

- [Propuesta del proyecto](./docs/propuesta_del_proyecto.md)
- [Diseño y módulos](./docs/diseño_y_modulos.md)
- [Modelo UML (fuente PlantUML)](./docs/UML.puml)
- [Diagrama del DER](./database/DER.png)
- [Documentación Database](./database/README.md)
- [Documentación Frontend](./frontend/README.md)
- [Documentación Backend](./backend/README.md)
- [Relevamiento de encuestas](./docs/relevamiento_encuestas.md)
- [PDF con Informe Final](./docs/TFI-VET.pdf)
- [Video Demostración](https://youtu.be/T8sv4j-6O2s)

## Sistema desplegado

- **Frontend:** [https://vet-tf-tup-utn.vercel.app/](https://vet-tf-tup-utn.vercel.app/)
- **Backend:** [https://vet-tf-tup-utn-cfm8.vercel.app/](https://vet-tf-tup-utn-cfm8.vercel.app/)
- **URL de API para el frontend:** `https://vet-tf-tup-utn-cfm8.vercel.app/api` (`VITE_API_URL`).


## Funcionalidades del sistema

- Gestión de usuarios del equipo y roles.
- Gestión de clientes, datos de contacto, mascotas asociadas y bajas lógicas.
- Registro y administración de mascotas.
- Solicitud, aprobación y cancelación de turnos.
- Gestión de la agenda veterinaria.
- Registro y consulta de atenciones clínicas.
- Administración de vacunas aplicadas.
- Consulta de la libreta sanitaria de las mascotas.

El sistema incluye autenticación y gestión de roles, clientes, mascotas, especialidades, horarios y turnos. Los clientes pueden consultar la libreta sanitaria y alertas de sus mascotas; el equipo veterinario registra y audita atenciones clínicas y vacunas. La administración dispone de consultas y acciones de estado de turnos, además de pantallas de usuarios y especialidades. El veterinario cuenta con agenda de turnos y carga de atenciones. Los permisos de cada operación se validan también en el backend.

## Estructura del repositorio

- `docs/`: propuesta, diseño y documentación del proyecto.
- `database/`: diagrama entidad-relación y documentación de la base de datos.
- `frontend/`: código y documentación de la interfaz de usuario.
- `backend/`: código y documentación del servidor.

## Instalación y ejecución

### Requisitos previos

- Node.js y npm.
- MySQL en ejecución o una instancia MySQL accesible.

### Base de datos

Crear la base ejecutando el script [`database/script.sql`](./database/script.sql) en MySQL. El script crea el esquema y sus catálogos; después se debe aprovisionar la primera cuenta Administrador mediante el seeder del backend. Por ejemplo, desde la raíz del repositorio:

```bash
mysql -u root -p < database/script.sql
```

Si se utiliza otro servidor o credenciales, adaptar este comando a la configuración local.

### Backend

En una terminal, preparar la configuración y arrancar la API:

```bash
cd backend
npm install
cp .env.example .env
```

Completar `backend/.env` con los datos de conexión a MySQL, reemplazar `JWT_SECRET` por una clave segura y definir `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` (al menos 12 caracteres) e `INITIAL_ADMIN_DOCUMENT`. Crear la cuenta inicial:

```bash
npm run seed:admin
```

El seeder guarda la contraseña con bcrypt y no reemplaza ni modifica una cuenta que ya exista. No hay credenciales iniciales compartidas en el repositorio. Luego iniciar la API:

```bash
npm run dev
```

La API queda disponible en `http://localhost:3000` y la documentación Swagger en `http://localhost:3000/api-docs`.

### Frontend

En otra terminal:

```bash
cd frontend
npm install
```

Crear `frontend/.env` con la URL de la API:

```env
VITE_API_URL=http://localhost:3000/api
```

En el proyecto de Vercel del frontend, configurar `VITE_API_URL` como `https://vet-tf-tup-utn-cfm8.vercel.app/api` y volver a desplegar.

Iniciar la aplicación web:

```bash
npm run dev
```

Vite mostrará en la terminal la dirección local del frontend, normalmente `http://localhost:5173`.

