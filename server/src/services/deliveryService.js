import { env } from '../config/env.js';

function delhiveryHeaders() {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Token ${env.delhiveryToken}`
  };
}

export async function checkDeliveryServiceability(pickupPincode, deliveryPincode) {
  if (!/^\d{6}$/.test(String(pickupPincode)) || !/^\d{6}$/.test(String(deliveryPincode))) {
    throw new Error('Enter valid 6-digit pickup and delivery PIN codes');
  }

  if (!env.delhiveryToken) {
    return {
      provider: 'mock',
      serviceable: true,
      pickupPincode: String(pickupPincode),
      deliveryPincode: String(deliveryPincode),
      message: 'Demo delivery serviceability'
    };
  }

  const url = `${env.delhiveryApiBaseUrl}/c/api/pin-codes/json/?filter_codes=${deliveryPincode}`;
  const response = await fetch(url, { headers: delhiveryHeaders() });
  if (!response.ok) {
    throw new Error(`Delhivery serviceability check failed (${response.status})`);
  }

  const data = await response.json();
  const records = data?.delivery_codes || [];
  const record = records.find(entry => entry?.postal_code?.pin === String(deliveryPincode));
  return {
    provider: 'delhivery',
    serviceable: Boolean(record),
    pickupPincode: String(pickupPincode),
    deliveryPincode: String(deliveryPincode),
    message: record ? 'Delivery is available for this PIN code' : 'Delivery is not available'
  };
}

export function calculateDeliveryFee(quantity = 1, weightKg = 1) {
  const safeQuantity = Math.max(1, Number(quantity || 1));
  const safeWeight = Math.max(1, Number(weightKg || 1));
  return Math.round((99 + safeQuantity * 25 + safeWeight * 18) * 100) / 100;
}

export async function createDelhiveryShipment(shipment) {
  if (!env.delhiveryToken) {
    const awb = `MOCK${Date.now().toString().slice(-10)}`;
    return {
      provider: 'mock',
      awb,
      status: 'rider_assigned',
      riderName: 'Demo delivery rider',
      riderPhone: '+91 98765 43210',
      trackingUrl: '',
      fee: shipment.fee,
      paymentMode: shipment.paymentMode
    };
  }

  const payload = new URLSearchParams({
    format: 'json',
    data: JSON.stringify({
      shipments: [{
        name: shipment.renterName,
        address: shipment.deliveryAddress.address,
        pin: shipment.deliveryAddress.pincode,
        city: shipment.deliveryAddress.city,
        state: shipment.deliveryAddress.state,
        phone: shipment.renterPhone,
        payment_mode: shipment.paymentMode,
        shipping_mode: 'Surface',
        quantity: String(shipment.quantity),
        order: shipment.bookingId
      }],
      pickup_location: {
        name: env.delhiveryWarehouseName,
        address: shipment.pickupAddress.address,
        pin: shipment.pickupAddress.pincode,
        city: shipment.pickupAddress.city,
        state: shipment.pickupAddress.state,
        phone: shipment.ownerPhone
      }
    })
  });

  const response = await fetch(`${env.delhiveryApiBaseUrl}/api/cmu/create.json`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Token ${env.delhiveryToken}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: payload
  });

  if (!response.ok) {
    throw new Error(`Delhivery shipment creation failed (${response.status})`);
  }

  const data = await response.json();
  const packageData = data?.packages?.[0] || {};
  const awb = packageData.waybill || '';
  if (!awb) {
    throw new Error(data?.rmk || 'Delhivery did not return a waybill');
  }

  return {
    provider: 'delhivery',
    awb,
    status: 'rider_assigned',
    riderName: '',
    riderPhone: '',
    trackingUrl: `${env.delhiveryApiBaseUrl}/track/package/${awb}`,
    fee: shipment.fee,
    paymentMode: shipment.paymentMode
  };
}

export async function getDelhiveryTracking(awb) {
  if (!env.delhiveryToken) {
    return { awb, status: 'rider_assigned', events: [], provider: 'mock' };
  }

  const url = `${env.delhiveryApiBaseUrl}/api/v1/packages/json/?waybill=${encodeURIComponent(awb)}`;
  const response = await fetch(url, { headers: delhiveryHeaders() });
  if (!response.ok) {
    throw new Error(`Delhivery tracking failed (${response.status})`);
  }

  const data = await response.json();
  const shipment = data?.ShipmentData?.[0]?.Shipment || {};
  return {
    awb,
    status: shipment.Status?.Status || 'unknown',
    events: shipment.Scans || [],
    provider: 'delhivery',
    trackingUrl: `${env.delhiveryApiBaseUrl}/track/package/${awb}`
  };
}
