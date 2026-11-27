# Estética Vela (Sant Celoni)

Web del centro de estética Vela en Sant Celoni. Cliente recurrente de Agutidesigns (mismo cliente que la Clínica Dental Vela-Segalà).

## Dónde está publicada
- https://www.esteticavela.com (proyecto de Vercel `estetica-santceloni`)

## Tecnología
- React + Vite + Tailwind + Framer Motion. Web estática, sin base de datos.

## Estructura
- `src/pages/`: páginas. `src/components/`: componentes. `src/data/`: textos, tratamientos y precios.

## Cómo se publica un cambio
1. Haz el cambio en la rama `main` (o en una rama y luego fusiónala).
2. Antes de subir, comprueba que compila: `npm install` y `npm run build`.
3. Al subir a `main`, Vercel publica solo en 1-2 minutos (proyecto `estetica-santceloni`). No hace falta tocar nada más.
4. Cuando termines, dile a Alejandro qué has cambiado y en qué URL puede verlo.

## Reglas para trabajar aquí
- Responde siempre en español, claro y sin tecnicismos innecesarios: Alejandro no es programador.
- Las claves (Stripe, Supabase, APIs) viven en las variables de entorno de Vercel. Nunca las escribas en el código ni las subas a GitHub.
- Pregunta antes de: borrar contenido, cambiar precios o pagos, tocar la base de datos, cambiar dominios o variables de Vercel, o enviar algo al cliente.
- Cambios de texto, imágenes, colores o secciones: hazlos directamente.
- Este repositorio es de un cliente de Agutidesigns (Alejandro "Guti"). No mezcles nada de otros clientes.
