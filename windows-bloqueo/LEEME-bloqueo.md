# Bloqueo real — ToddlerSmash

La página web evita salidas accidentales **dentro** del navegador, pero no
puede impedir por sí sola que el niño salga con Alt+Tab o la tecla Windows.
Para un bloqueo de verdad se usa una "jaula" del sistema operativo. Aquí están
las tres plataformas.

## 📱 iPad — Acceso Guiado (lo más fácil, sin instalar nada)

1. Ajustes → Accesibilidad → Acceso Guiado → actívalo.
2. Define un código (Configuración de código).
3. Abre el juego en Safari, ponlo en pantalla completa.
4. Pulsa **tres veces** el botón lateral (o el de inicio).
5. Toca "Iniciar". El iPad queda bloqueado en esa pantalla.
6. Para salir: triple clic otra vez + tu código.

## 🤖 Android — Fijar pantalla

1. Ajustes → Seguridad → "Fijar apps / Fijar pantalla" → actívalo.
   (En Samsung también existe "Espacio infantil / Kids Mode".)
2. Abre el juego en Chrome.
3. Abre la vista de apps recientes y pulsa el icono de la app → "Fijar".
4. Para salir: mantén pulsados Atrás + Inicio (varía por modelo) + PIN.

## 🪟 Windows — Chrome en kiosco + AutoHotkey

Esto bloquea Alt+Tab, tecla Windows, Alt+F4, etc.

1. Instala **AutoHotkey v2** desde https://www.autohotkey.com (botón "Download").
2. Copia esta carpeta `windows-bloqueo` a tu PC (por ejemplo al Escritorio).
3. Abre `Iniciar-ToddlerSmash.bat` con el Bloc de notas y cambia la línea:
   ```
   set URL=https://CAMBIA-ESTO.up.railway.app
   ```
   por la dirección real de tu juego publicado en Railway.
4. Guarda. Haz **doble clic** en `Iniciar-ToddlerSmash.bat`.
   - Se activa el bloqueo de teclas (icono verde "H" junto al reloj).
   - Chrome abre el juego a pantalla completa.
5. **Para salir:** presiona **Ctrl + Shift + Q** (cierra el bloqueo) y luego
   cierra Chrome con Alt+F4 (ya estará desbloqueado), o simplemente vuelve a
   pulsar Ctrl+Shift+Q.

### Notas Windows
- **Ctrl+Alt+Supr no se puede bloquear**: Windows lo reserva por seguridad.
  Es la válvula de escape del sistema; un niño rara vez la usa.
- Si Chrome está en otra ruta, edita la variable `CHROME` dentro del .bat.
- También sirve Microsoft Edge: cambia `chrome.exe` por `msedge.exe` y la ruta.

## Recomendación general
- Tablet/iPad → usa el bloqueo nativo (más simple y total).
- PC vieja dedicada → deja el .bat configurado y hasta puedes ponerlo para que
  arranque solo al encender (carpeta Inicio de Windows).
