'use strict';

// Testes unitários das regras de negócio do painel (app.js), sem banco:
// RN12 (estoque baixo), RF11 (pesquisa de patrimônios), RN05/RN11 (validações).

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function carregarApp() {
    const elementoVazio = () => ({
        style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        addEventListener() {}, setAttribute() {}, appendChild() {}, querySelector: () => null,
        querySelectorAll: () => [], dataset: {}, value: '', textContent: '', innerHTML: ''
    });
    const memoria = new Map();
    const context = {
        console,
        localStorage: {
            getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
            setItem: (k, v) => memoria.set(k, String(v)),
            removeItem: (k) => memoria.delete(k)
        },
        sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        document: {
            getElementById: () => null,
            querySelector: () => null,
            querySelectorAll: () => [],
            createElement: elementoVazio,
            addEventListener() {}
        },
        setTimeout, clearTimeout
    };
    context.window = context;
    context.window.location = { hash: '' };
    context.window.addEventListener = () => {};
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/data.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8'), context);
    return context.window.StockFlow;
}

const app = carregarApp();
const { situacaoEstoque, filtrarPatrimonios, registrarEstoqueCore, registrarMovimentacaoCore } = app.core;

test('RN12: saldo abaixo do mínimo é estoque baixo', () => {
    assert.equal(situacaoEstoque({ quantidade: 4, minimo: 5 }), 'Estoque baixo');
});

test('RN12: saldo igual ao mínimo também é estoque baixo', () => {
    assert.equal(situacaoEstoque({ quantidade: 5, minimo: 5 }), 'Estoque baixo');
});

test('RN12: saldo acima do mínimo é normal', () => {
    assert.equal(situacaoEstoque({ quantidade: 6, minimo: 5 }), 'Normal');
});

const lista = [
    { codigo: 'PT-0001', descricao: 'Notebook Dell Latitude', responsavel: 'João Silva' },
    { codigo: 'PT-0002', descricao: 'Monitor LG 24"', responsavel: 'Maria Souza' },
    { codigo: 'PT-0103', descricao: 'Cadeira ergonômica', responsavel: '—' }
];

test('RF11: pesquisa por número de patrimônio', () => {
    assert.deepEqual(filtrarPatrimonios(lista, 'pt-0002').map((p) => p.codigo), ['PT-0002']);
});

test('RF11: pesquisa por descrição ignora maiúsculas e acentos', () => {
    assert.deepEqual(filtrarPatrimonios(lista, 'ERGONOMICA').map((p) => p.codigo), ['PT-0103']);
});

test('RF11: pesquisa por responsável', () => {
    assert.deepEqual(filtrarPatrimonios(lista, 'joão').map((p) => p.codigo), ['PT-0001']);
});

test('RF11: pesquisa vazia devolve todos os patrimônios', () => {
    assert.equal(filtrarPatrimonios(lista, '   ').length, lista.length);
});

test('RN11: saída maior que o saldo é recusada', () => {
    const produto = app.getState().estoque[0];
    const resultado = registrarEstoqueCore({
        produto: produto.produto, tipo: 'Saída', quantidade: produto.quantidade + 1
    });
    assert.equal(resultado.ok, false);
    assert.match(resultado.erro, /maior que o saldo/);
});

test('RN05: só é possível cautelar um patrimônio disponível', () => {
    const indisponivel = app.getState().patrimonios.find((p) => p.status !== 'Disponível');
    const pessoa = app.getState().usuarios.find((u) => u.status === 'Ativo');
    assert.ok(indisponivel && pessoa, 'os dados de demonstração precisam de um bem indisponível e de um usuário ativo');
    const resultado = registrarMovimentacaoCore({
        patrimonio: indisponivel.codigo, acao: 'Cautela', responsavel: pessoa.nome
    });
    assert.equal(resultado.ok, false);
});

// Tela de filtros: situação, tombo e usuário responsável.
const { filtrarEquipamentos } = app.core;
const equipamentos = [
    { codigo: 'PT-0001', descricao: 'Notebook Dell', categoria: 'Informática', responsavel: 'João Silva', status: 'Cautelado' },
    { codigo: 'PT-0002', descricao: 'Monitor LG', categoria: 'Informática', responsavel: '—', status: 'Disponível' },
    { codigo: 'PT-0010', descricao: 'Impressora HP', categoria: 'Equipamentos', responsavel: '—', status: 'Manutenção' },
    { codigo: 'PT-0011', descricao: 'Cadeira', categoria: 'Mobiliário', responsavel: 'Maria Souza', status: 'Cautelado' },
    { codigo: 'PT-0099', descricao: 'Projetor antigo', categoria: 'Equipamentos', responsavel: '—', status: 'Baixado' }
];
const usuariosFiltro = [
    { nome: 'João Silva', matricula: '2024001' },
    { nome: 'Maria Souza', matricula: '2024002' }
];
const codigos = (lista) => lista.map((p) => p.codigo);

test('Filtros: separa disponíveis, cautelados e em manutenção', () => {
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Disponível' })), ['PT-0002']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Cautelado' })), ['PT-0001', 'PT-0011']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Manutenção' })), ['PT-0010']);
});

test('Filtros: sem filtro devolve todos, inclusive baixados', () => {
    assert.equal(filtrarEquipamentos(equipamentos, {}).length, equipamentos.length);
});

test('Filtros: tombo aceita o código completo, só os números ou sem hífen', () => {
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { tombo: 'PT-0010' })), ['PT-0010']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { tombo: '0010' })), ['PT-0010']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { tombo: 'pt0001' })), ['PT-0001']);
});

test('Filtros: usuário por nome (sem acento) ou por matrícula', () => {
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { usuario: 'joao' }, usuariosFiltro)), ['PT-0001']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { usuario: '2024002' }, usuariosFiltro)), ['PT-0011']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { usuario: 'ninguém' }, usuariosFiltro)), []);
});

test('Filtros: critérios combinados (situação + usuário + categoria)', () => {
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Cautelado', usuario: 'maria' }, usuariosFiltro)), ['PT-0011']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Cautelado', categoria: 'Mobiliário' })), ['PT-0011']);
    assert.deepEqual(codigos(filtrarEquipamentos(equipamentos, { status: 'Disponível', usuario: 'joao' }, usuariosFiltro)), []);
});
