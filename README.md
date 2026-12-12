# FarmaStock

Inventario de farmacia: panel web para el supervisor (Angular 20 + Material), app de almacén (Expo) y API REST sobre json-server. Laboratorio 14, IS-882 Desarrollo Web.

## Carpetas

| Carpeta | Contenido |
| --- | --- |
| `src/` | Panel web en Angular |
| `shared/` | Reglas en TypeScript y Zod que usan la web, el móvil y la API |
| `api/` | json-server con las reglas de negocio, `db.json` y sus pruebas |
| `mobile/` | App del operador en React Native (Expo) |

## Ejecutar en local

En Windows, con Node.js 24 o 22 instalado, basta con doble clic en `INICIAR.bat`. A mano:

```
npm ci
npm ci --prefix api
npm run api        # http://localhost:3000
npm start          # http://localhost:4200
```

App móvil (en el celular, usar la IP de la PC):

```
cd mobile
npm ci
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.10:3000"
npx expo start
```

## Pruebas

```
npm test -- --watch=false --browsers=ChromeHeadless
npm run test:api
```

Si la PC solo tiene Edge, antes definir `CHROME_BIN` con la ruta de `msedge.exe`.
`npm run api:seed` devuelve los datos a su estado inicial.

## Docker

```
docker compose up --build
```

Web en http://localhost:8080 y API en http://localhost:3000.

# WEB-FINAL-LABO
