; ==========================================================
;  ToddlerSmash - Bloqueo de teclado para Windows (AutoHotkey v2)
; ==========================================================
;  Desactiva las teclas con las que un niño podria salir del juego
;  (Alt+Tab, tecla Windows, Alt+F4, etc.) MIENTRAS el navegador
;  en modo kiosco esta en primer plano.
;
;  SALIR DEL BLOQUEO: presiona  Ctrl + Shift + Q
;
;  Requisitos:
;   1. Instala AutoHotkey v2 desde https://www.autohotkey.com
;   2. Haz doble clic en este archivo para activarlo (icono verde "H"
;      junto al reloj). Vuelve a usarlo o usa Ctrl+Shift+Q para salir.
; ==========================================================

#Requires AutoHotkey v2.0
#SingleInstance Force

; --- Combinacion secreta para SALIR del bloqueo y cerrar el script ---
^+q::ExitApp        ; Ctrl + Shift + Q

; --- Teclas bloqueadas (no haran nada mientras el script este activo) ---
LWin::return        ; tecla Windows izquierda
RWin::return        ; tecla Windows derecha
!Tab::return        ; Alt + Tab
!Esc::return        ; Alt + Esc
!F4::return         ; Alt + F4 (cerrar ventana)
#Tab::return        ; Win + Tab (vista de tareas)
^Esc::return        ; Ctrl + Esc (abre menu inicio)
AppsKey::return     ; tecla de menu contextual

; Nota: Ctrl+Alt+Supr NO se puede bloquear (Windows lo reserva por
; seguridad). No hay forma de desactivarlo desde un script, y esta
; bien: es la valvula de escape del sistema. Un nino rara vez la pulsa.
