@echo off
setlocal
cd /d "%~dp0"
echo PIUWeb WebRTC com busca automatica - http://127.0.0.1:8766/
echo Abra este endereco em dois navegadores para testar as partidas.
echo Mantenha esta janela aberta. Para encerrar, pressione Ctrl+C.
echo Configuracao de rede: docs\online-matching.md
echo.
node server\online-signaling.cjs
if errorlevel 1 (
  echo.
  echo Nao foi possivel iniciar. Verifique se Node.js 20 ou superior
  echo esta instalado e se a porta configurada esta disponivel.
  pause
)
endlocal
