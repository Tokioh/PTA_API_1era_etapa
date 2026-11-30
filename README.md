# 🛒 TechStore API - Backend NestJS (Etapa 3: Autorización, Calidad y Documentación)

**Universidad Laica Eloy Alfaro de Manabí (ULEAM)**  
**Carrera:** Tecnologías de la Información / Ingeniería de Software  
**Asignatura:** Desarrollo Backend Web con NestJS  
**Nivel:** 7mo Semestre  
**Docente:** Edgardo Panchana Flores  
**Integrante:** Alonso Bailon Kevin Joel  
**Versión:** `3.0.0`

---

## 📋 1. Resumen y Continuidad (Changelog Etapas 1 → 3)

| Etapa | Alcance Implementado |
| :--- | :--- |
| **Etapa 1** | Arquitectura modular NestJS + TypeORM + PostgreSQL, entidad `Product`, CRUD completo con `ValidationPipe` global y `ParseUUIDPipe`. |
| **Etapa 2** | Módulo `Users` con contraseñas cifradas (`bcryptjs`), módulo `Auth` con JWT (`@nestjs/jwt` + `passport-jwt`), y módulo `Orders` con relación a `User` y `Product` y control transaccional de stock. |
| **Etapa 3** | Autorización basada en roles (`@Roles`, `RolesGuard`, `JwtAuthGuard`), protección de recursos propios en `Orders`, manejo transversal (`AllExceptionsFilter` + `ResponseTransformInterceptor`), documentación **Swagger OpenAPI 3** (`/api/docs`) y suites automatizadas con **Jest** (25 pruebas unitarias + 12 pruebas HTTP E2E). |

---

## 🏛️ 2. Arquitectura del Proyecto

```text
src/
├── common/
│   ├── decorators/         # @Roles(), @Public(), @CurrentUser()
│   ├── enums/              # Role (admin, customer)
│   ├── filters/            # AllExceptionsFilter (formato uniforme sin ocultar errores 500)
│   ├── guards/             # JwtAuthGuard y RolesGuard (globales via APP_GUARD)
│   └── interceptors/       # ResponseTransformInterceptor (envelope consistente)
├── users/                  # Gestión de usuarios y roles (Solo ADMIN)
├── auth/                   # Registro, Login JWT, JwtStrategy y perfil autenticado
├── products/               # Catálogo de productos con filtros QueryProductDto
├── orders/                 # Pedidos con control de stock y propiedad de recursos
├── app.bootstrap.ts        # Configuración compartida (ValidationPipe, prefix, Swagger)
├── app.module.ts           # Módulo raíz y registro de componentes transversales
├── main.ts                 # Arranque HTTP + publicación de Swagger
└── seed-admin.ts           # Script de creación de usuario administrador inicial
test/
├── jest-e2e.json           # Configuración Jest para pruebas HTTP E2E
└── app.e2e-spec.ts         # 12 casos E2E sobre flujos críticos (Supertest)
```

---

## 🔐 3. Matriz de Roles y Autorización

Se definen dos roles principales (`src/common/enums/role.enum.ts`):
- **`admin`**: Gestión total del catálogo de productos, administración de usuarios/roles y control de todos los pedidos.
- **`customer`**: Consulta pública de productos y gestión exclusiva de sus **propios** pedidos (con bloqueo `403 Forbidden` sobre pedidos ajenos o confirmación de estado).

| Método | Endpoint | Auth JWT | Roles Permitidos | Regla de Acceso / Propiedad |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/v1` | No (`@Public`) | Todos | Estado de salud de la API |
| `POST` | `/api/v1/auth/register` | No (`@Public`) | Todos | Crea usuario con rol `customer` y emite JWT |
| `POST` | `/api/v1/auth/login` | No (`@Public`) | Todos | Valida credenciales y emite JWT Bearer |
| `GET` | `/api/v1/auth/profile` | Sí | `admin`, `customer` | Retorna el perfil del usuario autenticado |
| `GET` | `/api/v1/products` | No (`@Public`) | Todos | Consulta catálogo con filtros (`category`, `search`, `isAvailable`, `page`, `limit`) |
| `GET` | `/api/v1/products/:id` | No (`@Public`) | Todos | Detalle de producto por UUID |
| `POST` | `/api/v1/products` | Sí | `admin` | Crea producto validando unicidad de SKU y nombre |
| `PATCH` | `/api/v1/products/:id` | Sí | `admin` | Actualiza precio, stock o atributos |
| `DELETE` | `/api/v1/products/:id` | Sí | `admin` | Elimina producto del catálogo |
| `POST` | `/api/v1/orders` | Sí | `admin`, `customer` | Crea pedido propio y descuenta stock automáticamente |
| `GET` | `/api/v1/orders` | Sí | `admin`, `customer` | `customer`: solo pedidos propios; `admin`: todos |
| `GET` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Solo propietario del pedido o `admin` (`403` si es ajeno) |
| `PATCH` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Propietario solo edita/cancela pedido propio; solo `admin` confirma |
| `DELETE` | `/api/v1/orders/:id` | Sí | `admin`, `customer` | Propietario elimina solo pedidos propios pendientes; repone stock |
| `GET` | `/api/v1/users` | Sí | `admin` | Lista todos los usuarios sin exponer contraseñas |
| `GET` | `/api/v1/users/:id` | Sí | `admin` | Consulta usuario por UUID |
| `PATCH` | `/api/v1/users/:id/role` | Sí | `admin` | Cambia el rol de un usuario |
| `DELETE` | `/api/v1/users/:id` | Sí | `admin` | Elimina un usuario |

---

## ⚙️ 4. Manejo Transversal de Respuestas y Errores

- **Respuestas exitosas (`ResponseTransformInterceptor`)**:
```json
{
  "success": true,
  "statusCode": 200,
  "data": {},
  "timestamp": "2026-11-29T22:00:00.000Z",
  "path": "/api/v1/products"
}
```
- **Errores estandarizados (`AllExceptionsFilter`)**:
```json
{
  "success": false,
  "statusCode": 403,
  "error": "Forbidden",
  "message": "Acceso denegado. Se requiere alguno de los roles: [admin]. Tu rol actual es \"customer\".",
  "path": "/api/v1/products",
  "timestamp": "2026-11-29T22:00:00.000Z"
}
```
> Los errores internos no controlados (`500`) se registran con su traza completa (`stack`) en `Logger` del servidor para nunca ocultar errores de programación.

---

## 📚 5. Documentación Swagger OpenAPI

Al levantar el servidor, la documentación interactiva OpenAPI 3.0 queda publicada en:
- **Swagger UI:** `http://localhost:3000/api/docs`
- **Contrato JSON:** `http://localhost:3000/api/docs-json`

### Cómo autenticarse en Swagger UI
1. Ejecutar `POST /api/v1/auth/login` (o `POST /api/v1/auth/register`).
2. Copiar el valor de `data.access_token`.
3. Hacer clic en **Authorize** (arriba a la derecha), pegar el token y confirmar.

---

## 🚀 6. Instalación y Ejecución con Bun

### Prerrequisitos
- [Bun](https://bun.sh/) `>= 1.2`
- Docker Desktop (para PostgreSQL) o PostgreSQL 15+ local

### Pasos
```powershell
# 1. Instalar dependencias con Bun
bun install

# 2. Configurar variables de entorno (.env basado en .env.example)
Copy-Item .env.example .env

# 3. Levantar PostgreSQL con Docker Compose
docker compose up -d

# 4. (Opcional) Crear el usuario administrador inicial (admin@techstore.ec / Admin2026!)
bun run seed:admin

# 5. Ejecutar la API en modo desarrollo con Bun
bun run start:dev
```

---

## 🧪 7. Scripts de Compilación, Lint y Pruebas (Jest sobre Bun)

```powershell
# Compilar proyecto TypeScript / NestJS
bun run --bun build

# Análisis estático de código (oxlint)
bun run --bun lint

# Ejecutar pruebas unitarias con Jest (5 suites, 25 pruebas)
bun run --bun test -- --verbose

# Ejecutar pruebas unitarias con reporte de cobertura
bun run --bun test:cov

# Ejecutar pruebas HTTP E2E con Jest + Supertest (12 casos críticos)
bun run --bun test:e2e -- --verbose
```

---

## 📦 8. Entregables de la Etapa 3
- Código fuente modularizado con continuidad de Etapas 1, 2 y 3.
- Documento Word oficial de entrega: [DOCUMENTO_ENTREGA_ETAPA_3.docx](./DOCUMENTO_ENTREGA_ETAPA_3.docx).
- Pruebas unitarias y E2E automatizadas y verificadas con Jest.
