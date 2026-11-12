# Cómo probar

## 1. Entorno local (sin tocar Neon)

Necesitás dos terminales, desde la raíz del proyecto (PowerShell):

```powershell
# Terminal 1: API de demostración local (base embebida, no usa Neon ni tu .env)
npm --prefix Backend run dev:security-demo

# Terminal 2: frontend, siempre en el puerto 5174
npm --prefix Frontend run dev -- --port 5174 --strictPort
```

- Creá `Frontend/.env.local` con una sola línea: `VITE_API_URL=http://localhost:3001` (el archivo está ignorado por git).
- Abrí **http://localhost:5174**. Usá siempre ese puerto: la API de demostración solo acepta ese origen y bloquea los demás (se vería «No se pudo conectar con el servidor»).
- Iniciá sesión con `demo.root`. La contraseña está en `Backend/.local/security-demo-development/credentials.json`, campo `password`. **No la pegues** en chats, capturas ni reportes.
- `demo.root` es **superadmin**: ve todos los módulos aunque los permisos nuevos (`cobros.*`, `finanzas.*`, `servicio.*`) todavía no existan en Backend. Una cuenta que no sea superadmin **no verá** esos módulos hasta que Backend los defina.

> Si algo no arranca, consultá el README del repositorio. Si el puerto 5174 está ocupado, cerrá el proceso anterior en lugar de cambiar de puerto.

## 2. Qué es la «demostración»

| Aspecto | Comportamiento |
|---|---|
| Cuándo aparece | Cuando la API responde que la ruta del módulo no existe (`404 NOT_FOUND «Ruta no encontrada»`) y solo en desarrollo |
| Cómo se ve | Insignia **«Datos de demostración»** en cada pantalla del módulo |
| Qué guarda | Todo queda en **memoria del navegador**. Nada se envía al servidor |
| Aviso al guardar | Toast **«Modo demostración: no se guardó en el servidor»**. Nunca debe decir «guardado» |
| Reinicio | **F5** (recargar) y **cambiar de junta** vuelven los datos al estado inicial |
| Entre pantallas | Los cambios se conservan al navegar: un pago en Caja aparece en el Libro, en Morosos y en los Informes |
| Errores reales | Un error 401/403/5xx o de red **no** activa la demostración: se muestra el error y «Reintentar» |
| Producción | La demostración no existe en una compilación de producción |

## 3. Los datos dependen de la fecha

Los datos de ejemplo se generan **a partir de «hoy»** (últimos 10 meses). Los valores concretos de los documentos están calculados para el **12 de noviembre de 2026**. Reglas para leerlos:

- **Antes del día 15 del mes** (vencimiento de la mensualidad): el cargo del mes en curso todavía no está vencido. **Después del 15**, ese cargo cuenta como vencido: en Cargos «Vencidos» pasa de 10 cargos / L 1,130.00 a **14 / L 1,520.00** y Morosos de 4 a **5 conexiones**.
- **Cambio de mes**: se desplazan los períodos, los números de recibo y la antigüedad de los pagos por verificar. Por eso los documentos identifican las filas por **código de conexión** (A0052, A0071…) y no por número de recibo.
- **Finanzas** (saldos, libro, informes) coincide con los documentos entre el **12 y el 27 de noviembre de 2026**; después se suman gastos del mes (salario del día 28).
- Si probás en otra fecha, validá las **reglas** y las **relaciones** (por ejemplo, «ingresos del informe = ingresos del libro») en lugar de los importes exactos. Si necesitás los valores de otra fecha, pedíselos al equipo de Frontend.

## 4. Cómo reportar un defecto (RULES §9)

Un defecto se reporta al **carril dueño** (Frontend o Backend); QA no lo corrige en código de producto. Incluí:

1. **Pantalla y ruta** (por ejemplo, «Cobros · Caja», `/cobros/caja`).
2. **Pasos** para reproducirlo, con los datos usados (códigos de conexión, importes, filtros).
3. **Esperado** (citá el criterio de aceptación, por ejemplo `COB-CAJ-04`) y **obtenido**.
4. **Evidencia**: captura o texto del mensaje.
5. **Entorno**: navegador, ancho de pantalla, tema claro u oscuro, fecha en que probaste.
6. Si el problema desaparece al recargar o es de datos de demostración, indicalo.

## 5. Pruebas transversales (aplican a **toda** pantalla nueva)

| ID | Qué verificar | Esperado |
|---|---|---|
| TRV-01 | Estados de carga | Aparece un indicador «Cargando…»; no hay pantalla en blanco |
| TRV-02 | Estado vacío | Mensaje claro («Ningún … coincide con los filtros» o «Todavía no hay …»), no una tabla vacía sin texto |
| TRV-03 | Error y reintento | Con la API apagada o devolviendo error: mensaje + botón **Reintentar**; los datos falsos **no** aparecen |
| TRV-04 | Sin permiso | Con una cuenta sin el permiso: «No tenés permisos para ver … en la junta seleccionada» |
| TRV-05 | Doble envío | Pulsar dos veces «Guardar»/«Registrar» crea **un solo** registro; el botón queda bloqueado mientras guarda |
| TRV-06 | Error de formulario | Ante un error de validación el drawer **conserva** lo escrito y muestra la causa |
| TRV-07 | Teclado | Se llega a filtros, tabla, botones y drawers con Tab; **Esc** cierra el drawer; el foco no se pierde |
| TRV-08 | Lector de pantalla | Botones de solo icono tienen nombre accesible (texto oculto); los campos tienen etiqueta; los estados se anuncian |
| TRV-09 | Móvil | A ancho de teléfono no hay desbordes de la página; las tablas se desplazan dentro de su tarjeta |
| TRV-10 | Tema oscuro | Todos los textos (rojo de alerta, ámbar, verde) se leen con contraste suficiente |
| TRV-11 | Cambio de junta | Al cambiar de junta **no** quedan datos ni drawers de la anterior |
| TRV-12 | Recarga | F5 devuelve la demostración al estado inicial |
| TRV-13 | Importes | Siempre con símbolo `L`, separador de miles y **dos decimales** (`L 1,520.00`); nunca `NaN` ni decimales de más |
| TRV-14 | Fechas | Formato `dd/mm/aaaa`; las horas, en la hora de Honduras (UTC−6) |
| TRV-15 | Menú lateral | Cada módulo se despliega en línea como lista; el módulo y la pantalla actuales se ven marcados |

## 6. Evidencia

Para cada criterio probado registrá: pasos, datos usados, resultado esperado y obtenido, y captura cuando aplique (RULES §9.2). Probá siempre el camino feliz **y** los negativos: sin permiso, datos inválidos, doble envío (RULES §9.3).
