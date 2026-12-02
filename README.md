# NAVI – Sistema de gestión para cafetería

Aplicación web para operar la cafetería: dashboard, ventas, nuevo pedido, pedidos (kanban/tabla), menú y recetas, inventario, caja, tareas, usuarios, configuración y perfil.

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS (carpeta raíz de este proyecto).
- **Backend:** Node.js + Express + TypeScript, con Firebase Auth y Cloud Firestore (carpeta `backend/`).

El front nunca habla directo con Firestore: todas las peticiones pasan por la API de Express, que valida el token de Firebase en cada ruta.

## Requisitos

- Node.js 20 o superior y npm.
- Un proyecto de Firebase con:
  - **Authentication** habilitado con el proveedor *Correo/contraseña*.
  - **Cloud Firestore** creado.
  - Una **cuenta de servicio** descargada como `serviceAccountKey.json` (Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada).
  - La **Web API Key** del proyecto (Configuración del proyecto → General).

## 1. Clonar el repositorio

```powershell
git clone https://github.com/AbrilHerrera-svg/NAVI-web.git
cd NAVI-web
```

## 2. Configurar el backend

```powershell
cd backend
npm install
```

Coloca el archivo `serviceAccountKey.json` descargado de Firebase dentro de `backend/`.
**Nunca lo subas al repositorio**: ya está en `backend/.gitignore`.

Crea `backend/.env` con estas variables:

```env
FIREBASE_API_KEY=tu_web_api_key_de_firebase
PORT=3000
# Opcional. En desarrollo se aceptan cualquier puerto de localhost.
# CLIENT_ORIGIN=http://localhost:5173
```

Arranca la API en modo desarrollo (se reinicia sola al guardar cambios):

```powershell
npm run dev
```

Debe responder en `http://localhost:3000`.

## 3. Configurar el frontend

En otra terminal, desde la raíz del proyecto (donde está `package.json`):

```powershell
npm install
```

Opcional: si la API no corre en `http://localhost:3000/api`, crea un `.env` en la raíz con:

```env
VITE_API_URL=http://localhost:3000/api
```

Arranca la app:

```powershell
npm run dev
```

Abre la URL que muestra Vite (normalmente `http://localhost:5173`).

## 4. Datos iniciales

Las cuentas de personal viven en Firebase Auth y su perfil en la colección `users` de Firestore. Desde `backend/`:

```powershell
# Crea un documento de ejemplo por colección (con valores genéricos)
node scripts/seed.mjs

# Cambia la contraseña de una cuenta de Firebase Auth
node scripts/reset-password.mjs correo@ejemplo.com nuevaContrasena
```

Otros scripts de mantenimiento en `backend/scripts/`: `clear.mjs` (limpia colecciones), `backfill-ventas.mjs` y `remove-plaintext-passwords.mjs`. Revisa su código antes de ejecutarlos: modifican o borran datos.

Para entrar a la app necesitas un usuario que exista tanto en Firebase Auth como en `users` (con `rol` y `activo: true`).

## Estructura

```
NAVI-web/                # raíz del proyecto
├── src/                  # Frontend (React)
│   ├── features/         # Un módulo por área: auth, orders, menu, inventory, ...
│   │   └── <módulo>/     # components/, context/, services/, types.ts
│   ├── components/       # Layout (sidebar, topbar) y componentes UI reutilizables
│   ├── lib/api.ts        # Cliente HTTP único (token, refresh, errores)
│   └── pages/            # Una página por sección
└── backend/
    ├── src/
    │   ├── routes/       # Endpoints de Express
    │   ├── controllers/  # Lógica de cada endpoint
    │   ├── models/       # Acceso a Firestore
    │   ├── schemas/      # Validación con zod
    │   └── middleware/   # verificarToken, requireRole, validateBody
    ├── scripts/          # Seed y utilidades de mantenimiento
    └── firestore.rules   # Reglas cerradas: solo el backend accede a Firestore
```

## Scripts útiles

| Dónde | Comando | Qué hace |
|---|---|---|
| raíz | `npm run dev` | Frontend en modo desarrollo |
| raíz | `npm run build` | Verifica tipos y genera `dist/` |
| raíz | `npm run lint` | ESLint |
| `backend/` | `npm run dev` | API en modo desarrollo |
| `backend/` | `npm start` | API sin recarga automática |

## Solución de problemas

- **"No se pudo conectar con el servidor"**: la API no está corriendo o `VITE_API_URL` apunta a otro puerto.
- **"Tu cuenta no tiene perfil en el sistema"**: falta el documento del usuario en la colección `users`.
- **Error al iniciar el backend por `serviceAccountKey.json`**: el archivo no está en `backend/` o el nombre es distinto.
