import { getStore } from '@netlify/blobs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, X-Station-Pin',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json'
};

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const stationKey = (req.headers.get('x-station-pin') || 'default-station')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');

  const store = getStore('station-hub-data');

  try {
    if (req.method === 'GET') {
      const record = await store.get(stationKey, { type: 'json' });
      if (!record) {
        return new Response(JSON.stringify({ exists: false }), {
          status: 200,
          headers: CORS_HEADERS
        });
      }
      return new Response(JSON.stringify({ exists: true, record }), {
        status: 200,
        headers: CORS_HEADERS
      });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const updatedAt = Date.now();
      const record = { data: body.data, updatedAt };
      await store.setJSON(stationKey, record);
      return new Response(JSON.stringify({ ok: true, updatedAt }), {
        status: 200,
        headers: CORS_HEADERS
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: CORS_HEADERS
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: CORS_HEADERS
    });
  }
};
