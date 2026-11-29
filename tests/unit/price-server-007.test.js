import { beforeEach, describe, expect, it } from 'vitest';
import { addEntity } from '../../src/storage.js';
import { clearSession, ensureDefaultUsers, login } from '../../src/auth.js';
import { PURCHASING_CONFIG, normalizeConfig, setActiveConfig } from '../../src/module-config.js';
import * as storage from '../../src/purchasing-storage.js';

// 007 · T064 / FR-033: los cuatro servicios que guardan líneas recalculan el precio con el tramo
// vigente e ignoran el precio enviado, incluso en los bordes del tramo (9 y 10 unidades).

function installMemoryStorage() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    clear: () => data.clear(),
    key: index => [...data.keys()][index] ?? null,
    get length() { return data.size; }
  };
}

let seed;

beforeEach(() => {
  installMemoryStorage();
  setActiveConfig(normalizeConfig(PURCHASING_CONFIG).config);
  clearSession();
  ensureDefaultUsers();
  login('ADMIN-001');
  const category = storage.addCategory({ nombre: 'Insumos' });
  const supplier = addEntity({ name: 'Proveedor Uno', code: '12.345.678-5', origin: 'Nacional', category: 'Insumos', paymentTerms: 'Contado' });
  const employee = storage.addEmployee({ nombre: 'Rocío Medina' });
  const tramos = [{ desde: 1, precio: 1000 }, { desde: 10, precio: 950 }, { desde: 50, precio: 900 }];
  const lapiz = storage.createProductWithSupplierPrices(
    { nombre: 'Lápiz', unidad_medida: 'unidad', stock: 0, id_categoria: category.id_categoria },
    [{ entity_id: supplier.entity_id, precio: 1000, tramos }]
  );
  const goma = storage.createProductWithSupplierPrices(
    { nombre: 'Goma', unidad_medida: 'unidad', stock: 0, id_categoria: category.id_categoria },
    [{ entity_id: supplier.entity_id, precio: 500, tramos: [{ desde: 1, precio: 500 }, { desde: 10, precio: 450 }] }]
  );
  seed = { supplier, employee, lapiz, goma };
});

function newOrder(lines) {
  return storage.savePurchaseOrder({
    entityId: seed.supplier.entity_id,
    id_empleado: seed.employee.id_empleado,
    endDate: '2099-01-01',
    lines
  });
}

function priceOf(orderId, productId) {
  return storage.getLinesForOrder(orderId).find(line => line.id_producto === productId).costo_unitario;
}

describe('007 · T064 precio recalculado en el servidor', () => {
  it('savePurchaseOrder ignora el precio enviado y aplica el tramo (9 → 1.000; 10 → 950; 50 → 900)', () => {
    expect(priceOf(newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 9, costo_unitario: 1 }]).id, seed.lapiz.id_producto)).toBe(1000);
    expect(priceOf(newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 10, costo_unitario: 1 }]).id, seed.lapiz.id_producto)).toBe(950);
    expect(priceOf(newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 50, costo_unitario: 99999 }]).id, seed.lapiz.id_producto)).toBe(900);
  });

  it('replaceOrderLines recalcula al cruzar el borde del tramo', () => {
    const order = newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 1 }]);
    storage.replaceOrderLines(order.id, [{ id_producto: seed.lapiz.id_producto, cantidad: 10, costo_unitario: 1 }]);
    expect(priceOf(order.id, seed.lapiz.id_producto)).toBe(950);
    storage.replaceOrderLines(order.id, [{ id_producto: seed.lapiz.id_producto, cantidad: 9, costo_unitario: 1 }]);
    expect(priceOf(order.id, seed.lapiz.id_producto)).toBe(1000);
  });

  it('addPurchaseOrderLine ignora el precio enviado', () => {
    const order = newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 1 }]);
    storage.addPurchaseOrderLine({ id_orden_compra: order.id, id_producto: seed.goma.id_producto, cantidad: 10, costo_unitario: 1 });
    expect(priceOf(order.id, seed.goma.id_producto)).toBe(450);
  });

  it('addOrUpdatePurchaseOrderLine recalcula al agregar y al cambiar la cantidad', () => {
    const order = newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 1 }]);
    storage.addOrUpdatePurchaseOrderLine(order.id, { id_producto: seed.goma.id_producto, cantidad: 9, costo_unitario: 1 });
    expect(priceOf(order.id, seed.goma.id_producto)).toBe(500);
    storage.addOrUpdatePurchaseOrderLine(order.id, { id_producto: seed.goma.id_producto, cantidad: 10, costo_unitario: 1 });
    expect(priceOf(order.id, seed.goma.id_producto)).toBe(450);
  });

  it('los totales de la orden usan el precio recalculado', () => {
    const order = newOrder([{ id_producto: seed.lapiz.id_producto, cantidad: 10, costo_unitario: 1 }]);
    expect(storage.getPurchaseOrderDetail(order.id).totals.neto).toBe(9500);
  });
});
