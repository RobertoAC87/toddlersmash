# ToddlerSmash 🚀

Juego web para que bebés/niños pequeños aporreen el teclado, mouse o pantalla
táctil y vean animaciones, mientras papá/mamá toma un break del home office.
Incluye fondo espacial dinámico, estela del mouse, sonidos, niveles, sistema de
cadencia (combos), puntaje, récords globales, contadores en vivo, estadísticas
mundiales por país, multidioma (es/en/pt/fr) y compartir en redes.

---

## 1. Probar en tu computadora (opcional)
```bash
npm install
npm start
```
Abre http://localhost:3000

## 2. Antes de publicar — edita el PIN
En `public/index.html`, busca la sección CONFIG (arriba del `<script>`):
```js
const PIN = "1234";   // 🔒 cámbialo por tu PIN secreto de salida
```

---

## 3. Publicar paso a paso (VS Code → GitHub → Railway)

### A. Preparar en VS Code
1. Instala VS Code: https://code.visualstudio.com
2. Instala Git: https://git-scm.com/downloads (reinicia VS Code tras instalar).
3. Descomprime el proyecto y en VS Code usa **Archivo → Abrir carpeta** y elige
   la carpeta `smash-app`.
4. Abre la terminal integrada: menú **Terminal → Nueva terminal**.

### B. Subir a GitHub
1. Crea una cuenta en https://github.com
2. Crea un repositorio nuevo (botón **New**), por ejemplo `toddlersmash`.
   NO marques "Add a README" (ya tienes uno). Copia la URL que te dan.
3. En la terminal de VS Code, dentro de la carpeta del proyecto:
   ```bash
   git init
   git add .
   git commit -m "ToddlerSmash inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/toddlersmash.git
   git push -u origin main
   ```
   (Git te pedirá iniciar sesión en GitHub la primera vez.)

### C. Desplegar en Railway
1. Crea cuenta en https://railway.app (puedes entrar con tu GitHub).
2. **New Project → Deploy from GitHub repo** y elige tu repositorio.
3. Railway detecta Node automáticamente, ejecuta `npm install` y luego
   `npm start`. No necesitas configurar el puerto.
4. **Persistencia (para que récords y estadísticas no se borren):**
   - Pestaña **Variables** → agrega: `DB_PATH` = `/data/scores.json`
   - Pestaña **Settings → Volumes** → crea un volumen montado en `/data`
5. **Settings → Networking → Generate Domain.** Railway te da una URL pública
   tipo `https://toddlersmash-production.up.railway.app`.
   **Esa URL es la que compartes.** 🎉

### D. (Opcional) Dominio propio
Compra un dominio (Namecheap, GoDaddy…). En Railway **Settings → Networking →
Custom Domain**, agrega tu dominio y copia el CNAME que te indican en el panel
DNS de tu proveedor. Recomendado: poner el dominio detrás de **Cloudflare**
(gratis) para que el mapa de estadísticas por país funcione mejor (añade la
cabecera de país automáticamente).

### Actualizar el juego más adelante
Cada vez que cambies algo, en la terminal:
```bash
git add .
git commit -m "describe el cambio"
git push
```
Railway redescubre el cambio y vuelve a desplegar solo.

---

## 4. Bloqueo real para que el niño no salga
Mira la carpeta **`windows-bloqueo`** y su archivo `LEEME-bloqueo.md`:
- **iPad:** Acceso Guiado (sin instalar nada).
- **Android:** Fijar pantalla.
- **Windows:** Chrome en `--kiosk` + AutoHotkey (archivos incluidos).
Recuerda editar la URL dentro de `Iniciar-ToddlerSmash.bat` con tu dirección de
Railway.

## Idiomas y ajustes editables
- Idiomas en el objeto `I18N` de `index.html` (copiar un bloque para agregar).
- Base de contadores y países en `server.js`, objeto `SEED`.
- Multiplicador tope, dificultad de combo, etc., como constantes en `index.html`.
