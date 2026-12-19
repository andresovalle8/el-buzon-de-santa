# El Buzón de Santa // S.A.N.T.A.-OS 2026

Aplicación web de **Navidad Futurista y Tecnológica** creada para el reto *12 días con Gemini de Código Facilito powered by Google* (**Actividad 2: Tu Santa es único a través del prompt del sistema** + persistencia en la nube).

## Características principales

- **Estética Navidad Futurista & Tecnológica**: panel glassmórfico en modo oscuro polar, guirnalda superior de fibra óptica neón, aurora boreal animada, nieve cuántica con constelaciones en `<canvas>` y animación de transmisión hacia la Estación Orbital del Polo Norte (`CLAUS-9`).
- **Personalidad única via System Prompt (`S.A.N.T.A.-OS`)**: definido en [`system-prompt.js`](./system-prompt.js) y documentado en [`SYSTEM_PROMPT.md`](./SYSTEM_PROMPT.md). Incluye modal integrado dentro de la app para inspeccionar y copiar el prompt con un clic.
- **Motor dual de respuestas**:
  - **S.A.N.T.A.-OS Local** (activo por defecto, instantáneo y sin requerir llaves).
  - **Google Gemini API en vivo (opcional)** usando exactamente el mismo `system_instruction` (la API key solo se guarda en el navegador del usuario, nunca en el repositorio).
- **Gestión de cartas en la nube con Firebase Cloud Firestore**:
  - Persistencia en tiempo real (`onSnapshot`) en la colección `cartas_santa`.
  - Fallback transparente a `localStorage` mientras se configuran las credenciales.
  - Búsqueda, filtros por estado (`Recibida`, `En taller`, `Lista`), cambio de estado sincronizado, exportación a JSON, eliminación individual y vaciado con confirmación inline.
- **Sin paso de compilación**: HTML, CSS y módulos ES nativos (listo para GitHub Pages, Firebase Hosting, Netlify o Vercel).

## Estructura del proyecto

```text
el-buzon-de-santa/
├── index.html            # Interfaz principal y modales (System Prompt, Nube/IA)
├── styles.css            # Diseño futurista tecnológico (responsive + reduced motion)
├── app.js                # Lógica de UI, animaciones, filtros y modales
├── system-prompt.js      # System Prompt de S.A.N.T.A.-OS + motor local/Gemini
├── data-service.js       # Adaptador Cloud Firestore + fallback localStorage
├── firebase-config.js    # Plantilla de configuración web de Firebase
├── firestore.rules       # Reglas de seguridad recomendadas para Cloud Firestore
├── firebase.json         # Configuración para Firebase Hosting + Firestore
├── .firebaserc.example   # Ejemplo de enlace a proyecto Firebase
├── SYSTEM_PROMPT.md      # System Prompt listo para entregar en el formulario
└── README.md             # Documentación y guía de despliegue
```

## Cómo ejecutar en local

Como usa módulos ES (`type="module"`), ábrelo con cualquier servidor HTTP local:

```powershell
# Opción 1: Python
python -m http.server 8080

# Opción 2: Node
npx serve .
```

Luego visita `http://localhost:8080`.

## Conectar con Firebase Cloud Firestore

1. Ve a [Firebase Console](https://console.firebase.google.com/) y crea un proyecto (por ejemplo `buzon-santa-2026`).
2. En **Compilación → Firestore Database**, crea la base de datos y aplica las reglas de [`firestore.rules`](./firestore.rules).
3. En **Configuración del proyecto → Tus apps**, registra una App Web (`</>`) y copia tu objeto `firebaseConfig`.
4. Pégalo en [`firebase-config.js`](./firebase-config.js) (o pruébalo al instante desde el botón **Nube / IA** dentro de la aplicación).

## Subir a GitHub y publicar en vivo

```powershell
# 1. Crea un repositorio público en GitHub llamado "el-buzon-de-santa"
# 2. Enlaza y sube tus cambios:
git remote add origin https://github.com/TU_USUARIO/el-buzon-de-santa.git
git branch -M main
git push -u origin main
```

### Opción A: GitHub Pages (gratis en 1 minuto)
1. En tu repositorio ve a **Settings → Pages**.
2. En *Source*, elige **Deploy from a branch** → `main` / `/ (root)`.
3. Tu URL quedará en `https://TU_USUARIO.github.io/el-buzon-de-santa/`.

### Opción B: Firebase Hosting
```powershell
Copy-Item .firebaserc.example .firebaserc
# Edita .firebaserc con tu projectId real
npm install -g firebase-tools
firebase login
firebase deploy
```

## Entregables para el formulario de Código Facilito

- **URL de tu proyecto en vivo**: `https://...` *(completar tras desplegar)*
- **System Prompt de tu Santa**: Ver [`SYSTEM_PROMPT.md`](./SYSTEM_PROMPT.md) o el botón **System Prompt** en la app.
- **Código en GitHub**: `https://github.com/TU_USUARIO/el-buzon-de-santa` *(completar tras subir)*
- **Servicio de datos utilizado**: `Firebase Cloud Firestore` (Google Cloud) — colección `cartas_santa`.
