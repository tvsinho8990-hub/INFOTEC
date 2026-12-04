'use strict';

// Testes de INTEGRAÇÃO: falam com o Supabase real (Auth + API REST + PostgreSQL
// com RLS e triggers), pelo mesmo caminho que o navegador usa.
//
// Como rodar (PowerShell):
//   $env:TEST_ADMIN_EMAIL="admin@..."; $env:TEST_ADMIN_PASSWORD="..."
//   $env:TEST_CLIENT_EMAIL="cliente@..."; $env:TEST_CLIENT_PASSWORD="..."
//   node --test tests/integration/supabase.integration.test.cjs
//
// Sem as variáveis, os testes que precisam de login são pulados.
// A URL e a chave PÚBLICA vêm de assets/js/supabase-config.js (a mesma do site).
// Os dados criados (produto "TESTE-INT-...") são apagados no final.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const configText = fs.readFileSync(path.resolve(__dirname, '../../assets/js/supabase-config.js'), 'utf8');
const URL_BASE = (configText.match(/url:\s*['"]([^'"]+)['"]/) || [])[1];
const ANON_KEY = (configText.match(/anonKey:\s*['"]([^'"]+)['"]/) || [])[1];

const ADMIN = { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD };
const CLIENT = { email: process.env.TEST_CLIENT_EMAIL, password: process.env.TEST_CLIENT_PASSWORD };
const temAdmin = Boolean(ADMIN.email && ADMIN.password);
const temCliente = Boolean(CLIENT.email && CLIENT.password);

async function api(method, rota, { token, body, prefer } = {}) {
    const headers = { apikey: ANON_KEY, 'Content-Type': 'application/json' };
    headers.Authorization = `Bearer ${token || ANON_KEY}`;
    if (prefer) headers.Prefer = prefer;
    const resposta = await fetch(`${URL_BASE}${rota}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body)
    });
    const texto = await resposta.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch { json = texto; }
    return { status: resposta.status, json };
}

async function login({ email, password }) {
    const r = await api('POST', '/auth/v1/token?grant_type=password', { body: { email, password } });
    assert.equal(r.status, 200, `login falhou para ${email}: ${JSON.stringify(r.json)}`);
    return { token: r.json.access_token, userId: r.json.user.id };
}

test('configuração do Supabase encontrada', () => {
    assert.ok(URL_BASE && URL_BASE.startsWith('https://'), 'URL do Supabase não encontrada');
    assert.ok(ANON_KEY, 'chave pública não encontrada');
});

test('visitante sem login não lê patrimônios (RLS)', async () => {
    const r = await api('GET', '/rest/v1/assets?select=id');
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, []);
});

test('visitante sem login não lê a caixa comercial (RLS)', async () => {
    const r = await api('GET', '/rest/v1/contact_requests?select=id');
    assert.ok(r.status === 401 || r.status === 403 || (r.status === 200 && r.json.length === 0),
        `esperado bloqueio, recebido ${r.status}`);
});

test('login com senha errada é recusado', async () => {
    const r = await api('POST', '/auth/v1/token?grant_type=password', {
        body: { email: ADMIN.email || 'ninguem@stockflow.test', password: 'senha-errada-123' }
    });
    assert.equal(r.status, 400);
});

test('admin: login retorna perfil com função admin', { skip: !temAdmin && 'defina TEST_ADMIN_EMAIL/PASSWORD' }, async () => {
    const { token, userId } = await login(ADMIN);
    const r = await api('GET', `/rest/v1/profiles?select=role,active&id=eq.${userId}`, { token });
    assert.equal(r.status, 200);
    assert.equal(r.json[0].role, 'admin');
    assert.equal(r.json[0].active, true);
});

test('admin: estoque com trigger de saldo (RN11) e CRUD completo', { skip: !temAdmin && 'defina TEST_ADMIN_EMAIL/PASSWORD' }, async () => {
    const { token } = await login(ADMIN);
    const nome = `TESTE-INT-${Date.now()}`;
    let itemId = null;
    try {
        // CREATE
        const criado = await api('POST', '/rest/v1/stock_items', {
            token, prefer: 'return=representation', body: { name: nome, quantity: 5, minimum: 2 }
        });
        assert.equal(criado.status, 201, JSON.stringify(criado.json));
        itemId = criado.json[0].id;

        // Entrada de 3 → trigger soma o saldo
        const entrada = await api('POST', '/rest/v1/stock_movements', {
            token, body: { stock_item_id: itemId, type: 'Entrada', quantity: 3 }
        });
        assert.equal(entrada.status, 201, JSON.stringify(entrada.json));

        // READ
        const lido = await api('GET', `/rest/v1/stock_items?select=quantity&id=eq.${itemId}`, { token });
        assert.equal(lido.json[0].quantity, 8);

        // Saída maior que o saldo → recusada pelo trigger (RN11)
        const saidaInvalida = await api('POST', '/rest/v1/stock_movements', {
            token, body: { stock_item_id: itemId, type: 'Saída', quantity: 100 }
        });
        assert.ok(saidaInvalida.status >= 400, 'a saída acima do saldo deveria ser recusada');
        assert.match(JSON.stringify(saidaInvalida.json), /Quantidade insuficiente/);

        // UPDATE
        const atualizado = await api('PATCH', `/rest/v1/stock_items?id=eq.${itemId}`, {
            token, prefer: 'return=representation', body: { minimum: 10 }
        });
        assert.equal(atualizado.json[0].minimum, 10);
    } finally {
        // DELETE (limpeza): movimentações primeiro, depois o produto
        if (itemId) {
            await api('DELETE', `/rest/v1/stock_movements?stock_item_id=eq.${itemId}`, { token });
            const apagado = await api('DELETE', `/rest/v1/stock_items?id=eq.${itemId}`, { token, prefer: 'return=representation' });
            assert.equal(apagado.status, 200);
            assert.equal(apagado.json.length, 1);
        }
    }
});

test('cliente: login retorna perfil com função client', { skip: !temCliente && 'defina TEST_CLIENT_EMAIL/PASSWORD' }, async () => {
    const { token, userId } = await login(CLIENT);
    const r = await api('GET', `/rest/v1/profiles?select=role&id=eq.${userId}`, { token });
    assert.equal(r.json[0].role, 'client');
});

test('cliente: não lê o estoque (RLS)', { skip: !temCliente && 'defina TEST_CLIENT_EMAIL/PASSWORD' }, async () => {
    const { token } = await login(CLIENT);
    const r = await api('GET', '/rest/v1/stock_items?select=id', { token });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, []);
});

test('cliente: só vê patrimônios ligados a ele (RLS)', { skip: !temCliente && 'defina TEST_CLIENT_EMAIL/PASSWORD' }, async () => {
    const { token, userId } = await login(CLIENT);
    const bens = await api('GET', '/rest/v1/assets?select=id,responsible_id', { token });
    const movs = await api('GET', '/rest/v1/asset_movements?select=asset_id,from_responsible_id,to_responsible_id', { token });
    const ligados = new Set(movs.json.map((m) => m.asset_id));
    for (const bem of bens.json) {
        assert.ok(bem.responsible_id === userId || ligados.has(bem.id), `bem ${bem.id} não pertence ao cliente`);
    }
    for (const m of movs.json) {
        assert.ok(m.from_responsible_id === userId || m.to_responsible_id === userId);
    }
});

test('cliente: não consegue se promover a admin (RLS)', { skip: !temCliente && 'defina TEST_CLIENT_EMAIL/PASSWORD' }, async () => {
    const { token, userId } = await login(CLIENT);
    const r = await api('PATCH', `/rest/v1/profiles?id=eq.${userId}`, {
        token, prefer: 'return=representation', body: { role: 'admin' }
    });
    assert.ok(r.status >= 400 || (Array.isArray(r.json) && r.json.length === 0), 'o cliente não pode alterar a própria função');
    const perfil = await api('GET', `/rest/v1/profiles?select=role&id=eq.${userId}`, { token });
    assert.equal(perfil.json[0].role, 'client');
});

test('cliente: não cadastra patrimônio (RLS)', { skip: !temCliente && 'defina TEST_CLIENT_EMAIL/PASSWORD' }, async () => {
    const { token } = await login(CLIENT);
    const r = await api('POST', '/rest/v1/assets', {
        token, body: { code: `PT-${String(Date.now()).slice(-4)}`, description: 'Tentativa indevida' }
    });
    assert.ok(r.status === 401 || r.status === 403, `esperado 401/403, recebido ${r.status}`);
});
