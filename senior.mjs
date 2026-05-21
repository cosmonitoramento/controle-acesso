const CLIENT_ID = 'daf81c76-61fb-4a0b-80f2-a28b31d62502';
const CLIENT_SECRET = '7476cf49-ce04-478c-b8ce-900b6fdc1372';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: cors, body: '' };
  const { personId, credId, tipo, token, username, password } = JSON.parse(event.body || '{}');
  const mv = tipo === 'entrada' ? 'REGISTER_ENTRY' : 'REGISTER_LEAVE';
  const results = {};

  // Token Senior existente + client_id Sensedia (sem OAuth2)
  const hdrs = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'client_id': CLIENT_ID };

  // Tenta 1: bridge com /actions/
  const bridgeBase = 'https://platform.senior.com.br/t/senior.com.br/bridge/1.0/rest/sam/lobby';
  for (const action of ['registerPersonMovement', 'checkInPerson', 'saveMovement', 'registerMovement']) {
    try {
      const body = { person: { id: personId }, credential: { id: credId }, movementType: mv };
      const r = await fetch(`${bridgeBase}/actions/${action}`, { method:'POST', headers: hdrs, body: JSON.stringify(body) });
      const txt = await r.text();
      results[`bridge_actions_${action}`] = { status: r.status, body: txt.substring(0,150) };
      if (r.ok) return { statusCode:200, headers:cors, body: JSON.stringify({ ok:true, endpoint:`bridge_actions_${action}` }) };
    } catch(e) { results[`bridge_${action}`] = { error: e.message }; }
  }

  // Tenta 2: api.senior.com.br/sam/lobby/actions/
  const apiBase = 'https://api.senior.com.br/sam/lobby';
  for (const action of ['registerPersonMovement', 'checkInPerson']) {
    try {
      const body = { person: { id: personId }, credential: { id: credId }, movementType: mv };
      const r = await fetch(`${apiBase}/actions/${action}`, { method:'POST', headers: hdrs, body: JSON.stringify(body) });
      const txt = await r.text();
      results[`api_actions_${action}`] = { status: r.status, body: txt.substring(0,150) };
      if (r.ok) return { statusCode:200, headers:cors, body: JSON.stringify({ ok:true, endpoint:`api_actions_${action}` }) };
    } catch(e) { results[`api_${action}`] = { error: e.message }; }
  }

  return { statusCode:200, headers:cors, body: JSON.stringify({ ok:false, results }) };
};
