import { expect, Page, test } from '@playwright/test';

const product = {
  id: 'product-1', slug: 'led-work-light', name: '20W LED Work Light',
  description: 'Portable work light', category: 'lighting', price: 129900,
  compare_at_price: 149900, stock: 0, weight: 850, length_cm: 24, width_cm: 18, height_cm: 12, gst_percent: 18, hsn_code: '9405', sku: 'LGT-WORK-20W',
  is_active: true, thumbnail: '', images: [], tags: [], advance_percent: 20,
};

async function mockAdminApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/api\/v1/, '');
    const method = request.method();
    const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });

    if (path === '/admin/auth/login' && method === 'POST') return json({ token: 'admin-token', admin: { email: 'admin@example.com', name: 'Store Admin' } });
    if (path === '/admin/stats') return json({ total_users: 3, total_orders: 2, total_products: 1, total_revenue: 129900 });
    if (path === '/admin/analytics/revenue') return json({ total_revenue: 129900, total_paid_orders: 1, avg_order_value: 129900, daily_revenue: [{ date: '2026-11-14', revenue: 129900, orders: 1 }], status_breakdown: { confirmed: 1 }, payment_breakdown: { paid: 1 }, top_products: [{ name: product.name, quantity: 1 }] });
    if (path === '/admin/products' && method === 'GET') return json({ products: [product], total: 1, page: 1, total_pages: 1 });
    if (path === '/admin/products/product-1' && method === 'PUT') return json({ message: 'Product updated' });
    if (path === '/admin/products/export-csv' && method === 'GET') return route.fulfill({ status: 200, contentType: 'text/csv', headers: { 'Content-Disposition': 'attachment; filename=products.csv' }, body: 'name,stock\n20W LED Work Light,0\n' });
    if (path === '/categories/tree') return json({ categories: [{ id: 'cat-1', name: 'Lighting', slug: 'lighting', level: 1, is_active: true, children: [] }] });
    if (path === '/admin/orders' && method === 'GET') return json({ orders: [{ id: 'order-1', order_number: 'ORD-20001', status: 'confirmed', payment_status: 'paid', payment_plan: 'full', total: 129900, advance_amount: 129900, cod_amount: 0, refund_amount: 0, created_at: '2026-11-14T10:00:00Z', items: [{ product_id: product.id, name: product.name, quantity: 1, price: product.price }], shipping_address: { name: 'A Customer', phone: '9999999999', line1: '10 Market Road', city: 'Faridabad', state: 'Haryana', pincode: '121003' } }], total: 1 });
    if (path === '/admin/orders/order-1' && method === 'GET') return json({ id: 'order-1', order_number: 'ORD-20001', status: 'confirmed', payment_status: 'paid', payment_plan: 'full', payment_id: 'pay_1', total: 129900, advance_amount: 129900, cod_amount: 0, refund_amount: 0, created_at: '2026-11-14T10:00:00Z', items: [{ product_id: product.id, name: product.name, quantity: 1, price: product.price }], shipping_address: { name: 'A Customer', phone: '9999999999', line1: '10 Market Road', city: 'Faridabad', state: 'Haryana', pincode: '121003' } });
    if (path === '/admin/orders/order-1/refund-eligibility' && method === 'GET') return json({ eligible: true, reason: 'cancelled order', online_refundable: 129900, cod_refundable: 0, invoice_required: false });
    if (path === '/admin/orders/order-1/refund' && method === 'POST') return json({ message: 'Refund processed', refund_id: 'rfnd_1', refund_amount: 129900 });
    if (path === '/admin/orders/order-1/push-shipmozo' && method === 'POST') return json({ status: 'awaiting_courier', provider_order_id: 'SMZ-1', message: 'Order pushed to Shipmozo' }, 201);
    if (path === '/admin/reviews' && method === 'GET') return json({ reviews: [{ id: 'review-1', product_id: product.id, user_name: 'A Customer', rating: 4, comment: 'Useful on site', is_verified: true, is_approved: false }] });
    if (path === '/admin/reviews/review-1/approve' && method === 'PUT') return json({ message: 'Review approval updated' });
    if (path === '/admin/returns' && method === 'GET') return json({ return_requests: [{ id: 'return-1', order_id: 'order-1', user_id: 'user-1', type: 'return', status: 'requested', comment: 'Damaged', items: [{ product_id: product.id, qty: 1, reason: 'Damaged' }], created_at: '2026-11-14T10:00:00Z' }] });
    if (path === '/admin/returns/return-1' && method === 'PUT') return json({ message: 'Return request updated', status: 'approved' });
    if (path === '/admin/contact-messages' && method === 'GET') return json({ contact_messages: [{ id: 'message-1', name: 'A Customer', email: 'customer@example.com', phone: '', subject: 'Product question', message: 'Does this include a cable?', status: 'open', created_at: '2026-11-14T10:00:00Z' }] });
    if (path === '/admin/contact-messages/message-1' && method === 'PUT') return json({ message: 'Contact message updated', status: 'resolved' });
    if (path === '/admin/users' && method === 'GET') return json({ users: [{ id: 'user-1', name: 'A Customer', email: 'customer@example.com', phone: '9999999999', created_at: '2026-11-14T10:00:00Z' }] });
    if (path === '/admin/feature-flags' && method === 'GET') return json({ flags: { website_maintenance: false } });
    if (path === '/admin/feature-flags/website_maintenance' && method === 'PUT') return json({ key: 'website_maintenance', enabled: request.postDataJSON().enabled });
    if (path === '/admin/feature-flags' && method === 'POST') return json({ key: request.postDataJSON().key, enabled: false }, 201);
    if (path === '/admin/coupons' && method === 'GET') return json({ coupons: [] });
    if (path === '/admin/ops/status' && method === 'GET') return json({ service: 'ecom-core-service', environment: 'production', configuration: [{ name: 'payment', required: true, ready: true, detail: 'Payment configuration is ready' }], active_anomalies: { critical: 1, high: 0 }, monitor_interval_minutes: 5 });
    if (path === '/admin/ops/anomalies' && method === 'GET') return json({ anomalies: [{ key: 'OPS_REFUND_PENDING_STALE:order-1', event_code: 'OPS_REFUND_PENDING_STALE', severity: 'critical', resource_type: 'order', resource_id: 'order-1', summary: 'Refund remains pending beyond the reconciliation window', recommendation: 'Compare the refund with the payment provider before retrying', age_seconds: 7200 }], total: 1, page: 1, limit: 50 });
    if (path === '/admin/ops/audit' && method === 'GET') return json({ audit_events: [{ id: 'audit-1', timestamp: '2026-11-16T10:00:00Z', actor_email: 'admin@example.com', request_id: 'req-1', action: 'order.refund', resource_type: 'order', resource_id: 'order-1', outcome: 'succeeded' }], total: 1, page: 1, limit: 25 });
    return json({ error: `Unhandled admin test route ${method} ${path}` }, 404);
  });
}

async function authenticate(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', 'admin-token');
    localStorage.setItem('admin_info', JSON.stringify({ email: 'admin@example.com', name: 'Store Admin' }));
  });
}

test.beforeEach(async ({ page }) => {
  await mockAdminApi(page);
});

test('admin can sign in and see collected revenue', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('img[src="/lucubra-logo.png"]')).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.png');
  await page.getByPlaceholder('admin@example.com').fill('admin@example.com');
  await page.getByPlaceholder('••••••••').fill('correct-password');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('aside img[src="/lucubra-logo.png"]')).toBeVisible();
  await expect(page.getByText('₹1,299').first()).toBeVisible();
});

test('admin rate limits use a friendly retry message', async ({ page }) => {
  await page.route('**/api/v1/admin/auth/login', (route) => route.fulfill({
    status: 429,
    contentType: 'application/json',
    headers: { 'Retry-After': '900' },
    body: JSON.stringify({ error: 'Rate limit exceeded', retry_after_seconds: 900 }),
  }));
  await page.goto('/login');
  await page.getByPlaceholder('admin@example.com').fill('admin@example.com');
  await page.getByPlaceholder('••••••••').fill('password');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByText("You're doing that a little too quickly. Please wait 15 minutes and try again.")).toBeVisible();
  await expect(page.getByText('Rate limit exceeded')).toHaveCount(0);
});

test('coupon admin supports create edit status and removal', async ({ page }) => {
  await authenticate(page);
  let coupons: any[] = [{
    id: 'expired-1', code: 'OLD10', type: 'percentage', value: 10, min_order: 0, max_discount: 10000,
    usage_count: 0, usage_limit: 10, is_active: false, expires_at: '2025-12-31T18:29:59Z',
  }];
  await page.route('**/api/v1/admin/coupons**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const id = url.pathname.split('/').pop();
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (method === 'GET') return json({ coupons, total: coupons.length });
    if (method === 'POST') {
      const payload = request.postDataJSON();
      const created = { ...payload, id: 'coupon-new', usage_count: 0, expires_at: `${payload.expires_at}T18:29:59Z` };
      coupons = [created, ...coupons];
      return json(created, 201);
    }
    if (method === 'PUT') {
      const payload = request.postDataJSON();
      coupons = coupons.map((coupon) => coupon.id === id ? { ...coupon, ...payload, expires_at: payload.expires_at ? `${payload.expires_at}T18:29:59Z` : coupon.expires_at } : coupon);
      return json({ message: 'Coupon updated' });
    }
    if (method === 'DELETE') {
      coupons = coupons.filter((coupon) => coupon.id !== id);
      return json({ message: 'Coupon deleted' });
    }
    return json({ error: 'Unhandled coupon test request' }, 404);
  });

  await page.goto('/coupons');
  await expect(page.getByText('Expired')).toBeVisible();
  await page.getByRole('button', { name: 'Update expiry for OLD10' }).click();
  await expect(page.getByText('Update the expiry date before activating this coupon.')).toBeVisible();
  await page.getByLabel('Expiry Date').fill('2031-06-30');
  await page.getByLabel('Active').check();
  await page.getByRole('button', { name: 'Update', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Deactivate OLD10' })).toBeVisible();

  await page.getByRole('button', { name: 'Create Coupon' }).click();
  await page.getByLabel('Code *').fill('NEW15');
  await page.getByLabel(/Value/).fill('15');
  await page.getByLabel('Minimum Order (₹)').fill('500');
  await page.getByLabel('Max Discount (₹)').fill('200');
  await page.getByLabel(/Usage Limit/).fill('25');
  await page.getByLabel('Expiry Date').fill('2031-12-31');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByText('NEW15')).toBeVisible();
  await expect(page.getByText('15%', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Deactivate NEW15' }).click();
  await expect(page.getByRole('button', { name: 'Activate NEW15' })).toBeVisible();
  await page.getByRole('button', { name: 'Activate NEW15' }).click();
  await expect(page.getByRole('button', { name: 'Deactivate NEW15' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit NEW15' }).click();
  await page.getByLabel(/Value/).fill('20');
  await page.getByRole('button', { name: 'Update', exact: true }).click();
  await expect(page.getByText('20%', { exact: true })).toBeVisible();

  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Remove NEW15' }).click();
  await expect(page.getByText('NEW15')).toHaveCount(0);
});

test('order actions distinguish local cancellation Shipmozo and closed states', async ({ page }) => {
  await authenticate(page);
  const orders = [
    { id: 'confirmed-1', order_number: 'ORD-CONFIRMED', status: 'confirmed', payment_status: 'paid', payment_plan: 'full', total: 10000, created_at: '2026-12-01T10:00:00Z', items: [{ name: 'Part' }], shipping_address: { name: 'Customer', city: 'Delhi' } },
    { id: 'processing-1', order_number: 'ORD-SHIPMOZO', status: 'processing', payment_status: 'paid', payment_plan: 'partial', total: 20000, created_at: '2026-12-01T10:00:00Z', items: [{ name: 'Part' }], shipping_address: { name: 'Customer', city: 'Delhi' }, shipmozo_order_id: 'SMZ-1', shipmozo_push_status: 'courier_assigned' },
    { id: 'shipped-1', order_number: 'ORD-SHIPPED', status: 'shipped', payment_status: 'paid', total: 30000, created_at: '2026-12-01T10:00:00Z', items: [{ name: 'Part' }], shipping_address: { name: 'Customer', city: 'Delhi' } },
    { id: 'delivered-1', order_number: 'ORD-DELIVERED', status: 'delivered', payment_status: 'paid', total: 40000, created_at: '2026-12-01T10:00:00Z', items: [{ name: 'Part' }], shipping_address: { name: 'Customer', city: 'Delhi' } },
  ];
  await page.route('**/api/v1/admin/orders**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ orders, total: orders.length }) }));
  const updates: Record<string, any> = {};
  await page.route('**/api/v1/admin/order/*/status', async (route) => {
    const id = new URL(route.request().url()).pathname.split('/').slice(-2)[0];
    updates[id] = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Status updated' }) });
  });
  page.on('dialog', (dialog) => dialog.accept());

  await page.goto('/orders');
  await expect(page.getByRole('button', { name: 'Pending Payment', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel order' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verify Shipmozo cancellation' })).toBeVisible();
  await expect(page.getByText('Cancel in Shipmozo first')).toBeVisible();
  await expect(page.getByText('Managed by Shipmozo')).toBeVisible();
  await expect(page.getByText('Closed')).toBeVisible();
  await expect(page.getByText('Terminal')).toHaveCount(0);

  await page.getByRole('button', { name: 'Cancel order' }).click();
  await expect.poll(() => updates['confirmed-1']?.status).toBe('cancelled');
  await page.getByRole('button', { name: 'Verify Shipmozo cancellation' }).click();
  await expect.poll(() => updates['processing-1']?.status).toBe('cancelled');
});

test('order filters map to backend queries and expose all pages', async ({ page }) => {
  await authenticate(page);
  const requests: URL[] = [];
  const order = { id: 'order-1', order_number: 'ORD-123', status: 'confirmed', payment_status: 'paid', total: 10000, created_at: '2026-12-05T10:00:00Z', items: [{ name: 'Part' }], shipping_address: { name: 'Customer', city: 'Delhi' } };
  await page.route('**/api/v1/admin/orders**', (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const currentPage = Number(url.searchParams.get('page') || '1');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ orders: [order], total: 30, page: currentPage, total_pages: 2 }) });
  });

  await page.goto('/orders');
  await expect(page.getByRole('button', { name: 'Placed', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Returned', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pending Payment', exact: true }).click();
  await expect.poll(() => requests.some(url => url.searchParams.get('status') === 'pending_payment')).toBe(true);

  await page.getByLabel('Payment Status').selectOption('refund_pending');
  await expect.poll(() => requests.some(url => url.searchParams.get('payment_status') === 'refund_pending')).toBe(true);
  await page.getByLabel('Orders from date').fill('2026-12-01');
  await page.getByLabel('Orders to date').fill('2026-12-05');
  await expect.poll(() => requests.some(url => url.searchParams.get('from') === '2026-12-01' && url.searchParams.get('to') === '2026-12-05')).toBe(true);

  await page.getByLabel('Search orders').fill('ORD 123');
  await expect.poll(() => requests.some(url => url.searchParams.get('q') === 'ORD 123')).toBe(true);
  await expect(page.getByText('Showing 1–25 of 30 orders')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.poll(() => requests.some(url => url.searchParams.get('page') === '2')).toBe(true);
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
});

test('customers table shows email together with phone', async ({ page }) => {
  await authenticate(page);
  await page.goto('/users');
  await expect(page.getByRole('columnheader', { name: 'Phone' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Email' })).toBeVisible();
  await expect(page.getByText('9999999999')).toBeVisible();
  await expect(page.getByText('customer@example.com')).toBeVisible();
});

test('editing zero-stock product preserves zero', async ({ page }) => {
  await authenticate(page);
  let submittedStock: number | undefined;
  await page.route('**/api/v1/admin/products/product-1', async (route) => {
    submittedStock = route.request().postDataJSON().stock;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Product updated' }) });
  });
  await page.goto('/products');
  await page.getByTitle('Edit product').click();
  await page.getByRole('button', { name: 'Update Product' }).click();
  await expect.poll(() => submittedStock).toBe(0);
});

test('catalog export carries the admin token', async ({ page }) => {
  await authenticate(page);
  let authorization = '';
  await page.route('**/api/v1/admin/products/export-csv', async (route) => {
    authorization = route.request().headers().authorization || '';
    await route.fulfill({ status: 200, contentType: 'text/csv', headers: { 'Content-Disposition': 'attachment; filename=products.csv' }, body: 'name,stock\n20W LED Work Light,0\n' });
  });
  await page.goto('/products');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export CSV/ }).click();
  await downloadPromise;
  expect(authorization).toBe('Bearer admin-token');
});

test('refund action sends the reviewed amount', async ({ page }) => {
  await authenticate(page);
  let refundAmount = 0;
  await page.route('**/api/v1/admin/orders/order-1/refund', async (route) => {
    refundAmount = route.request().postDataJSON().amount;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Refund processed', refund_id: 'rfnd_1', refund_amount: refundAmount }) });
  });
  await page.goto('/orders/order-1');
  await page.getByRole('button', { name: 'Process Online Refund' }).click();
  await expect(page.getByText('Paid amount: ₹1,299')).toBeVisible();
  await page.getByRole('button', { name: 'Refund ₹1299' }).click();
  await expect.poll(() => refundAmount).toBe(129900);
});

test('product form saves options as variants in paise', async ({ page }) => {
  await authenticate(page);
  let payload: any;
  await page.route('**/api/v1/admin/products/product-1', async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Product updated' }) });
  });
  await page.goto('/products');
  await page.getByTitle('Edit product').click();
  await page.getByRole('button', { name: '+ Add option' }).click();
  await page.getByLabel('Option name').fill('Colour');
  await page.getByLabel('Option value').fill('Black');
  await page.getByLabel('Option price').fill('1399.50');
  await page.getByLabel('Option stock').fill('3');
  await page.getByRole('button', { name: 'Update Product' }).click();
  await expect.poll(() => payload?.variants?.length).toBe(1);
  expect(payload.variants[0]).toMatchObject({ name: 'Colour', value: 'Black', price: 139950, stock: 3 });
  expect(typeof payload.variants[0].id).toBe('string');
});

test('maintenance flag asks for confirmation before changing', async ({ page }) => {
  await authenticate(page);
  let updates = 0;
  await page.route('**/api/v1/admin/feature-flags/website_maintenance', async (route) => {
    updates++;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ key: 'website_maintenance', enabled: true }) });
  });
  await page.goto('/feature-flags');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('switch', { name: 'Toggle website_maintenance' }).click();
  await page.waitForTimeout(300);
  expect(updates).toBe(0);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('switch', { name: 'Toggle website_maintenance' }).click();
  await expect.poll(() => updates).toBe(1);
});

test('view invoice opens the document even when the API is slow', async ({ page, context }) => {
  await authenticate(page);
  await page.route('**/api/v1/admin/orders/order-1/invoice', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500)); // longer than the popup-blocker grace period
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body><h1>TAX INVOICE INV-2627-000001</h1></body></html>' });
  });
  await page.goto('/orders/order-1');
  const popupPromise = context.waitForEvent('page');
  await page.getByRole('button', { name: 'View Invoice' }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole('heading', { name: /TAX INVOICE INV-2627-000001/ })).toBeVisible({ timeout: 10000 });
});

test('view invoice shows the backend reason when the invoice is not ready', async ({ page }) => {
  await authenticate(page);
  await page.route('**/api/v1/admin/orders/order-1/invoice', async (route) => route.fulfill({
    status: 422, contentType: 'application/json', body: JSON.stringify({ error: 'Business tax identity is incomplete; invoice cannot be issued', code: 'EINV001' }),
  }));
  await page.goto('/orders/order-1');
  await page.getByRole('button', { name: 'View Invoice' }).click();
  await expect(page.getByText('Business tax identity is incomplete; invoice cannot be issued')).toBeVisible();
});

test('locked refund surfaces reconciliation and records the provider outcome', async ({ page }) => {
  await authenticate(page);
  await page.route('**/api/v1/admin/orders/order-1', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
    id: 'order-1', order_number: 'ORD-20001', status: 'cancelled', payment_status: 'refund_pending', payment_plan: 'full', payment_id: 'pay_1',
    total: 129900, advance_amount: 129900, cod_amount: 0, refund_amount: 0, refund_requested_amount: 129900,
    refund_processing: true, refund_reconciliation_required: true, refund_reconciliation_error: 'razorpay timeout',
    created_at: '2026-11-14T10:00:00Z', items: [{ product_id: product.id, name: product.name, quantity: 1, price: product.price }],
    shipping_address: { name: 'A Customer', phone: '9999999999', line1: '10 Market Road', city: 'Faridabad', state: 'Haryana', pincode: '121003' },
  }) }));
  await page.route('**/api/v1/admin/returns**', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ return_requests: [] }) }));
  let reconcilePayload: any;
  let refundCalls = 0;
  await page.route('**/api/v1/admin/orders/order-1/reconcile-refund', async (route) => {
    reconcilePayload = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Provider refund recorded' }) });
  });
  page.on('request', (request) => {
    if (request.url().endsWith('/admin/orders/order-1/refund') && request.method() === 'POST') refundCalls++;
  });
  await page.goto('/orders/order-1');
  await expect(page.getByTestId('reconciliation-panel')).toBeVisible();
  await expect(page.getByText('razorpay timeout')).toBeVisible();
  // The ordinary refund action is hidden while the lock is held.
  await expect(page.getByRole('button', { name: 'Process Online Refund' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Resolve Refund Outcome' }).click();
  await page.getByPlaceholder('rfnd_...').fill('rfnd_manual_1');
  await page.getByRole('button', { name: 'Record provider refund' }).click();
  await expect.poll(() => reconcilePayload?.outcome).toBe('refunded');
  expect(reconcilePayload).toMatchObject({ provider_refund_id: 'rfnd_manual_1', amount: 129900 });
  expect(refundCalls).toBe(0);
});

test('Shipmozo push requires confirmation and does not assign courier', async ({ page }) => {
  await authenticate(page);
  let shipmentCalls = 0;
  await page.route('**/api/v1/admin/orders/order-1/push-shipmozo', async (route) => {
    shipmentCalls++;
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status: 'awaiting_courier', provider_order_id: 'SMZ-1' }) });
  });
  await page.goto('/orders/order-1');
  await page.getByRole('button', { name: 'Push to Shipmozo' }).click();
  expect(shipmentCalls).toBe(0);
  await page.getByRole('button', { name: 'Push Only' }).click();
  await expect.poll(() => shipmentCalls).toBe(1);
});

test('return approval is explicit and does not call refund', async ({ page }) => {
  await authenticate(page);
  let approvalCalls = 0;
  let refundCalls = 0;
  page.on('request', (request) => {
    if (request.url().includes('/refund')) refundCalls++;
  });
  await page.route('**/api/v1/admin/returns/return-1', async (route) => {
    approvalCalls++;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'updated', status: 'approved' }) });
  });
  await page.goto('/returns');
  await page.getByTitle('Approve').click();
  await page.getByRole('button', { name: 'Approve', exact: true }).last().click();
  await expect.poll(() => approvalCalls).toBe(1);
  expect(refundCalls).toBe(0);
});

test('completed return records explicit inventory disposition', async ({ page }) => {
  await authenticate(page);
  await page.route('**/api/v1/admin/returns?status=requested', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ return_requests: [{ id: 'return-1', order_id: 'order-1', type: 'return', status: 'approved', items: [{ product_id: product.id, qty: 1, reason: 'Damaged' }], created_at: '2026-11-14T10:00:00Z' }] }) }));
  let completion: any;
  await page.route('**/api/v1/admin/returns/return-1', async (route) => {
    completion = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'updated', status: 'completed' }) });
  });
  await page.goto('/returns');
  await page.getByTitle('Mark Completed').click();
  await page.getByRole('button', { name: 'Complete and restock all listed items' }).click();
  await expect.poll(() => completion?.status).toBe('completed');
  expect(completion.restock_items).toEqual([{ product_id: product.id, qty: 1 }]);
});

test('contact message can be marked resolved', async ({ page }) => {
  await authenticate(page);
  await page.goto('/messages');
  await expect(page.getByText('Does this include a cable?')).toBeVisible();
  await page.getByTitle('Mark Resolved').click();
  await expect(page.getByText('Message marked as resolved')).toBeVisible();
});


test('pending customer review requires an explicit publish action', async ({ page }) => {
  await authenticate(page);
  let approved = false;
  await page.route('**/api/v1/admin/reviews/review-1/approve', async (route) => {
    approved = route.request().postDataJSON().is_approved;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Review approval updated' }) });
  });
  await page.goto('/reviews');
  await expect(page.getByText('Useful on site')).toBeVisible();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect.poll(() => approved).toBe(true);
  await expect(page.getByText('Useful on site')).toHaveCount(0);
});


test('operations page shows readiness, anomalies and audit evidence', async ({ page }) => {
  await authenticate(page);
  await page.goto('/operations');
  await expect(page.getByRole('heading', { name: 'Operations readiness' })).toBeVisible();
  await expect(page.getByText('OPS_REFUND_PENDING_STALE')).toBeVisible();
  await expect(page.getByText('order.refund')).toBeVisible();
  await expect(page.getByText('req-1')).toBeVisible();
});
