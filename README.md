# frontend-agronomia

Pantallas del módulo de **gestión agronómica** (ERP del cultivo de guanábana)
del proyecto de titulación de García Palma Jandry Jenner. Next.js 16 +
Tailwind 4.

## Cómo encaja con los demás proyectos

Este proyecto **no tiene login ni menú propios**. Se muestra incrustado
(iframe) dentro de **frontend-login**, igual que el módulo Usuarios:

| Ruta en frontend-login | Página de este proyecto |
|------------------------|-------------------------|
| `/dashboard` (inicio) | `/inicio`: panel de decisiones rápidas, o «Mis tareas» del estudiante |
| `/dashboard/agronomia/calendario` | `/calendario` |
| `/dashboard/agronomia/lotes` | `/lotes` |
| `/dashboard/agronomia/insumos` | `/insumos` |
| `/dashboard/agronomia/cursos` | `/cursos` |
| `/dashboard/agronomia/recomendaciones` | `/recomendaciones` |
| `/dashboard/agronomia/reportes` | `/reportes` |

frontend-login le entrega la sesión y el tema por `postMessage`
(`components/sesion.tsx`); el token vive solo en memoria. Si se abre
directamente, redirige al sistema principal. Los datos vienen de
**backend-agronomia**.

## Instalación

```bash
yarn install
cp .env.example .env
yarn dev           # http://localhost:3004
```

En frontend-login agrega `NEXT_PUBLIC_AGRONOMIA_URL=http://localhost:3004` y
entra siempre por `http://localhost:3000`.
