import { getStore } from '@netlify/blobs';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, X-Station-Pin',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  const rawPin = (req.headers.get('x-station-pin') || '').trim().toLowerCase();
  if (!rawPin || rawPin.length < 3) {
    return new Response(
      JSON.stringify({ error: 'Valid Station PIN (at least 3 characters) is required.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  // Sanitize PIN to create a safe blob key per station
  const safeKey = `station_${rawPin.replace(/[^a-z0-9_-]/g, '_')}`;

  try {
    const store = getStore('quickdsr-cloud');

    if (req.method === 'GET') {
      const record = await store.get(safeKey, { type: 'json' });
      return new Response(
        JSON.stringify({ exists: Boolean(record), record: record || null }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();
      if (!body || !body.data || !body.data.diesel || !body.data.petrol) {
        return new Response(
          JSON.stringify({ error: 'Invalid DSR payload' }),
          { status: 400, headers: JSON_HEADERS }
        );
      }

      const record = {
        updatedAt: Date.now(),
        data: body.data
      };

      await store.setJSON(safeKey, record);
      return new Response(
        JSON.stringify({ ok: true, updatedAt: record.updatedAt }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: JSON_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Cloud storage error' }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};