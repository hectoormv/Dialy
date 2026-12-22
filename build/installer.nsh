; Personaliza el instalador que genera electron-builder: solo para el usuario actual
; (no pide permisos de administrador) y con una página de opciones propia.

!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Var opEscritorio
  Var opInicio
  Var opActualizar
  Var cbEscritorio
  Var cbInicio
  Var cbActualizar

  !define MUI_FINISHPAGE_TITLE "Dialy ya está instalada"
  !define MUI_FINISHPAGE_TEXT "La tienes en el menú Inicio. Los ajustes los puedes cambiar cuando quieras desde la ruedita."
  !define MUI_FINISHPAGE_RUN_TEXT "Abrir Dialy ahora"

  !macro customInit
    StrCpy $opEscritorio 1
    StrCpy $opInicio 0
    StrCpy $opActualizar 1
  !macroend

  !macro customWelcomePage
    !define MUI_WELCOMEPAGE_TITLE "Te damos la bienvenida a Dialy"
    !define MUI_WELCOMEPAGE_TEXT "Tu calendario y agenda para Windows: tareas con emoticonos y colores, las horas de cada día, listas para ir tachando y cómo te ha ido el día.$\r$\n$\r$\nEste asistente la instalará en tu ordenador en un momento."
    !insertmacro MUI_PAGE_WELCOME
  !macroend

  !macro customPageAfterChangeDir
    Page custom paginaOpciones guardarOpciones

    Function paginaOpciones
      ${If} ${isUpdated}
        Abort
      ${EndIf}
      !insertmacro MUI_HEADER_TEXT "Opciones" "Elige cómo quieres usar Dialy. Luego se puede cambiar."
      nsDialogs::Create 1018
      Pop $0
      ${If} $0 == error
        Abort
      ${EndIf}
      ${NSD_CreateCheckbox} 0 10u 100% 14u "Crear acceso directo en el escritorio"
      Pop $cbEscritorio
      ${NSD_SetState} $cbEscritorio $opEscritorio
      ${NSD_CreateCheckbox} 0 32u 100% 14u "Iniciar Dialy con Windows"
      Pop $cbInicio
      ${NSD_SetState} $cbInicio $opInicio
      ${NSD_CreateCheckbox} 0 54u 100% 14u "Actualizar automáticamente"
      Pop $cbActualizar
      ${NSD_SetState} $cbActualizar $opActualizar
      nsDialogs::Show
    FunctionEnd

    Function guardarOpciones
      ${NSD_GetState} $cbEscritorio $opEscritorio
      ${NSD_GetState} $cbInicio $opInicio
      ${NSD_GetState} $cbActualizar $opActualizar
    FunctionEnd
  !macroend

  ; Dialy lee este archivo la primera vez que se abre y luego lo borra.
  ; En las actualizaciones no se toca nada, para respetar los ajustes.
  !macro customInstall
    ${IfNot} ${isUpdated}
    ${AndIfNot} ${Silent}
      CreateDirectory "$APPDATA\Dialy"
      WriteINIStr "$APPDATA\Dialy\instalador.ini" "opciones" "inicio" "$opInicio"
      WriteINIStr "$APPDATA\Dialy\instalador.ini" "opciones" "autoUpd" "$opActualizar"
      ${If} $opEscritorio == 0
        Delete "$newDesktopLink"
      ${EndIf}
    ${EndIf}
  !macroend
!endif

!macro customUnInstall
  ${IfNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Dialy"
  ${EndIf}
!macroend
