# 🛒 TechStore — Integración Web Final y Despliegue (Etapa 4)

**Universidad Laica Eloy Alfaro de Manabí (ULEAM)**  
**Carrera:** Tecnologías de la Información  
**Asignatura:** Desarrollo Backend Web con NestJS  
**Nivel:** 7mo Semestre  
**Docente:** Edgardo Panchana Flores  
**Integrante:** Alonso Bailon Kevin Joel  
**Repositorio:** `https://github.com/Tokioh/PTA_API_1era_etapa`  
**Versión:** `4.0.0`

---

## 📋 1. Resumen y Continuidad (Changelog Etapas 1 → 4)

| Etapa | Alcance Implementado |
| :--- | :--- |
| **Etapa 1** | Arquitectura modular NestJS + TypeORM + PostgreSQL, entidad `Product`, CRUD completo con `ValidationPipe` global y `ParseUUIDPipe`. |
| **Etapa 2** | Módulo `Users` con contraseñas cifradas (`bcryptjs`), módulo `Auth` con JWT (`@nestjs/jwt` + `passport-jwt`), y módulo `Orders` con relación a `User` y `Product` y control de stock. |
| **Etapa 3** | Autorización basada en roles (`@Roles`, `RolesGuard`, `JwtAuthGuard`), protección de recursos propios en `Orders`, manejo transversal (`AllExceptionsFilter` + `ResponseTransformInterceptor`), documentación **Swagger OpenAPI 3** (`/api/docs`) y suites automatizadas con **Jest**. |
| **Etapa 4** | Cliente web **React + Vite + TypeScript** (`client/`) con **React Router**, cliente HTTP centralizado sobre **Fetch API** y **Context API** para sesión/rol; **CORS gobernado por variables de entorno** (`CORS_ORIGINS`); endpoint `/api/v1/health`; seed idempotente (`src/seed.ts`); **Dockerfiles multi-stage** y **Docker Compose** (PostgreSQL + API + Web); pipeline **CI con GitHub Actions** y manifiestos de despliegue (`render.yaml`, `client/vercel.json`). |

---

## 🏛️ 2. Arquitectura del Sistema

```mermaid
flowchart LR
    U["Navegador del Usuario"] -->|"HTTP / SPA"| WEB["Cliente Web (React + Vite + TS)\nNginx / Vite :8080 o :5173"]
    WEB -->|"Fetch API + Bearer JWT\n(CORS controlado por CORS_ORIGINS)"| API["TechStore API (NestJS 12)\n:3000/api/v1"]
    U -->|"Documentación Interactiva"| SWAG["Swagger OpenAPI 3\n:3000/api/docs"]
    SWAG --> API
    API -->|"TypeORM"| DB[("PostgreSQL 15\n:5432 / host :5433")]
```

### Estructura del Repositorio

```text
.
├── .github/workflows/ci.yml        # Pipeline CI (Lint, Build, Unit, E2E, Client Build, Docker)
├── Dockerfile                      # Imagen multi-stage de la API NestJS
├── docker-compose.yml              # Orquestación única: PostgreSQL + API + Cliente Web
├── render.yaml                     # Blueprint de despliegue en Render (DB + API + Web)
├── .env.example                    # Plantilla de variables de entorno del backend
├── src/
│   ├── common/                     # Guards, Decorators, Roles, AllExceptionsFilter, Interceptor
│   ├── auth/                       # Registro, Login JWT, JwtStrategy y /auth/profile
│   ├── users/                      # Gestión de usuarios y roles (Solo ADMIN)
│   ├── products/                   # Catálogo e inventario con filtros y paginación
│   ├── orders/                     # Pedidos con control de stock y validación de propiedad
│   ├── app.bootstrap.ts            # Prefijo global, ValidationPipe, CORS por env y Swagger
│   ├── app.module.ts               # Configuración TypeORM (DATABASE_URL / DB_*) y módulos
│   ├── seed-data.ts                # Siembra idempotente (admin, cliente demo y 6 productos)
│   ├── seed.ts / seed-admin.ts     # Scripts CLI de inicialización de datos
│   └── main.ts                     # Arranque HTTP (0.0.0.0) + seed opcional al iniciar
├── test/
│   └── app.e2e-spec.ts             # 14 pruebas HTTP E2E (Supertest + CORS + Swagger + Roles)
└── client/                         # Cliente Web React + Vite + TypeScript
    ├── Dockerfile                  # Build multi-stage + Nginx con fallback SPA
    ├── nginx.conf                  # Regla try_files para React Router
    ├── vercel.json                 # Rewrites SPA para despliegue en Vercel
    ├── .env.example                # Variables de entorno del cliente (VITE_API_BASE_URL)
    └── src/
        ├── api/httpClient.ts       # Cliente HTTP centralizado (Fetch API + Bearer + ApiError)
        ├── api/services.ts         # Servicios tipados (health, auth, products, orders, users)
        ├── context/AuthContext.tsx # Context API para sesión persistente, JWT y rol
        ├── components/             # Layout, ProtectedRoute y ErrorBanner (400/401/403/404)
        └── pages/                  # Catálogo, Detalle Producto, Login, Pedidos, Admin
```

---

## 🌐 3. URLs de Entornos (Local, Contenedores y Producción)

| Servicio | Desarrollo Local | Docker Compose | Producción (Dokploy) |
| :--- | :--- | :--- | :--- |
| **Cliente Web (SPA)** | `http://localhost:5173` | `http://localhost:8080` | `https://techstore.crivix.es` |
| **API REST Base** | `http://localhost:3000/api/v1` | `http://localhost:3000/api/v1` | `https://techstore.crivix.es/api/v1` |
| **Healthcheck API** | `http://localhost:3000/api/v1/health` | `http://localhost:3000/api/v1/health` | `https://techstore.crivix.es/api/v1/health` |
| **Swagger UI** | `http://localhost:3000/api/docs` | `http://localhost:3000/api/docs` | `https://techstore.crivix.es/api/docs` |
| **OpenAPI JSON** | `http://localhost:3000/api/docs-json` | `http://localhost:3000/api/docs-json` | `https://techstore.crivix.es/api/docs-json` |

> Swagger OpenAPI 3.0 publica ambos servidores (`APP_URL` y `PRODUCTION_API_URL`) y se mantiene sincronizado con todos los endpoints consumidos por el cliente React.

---

## ⚙️ 4. Variables de Entorno

### Backend (`.env` basado en `.env.example`)

| Variable | Descripción | Valor por Defecto |
| :--- | :--- | :--- |
| `PORT` | Puerto HTTP de la API | `3000` |
| `HOST` | Interfaz de enlace (requerido `0.0.0.0` en Docker/nube) | `0.0.0.0` |
| `NODE_ENV` | Entorno (`development` / `production`) | `development` |
| `CORS_ORIGINS` | Lista separada por comas de orígenes permitidos | `http://localhost:5173,http://localhost:4173,http://localhost:8080,http://localhost:3000` |
| `APP_URL` | URL pública/local del servidor actual (Swagger) | `http://localhost:3000` |
| `PRODUCTION_API_URL` | URL de producción documentada en Swagger | `https://techstore-api.onrender.com` |
| `DATABASE_URL` | Cadena PostgreSQL completa (opcional, usada en Render/Railway) | *(no definida en local)* |
| `DB_HOST` / `DB_PORT` | Host y puerto de PostgreSQL | `localhost` / `5433` (`postgres:5432` en Compose) |
| `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME` | Credenciales y base de datos | `postgres` / `postgres` / `techstore_db` |
| `DB_SYNCHRONIZE` | Sincronización automática de esquema TypeORM | `true` |
| `DB_SSL` | Habilitar TLS hacia PostgreSQL administrado | `false` (`true` en Render) |
| `JWT_SECRET` | Clave secreta para firmar tokens JWT | `techstore-super-secret-jwt-key-2026` |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token | `2h` |
| `SEED_ON_STARTUP` | Si es `true`, siembra admin, cliente demo y catálogo inicial al arrancar | `true` |

### Cliente Web (`client/.env` basado en `client/.env.example`)

| Variable | Descripción | Valor por Defecto |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | URL base de la API incluyendo `/api/v1` | `http://localhost:3000/api/v1` |
| `VITE_SWAGGER_URL` | URL de la documentación Swagger | `http://localhost:3000/api/docs` |

---

## 🐳 5. Procedimiento Único de Inicio (Docker Compose)

Desde una copia limpia del repositorio, toda la solución (**PostgreSQL + API NestJS + Cliente Web React/Nginx**) inicia con un único comando:

```powershell
docker compose up --build
```

Para ejecutar en segundo plano y detener posteriormente:

```powershell
# Iniciar en segundo plano
docker compose up -d --build

# Ver estado de contenedores y healthchecks
docker compose ps

# Detener y conservar datos de PostgreSQL
docker compose down

# Detener y reiniciar base de datos desde cero
docker compose down -v
```

Al finalizar el arranque:
1. **PostgreSQL** levanta y pasa su healthcheck (`pg_isready`).
2. **API NestJS** sincroniza el esquema TypeORM, ejecuta el seed idempotente (`SEED_ON_STARTUP=true`) creando el usuario administrador, el cliente demo y 6 productos tecnológicos, y responde en `http://localhost:3000/api/v1/health`.
3. **Cliente Web** queda disponible en **`http://localhost:8080`**.

### Credenciales Demo Sembradas Automáticamente

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **`admin`** | `admin@techstore.ec` | `Admin2026!` |
| **`customer`** | `cliente@techstore.ec` | `Cliente2026!` |

---

## 💻 6. Ejecución Local en Desarrollo (Sin Contenedores para App)

### Prerrequisitos
- [Node.js](https://nodejs.org/) `>= 22`
- [Bun](https://bun.sh/) `>= 1.2`
- PostgreSQL 15+ (o `docker compose up -d postgres`)

### Pasos

```powershell
# 1. Instalar dependencias del backend y del cliente web
bun install
Set-Location client; bun install; Set-Location ..

# 2. Copiar variables de entorno
Copy-Item .env.example .env
Copy-Item client/.env.example client/.env

# 3. Levantar solo PostgreSQL con Docker
docker compose up -d postgres

# 4. (Opcional) Ejecutar siembra manual de usuarios y productos
bun run seed

# 5. Terminal 1: levantar API NestJS en modo desarrollo
bun run start:dev

# 6. Terminal 2: levantar cliente web React + Vite
Set-Location client; bun run dev
```

---

## 🧭 7. Flujos Integrados y Manejo de Errores en el Cliente Web

El cliente React (`client/`) consume los endpoints reales de la API mediante un cliente HTTP centralizado (`client/src/api/httpClient.ts`) y gestiona la sesión y el rol mediante `AuthContext` (`client/src/context/AuthContext.tsx`):

- **Login, registro y persistencia de sesión**: `POST /api/v1/auth/login` y `POST /api/v1/auth/register`. El token se almacena en `localStorage` y al recargar la página se revalida contra `GET /api/v1/auth/profile`.
- **Colección y detalle**:
  - Catálogo público (`GET /api/v1/products` con filtros `search`, `category`, `isAvailable`) y detalle (`GET /api/v1/products/:id`).
  - Pedidos autenticados (`GET /api/v1/orders` y `GET /api/v1/orders/:id`).
- **Operaciones de escritura según rol**:
  - **`customer` / `admin`**: crear pedido (`POST /api/v1/orders`), actualizar notas/cantidad o cancelar (`PATCH /api/v1/orders/:id`), eliminar pedido pendiente (`DELETE /api/v1/orders/:id`).
  - **`admin`**: crear/editar/eliminar productos (`POST`, `PATCH`, `DELETE /api/v1/products`), confirmar pedidos y cambiar roles de usuarios (`PATCH /api/v1/users/:id/role`).
- **Visualización comprensible de errores HTTP (`ErrorBanner.tsx`)**:
  - **`400 Bad Request`**: validación DTO (botón *"Rellenar datos inválidos (400)"* en Gestión de Productos o *"Probar error 400 (sin stock)"* en Detalle de Producto).
  - **`401 Unauthorized`**: credenciales erróneas en Login (botón *"Probar 401"*) o sesión JWT expirada (limpieza automática de sesión con aviso).
  - **`403 Forbidden`**: acceso como `customer` a `/admin/users`, intento de crear/eliminar productos o intentar confirmar un pedido propio.
  - **`404 Not Found`**: acceso a UUID inexistente desde el botón *"Probar error 404"* en el catálogo o *"Probar pedido 404"* en pedidos.

---

## 🔐 8. Matriz de Roles y Endpoints

| Método | Endpoint | Auth JWT | Roles Permitidos | Regla de Acceso / Propiedad |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1` | No (`@Public`) | Todos | Mensaje raíz de estado |
| `GET` | `/api/v1/health` | No (`@Public`) | Todos | Healthcheck de contenedores y monitoreo |
| `POST` | `/api/v1/auth/register` | No (`@Public`) | Todos | Crea usuario `customer` y emite JWT |
| `POST` | `/api/v1/auth/login` | No (`@Public`) | Todos | Valida credenciales y emite JWT Bearer |
| `GET` | `/api/v1/auth/profile` | Sí | `admin`, `customer` | Valida sesión y retorna perfil del usuario |
| `GET` | `/api/v1/products` | No (`@Public`) | Todos | Catálogo con filtros y paginación |
| `GET` | `/api/v1/products/:id` | No (`@Public`) | Todos | Detalle de producto por UUID |
| `POST` | `/api/v1/products` | Sí | `admin` | Crea producto validando SKU y nombre único |
| `PATCH` | `/api/v1/products/:id` | Sí | `admin` | Actualiza atributos, precio o stock |
| `DELETE` | `/api/v1/products/:id` | Sí | `admin` | Elimina producto |
| `POST` | `/api/v1/orders` | Sí | `admin`, `customer` | Crea pedido propio y descuenta stock |
| `GET` | `/api/v1/orders` | Sí | `admin`, `customer` | `customer`: propios; `admin`: todos |
| `GET` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Propietario o `admin` (`403` si es ajeno) |
| `PATCH` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Cliente edita/cancela propio; solo `admin` confirma |
| `DELETE` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Propietario si está `pending`, o `admin`; repone stock |
| `GET` | `/api/v1/users` | Sí | `admin` | Lista usuarios sin exponer contraseñas |
| `PATCH` | `/api/v1/users/:id/role` | Sí | `admin` | Cambia el rol de un usuario |
| `DELETE` | `/api/v1/users/:id` | Sí | `admin` | Elimina un usuario |

---

## 🧪 9. Pruebas Automatizadas e Integración Continua (CI)

### Ejecución Local

```powershell
# Backend: análisis estático, compilación y pruebas (6 suites unitarias + 14 pruebas E2E)
bun run lint
bun run build
bun run --bun test -- --verbose
bun run --bun test:e2e -- --verbose

# Cliente Web: verificación estricta de tipos y build de producción Vite
Set-Location client
bun run typecheck
bun run build
Set-Location ..

# Validación de Docker Compose
docker compose config --quiet
```

### Pipeline de GitHub Actions (`.github/workflows/ci.yml`)

Cada `push` o `pull_request` sobre `main`, `master` o `develop` ejecuta tres jobs verificables en la pestaña **Actions** de GitHub:
1. **`api-ci`**: instala dependencias con `bun install --frozen-lockfile`, ejecuta `oxlint`, compila la API (`bun run build`), corre pruebas unitarias (`Jest`) y pruebas HTTP E2E (`Jest + Supertest`, incluyendo CORS y Swagger).
2. **`web-ci`**: instala dependencias de `client/`, valida tipos TypeScript (`tsc -b --noEmit`) y compila el bundle de Vite (`vite build`).
3. **`docker-ci`**: valida `docker compose config` y construye las imágenes Docker de la API y del cliente web para garantizar reproducibilidad.

---

## 🚀 10. Guía de Despliegue y Migraciones / Esquema

### Estrategia de Esquema de Base de Datos
En el entorno académico y de despliegue inicial, TypeORM sincroniza las entidades (`users`, `products`, `orders`) automáticamente cuando `DB_SYNCHRONIZE=true` y `SEED_ON_STARTUP=true` realiza una siembra idempotente sin duplicar registros. Para evolución controlada en producción avanzada, se recomienda establecer `DB_SYNCHRONIZE=false` y aplicar migraciones versionadas de TypeORM antes de iniciar el contenedor.

### Despliegue Automatizado en Dokploy (`https://techstore.crivix.es`)
El despliegue en producción se realiza en **Dokploy** conectado directamente al repositorio GitHub (`Tokioh/PTA_API_1era_etapa`, rama `main`) mediante **Docker Compose** (`./docker-compose.yml`) con **Auto Deploy** activado en cada `push`:

1. Crear un proyecto y un servicio tipo **Compose** en Dokploy apuntando al repositorio `Tokioh/PTA_API_1era_etapa` (rama `main`, ruta `./docker-compose.yml`) y activar **Auto Deploy** (webhook de GitHub).
2. Configurar las variables de entorno del stack en Dokploy:
   - `NODE_ENV=production`
   - `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` (credenciales seguras de producción)
   - `CORS_ORIGINS=https://techstore.crivix.es`
   - `APP_URL=https://techstore.crivix.es`
   - `PRODUCTION_API_URL=https://techstore.crivix.es`
   - `VITE_API_BASE_URL=https://techstore.crivix.es/api/v1`
   - `VITE_SWAGGER_URL=https://techstore.crivix.es/api/docs`
   - `SEED_ON_STARTUP=true`
3. En la pestaña **Domains** de Dokploy, vincular el dominio **`techstore.crivix.es`** (con HTTPS/Let's Encrypt automático vía Traefik) al servicio **`web`** (puerto interno `80`). Gracias al proxy inverso configurado en `client/nginx.conf` (`location /api/ -> http://api:3000`), el mismo dominio expone:
   - Cliente Web: `https://techstore.crivix.es`
   - API REST: `https://techstore.crivix.es/api/v1`
   - Healthcheck: `https://techstore.crivix.es/api/v1/health`
   - Swagger UI: `https://techstore.crivix.es/api/docs`
4. Ejecutar **Deploy** y verificar que los tres contenedores (`postgres`, `api` y `web`) queden saludables.

---

## 👥 11. Responsabilidades y Entregables de la Etapa 4

| Integrante | Responsabilidades |
| :--- | :--- |
| **Alonso Bailon Kevin Joel** | Continuidad y ajustes del backend NestJS (CORS por entorno, Swagger 4.0, `/health`, `DATABASE_URL`, seed idempotente), desarrollo del cliente web React+Vite+TS, containerización con Dockerfiles y Docker Compose, pipeline CI en GitHub Actions, documentación técnica y preparación de despliegue. |

### Entregables
- Código fuente integrado (API NestJS + Cliente Web `client/` + Docker + GitHub Actions CI + manifiestos de despliegue).
- Documento Word final de entrega (se entrega en el aula virtual, fuera del repositorio).
