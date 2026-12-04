'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function createMockStorage(initial = {}) {
    const store = new Map(Object.entries(initial));
    return {
        getItem(key) {
            return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
            store.set(key, String(value));
        },
        removeItem(key) {
            store.delete(key);
        }
    };
}

function loadAppContext(storage = createMockStorage()) {
    const dummyEl = () => ({
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: false,
        disabled: false,
        style: {},
        dataset: {},
        classList: {
            add() {},
            remove() {},
            toggle() {},
            contains() { return false; }
        },
        addEventListener() {},
        setAttribute() {},
        querySelector() { return null; },
        querySelectorAll() { return []; },
        closest() { return null; },
        appendChild() {},
        prepend() {},
        after() {},
        before() {},
        focus() {}
    });

    const elements = new Map();
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, dummyEl());
            return elements.get(id);
        },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        createElement() { return dummyEl(); },
        addEventListener() {}
    };

    const window = {
        location: { hash: '' },
        crypto: {
            randomUUID: (() => {
                let n = 0;
                return () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
            })()
        },
        addEventListener() {},
        scrollTo() {},
        confirm: () => true
    };

    const context = {
        window,
        document,
        localStorage: storage,
        sessionStorage: createMockStorage(),
        console,
        setTimeout,
        clearTimeout
    };
    window.window = window;

    vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/data.js'), 'utf8'), context);
    vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/js/app.js'), 'utf8'), context);

    return {
        StockFlow: context.window.StockFlow,
        storage
    };
}

test('Teste 1 — Edição de patrimônio persiste alterações e preserva identificador', () => {
    const storage = createMockStorage();
    const { StockFlow } = loadAppContext(storage);
    const original = StockFlow.getState().patrimonios.find((p) => p.codigo === 'PT-0002');
    assert.ok(original);

    const res = StockFlow.core.editarPatrimonioCore({
        id: original.id,
        codigoAtual: 'PT-0002',
        codigo: 'PT-0099',
        descricao: 'Monitor Dell UltraSharp 27"',
        categoria: 'Equipamentos',
        conservacao: 'Regular',
        dataCadastro: '2026-08-25',
        responsavel: 'João Silva',
        status: 'Cautelado'
    });

    assert.equal(res.ok, true);
    assert.equal(res.bem.id, original.id);
    assert.equal(res.bem.codigo, 'PT-0099');
    assert.equal(res.bem.descricao, 'Monitor Dell UltraSharp 27"');
    assert.equal(res.bem.categoria, 'Equipamentos');
    assert.equal(res.bem.status, 'Cautelado');
    assert.equal(res.bem.responsavel, 'João Silva');

    // Valida rejeição de tombo duplicado
    const dup = StockFlow.core.editarPatrimonioCore({
        id: original.id,
        codigoAtual: 'PT-0099',
        codigo: 'PT-0001',
        descricao: 'Monitor duplicado',
        categoria: 'Informática',
        conservacao: 'Bom',
        dataCadastro: '2026-08-25',
        responsavel: '—',
        status: 'Disponível'
    });
    assert.equal(dup.ok, false);
    assert.match(dup.erro, /Já existe outro patrimônio/);
});

test('Teste 2 — Manutenção de equipamento disponível muda para Manutenção e volta para Disponível', () => {
    const { StockFlow } = loadAppContext();
    const ativo = StockFlow.getState().patrimonios.find((p) => p.codigo === 'PT-0002');
    assert.equal(ativo.status, 'Disponível');

    const abertura = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0002',
        problema: 'Tela piscando intermitentemente.',
        dataAbertura: '2026-09-10'
    });
    assert.equal(abertura.ok, true);
    assert.equal(abertura.manutencao.status, 'Em espera');
    assert.equal(abertura.manutencao.statusAnterior, 'Disponível');
    assert.equal(ativo.status, 'Manutenção');

    const emAndamento = StockFlow.core.atualizarStatusManutencaoCore({
        id: abertura.manutencao.id,
        novoStatus: 'Em manutenção'
    });
    assert.equal(emAndamento.ok, true);
    assert.equal(abertura.manutencao.status, 'Em manutenção');
    assert.equal(ativo.status, 'Manutenção');

    const concluida = StockFlow.core.atualizarStatusManutencaoCore({
        id: abertura.manutencao.id,
        novoStatus: 'Concluído',
        dataConclusao: '2026-09-12'
    });
    assert.equal(concluida.ok, true);
    assert.equal(abertura.manutencao.status, 'Concluído');
    assert.equal(abertura.manutencao.dataConclusao, '2026-09-12');
    assert.equal(ativo.status, 'Disponível');
});

test('Teste 3 — Manutenção de equipamento cautelado restaura para Cautelado e preserva responsável', () => {
    const { StockFlow } = loadAppContext();
    const ativo = StockFlow.getState().patrimonios.find((p) => p.codigo === 'PT-0001');
    assert.equal(ativo.status, 'Cautelado');
    assert.equal(ativo.responsavel, 'João Silva');

    const abertura = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0001',
        problema: 'Bateria não segura carga.',
        dataAbertura: '2026-09-10'
    });
    assert.equal(abertura.ok, true);
    assert.equal(abertura.manutencao.statusAnterior, 'Cautelado');
    assert.equal(ativo.status, 'Manutenção');
    assert.equal(ativo.responsavel, 'João Silva');

    const concluida = StockFlow.core.atualizarStatusManutencaoCore({
        id: abertura.manutencao.id,
        novoStatus: 'Concluído',
        dataConclusao: '2026-09-11'
    });
    assert.equal(concluida.ok, true);
    assert.equal(ativo.status, 'Cautelado');
    assert.equal(ativo.responsavel, 'João Silva');
});

test('Teste 4 — Histórico é preservado ao concluir e ao abrir nova manutenção no mesmo patrimônio', () => {
    const { StockFlow } = loadAppContext();
    const ativo = StockFlow.getState().patrimonios.find((p) => p.codigo === 'PT-0002');

    const primeira = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0002',
        problema: 'Falha na porta HDMI.',
        dataAbertura: '2026-09-05'
    });
    assert.equal(primeira.ok, true);

    StockFlow.core.atualizarStatusManutencaoCore({
        id: primeira.manutencao.id,
        novoStatus: 'Concluído',
        dataConclusao: '2026-09-06'
    });

    const segunda = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0002',
        problema: 'Mancha na tela após queda de energia.',
        dataAbertura: '2026-09-15'
    });
    assert.equal(segunda.ok, true);
    assert.notEqual(segunda.manutencao.id, primeira.manutencao.id);

    const historico = StockFlow.core.historicoManutencoesDoPatrimonio(ativo);
    assert.equal(historico.length, 2);
    assert.equal(historico.some((m) => m.id === primeira.manutencao.id && m.status === 'Concluído'), true);
    assert.equal(historico.some((m) => m.id === segunda.manutencao.id && m.status === 'Em espera'), true);
});

test('Teste 5 — Integridade impede segunda manutenção aberta e edição manual do status em manutenção', () => {
    const { StockFlow } = loadAppContext();
    const ativo = StockFlow.getState().patrimonios.find((p) => p.codigo === 'PT-0001');

    const primeira = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0001',
        problema: 'Teclado com teclas falhando.',
        dataAbertura: '2026-09-10'
    });
    assert.equal(primeira.ok, true);

    const duplicada = StockFlow.core.encaminharManutencaoCore({
        id: ativo.id,
        codigo: 'PT-0001',
        problema: 'Tentativa duplicada.',
        dataAbertura: '2026-09-11'
    });
    assert.equal(duplicada.ok, false);
    assert.match(duplicada.erro, /já está em manutenção/);

    const edicaoManualStatus = StockFlow.core.editarPatrimonioCore({
        id: ativo.id,
        codigoAtual: 'PT-0001',
        codigo: 'PT-0001',
        descricao: ativo.descricao,
        categoria: ativo.categoria,
        conservacao: ativo.conservacao,
        dataCadastro: ativo.dataCadastro,
        responsavel: '—',
        status: 'Disponível'
    });
    assert.equal(edicaoManualStatus.ok, false);
    assert.match(edicaoManualStatus.erro, /manutenção em aberto/);
    assert.equal(ativo.status, 'Manutenção');

    const reabrirConcluida = StockFlow.core.atualizarStatusManutencaoCore({
        id: 'inexistente',
        novoStatus: 'Concluído'
    });
    assert.equal(reabrirConcluida.ok, false);
});

test('Teste 6 — Desativar patrimônio disponível dá baixa e Reativar volta para Disponível', () => {
    const { StockFlow } = loadAppContext();
    const estado = () => StockFlow.getState();
    const bem = estado().patrimonios.find((p) => p.codigo === 'PT-0002');
    assert.equal(bem.status, 'Disponível');

    const desativado = StockFlow.core.desativarPatrimonioCore({ id: bem.id, codigo: 'PT-0002' });
    assert.equal(desativado.ok, true);
    assert.equal(estado().patrimonios.find((p) => p.codigo === 'PT-0002').status, 'Baixado');
    assert.equal(estado().movimentacoes[0].acao, 'Baixa');
    assert.equal(estado().movimentacoes[0].patrimonio, 'PT-0002');

    const deNovo = StockFlow.core.desativarPatrimonioCore({ id: bem.id, codigo: 'PT-0002' });
    assert.equal(deNovo.ok, false);
    assert.match(deNovo.erro, /já está desativado/);

    const reativado = StockFlow.core.reativarPatrimonioCore({ id: bem.id, codigo: 'PT-0002' });
    assert.equal(reativado.ok, true);
    assert.equal(estado().patrimonios.find((p) => p.codigo === 'PT-0002').status, 'Disponível');
});

test('Teste 7 — Não desativa patrimônio cautelado nem reativa o que está ativo', () => {
    const { StockFlow } = loadAppContext();
    const cautelado = StockFlow.core.desativarPatrimonioCore({ codigo: 'PT-0001' });
    assert.equal(cautelado.ok, false);
    assert.match(cautelado.erro, /devolução/);

    const ativo = StockFlow.core.reativarPatrimonioCore({ codigo: 'PT-0002' });
    assert.equal(ativo.ok, false);
    assert.match(ativo.erro, /não está desativado/);
});

test('Teste 8 — Excluir usuário libera os bens dele e registra a devolução', () => {
    const { StockFlow } = loadAppContext();
    const estado = () => StockFlow.getState();
    const bensAntes = estado().patrimonios.filter((p) => p.responsavel === 'João Silva');
    assert.ok(bensAntes.length > 0);

    const res = StockFlow.core.excluirUsuarioCore({ nome: 'João Silva' });
    assert.equal(res.ok, true);
    assert.equal(res.liberados, bensAntes.length);
    assert.equal(estado().usuarios.some((u) => u.nome === 'João Silva'), false);
    assert.equal(estado().patrimonios.some((p) => p.responsavel === 'João Silva'), false);
    assert.equal(estado().patrimonios.find((p) => p.codigo === 'PT-0001').status, 'Disponível');
    assert.equal(estado().movimentacoes[0].acao, 'Devolução');
});

test('Teste 9 — Admin não exclui a própria conta', () => {
    const { StockFlow } = loadAppContext();
    const usuario = StockFlow.getState().usuarios[0];
    usuario.id = 'meu-id';
    const res = StockFlow.core.excluirUsuarioCore({ id: 'meu-id' }, 'meu-id');
    assert.equal(res.ok, false);
    assert.match(res.erro, /própria conta/);
});
