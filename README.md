# Merpes E-commerce

Prueba técnica — Desarrollador Full Stack (GrupoMerpes). App móvil híbrida de e-commerce básico construida con Ionic + Angular + Cordova sobre una API en ASP.NET Core .NET 6 y PostgreSQL.

> Estado actual: **scaffolding inicial (Stage 1)**. Aún no hay funcionalidades implementadas. El documento de arquitectura completo vive en `docs/`.

## Estructura

```
merpes-ecommerce/
├── mobile/     # Ionic + Angular + TypeScript + Cordova
├── backend/    # ASP.NET Core .NET 6 (GrupoMerpes.Api)
├── docs/       # Documento de arquitectura y decisiones técnicas
├── docker-compose.yml   # PostgreSQL + API
├── .env.example
└── README.md
```

## Prerrequisitos

Node 20 (vía Volta), Angular CLI, Ionic CLI, Cordova CLI, JDK 17, Android SDK, .NET 6 SDK, Docker Desktop. Ver detalle de versiones y verificación en `docs/`.

## Próximos pasos

Este README se completará al final del desarrollo (Fase K del blueprint) con instrucciones exactas para levantar backend, frontend y generar la APK.
