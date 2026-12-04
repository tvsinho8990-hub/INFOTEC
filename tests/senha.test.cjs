'use strict';

// Testes unitários da troca de senha obrigatória (assets/js/password-change.js).

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const context = { console, setTimeout, document: {} };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../assets/js/password-change.js'), 'utf8'), context);
const { validarNovaSenha } = context.window.StockFlowPassword;

test('senha com menos de 6 caracteres é recusada', () => {
    assert.match(validarNovaSenha('abc12', 'abc12'), /pelo menos 6/);
});

test('a senha provisória 123456 não pode virar a senha definitiva', () => {
    assert.match(validarNovaSenha('123456', '123456'), /muito fácil/);
});

test('confirmação diferente é recusada', () => {
    assert.match(validarNovaSenha('Thiago@2026', 'Thiago@2027'), /não conferem/);
});

test('senha válida e confirmada é aceita', () => {
    assert.equal(validarNovaSenha('Thiago@2026', 'Thiago@2026'), '');
});

test('senha com mais de 72 caracteres é recusada', () => {
    const longa = 'a'.repeat(73);
    assert.match(validarNovaSenha(longa, longa), /no máximo 72/);
});
