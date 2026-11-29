# Tasks: Gestión de Compras Avanzada

**Input**: Documentos de diseño en `specs/007-gestion-compras-avanzada/`

**Prerequisites**: `plan.md`, `spec.md`, `data-model.md`, `contracts/gestion-compras.md`, `quickstart.md`, `.specify/memory/constitution.md`

**Tests**: Incluidas. La constitución exige pruebas unitarias para la lógica y de integración para los flujos visibles. Las pruebas de cada historia se escriben antes o junto con su implementación. Las pruebas existentes se mantienen sin cambiar su intención; solo se ajustan los conteos de demostración (12→16), declarados en `spec.md`.

**Organización**: Por historia de usuario (`spec.md`), en el orden US1 a US7. Las historias US1, US2, US3 y US7 son P1; US4 y US5, P2; US6, P3.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias incompletas).
- **[Story]**: `[US1]` a `[US7]`.

## Path Conventions

- Proyecto único: `src/` y `tests/` en la raíz. Documentación: `specs/007-gestion-compras-avanzada/`.

---

## Phase 1: Setup

- [x] T001 Verificar la línea base en `main`: `npm test -- --run`, `npm run lint` y `npm run build` sin errores; registrar la cantidad de pruebas.
- [x] T002 [P] Apuntar `.specify/feature.json` a `specs/007-gestion-compras-avanzada`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: Las historias dependen de esta fase.

- [x] T003 Agregar `PERMISSIONS.REPORTS_VIEW` (`reports.view`, Administrador y Gerente) y `PERMISSIONS.BUDGETS_MANAGE` (`budgets.manage`, Administrador y Gerente) en `src/auth.js`.
- [x] T004 Agregar `areas`, `budgets` y `notificationReads` a `KEYS` en `src/purchasing-storage.js`.
- [x] T005 Agregar `estado` a `BASE_FIELDS.entity` en `src/module-config.js` (ausente = `activo`).
- [x] T006 [P] Aceptar `stock_minimo` (entero ≥ 0, por defecto 0) en `validateProductData` y `updateProduct` (`src/purchasing-storage.js`).
- [x] T007 [P] Agregar a `src/domain/purchasing.js` los errores `AREA_REQUIRED`, `AREA_NOT_FOUND`, `SUPPLIER_INACTIVE` y `BUDGET_INVALID`. `AREA_REQUIRED` se consume en `src/purchasing-storage.js` → `changeOrderStatus(orderId, 'pendiente')`, en la transición `borrador → pendiente` (T033).
- [x] T008 [P] Pruebas unitarias de la fase base en `tests/unit/purchasing-storage-007.test.js` (permisos nuevos, `KEYS`, `stock_minimo`, `estado` conservado por `updateEntity`, limpieza de demo).

**Checkpoint**: Las pruebas anteriores siguen pasando; nada visible cambia todavía.

---

## Phase 3: User Story 1 - Evaluación de proveedores (P1) 🎯 MVP

**Goal**: Ficha y tarjetas del proveedor muestran puntualidad, atraso, OC, monto y calificación A/B/C.

- [x] T009 [P] [US1] Pruebas unitarias en `tests/unit/supplier-evaluation-007.test.js`: a tiempo, atrasada, sin fecha comprometida, recepción aproximada, umbrales 90/70, «Sin datos».
- [x] T010 [US1] Implementar `receiptDateOf`, `evaluateSupplier` y `gradeFor` en `src/domain/supplier-evaluation.js`.
- [x] T011 [US1] Implementar `getSupplierEvaluation(entityId)` en `src/purchasing-storage.js` (historial indexado por orden).
- [x] T012 [US1] Agregar la sección `#supplier-evaluation` a `src/supplier-summary-view.js` y la etiqueta `.supplier-grade` a las tarjetas de proveedor en `src/app.js`, visibles solo con `reports.view` en ficha y tarjetas (la tabla comparativa de US7 es la excepción de FR-005).
- [x] T013 [P] [US1] Estilos de calificación (A verde, B ámbar, C rojo, Sin datos gris; contraste AA) en `src/styles.css`.
- [x] T014 [P] [US1] Pruebas de integración por rol en `tests/integration/evaluation-007.test.js`.
- [x] T015 [US1] Verificación de fase: `npm test -- --run` y `npm run lint`.

---

## Phase 4: User Story 7 - Comprar por producto con precios por cantidad (P1)

**Goal**: La nueva solicitud parte por el producto, compara proveedores con el precio del tramo y crea una solicitud por proveedor.

- [x] T055 [P] [US7] Pruebas unitarias en `tests/unit/price-tiers-007.test.js`: normalización sin tramos, validación (desde ≥ 1, único, tramo 1 obligatorio, precio > 0), tramo aplicable en los bordes (9, 10, 49, 50), comparación con proveedor inactivo excluido y ranking de FR-011 con monedas mixtas (CLP → moneda por defecto del proveedor → menor precio numérico en la misma moneda → calificación → nombre, sin conversión), agrupación del carrito sumando repetidos.
- [x] T056 [US7] Implementar `normalizeTiers`, `validateTiers`, `unitPriceFor`, `compareSupplierOptions` (ranking FR-011 sin conversión de moneda) y `groupCartBySupplier` en `src/domain/price-tiers.js`.
- [x] T057 [US7] **[Lista de precios]** Usar `unitPriceFor` en `applySupplierPriceList` y aceptar `tramos` en `upsertSupplierPrice`, `setProductSupplierPrices` y `createProductWithSupplierPrices`; agregar `setSupplierPriceTiers` (`src/purchasing-storage.js`). Verificar que las pruebas del `006` siguen pasando sin cambios. Esta tarea fija la lista de precios; no decide el precio guardado en la orden (T064).
- [x] T058 [US7] Implementar `getPurchaseOptions` y `createRequestsFromCart` (atómico, una solicitud por proveedor vía `savePurchaseOrder`, sin exigir `id_area` en el borrador; regla de T033) en `src/purchasing-storage.js`.
- [x] T059 [US7] Agregar tramos por proveedor al formulario de producto (`[data-action="add-tier"]`, validación por fila) en `src/product-catalog.js` e `index.html`, y mostrarlos en la ficha del proveedor (`src/supplier-summary-view.js`).
- [x] T060 [US7] Implementar `src/ui-purchase-by-product.js`: selector de modo `#purchase-mode`, búsqueda `#purchase-product-search`, cantidad `#purchase-quantity`, tabla `#purchase-options` con «Mejor precio», columna «Calificación» visible sin `reports.view` (excepción de FR-005) y `[data-action="choose-option"]`, carrito `#purchase-cart` agrupado por proveedor y `#purchase-cart-save` con aviso de los folios creados. Esta UI no incorpora selector de área: los borradores se crean sin `id_area` y el área se exige al enviar a revisión (T033/FR-018). El modo «Elegir proveedor primero» muestra el formulario existente sin cambios.
- [x] T061 [US7] **[UI]** Recalcular y mostrar el precio de la línea según el tramo al cambiar la cantidad en el modo «Elegir proveedor primero» (`renderLineProductOptions` / `addDraftLine` en `src/app.js`). Es solo una vista: el precio que se guarda lo recalcula el servidor (T064).
- [x] T062 [P] [US7] Pruebas de integración en `tests/integration/purchase-by-product-007.test.js`: comparación con dos proveedores y monedas mixtas según FR-011 (CLP → moneda por defecto del proveedor → menor precio numérico en la misma moneda → calificación → nombre, sin conversión), cambio de tramo, carrito con dos proveedores → dos solicitudes, producto sin proveedores, falla atómica, precio manipulado (SC-010) a través de los cuatro servicios de FR-033, calificación visible para el Comprador sin `reports.view` (excepción de FR-005).
- [x] T063 [US7] Verificación de fase de la UI y la lista de precios (T055–T062).
- [x] T064 [US7] **[Servidor]** Revalidar el precio en `src/purchasing-storage.js`: `savePurchaseOrder`, `replaceOrderLines`, `addPurchaseOrderLine` y `addOrUpdatePurchaseOrderLine` recalculan `precioUnitario` y `totalNeto` de cada línea mediante `applySupplierPriceList` → `unitPriceFor` desde la lista vigente del proveedor, ignorando cualquier precio o tramo enviado en el payload (FR-033/SC-010). Las pruebas unitarias de `tests/unit/gestion-dominio-007.test.js` cubren `unitPriceFor`/`priceLinesFromList` y los flujos de `tests/unit/purchasing-management-007.test.js` pasan por los cuatro servicios.

**Responsabilidades del precio por tramo (FR-033/SC-010):**

| Capa | Tareas | Responsabilidad | No hace |
|---|---|---|---|
| Lista de precios (`006`) | T056, T057, T059 | Definir los tramos y `unitPriceFor`; fijar la lista vigente | Guardar el precio de las líneas de una orden |
| UI | T060, T061 | Calcular y mostrar el tramo aplicable al usuario | Ser fuente de verdad del precio guardado |
| Servidor | T064 | Recalcular `precioUnitario` y `totalNeto` en los cuatro servicios de FR-033 | Confiar en el precio o tramo enviado por el cliente |
| Pruebas | T055, T062, T064 | Cubrir bordes del tramo, el precio recalculado en los cuatro servicios y los flujos del carrito | Sustituir la implementación del servidor |

---

## Phase 5: User Story 2 - Stock mínimo y solicitud sugerida (P1)

**Goal**: Productos bajo el mínimo en el Panel y borradores por proveedor con un clic.

- [x] T016 [P] [US2] Pruebas unitarias en `tests/unit/reorder-007.test.js`: bajo mínimo con `stock ≤ mínimo`, cantidad `2×mín − stock`, ranking FR-011 completo (CLP → moneda por defecto del proveedor → menor precio numérico en la misma moneda → calificación A > B > C > Sin datos → nombre), sin conversión de moneda, proveedor inactivo excluido, producto sin lista omitido, producto en solicitud abierta.
- [x] T017 [US2] Implementar `isBelowMinimum`, `suggestedQuantity`, `pickSupplier` y `buildSuggestedRequests` en `src/domain/reorder.js`, usando `compareSupplierOptions` de US7 para el precio del tramo cuando esté disponible y aplicando el ranking de FR-011 sin conversión de moneda.
- [x] T018 [US2] Implementar `listBelowMinimum` y `createSuggestedRequests` (atómico con snapshot de `KEYS`, vía `savePurchaseOrder`, sin exigir `id_area` en los borradores; regla de T033) en `src/purchasing-storage.js`.
- [x] T019 [US2] Agregar el campo `#product-stock-minimo` al formulario y una columna «Mínimo» a la tabla en `index.html` y `src/product-catalog.js`.
- [x] T020 [US2] Agregar la tarjeta `#insight-reorder` con `#reorder-list` y el botón `#reorder-create` (solo `documents.create`) al Panel en `index.html`, `src/ui-dashboard.js` y `src/app.js`; aviso de resultado con borradores creados y productos omitidos.
- [x] T021 [P] [US2] Pruebas de integración en `tests/integration/reorder-007.test.js` (Bodeguero ve sin botón; Comprador genera; segundo clic no duplica).
- [x] T022 [US2] Verificación de fase.

---

## Phase 6: User Story 3 - Reportes de gasto (P1)

**Goal**: Vista Reportes con agrupación, rango, tabla, gráfico y CSV.

- [x] T023 [P] [US3] Pruebas unitarias en `tests/unit/reports-007.test.js`: agrupaciones, rango, monedas separadas, «Sin área», nota por rubro, rango invertido; `toCsv` con BOM, `;` y escapado.
- [x] T024 [US3] Implementar `spendReport` y `toCsv` en `src/domain/reports.js`.
- [x] T025 [US3] Agregar `#view-reports` en `index.html` y habilitar `#nav-reports` según `reports.view` (`src/ui-shell.js`, `src/app.js`, `canAccessView`).
- [x] T026 [US3] Implementar `src/ui-reports.js`: filtros `#reports-group-by`, `#reports-from`, `#reports-to`; tabla `#reports-table`; gráfico `#reports-chart` (reutiliza `src/ui-charts.js`) con tabla accesible; estado vacío; `#reports-export`.
- [x] T027 [P] [US3] Pruebas de integración en `tests/integration/reports-007.test.js` (visibilidad por rol, cambio de agrupación, CSV generado, coherencia con la ficha del proveedor, SC-003).
- [x] T028 [P] [US3] Prueba de rendimiento con 2.000 OC (≤ 1 s) en `tests/integration/reports-007.test.js`.
- [x] T029 [US3] Verificación de fase.

---

## Phase 7: User Story 4 - Presupuesto por área (P2)

**Goal**: Áreas, presupuestos mensuales, área en la solicitud y advertencia al aprobar.

- [x] T030 [P] [US4] Pruebas unitarias en `tests/unit/budget-007.test.js`: gasto del mes solo en CLP, disponible, exceso, presupuesto 0, sin presupuesto.
- [x] T031 [US4] Implementar `monthKey`, `areaSpend` y `budgetStatus` en `src/domain/budget.js`.
- [x] T032 [US4] Implementar `loadAreas`, `saveArea`, `setAreaActive`, `loadBudgets`, `setBudget` y `getAreaBudgetForOrder` en `src/purchasing-storage.js`, con permiso `budgets.manage`.
- [x] T033 [US4] Regla única de área. `savePurchaseOrder` (`src/purchasing-storage.js`) permite guardar borradores sin `id_area` aunque haya áreas activas. La validación y aplicación de `AREA_REQUIRED` ocurren en **`src/purchasing-storage.js` → `changeOrderStatus(orderId, 'pendiente')`** (transición `borrador → pendiente`): con al menos un área activa exige un `id_area` válido —error definido en `src/domain/purchasing.js` (T007)— y lo persiste en la metadata de la orden con `upsertOrderMetadata`; sin áreas activas rige `002`. El valor validado proviene del selector `#document-area` en el submit (T034).
- [x] T034 [US4] Agregar el selector opcional `#document-area` al formulario de solicitud (`index.html`, `src/app.js`), visible en «Elegir proveedor primero» cuando hay áreas activas y oculto en «Comprar por producto» (FR-036). Para enviar a revisión, el detalle de un borrador muestra `#detail-area` (precargado con el área guardada) cuando hay áreas activas; el botón «Enviar a revisión» pasa su valor como `id_area` a `changeOrderStatus(orderId, 'pendiente', undefined, { id_area })` (T033), que aplica `AREA_REQUIRED` o `AREA_NOT_FOUND`. Sin áreas activas no se muestra y rige `002`.
- [x] T035 [US4] Implementar la pestaña «Áreas y presupuestos» (`#reports-tab-areas`, `#areas-table`, `#area-form`, `#budget-form`) en `src/ui-reports.js`, visible solo con `budgets.manage`.
- [x] T036 [US4] Mostrar `#order-budget` en el detalle (`src/purchase-order-detail.js`) para roles con `orders.approve` y agregar la advertencia al texto de confirmación de «Aprobar» en `src/app.js`.
- [x] T037 [P] [US4] Pruebas de integración en `tests/integration/budget-007.test.js`.
- [x] T038 [US4] Verificación de fase (T030–T037).
- [x] T065 [P] [US4] Prueba dedicada de `AREA_REQUIRED` en `tests/integration/budget-007.test.js`, sobre `changeOrderStatus(orderId, 'pendiente')` (T033/T034): (1) borrador sin `id_area` con áreas activas → rechazo con `AREA_REQUIRED` y la orden permanece en `borrador`; (2) envío con `#document-area` válido → `id_area` persistido en la metadata y orden en `pendiente`; (3) sin áreas activas → envío permitido sin `id_area`, según `002`. Cubre FR-018 y US4-2.

---

## Phase 8: User Story 5 - Notificaciones (P2)

**Goal**: Campana con contador y bandeja por rol, con estado de lectura por usuario.

- [x] T039 [P] [US5] Pruebas unitarias en `tests/unit/notifications-007.test.js`: avisos por rol, identificadores estables, aprobada/rechazada de los últimos 30 días, presupuesto excedido, conteo de no leídos.
- [x] T040 [US5] Implementar `notificationsFor` y `unreadCount` en `src/domain/notifications.js`, reutilizando `attentionItemsForRole` de `src/ui-dashboard.js`.
- [x] T041 [US5] Implementar `loadNotificationReads` y `markNotificationsRead` (máximo 500 por usuario) en `src/purchasing-storage.js`.
- [x] T042 [US5] Implementar `src/ui-notifications.js`: mostrar `#notifications-placeholder` con sesión, `#notifications-count`, panel `#notifications-panel` (teclado, `Escape`, `aria-expanded`), clic que marca como leído y abre el detalle, `#notifications-mark-all`.
- [x] T043 [P] [US5] Pruebas de integración en `tests/integration/notifications-007.test.js` (flujo Comprador → Gerente → Comprador; persistencia tras cerrar sesión).
- [x] T044 [US5] Verificación de fase.

---

## Phase 9: User Story 6 - Mejoras rápidas (P3)

- [x] T045 [US6] Implementar `duplicatePurchaseOrder` (precio del tramo vigente, FR-039) en `src/purchasing-storage.js` y el botón `[data-action="duplicate-order"]` en `src/purchase-order-detail.js`.
- [x] T046 [US6] Implementar `setSupplierStatus`, la acción `[data-action="toggle-supplier-status"]` en tabla y tarjetas, la etiqueta «Inactivo» y la exclusión de inactivos en el selector de solicitudes nuevas (`src/app.js`, `src/purchasing-storage.js`).
- [x] T047 [US6] Ampliar la confirmación de eliminar proveedor con la cantidad de OC y la recomendación de inactivar (`src/app.js`).
- [x] T048 [US6] Agregar `#entities-export`, `#products-export` y `#documents-export` con `toCsv` sobre las filas visibles (`src/app.js`, `src/product-catalog.js`).
- [x] T049 [P] [US6] Pruebas de integración en `tests/integration/quick-actions-007.test.js`.
- [x] T050 [US6] Verificación de fase.

---

## Phase 10: Datos de demostración y cierre

- [x] T051 Ampliar `src/purchasing-demo-data.js`: 3 áreas con presupuesto del mes (uno excedido), área en cada orden demo, `stock_minimo` en 4 productos (2 bajo el mínimo), tramos en al menos 3 precios acordados coherentes con las cantidades de las órdenes demo y fechas de recepción en el historial que den proveedores A, B y C (FR-029).
- [x] T052 [P] Prueba de integración de la demostración del 007 (FR-029, FR-030) en `tests/integration/reports-007.test.js`.
- [x] T053 [P] Documentar el 007 en `README.md` y completar `quickstart.md`.
- [x] T054 Ejecutar `npm test -- --run`, `npm run lint` y `npm run build`; recorrido manual del quickstart con capturas.

## Phase 11: Mejoras del Panel (FR-041 a FR-044)

- [x] T066 [P] Mover `#insight-attention` al inicio del Panel en `index.html`, ocultarla sin pendientes (`renderDashboardInsights` en `src/app.js`) y agregar el contraste de `.attention-reason` en modo oscuro (`src/styles.css`) (FR-041).
- [x] T067 [P] Implementar `topSuppliersBarChartSvg` en `src/ui-charts.js` y usarlo en el Top 5 del Panel (`src/app.js`) con tabla equivalente oculta; accesos rápidos en 5 columnas (FR-042, FR-044).
- [x] T068 Implementar `stockEvolution` en `src/ui-dashboard.js` y `stockEvolutionLineChartSvg` en `src/ui-charts.js`; mostrar el gráfico `#chart-stock`, su tabla `#chart-stock-table` y la nota `#chart-stock-note` en la tarjeta «Productos bajo el mínimo» (`renderReorderCard` en `src/ui-gestion.js`). Sin recepciones, solo el punto «Hoy» y la nota «Sin historial de recepciones» (FR-043).
- [x] T069 [P] Pruebas unitarias en `tests/unit/ui-dashboard-005.test.js`: barras del Top 5, reconstrucción del stock desde recepciones, y caso sin recepciones que no inventa puntos (FR-042, FR-043).

## Phase 12: Cierre de pendientes (análisis y revisión del profesor)

- [x] T070 [US4] Mover `AREA_REQUIRED` de `savePurchaseOrder` a `changeOrderStatus(orderId, 'pendiente')` en `src/purchasing-storage.js` (`areaForReview`), con persistencia atómica del área en la metadata; quitar el área del guardado del carrito (`src/app.js`, `src/ui-purchase-mode.js`) y agregar `#detail-area` al detalle (FR-018, FR-036).
- [x] T071 [P] [US7] Pruebas de T064 en `tests/unit/price-server-007.test.js`: precio enviado manipulado en `savePurchaseOrder`, `replaceOrderLines`, `addPurchaseOrderLine` y `addOrUpdatePurchaseOrderLine`, bordes 9/10/50 y totales. Se elimina la opción `skipPriceList` de `replaceOrderLines`, que permitía omitir la lista de precios (FR-033).
- [x] T072 [P] Ajustes visuales de los gráficos del Panel en `src/ui-charts.js` y `src/styles.css` (ejes, valores del eje, puntos de alerta, descripción emergente, punto único centrado, borde de «Requiere tu atención»), ya cubiertos por `tests/unit/ui-dashboard-005.test.js` (FR-042, FR-043).
- [x] T073 [P] Nombres propios para los usuarios de prueba de la demostración (`src/purchasing-demo-data.js`) y para `CONS-001` (`src/auth.js`), con README y documentos de `004` actualizados; README con la sección «Cómo entrar».

## Dependencies & Execution Order

- Phase 1 → Phase 2 → historias.
- US1, US3 y US5 dependen solo de la Phase 2 y pueden avanzar en paralelo en ramas distintas. **US2 y US7 tienen dependencia dura de US1**: no pueden implementarse ni integrarse sin `gradeFor` (FR-004), porque el paso (4) del único criterio determinista de FR-011 —calificación A > B > C > Sin datos— es obligatorio y no admite omisión ni desempate alternativo.
- US7 debe integrarse antes de US2 y US6 si se quiere que la solicitud sugerida y la duplicación usen tramos desde el inicio; si no, usan el precio único del `006` y se ajustan al integrar US7.
- T064 (revalidación en servidor) quedó integrada antes de T018, T045 y T058 para que la solicitud sugerida, la duplicación y el carrito hereden el precio correcto aunque el payload sea manipulado (FR-033/SC-010).
- US4 (áreas) debe integrarse antes de la agrupación por Área de US3 y del aviso de presupuesto de US5; mientras tanto, ambas tratan las órdenes como «Sin área» y omiten ese aviso.
- El área guardada en el borrador (`#document-area`, T034) o la elegida en `#detail-area` alimenta `changeOrderStatus(orderId, 'pendiente', undefined, { id_area })` (T033) en `src/purchasing-storage.js`; T065 verifica los tres casos de `AREA_REQUIRED`.
- US2 y US7 usan `gradeFor` de US1 para el cuarto paso del ranking de FR-011 (calificación, detrás de CLP, moneda por defecto del proveedor y precio en la misma moneda). US1 es dependencia dura de ambas: el criterio se aplica siempre completo (calificación A > B > C > Sin datos → nombre alfabéticamente menor), sin omitir pasos ni sustituir el desempate.
- Phase 11 cierra la entrega.

## Parallel Example

- Persona A: T009–T015 (US1), luego T055–T064 (US7) y T045–T050 (US6).
- Persona B: después de US1 (T009–T015), T016–T022 (US2) y luego T039–T044 (US5).
- Persona C: T030–T038 (US4) y luego T023–T029 (US3).
- US1 (T010, `gradeFor`) es prerrequisito de US2 y US7 en cualquier reparto; ninguna historia puede cerrarse con el criterio de FR-011 incompleto.

---

## Nota de implementación (2026-11-16)

Las mejoras del Panel (T066–T069, FR-041 a FR-044) se agregaron después, para documentar en el spec el commit `4afb7bc`. Todas las tareas están implementadas, incluidas T065 (`tests/integration/budget-007.test.js`) y las de la Phase 12. T064 quedó resuelta en `src/purchasing-storage.js` mediante `applySupplierPriceList` → `unitPriceFor` en los cuatro servicios de FR-033. Algunos archivos quedaron agrupados distinto a lo planificado:

| Planificado | Implementado |
|---|---|
| `src/ui-reports.js`, `src/ui-notifications.js` | `src/ui-gestion.js` (Reportes con pestañas Gasto, Evaluación de proveedores y Áreas y presupuestos; campana; tarjeta «Productos bajo el mínimo») |
| `src/ui-purchase-by-product.js` | `src/ui-purchase-mode.js` |
| Servicios en `src/purchasing-storage.js` | Persistencia en `src/purchasing-storage.js`; servicios de 007 en `src/purchasing-management.js` |
| Lógica de dominio | `src/domain/price-tiers.js`, `supplier-evaluation.js`, `reorder.js`, `budget.js`, `reports.js`, `notifications.js` |
| Pruebas por historia (`reports-007.test.js`, etc.) | `tests/unit/gestion-dominio-007.test.js`, `tests/unit/purchasing-management-007.test.js` y `tests/integration/gestion-007.test.js` |

Desviación: `budgets.manage` también se otorga al Gerente, porque `tests/unit/auth.test.js` (004) exige que Gerente y Administrador tengan los mismos permisos.

«Comprar por producto» es el modo por defecto en la aplicación real (`boot()`); las pruebas que usan `initApp()` arrancan en «Por proveedor», así que el formulario de `002`–`006` sigue cubierto sin cambios.

Incluye dos detalles pendientes del `005`: los filtros «Fecha desde/hasta» usan `dd-mm-aaaa`, y en modo oscuro el hover de filas y celdas ya no se vuelve blanco.
