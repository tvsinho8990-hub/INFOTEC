'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function createElement(value = '') {
    const listeners = new Map();
    return {
        value,
        checked: false,
        files: [],
        className: '',
        textContent: '',
        attributes: {},
        addEventListener(type, listener) {
            listeners.set(type, listener);
        },
        dispatch(type, event = {}) {
            const listener = listeners.get(type);
            return listener && listener({ preventDefault() {}, ...event });
        },
        reset() {
            this.dispatch('reset');
        },
        setAttribute(name, value) {
            this.attributes[name] = value;
        }
    };
}

function createFormContext(scriptPath, service, storage) {
    const ids = scriptPath.endsWith('support.js')
        ? ['supportForm', 'message', 'characterCount', 'attachment', 'fileName', 'formStatus', 'name', 'email', 'category', 'priority', 'subject']
        : ['infotecContactForm', 'formStatus', 'name', 'email', 'service', 'budget', 'message', 'terms'];
    const elements = new Map(ids.map((id) => [id, createElement()]));
    const formId = scriptPath.endsWith('support.js') ? 'supportForm' : 'infotecContactForm';
    const form = elements.get(formId);
    form.reportValidity = () => true;
    const uuids = [1, 2, 3].map((n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`);
    const window = {
        STOCKFLOW_SERVICE: service,
        crypto: { randomUUID: () => uuids.shift() },
        setTimeout: (callback) => callback()
    };
    const document = {
        getElementById: (id) => elements.get(id) || null,
        querySelector: () => null
    };

    vm.runInNewContext(fs.readFileSync(path.join(root, scriptPath), 'utf8'), {
        window,
        document,
        localStorage: storage,
        sessionStorage: { getItem: () => null },
        console
    });

    return { elements, form };
}

function fillSupportForm(elements) {
    elements.get('name').value = 'Pessoa Exemplo';
    elements.get('email').value = 'pessoa@example.com';
    elements.get('category').value = 'Dúvida';
    elements.get('priority').value = 'Baixa';
    elements.get('subject').value = 'Ajuda com o sistema';
    elements.get('message').value = 'Preciso de ajuda para acessar o sistema.';
}

function fillContactForm(elements) {
    elements.get('name').value = 'Pessoa Exemplo';
    elements.get('email').value = 'pessoa@example.com';
    elements.get('service').value = 'Sistema StockFlow';
    elements.get('budget').value = 'Sob consulta';
    elements.get('message').value = 'Gostaria de receber mais informações.';
    elements.get('terms').checked = true;
}

test('support submits remotely without local storage and creates distinct protocols', async () => {
    const submitted = [];
    let storageReads = 0;
    const service = {
        configured: true,
        uploadSupportAttachment: async () => null,
        createSupportRequest: async (request) => submitted.push(request)
    };
    const storage = {
        getItem() {
            storageReads += 1;
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        }
    };
    const { elements, form } = createFormContext('assets/js/support.js', service, storage);
    fillSupportForm(elements);

    form.dispatch('submit');
    form.dispatch('submit');
    await new Promise(setImmediate);

    assert.equal(storageReads, 0);
    assert.equal(submitted.length, 2);
    assert.notEqual(submitted[0].protocolo, submitted[1].protocolo);
    assert.match(submitted[0].protocolo, /^SF-\d{8}-[0-9A-F-]{36}$/);
});

test('support retains local fallback when Supabase is not configured', () => {
    let saved;
    const storage = {
        getItem: () => null,
        setItem: (key, value) => { saved = { key, value }; }
    };
    const { elements, form } = createFormContext('assets/js/support.js', { configured: false }, storage);
    fillSupportForm(elements);

    form.dispatch('submit');

    assert.equal(saved.key, 'stockflowSupportRequests');
    assert.equal(JSON.parse(saved.value).length, 1);
    assert.match(elements.get('formStatus').textContent, /salvo neste navegador/);
});

test('contact submits remotely without reading local storage', async () => {
    let storageReads = 0;
    const submitted = [];
    const service = {
        configured: true,
        createContactRequest: async (request) => submitted.push(request)
    };
    const storage = {
        getItem() {
            storageReads += 1;
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        }
    };
    const { elements, form } = createFormContext('assets/js/infotec-contact.js', service, storage);
    fillContactForm(elements);

    form.dispatch('submit');
    await new Promise(setImmediate);

    assert.equal(storageReads, 0);
    assert.equal(submitted.length, 1);
    assert.match(submitted[0].protocolo, /^INF-\d{8}-[0-9A-F-]{36}$/);
});

test('contact retains local fallback when Supabase is not configured', () => {
    let saved;
    const storage = {
        getItem: () => null,
        setItem: (key, value) => { saved = { key, value }; }
    };
    const { elements, form } = createFormContext('assets/js/infotec-contact.js', { configured: false }, storage);
    fillContactForm(elements);

    form.dispatch('submit');

    assert.equal(saved.key, 'infotecContactRequests');
    assert.equal(JSON.parse(saved.value).length, 1);
    assert.match(elements.get('formStatus').textContent, /registrada neste navegador/);
});
