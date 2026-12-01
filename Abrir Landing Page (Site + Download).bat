@echo off
chcp 65001 >nul
title Elefante Control — Landing Page Oficial (http://localhost:8080)
cd /d "%~dp0"
node "%~dp0server-landing.mjs"
pause
