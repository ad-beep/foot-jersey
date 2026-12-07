import { describe, it, expect } from 'vitest';
import { toSupplierOrder, templateMessage } from './supplier-agent';

const order = {
  orderNumber: 412,
  items: [
    { teamName: 'Real Madrid Home 25/26', size: 'L', quantity: 2, imageUrl: 'https://img/x.jpg',
      customization: { customName: 'MBAPPE', customNumber: '10', hasPatch: true, patchText: 'UCL', hasPants: false, isPlayerVersion: true } },
    { teamName: 'Maccabi Haifa Away', size: 'M', quantity: 1, customization: { customName: '', customNumber: '', hasPatch: false, patchText: '', hasPants: true, isPlayerVersion: false } },
  ],
  shippingInfo: { name: 'Dana', phone: '050', street: 'Herzl 1', city: 'Haifa', zip: '1', country: 'IL' },
};

describe('supplier agent', () => {
  it('maps every customization', () => {
    const so = toSupplierOrder(order, false);
    expect(so.lines[0]).toMatchObject({ team: 'Real Madrid Home 25/26', size: 'L', quantity: 2, name: 'MBAPPE', number: '10', patch: 'UCL', playerVersion: true });
    expect(so.lines[1]).toMatchObject({ pants: true, playerVersion: false });
    expect(so.lines[1].name).toBeUndefined();
  });
  it('leaves the customer address out unless asked', () => {
    expect(toSupplierOrder(order, false).shipTo).toBeUndefined();
    expect(templateMessage(toSupplierOrder(order, false))).not.toContain('Herzl');
    expect(templateMessage(toSupplierOrder(order, true))).toContain('Herzl 1, Haifa');
  });
  it('template lists the order code, sizes and extras', () => {
    const t = templateMessage(toSupplierOrder(order, false));
    expect(t).toContain('FJ-412');
    expect(t).toContain('size L x2');
    expect(t).toContain('PLAYER version');
    expect(t).toContain('name "MBAPPE"');
    expect(t).toContain('+ shorts');
    expect(t).toContain('https://img/x.jpg');
  });
});
