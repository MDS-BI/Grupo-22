import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootPurchasingAs, createOrder, installDom, qs, submitForm } from '../helpers/purchasing-app.js';

// 007 · T065: regla única de área (FR-018) sobre changeOrderStatus(orderId, 'pendiente').

let dom;

beforeEach(() => {
  dom = installDom();
});

afterEach(() => {
  dom.window.close();
});

async function boot() {
  const ctx = await bootPurchasingAs(dom, 'ADMIN-001');
  const management = await import('../../src/purchasing-management.js');
  return { ...ctx, management };
}

function metadataOf(purchasing, orderId) {
  return purchasing.getOrderMetadata(orderId);
}

describe('007 · T065 AREA_REQUIRED al enviar a revisión', () => {
  it('(1) con áreas activas, un borrador sin área se guarda pero no pasa a revisión', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    management.saveArea({ nombre: 'Operaciones' });
    const order = createOrder(purchasing, storage, seedData);
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('borrador');
    expect(() => purchasing.changeOrderStatus(order.id, 'pendiente'))
      .toThrow(expect.objectContaining({ code: 'AREA_REQUIRED' }));
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('borrador');
    expect(metadataOf(purchasing, order.id)?.id_area).toBeFalsy();
  });

  it('(2) con un área activa válida pasa a pendiente y el área queda en la metadata', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    const area = management.saveArea({ nombre: 'Operaciones' });
    const order = createOrder(purchasing, storage, seedData);
    purchasing.changeOrderStatus(order.id, 'pendiente', undefined, { id_area: area.id_area });
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('pendiente');
    expect(metadataOf(purchasing, order.id).id_area).toBe(area.id_area);

    const saved = createOrder(purchasing, storage, seedData, { folio: 2002, id_area: area.id_area });
    purchasing.changeOrderStatus(saved.id, 'pendiente');
    expect(purchasing.getPurchaseOrderDetail(saved.id).status).toBe('pendiente');
  });

  it('rechaza un área inactiva o inexistente al enviar a revisión', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    const active = management.saveArea({ nombre: 'Operaciones' });
    const inactive = management.saveArea({ nombre: 'Finanzas' });
    management.setAreaActive(inactive.id_area, false);
    const order = createOrder(purchasing, storage, seedData);
    expect(() => purchasing.changeOrderStatus(order.id, 'pendiente', undefined, { id_area: inactive.id_area }))
      .toThrow(expect.objectContaining({ code: 'AREA_NOT_FOUND' }));
    expect(() => purchasing.changeOrderStatus(order.id, 'pendiente', undefined, { id_area: 'no-existe' }))
      .toThrow(expect.objectContaining({ code: 'AREA_NOT_FOUND' }));
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('borrador');
    expect(active.activa).not.toBe(false);
  });

  it('(3) sin áreas activas se envía sin área, como en 002', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    const area = management.saveArea({ nombre: 'Operaciones' });
    management.setAreaActive(area.id_area, false);
    const order = createOrder(purchasing, storage, seedData);
    purchasing.changeOrderStatus(order.id, 'pendiente');
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('pendiente');
    expect(metadataOf(purchasing, order.id)?.id_area).toBeFalsy();
  });

  it('en la interfaz: el detalle pide el área para enviar a revisión y la guarda', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    const area = management.saveArea({ nombre: 'Operaciones' });
    const order = createOrder(purchasing, storage, seedData);
    qs('nav-documents').click();
    qs('document-table-body').querySelector(`[data-action="view-order"][data-id="${order.id}"]`).click();
    const select = qs('detail-area');
    expect(select).not.toBeNull();

    qs('order-actions').querySelector('[data-next-status="pendiente"]').click();
    expect(qs('error-detail-area').textContent).toContain('área');
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('borrador');

    qs('detail-area').value = area.id_area;
    qs('order-actions').querySelector('[data-next-status="pendiente"]').click();
    expect(purchasing.getPurchaseOrderDetail(order.id).status).toBe('pendiente');
    expect(metadataOf(purchasing, order.id).id_area).toBe(area.id_area);
    expect(qs('detail-area')).toBeNull();
  });

  it('«Comprar por producto» no muestra el selector de área y crea borradores sin área (FR-036)', async () => {
    const { purchasing, storage, seedData, management } = await boot();
    management.saveArea({ nombre: 'Operaciones' });
    purchasing.upsertSupplierPrice({ entity_id: seedData.supplier.entity_id, id_producto: seedData.product.id_producto, precio: 1000 }, { skipAccessCheck: true });
    const mode = await import('../../src/ui-purchase-mode.js');
    mode.setDefaultPurchaseMode('product');
    qs('nav-documents').click();
    qs('document-list-new').click();
    expect(qs('document-area-field').hidden).toBe(true);

    qs('pbp-product').value = seedData.product.id_producto;
    qs('pbp-product').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    qs('pbp-options').querySelector('[data-action="pbp-add"]').click();
    qs('document-employee').value = seedData.employee.id_empleado;
    submitForm(dom, 'document-form');
    const [created] = storage.loadDocuments();
    expect(created.status).toBe('borrador');
    expect(metadataOf(purchasing, created.id)?.id_area).toBeFalsy();

    mode.setPurchaseMode('supplier');
    expect(qs('document-area-field').hidden).toBe(false);
  });
});
