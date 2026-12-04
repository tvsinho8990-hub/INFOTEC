/*
 * StockFlow - aplicação (front-end estático).
 * Os dados iniciais de demonstração vêm de data.js.
 * A integração Supabase é a fonte de dados quando configurada; localStorage é fallback.
 */
(() => {
    'use strict';

    const STORAGE_KEY = 'stockflowAppState';
    const STATE_VERSION = 2;
    const SESSION_KEY = 'stockflowSession';
    const REGISTRADO_POR = 'Administrador';
    const SEM_RESPONSAVEL = '—';
    const CONSERVACOES = ['Bom', 'Regular', 'Ruim'];
    const CATEGORIAS_PATRIMONIO = ['Informática', 'Mobiliário', 'Equipamentos', 'Veículos'];
    const STATUS_PATRIMONIO = ['Disponível', 'Cautelado', 'Manutenção', 'Baixado'];
    const STATUS_MANUTENCAO = ['Em espera', 'Em manutenção', 'Concluído'];
    const ACOES = ['Cautela', 'Transferência', 'Devolução', 'Manutenção', 'Baixa'];
    const APP_SCREENS = ['dashboard', 'patrimonios', 'cadastro-patrimonio', 'manutencoes', 'filtros', 'usuarios', 'cadastro-usuario', 'estoque', 'movimentacoes', 'solicitacoes-contato', 'suporte'];
    const DEFAULT_STATE = window.STOCKFLOW_DEFAULT_STATE;

    /* ---------- utilitários ---------- */

    const clone = (obj) => JSON.parse(JSON.stringify(obj));
    const pad = (n) => String(n).padStart(2, '0');
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
    const hojeISO = () => {
        const d = new Date();
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    const dataValida = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || '')
        && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`))
        && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso;
    const toBR = (iso) => {
        const [y, m, d] = String(iso).split('-');
        return y && m && d ? `${d}/${m}/${y}` : String(iso);
    };
    const norm = (s) => String(s ?? '').trim().toLowerCase();
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /* ---------- estado ---------- */

    function estadoValido(saved) {
        return Boolean(saved) && saved.version === STATE_VERSION
            && ['patrimonios', 'usuarios', 'estoque', 'movimentacoes', 'estoqueMovimentos', 'clientes']
                .every((key) => Array.isArray(saved[key]));
    }

    function normalizeState(state) {
        if (!Array.isArray(state.manutencoes)) {
            state.manutencoes = [];
        }
        state.patrimonios.forEach((item, index) => {
            if (!item.id) item.id = item.codigo || `local-asset-${index + 1}`;
            if (item.conservacao === 'Necessita manutenção') item.conservacao = 'Ruim';
        });
        state.manutencoes.forEach((item) => {
            if (item.patrimonioConservacao === 'Necessita manutenção') item.patrimonioConservacao = 'Ruim';
        });
        return state;
    }

    const RECOVERY_KEY = `${STORAGE_KEY}.recoveryBackup`;
    let storageRecoveryWarning = '';
    let storageWriteBlocked = false;

    function loadState() {
        let raw;

        try {
            raw = localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            storageWriteBlocked = true;
            storageRecoveryWarning = 'O navegador não permitiu acessar os dados salvos. A gravação foi bloqueada para proteger suas informações.';
            console.warn(storageRecoveryWarning, error);
            return normalizeState({ ...clone(DEFAULT_STATE), version: STATE_VERSION });
        }

        if (raw === null) {
            return normalizeState({ ...clone(DEFAULT_STATE), version: STATE_VERSION });
        }

        try {
            const saved = JSON.parse(raw);
            if (estadoValido(saved)) return normalizeState(saved);
        } catch (error) {
            console.warn('Estado local inválido:', error);
        }

        storageRecoveryWarning = 'Os dados salvos estão inválidos ou usam outra versão. Uma cópia de recuperação foi preservada. Confira os dados antes de continuar.';

        try {
            const backupExistente = localStorage.getItem(RECOVERY_KEY);
            if (backupExistente === null) {
                localStorage.setItem(RECOVERY_KEY, raw);
            } else {
                storageWriteBlocked = true;
                storageRecoveryWarning += ' Já existe uma cópia anterior; a gravação foi bloqueada para evitar sobrescrever dados.';
            }
        } catch (error) {
            storageWriteBlocked = true;
            storageRecoveryWarning += ' Não foi possível criar a cópia de segurança; a gravação foi bloqueada.';
            console.warn('Falha ao preservar os dados locais:', error);
        }

        return normalizeState({ ...clone(DEFAULT_STATE), version: STATE_VERSION });
    }

    let appState = loadState();
    let lastSavedState = clone(appState);

    async function sincronizarPatrimoniosSupabase() {
        if (!window.STOCKFLOW_SERVICE || !window.STOCKFLOW_SERVICE.configured) return false;

        try {
            const [assets, movements, profiles] = await Promise.all([
                window.STOCKFLOW_SERVICE.listAssets(),
                window.STOCKFLOW_SERVICE.listAssetMovements(),
                window.STOCKFLOW_SERVICE.listProfiles()
            ]);

            let maintenances = [];
            if (typeof window.STOCKFLOW_SERVICE.listMaintenances === 'function') {
                try {
                    maintenances = await window.STOCKFLOW_SERVICE.listMaintenances();
                } catch (maintError) {
                    console.warn('Não foi possível carregar as manutenções do banco:', maintError);
                }
            }

            appState.patrimonios = assets.map((item) => ({
                id: item.id,
                codigo: item.code,
                descricao: item.description,
                categoria: item.asset_categories ? item.asset_categories.name : 'Informática',
                responsavel: item.profiles ? item.profiles.name : SEM_RESPONSAVEL,
                responsibleId: item.responsible_id || null,
                status: item.status,
                conservacao: item.condition,
                dataCadastro: item.registered_at
            }));

            appState.movimentacoes = movements.map((item) => ({
                data: item.movement_date,
                patrimonio: item.assets ? item.assets.code : '',
                acao: item.action,
                responsavel: item.profiles_to ? item.profiles_to.name : SEM_RESPONSAVEL,
                registradoPor: item.profiles_registered ? item.profiles_registered.name : 'Administrador'
            }));

            appState.usuarios = profiles.map((item) => ({
                id: item.id,
                nome: item.name,
                departamento: item.departments ? item.departments.name : 'Sem departamento',
                matricula: item.registration || '',
                funcao: item.role,
                status: item.active ? 'Ativo' : 'Inativo'
            }));

            appState.manutencoes = maintenances.map((item) => {
                const asset = Array.isArray(item.assets) ? item.assets[0] : item.assets;
                const prevResp = Array.isArray(item.previous_responsible) ? item.previous_responsible[0] : item.previous_responsible;
                const currentResp = asset && (Array.isArray(asset.profiles) ? asset.profiles[0] : asset.profiles);
                const resp = prevResp || currentResp;
                const dept = resp && (Array.isArray(resp.departments) ? resp.departments[0] : resp.departments);
                return {
                    id: item.id,
                    assetId: item.asset_id,
                    patrimonioCodigo: asset ? asset.code : '',
                    patrimonioDescricao: asset ? asset.description : '',
                    patrimonioCategoria: asset && asset.asset_categories ? asset.asset_categories.name : 'Informática',
                    patrimonioConservacao: asset ? asset.condition : 'Bom',
                    responsavel: resp ? resp.name : SEM_RESPONSAVEL,
                    departamento: dept ? dept.name : '—',
                    statusAnterior: item.previous_status,
                    problema: item.problem_description,
                    status: item.status,
                    dataAbertura: item.opened_at,
                    dataConclusao: item.completed_at || null
                };
            });

            renderAll();
            return true;
        } catch (error) {
            console.error('Falha ao sincronizar patrimônios:', error);
            showAlert('dashboard', 'Não foi possível carregar os patrimônios do banco.', true);
            return false;
        }
    }

    async function sincronizarEstoqueSupabase() {
        if (!window.STOCKFLOW_SERVICE || !window.STOCKFLOW_SERVICE.configured) return false;

        try {
            const [items, movements] = await Promise.all([
                window.STOCKFLOW_SERVICE.listStockItems(),
                window.STOCKFLOW_SERVICE.listStockMovements()
            ]);

            appState.estoque = items.map((item) => ({
                produto: item.name,
                categoria: item.stock_categories ? item.stock_categories.name : 'Sem categoria',
                quantidade: item.quantity,
                minimo: item.minimum
            }));

            appState.estoqueMovimentos = movements.map((item) => ({
                produto: item.stock_items ? item.stock_items.name : '',
                tipo: item.type,
                quantidade: item.quantity,
                data: item.movement_date
            }));

            renderAll();
            return true;
        } catch (error) {
            console.error('Falha ao sincronizar estoque:', error);
            showAlert('dashboard', 'Não foi possível carregar o estoque do banco.', true);
            return false;
        }
    }

    async function sincronizarSolicitacoesContato() {
        const tabela = $('#contactRequestsTable');
        const status = $('#contactRequestsStatus');
        if (!tabela || !status) return false;
        if (!isAdmin()) {
            status.textContent = 'Acesso restrito à equipe autorizada.';
            return false;
        }
        if (!window.STOCKFLOW_SERVICE || !window.STOCKFLOW_SERVICE.configured) {
            status.textContent = 'O Supabase não está configurado.';
            return false;
        }

        tabela.innerHTML = '<tr><td colspan="6">Carregando solicitações...</td></tr>';
        status.textContent = 'Carregando solicitações...';

        try {
            const requests = await window.STOCKFLOW_SERVICE.listContactRequests();
            tabela.innerHTML = requests.length
                ? requests.map((request) => {
                    const date = new Date(request.created_at);
                    const createdAt = Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('pt-BR');
                    return `
                        <tr>
                            <td><strong>${esc(request.protocol)}</strong><br><small>${esc(createdAt)}</small></td>
                            <td>${esc(request.name)}<br><a href="mailto:${encodeURIComponent(request.email)}">${esc(request.email)}</a></td>
                            <td>${esc(request.service)}</td>
                            <td>${esc(request.budget)}</td>
                            <td><details><summary>Ver mensagem</summary><p class="contact-request-message">${esc(request.message)}</p></details></td>
                            <td>${esc(request.status)}</td>
                        </tr>`;
                }).join('')
                : '<tr><td colspan="6">Nenhuma solicitação encontrada.</td></tr>';
            status.textContent = `${requests.length} solicitação(ões) carregada(s).`;
            return true;
        } catch (error) {
            console.error('Falha ao carregar solicitações de contato:', error);
            tabela.innerHTML = '<tr><td colspan="6">Não foi possível carregar as solicitações.</td></tr>';
            status.textContent = 'Falha ao consultar. Verifique sua sessão e se a migração de acesso da equipe foi aplicada.';
            return false;
        }
    }

    function gravarSessao(conta) {
        try {
            if (conta && conta.tipo === 'admin') sessionStorage.setItem(SESSION_KEY, JSON.stringify(conta));
            else sessionStorage.removeItem(SESSION_KEY);
        } catch (error) {
            console.warn('Não foi possível salvar a sessão neste navegador:', error);
        }
    }

    let currentUser = null;
    let telaPendente = null;
    const isAdmin = () => Boolean(currentUser && currentUser.tipo === 'admin');
    // Só o papel 'admin' (não o operador) gerencia contas e funções.
    const isAdministrador = () => Boolean(isAdmin() && (!currentUser.papel || currentUser.papel === 'admin'));
    const autor = () => (isAdmin() ? currentUser.nome : REGISTRADO_POR);
    let currentScreen = 'dashboard';
    let navigationHistory = [];

    function saveState() {
        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            lastSavedState = clone(appState);
            return true;
        }

        if (storageWriteBlocked) {
            appState = clone(lastSavedState);
            return false;
        }

        try {
            const serialized = JSON.stringify(appState);
            localStorage.setItem(STORAGE_KEY, serialized);
            lastSavedState = clone(appState);
            return true;
        } catch (error) {
            appState = clone(lastSavedState);
            console.warn('Não foi possível salvar os dados neste navegador:', error);
            return false;
        }
    }

    function resetState() {
        appState = normalizeState({ ...clone(DEFAULT_STATE), version: STATE_VERSION });
        if (!saveState()) {
            renderAll();
            showAlert('dashboard', 'Não foi possível salvar a restauração. Os dados anteriores foram mantidos.', true);
            return;
        }
        renderAll();
    }

    /* ---------- regras de negócio (espelham as regras do banco) ---------- */

    const findPatrimonio = (codigo) => appState.patrimonios.find((p) => p.codigo === codigo);
    const findPatrimonioByIdOrCode = (id, codigo) => (
        (id && appState.patrimonios.find((p) => p.id === id))
        || (codigo && findPatrimonio(codigo))
        || null
    );
    const findUsuarioByName = (nome) => (
        nome && nome !== SEM_RESPONSAVEL
            ? appState.usuarios.find((u) => norm(u.nome) === norm(nome)) || null
            : null
    );
    const manutencaoAbertaDoPatrimonio = (bem) => {
        if (!bem || !Array.isArray(appState.manutencoes)) return null;
        return appState.manutencoes.find((m) => (
            m.status !== 'Concluído'
            && ((bem.id && m.assetId === bem.id) || m.patrimonioCodigo === bem.codigo)
        )) || null;
    };
    const historicoManutencoesDoPatrimonio = (bem) => {
        if (!bem || !Array.isArray(appState.manutencoes)) return [];
        return appState.manutencoes
            .filter((m) => (bem.id && m.assetId === bem.id) || m.patrimonioCodigo === bem.codigo)
            .slice()
            .sort((a, b) => String(b.dataAbertura).localeCompare(String(a.dataAbertura)));
    };
    const countByResponsavel = (nome) => appState.patrimonios.filter((p) => p.responsavel === nome).length;
    // RN12: itens abaixo OU iguais ao estoque mínimo são classificados como estoque baixo.
    const estaComEstoqueBaixo = (item) => Number(item.quantidade) <= Number(item.minimo);
    const situacaoEstoque = (item) => (estaComEstoqueBaixo(item) ? 'Estoque baixo' : 'Normal');
    const usuariosAtivos = () => appState.usuarios.filter((u) => u.status === 'Ativo');

    function resumoManutencoes() {
        const list = Array.isArray(appState.manutencoes) ? appState.manutencoes : [];
        return {
            total: list.length,
            emEspera: list.filter((m) => m.status === 'Em espera').length,
            emManutencao: list.filter((m) => m.status === 'Em manutenção').length,
            concluidas: list.filter((m) => m.status === 'Concluído').length
        };
    }

    function resumoPatrimonios() {
        const conta = (status) => appState.patrimonios.filter((p) => p.status === status).length;
        return {
            total: appState.patrimonios.length,
            disponiveis: conta('Disponível'),
            cautelados: conta('Cautelado'),
            manutencao: conta('Manutenção'),
            baixados: conta('Baixado')
        };
    }

    function resumoEstoque(mesISO = hojeISO().slice(0, 7)) {
        const soma = (tipo) => appState.estoqueMovimentos
            .filter((m) => m.tipo === tipo && String(m.data).slice(0, 7) === mesISO)
            .reduce((total, m) => total + m.quantidade, 0);
        return {
            totalItens: appState.estoque.reduce((total, i) => total + i.quantidade, 0),
            entradasMes: soma('Entrada'),
            saidasMes: soma('Saída'),
            estoqueBaixo: appState.estoque.filter(estaComEstoqueBaixo).length
        };
    }

    function cadastrarPatrimonioCore({ codigo, descricao, categoria, conservacao = 'Bom', dataCadastro }) {
        codigo = String(codigo || '').trim().toUpperCase();
        descricao = String(descricao || '').trim();
        categoria = String(categoria || '').trim();
        dataCadastro = dataCadastro || hojeISO();

        if (!/^PT-\d{4}$/.test(codigo)) return { ok: false, erro: 'Use o formato PT-0000 para o número do patrimônio.' };
        if (findPatrimonio(codigo)) return { ok: false, erro: `O patrimônio ${codigo} já está cadastrado.` };
        if (descricao.length < 3 || descricao.length > 150) return { ok: false, erro: 'A descricao deve ter entre 3 e 150 caracteres.' };
        if (!['Informática', 'Mobiliário', 'Equipamentos', 'Veículos'].includes(categoria)) {
            return { ok: false, erro: 'Selecione uma categoria válida.' };
        }
        if (!CONSERVACOES.includes(conservacao)) return { ok: false, erro: 'Estado de conservação inválido.' };
        if (!dataValida(dataCadastro)) return { ok: false, erro: 'Data de cadastro inválida.' };
        if (dataCadastro > hojeISO()) return { ok: false, erro: 'A data de cadastro não pode ser futura.' };

        appState.patrimonios.unshift({
            id: codigo, codigo, descricao, categoria, responsavel: SEM_RESPONSAVEL, status: 'Disponível', conservacao, dataCadastro
        });
        appState.movimentacoes.unshift({
            data: dataCadastro, patrimonio: codigo, acao: 'Cadastro', responsavel: SEM_RESPONSAVEL, registradoPor: autor()
        });
        return { ok: true, codigo };
    }

    function editarPatrimonioCore({ id, codigoAtual, codigo, descricao, categoria, conservacao = 'Bom', dataCadastro, responsavel, status }) {
        const bem = findPatrimonioByIdOrCode(id, codigoAtual);
        if (!bem) return { ok: false, erro: 'Patrimônio não encontrado.' };

        codigo = String(codigo || '').trim().toUpperCase();
        descricao = String(descricao || '').trim();
        categoria = String(categoria || '').trim();
        conservacao = String(conservacao || '').trim();
        dataCadastro = String(dataCadastro || bem.dataCadastro || hojeISO()).trim();
        responsavel = String(responsavel || '').trim() || SEM_RESPONSAVEL;
        status = String(status || bem.status).trim();

        if (!/^PT-\d{4}$/.test(codigo)) return { ok: false, erro: 'Use o formato PT-0000 para o número do patrimônio.' };
        if (appState.patrimonios.some((p) => p !== bem && p.codigo === codigo)) {
            return { ok: false, erro: `Já existe outro patrimônio cadastrado com o número ${codigo}.` };
        }
        if (descricao.length < 3 || descricao.length > 150) {
            return { ok: false, erro: 'A descrição deve ter entre 3 e 150 caracteres.' };
        }
        if (!CATEGORIAS_PATRIMONIO.includes(categoria)) {
            return { ok: false, erro: 'Selecione uma categoria válida.' };
        }
        if (!CONSERVACOES.includes(conservacao)) {
            return { ok: false, erro: 'Estado de conservação inválido.' };
        }
        if (!dataValida(dataCadastro)) {
            return { ok: false, erro: 'Data de cadastro inválida.' };
        }
        if (dataCadastro > hojeISO()) {
            return { ok: false, erro: 'A data de cadastro não pode ser futura.' };
        }
        if (!STATUS_PATRIMONIO.includes(status)) {
            return { ok: false, erro: 'Status do patrimônio inválido.' };
        }

        const manutencaoAberta = manutencaoAbertaDoPatrimonio(bem);
        if (manutencaoAberta && status !== 'Manutenção') {
            return {
                ok: false,
                erro: 'Este patrimônio possui uma manutenção em aberto e deve permanecer com o status "Manutenção" até ser concluída.'
            };
        }
        if (!manutencaoAberta && bem.status !== 'Manutenção' && status === 'Manutenção') {
            return {
                ok: false,
                erro: 'Para encaminhar um patrimônio para manutenção, utilize o botão "Manutenção" na listagem.'
            };
        }

        if (status === 'Cautelado') {
            const pessoa = usuariosAtivos().find((u) => u.nome === responsavel);
            if (!pessoa) {
                return { ok: false, erro: 'Selecione um responsável ativo para um patrimônio cautelado.' };
            }
        } else if (status === 'Disponível' || status === 'Baixado') {
            responsavel = SEM_RESPONSAVEL;
        }

        const codigoAnterior = bem.codigo;
        bem.codigo = codigo;
        bem.descricao = descricao;
        bem.categoria = categoria;
        bem.conservacao = conservacao;
        bem.dataCadastro = dataCadastro;
        bem.status = status;
        bem.responsavel = responsavel;

        if (codigoAnterior !== codigo) {
            appState.movimentacoes.forEach((mov) => {
                if (mov.patrimonio === codigoAnterior) mov.patrimonio = codigo;
            });
        }

        appState.manutencoes.forEach((mnt) => {
            if ((bem.id && mnt.assetId === bem.id) || mnt.patrimonioCodigo === codigoAnterior) {
                mnt.patrimonioCodigo = codigo;
                mnt.patrimonioDescricao = descricao;
                mnt.patrimonioCategoria = categoria;
                mnt.patrimonioConservacao = conservacao;
            }
        });

        return { ok: true, codigo, bem };
    }

    function excluirPatrimonioCore({ id, codigo }) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) return { ok: false, erro: 'Patrimônio não encontrado.' };

        if (manutencaoAbertaDoPatrimonio(bem)) {
            return { ok: false, erro: 'Este patrimônio possui uma manutenção em aberto e não pode ser excluído.' };
        }
        if (appState.manutencoes.some((m) => (bem.id && m.assetId === bem.id) || m.patrimonioCodigo === bem.codigo)) {
            return { ok: false, erro: 'Este patrimônio possui histórico de manutenções e não pode ser excluído.' };
        }
        if (appState.movimentacoes.some((m) => m.patrimonio === bem.codigo && m.acao !== 'Cadastro')) {
            return { ok: false, erro: 'Este patrimônio possui movimentações no histórico e não pode ser excluído.' };
        }

        appState.patrimonios = appState.patrimonios.filter((p) => p !== bem);
        appState.movimentacoes = appState.movimentacoes.filter((m) => !(m.patrimonio === bem.codigo && m.acao === 'Cadastro'));
        return { ok: true, codigo: bem.codigo };
    }

    function encaminharManutencaoCore({ id, codigo, problema, dataAbertura }) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) return { ok: false, erro: 'Patrimônio não encontrado.' };

        if (bem.status === 'Baixado') {
            return { ok: false, erro: 'Patrimônio baixado não pode ser encaminhado para manutenção.' };
        }
        if (bem.status === 'Manutenção' || manutencaoAbertaDoPatrimonio(bem)) {
            return { ok: false, erro: `O patrimônio ${bem.codigo} já está em manutenção ou possui uma solicitação aberta.` };
        }

        problema = String(problema || '').trim();
        dataAbertura = String(dataAbertura || hojeISO()).trim();

        if (problema.length < 3 || problema.length > 1000) {
            return { ok: false, erro: 'Descreva o problema do equipamento (entre 3 e 1000 caracteres).' };
        }
        if (!dataValida(dataAbertura)) {
            return { ok: false, erro: 'Data de abertura inválida.' };
        }
        if (dataAbertura > hojeISO()) {
            return { ok: false, erro: 'A data de abertura não pode ser futura.' };
        }

        const responsavelAtual = bem.responsavel || SEM_RESPONSAVEL;
        const usuario = findUsuarioByName(responsavelAtual);
        const uid = (window.crypto && typeof window.crypto.randomUUID === 'function')
            ? `mnt-${window.crypto.randomUUID()}`
            : `mnt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        const novaSolicitacao = {
            id: uid,
            assetId: bem.id || bem.codigo,
            patrimonioCodigo: bem.codigo,
            patrimonioDescricao: bem.descricao,
            patrimonioCategoria: bem.categoria,
            patrimonioConservacao: bem.conservacao,
            responsavel: responsavelAtual,
            departamento: usuario ? usuario.departamento : '—',
            statusAnterior: bem.status,
            problema,
            status: 'Em espera',
            dataAbertura,
            dataConclusao: null
        };

        bem.status = 'Manutenção';
        appState.manutencoes.unshift(novaSolicitacao);

        return { ok: true, manutencao: novaSolicitacao };
    }

    function atualizarStatusManutencaoCore({ id, novoStatus, dataConclusao }) {
        const mnt = appState.manutencoes.find((m) => m.id === id);
        if (!mnt) return { ok: false, erro: 'Solicitação de manutenção não encontrada.' };

        if (!STATUS_MANUTENCAO.includes(novoStatus)) {
            return { ok: false, erro: 'Status de manutenção inválido.' };
        }
        if (mnt.status === 'Concluído') {
            return { ok: false, erro: 'Esta manutenção já foi concluída e não pode ser alterada.' };
        }
        if (mnt.status === novoStatus) {
            return { ok: false, erro: `A solicitação já está com o status "${novoStatus}".` };
        }

        const bem = findPatrimonioByIdOrCode(mnt.assetId, mnt.patrimonioCodigo);
        if (!bem) return { ok: false, erro: 'Patrimônio vinculado à manutenção não encontrado.' };

        if (novoStatus === 'Concluído') {
            const conclusao = String(dataConclusao || hojeISO()).trim();
            if (!dataValida(conclusao)) return { ok: false, erro: 'Data de conclusão inválida.' };
            if (conclusao < mnt.dataAbertura) {
                return { ok: false, erro: 'A data de conclusão não pode ser anterior à data de abertura.' };
            }

            mnt.status = 'Concluído';
            mnt.dataConclusao = conclusao;
            bem.status = mnt.statusAnterior || 'Disponível';
            if (bem.status === 'Cautelado') {
                bem.responsavel = bem.responsavel && bem.responsavel !== SEM_RESPONSAVEL
                    ? bem.responsavel
                    : (mnt.responsavel || SEM_RESPONSAVEL);
            } else {
                bem.responsavel = SEM_RESPONSAVEL;
            }
        } else {
            mnt.status = novoStatus;
            bem.status = 'Manutenção';
        }

        return { ok: true, manutencao: mnt, patrimonioStatus: bem.status };
    }

    function cadastrarUsuarioCore({ nome, departamento, matricula }) {
        nome = String(nome || '').trim();
        departamento = String(departamento || '').trim();
        matricula = String(matricula || '').trim();

        if (nome.length < 3 || nome.length > 100) return { ok: false, erro: 'O nome deve ter entre 3 e 100 caracteres.' };
        if (!['Administrativo', 'Financeiro', 'Recursos Humanos', 'Tecnologia da Informação'].includes(departamento)) {
            return { ok: false, erro: 'Selecione um departamento válido.' };
        }
        if (!/^\d{6}$/.test(matricula)) return { ok: false, erro: 'A matrícula deve ter 6 dígitos.' };
        if (appState.usuarios.some((u) => norm(u.nome) === norm(nome))) return { ok: false, erro: `Já existe um usuário chamado ${nome}.` };
        if (appState.usuarios.some((u) => u.matricula === matricula)) return { ok: false, erro: `A matrícula ${matricula} já está em uso.` };

        appState.usuarios.push({ nome, departamento, matricula, status: 'Ativo' });
        return { ok: true, nome };
    }

    function registrarMovimentacaoCore({ patrimonio, acao, responsavel, data }) {
        const bem = findPatrimonio(patrimonio);
        data = data || hojeISO();

        if (!bem) return { ok: false, erro: 'Selecione um patrimônio.' };
        if (!ACOES.includes(acao)) return { ok: false, erro: 'Selecione a ação.' };
        if (!dataValida(data)) return { ok: false, erro: 'Data da movimentação inválida.' };
        if (bem.status === 'Baixado') return { ok: false, erro: `${bem.codigo} está baixado e não pode ser movimentado.` };
        if (manutencaoAbertaDoPatrimonio(bem)) {
            return { ok: false, erro: `${bem.codigo} possui uma solicitação de manutenção aberta. Conclua-a na área de Manutenção.` };
        }
        if (data < bem.dataCadastro) return { ok: false, erro: 'A movimentação não pode ser anterior ao cadastro do patrimônio.' };

        const exigeResponsavel = acao === 'Cautela' || acao === 'Transferência';
        if (exigeResponsavel) {
            const pessoa = usuariosAtivos().find((u) => u.nome === responsavel);
            if (!pessoa) return { ok: false, erro: 'Selecione um responsável ativo.' };
        }

        if (acao === 'Cautela' && bem.status !== 'Disponível') return { ok: false, erro: 'A cautela exige um patrimônio disponível.' };
        if (acao === 'Transferência' && bem.status !== 'Cautelado') return { ok: false, erro: 'A transferência exige um patrimônio cautelado.' };
        if (acao === 'Transferência' && bem.responsavel === responsavel) return { ok: false, erro: 'O patrimônio já está com este responsável.' };
        if (acao === 'Devolução' && bem.status !== 'Cautelado' && bem.status !== 'Manutenção') {
            return { ok: false, erro: 'A devolução só vale para patrimônio cautelado ou em manutenção.' };
        }
        if (acao === 'Manutenção' && bem.status === 'Manutenção') return { ok: false, erro: 'O patrimônio já está em manutenção.' };

        if (exigeResponsavel) {
            bem.status = 'Cautelado';
            bem.responsavel = responsavel;
        } else if (acao === 'Manutenção') {
            bem.status = 'Manutenção';
        } else {
            bem.status = { Devolução: 'Disponível', Baixa: 'Baixado' }[acao];
            bem.responsavel = SEM_RESPONSAVEL;
        }

        appState.movimentacoes.unshift({
            data, patrimonio: bem.codigo, acao,
            responsavel: exigeResponsavel ? responsavel : SEM_RESPONSAVEL,
            registradoPor: autor()
        });
        return { ok: true, status: bem.status };
    }

    function cadastrarProdutoCore({ produto, categoria, quantidade, minimo }) {
        produto = String(produto ?? '').trim();
        categoria = String(categoria ?? '').trim();
        quantidade = Number(quantidade);
        minimo = Number(minimo);

        if (produto.length < 2 || produto.length > 100)
            return { ok: false, erro: 'O nome deve ter entre 2 e 100 caracteres.' };
        if (categoria.length < 2 || categoria.length > 80)
            return { ok: false, erro: 'A categoria deve ter entre 2 e 80 caracteres.' };
        if (!Number.isInteger(quantidade) || quantidade < 0)
            return { ok: false, erro: 'A quantidade inicial deve ser um número inteiro igual ou maior que zero.' };
        if (!Number.isInteger(minimo) || minimo < 0)
            return { ok: false, erro: 'O estoque mínimo deve ser um número inteiro igual ou maior que zero.' };
        if (appState.estoque.some((i) => norm(i.produto) === norm(produto)))
            return { ok: false, erro: 'Já existe um produto com esse nome.' };

        appState.estoque.push({ produto, categoria, quantidade, minimo });
        return { ok: true };
    }

    function editarProdutoCore({ produtoAtual, produto, categoria, minimo }) {
        const item = appState.estoque.find((i) => norm(i.produto) === norm(produtoAtual));
        produto = String(produto ?? '').trim();
        categoria = String(categoria ?? '').trim();
        minimo = Number(minimo);

        if (!item) return { ok: false, erro: 'Produto não encontrado.' };
        if (produto.length < 2 || produto.length > 100)
            return { ok: false, erro: 'O nome deve ter entre 2 e 100 caracteres.' };
        if (categoria.length < 2 || categoria.length > 80)
            return { ok: false, erro: 'A categoria deve ter entre 2 e 80 caracteres.' };
        if (!Number.isInteger(minimo) || minimo < 0)
            return { ok: false, erro: 'O estoque mínimo deve ser um número inteiro igual ou maior que zero.' };
        if (appState.estoque.some((i) => i !== item && norm(i.produto) === norm(produto)))
            return { ok: false, erro: 'Já existe outro produto com esse nome.' };

        const nomeAnterior = item.produto;
        item.produto = produto;
        item.categoria = categoria;
        item.minimo = minimo;

        if (norm(nomeAnterior) !== norm(produto)) {
            appState.estoqueMovimentos.forEach((mov) => {
                if (norm(mov.produto) === norm(nomeAnterior)) mov.produto = produto;
            });
        }

        return { ok: true };
    }

    function excluirProdutoCore({ produto }) {
        const item = appState.estoque.find((i) => norm(i.produto) === norm(produto));
        if (!item) return { ok: false, erro: 'Produto não encontrado.' };

        if (appState.estoqueMovimentos.some((mov) => norm(mov.produto) === norm(item.produto)))
            return { ok: false, erro: 'Este produto possui movimentações no histórico e não pode ser excluído.' };

        appState.estoque = appState.estoque.filter((i) => i !== item);
        return { ok: true };
    }

    function registrarEstoqueCore({ produto, tipo, quantidade, data }) {
        const item = appState.estoque.find((i) => norm(i.produto) === norm(produto));
        quantidade = Number(quantidade);
        data = data || hojeISO();

        if (!item) return { ok: false, erro: 'Selecione um produto.' };
        if (tipo !== 'Entrada' && tipo !== 'Saída') return { ok: false, erro: 'Selecione entrada ou saída.' };
        if (!dataValida(data) || data > hojeISO()) return { ok: false, erro: 'Informe uma data válida, que não seja futura.' };
        if (!Number.isInteger(quantidade) || quantidade <= 0) return { ok: false, erro: 'Informe uma quantidade inteira maior que zero.' };
        if (tipo === 'Saída' && quantidade > item.quantidade) return { ok: false, erro: `Saída maior que o saldo (${item.quantidade}).` };

        item.quantidade += tipo === 'Entrada' ? quantidade : -quantidade;
        appState.estoqueMovimentos.unshift({ produto: item.produto, tipo, quantidade, data });
        return { ok: true, saldo: item.quantidade };
    }

    function patrimoniosDoCliente(cliente) {
        return cliente ? appState.patrimonios.filter((p) => p.responsavel === cliente.nome) : [];
    }

    function dataCautela(codigo, nome) {
        const mov = appState.movimentacoes.find((m) => m.patrimonio === codigo
            && m.responsavel === nome && (m.acao === 'Cautela' || m.acao === 'Transferência'));
        return mov ? mov.data : '';
    }

    function movimentacoesDoCliente(cliente) {
        if (!cliente) return [];
        return appState.movimentacoes.filter((m) => m.responsavel === cliente.nome);
    }

    /* ---------- renderização ---------- */

    function getStatusBadge(status) {
        const map = {
            'Disponível': 'available', 'Cautelado': 'cautioned', 'Manutenção': 'maintenance', 'Baixado': 'maintenance',
            'Ativo': 'available', 'Inativo': 'maintenance', 'Estoque baixo': 'maintenance', 'Normal': 'available',
            'Em uso': 'cautioned', 'Devolvido': 'available',
            'Em espera': 'waiting', 'Em manutenção': 'maintenance', 'Concluído': 'available'
        };
        return map[status] || 'available';
    }

    const badge = (status) => `<span class="status ${getStatusBadge(status)}">${esc(status)}</span>`;
    const setRows = (tbody, rows, colspan) => {
        if (!tbody) return;
        tbody.innerHTML = rows.length
            ? rows.join('')
            : `<tr><td colspan="${colspan}" style="text-align:center;color:#68778d">Nenhum registro.</td></tr>`;
    };

    // RF11: pesquisa por número de patrimônio, descrição ou responsável (sem diferenciar maiúsculas/acentos).
    const semAcento = (s) => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');

    function filtrarPatrimonios(lista, termo) {
        const busca = semAcento(termo);
        if (!busca) return lista;
        return lista.filter((item) => [item.codigo, item.descricao, item.responsavel]
            .some((campo) => semAcento(campo).includes(busca)));
    }

    /* ---------- tela de filtros de equipamentos ---------- */

    // Situações que a tela de filtros separa (os baixados aparecem em "Todos").
    const SITUACOES_FILTRO = ['Disponível', 'Cautelado', 'Manutenção'];
    const soLetrasENumeros = (s) => semAcento(s).replace(/[^a-z0-9]/g, '');
    const filtrosEquipamento = { status: '', tombo: '', usuario: '', categoria: '' };

    // Filtra por situação, tombo (número de patrimônio), usuário responsável
    // (nome ou matrícula) e categoria. Todos os critérios são combinados (E).
    function filtrarEquipamentos(lista, filtros = {}, usuarios = []) {
        const tombo = soLetrasENumeros(filtros.tombo);
        const usuario = semAcento(filtros.usuario);
        const nomesDaMatricula = usuario
            ? usuarios.filter((u) => semAcento(u.matricula) === usuario).map((u) => semAcento(u.nome))
            : [];
        return lista.filter((item) => {
            if (filtros.status && item.status !== filtros.status) return false;
            if (filtros.categoria && item.categoria !== filtros.categoria) return false;
            if (tombo && !soLetrasENumeros(item.codigo).includes(tombo)) return false;
            if (usuario) {
                const responsavel = item.responsavel === SEM_RESPONSAVEL ? '' : semAcento(item.responsavel);
                if (!responsavel) return false;
                if (!responsavel.includes(usuario) && !nomesDaMatricula.includes(responsavel)) return false;
            }
            return true;
        });
    }

    function renderFiltros() {
        const tabela = document.getElementById('filtroTabela');
        if (!tabela) return;

        // Contagem de cada situação respeitando tombo, usuário e categoria.
        const semStatus = filtrarEquipamentos(appState.patrimonios, { ...filtrosEquipamento, status: '' }, appState.usuarios);
        const qtd = (status) => (status ? semStatus.filter((p) => p.status === status).length : semStatus.length);
        $$('#filtros [data-filtro-status]').forEach((botao) => {
            const status = botao.dataset.filtroStatus;
            const ativo = status === filtrosEquipamento.status;
            botao.classList.toggle('active', ativo);
            botao.setAttribute('aria-pressed', String(ativo));
            const contador = $('.filter-chip-count', botao);
            if (contador) contador.textContent = qtd(status);
        });

        setSelectOptions(document.getElementById('filtroCategoria'),
            [...new Set(appState.patrimonios.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
            'Todas as categorias');
        const listaUsuarios = document.getElementById('filtroUsuariosLista');
        if (listaUsuarios) {
            listaUsuarios.innerHTML = appState.usuarios
                .map((u) => `<option value="${esc(u.nome)}">${esc(u.matricula ? `Matrícula ${u.matricula}` : '')}</option>`)
                .join('');
        }

        const lista = filtrarEquipamentos(appState.patrimonios, filtrosEquipamento, appState.usuarios);
        const resumo = document.getElementById('filtroResumo');
        if (resumo) {
            resumo.textContent = `${lista.length} de ${appState.patrimonios.length} equipamento${appState.patrimonios.length === 1 ? '' : 's'} encontrado${lista.length === 1 ? '' : 's'}`;
        }

        if (lista.length === 0) {
            setRows(tabela, ['<tr><td colspan="6" style="text-align:center;color:#68778d">Nenhum equipamento encontrado com esses filtros.</td></tr>'], 6);
            return;
        }
        setRows(tabela, lista.map((item) => `
            <tr>
                <td><strong>${esc(item.codigo)}</strong></td>
                <td>${esc(item.descricao)}</td>
                <td>${esc(item.categoria)}</td>
                <td>${esc(item.responsavel || SEM_RESPONSAVEL)}</td>
                <td>${badge(item.status)}</td>
                <td>${esc(item.conservacao || '—')}</td>
            </tr>`), 6);
    }

    // Abre a tela de filtros já com uma situação escolhida (usado pelos cards do dashboard).
    function abrirFiltros(status = '') {
        filtrosEquipamento.status = SITUACOES_FILTRO.includes(status) ? status : '';
        renderFiltros();
        navigate('filtros');
    }

    function ligarFiltros() {
        $$('#filtros [data-filtro-status]').forEach((botao) => {
            botao.addEventListener('click', () => {
                filtrosEquipamento.status = botao.dataset.filtroStatus;
                renderFiltros();
            });
        });
        [['filtroTombo', 'tombo', 'input'], ['filtroUsuario', 'usuario', 'input'], ['filtroCategoria', 'categoria', 'change']]
            .forEach(([id, chave, evento]) => {
                const campo = document.getElementById(id);
                if (!campo) return;
                campo.addEventListener(evento, () => {
                    filtrosEquipamento[chave] = campo.value;
                    renderFiltros();
                });
            });
        const limpar = document.getElementById('filtroLimpar');
        if (limpar) {
            limpar.addEventListener('click', () => {
                Object.keys(filtrosEquipamento).forEach((chave) => { filtrosEquipamento[chave] = ''; });
                ['filtroTombo', 'filtroUsuario', 'filtroCategoria'].forEach((id) => {
                    const campo = document.getElementById(id);
                    if (campo) campo.value = '';
                });
                renderFiltros();
            });
        }

        // Cards do dashboard viram atalhos: Total, Disponíveis, Cautelados, Em manutenção.
        ['', 'Disponível', 'Cautelado', 'Manutenção'].forEach((status, index) => {
            const card = $$('#dashboard .stat-card')[index];
            if (!card) return;
            card.classList.add('stat-card-link');
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('title', 'Ver estes equipamentos na tela de filtros');
            card.addEventListener('click', () => abrirFiltros(status));
            card.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    abrirFiltros(status);
                }
            });
        });
    }

    function renderPatrimonios() {
        const campoBusca = document.getElementById('buscaPatrimonio');
        const termo = campoBusca ? campoBusca.value : '';
        const lista = filtrarPatrimonios(appState.patrimonios, termo);
        if (termo.trim() && lista.length === 0) {
            setRows($('#patrimonioTable'), [
                `<tr><td colspan="6" style="text-align:center;color:#68778d">Nenhum patrimônio encontrado para "${esc(termo.trim())}".</td></tr>`
            ], 6);
            return;
        }
        setRows($('#patrimonioTable'), lista.map((item) => {
            const aberta = manutencaoAbertaDoPatrimonio(item);
            const bloqueadoManutencao = item.status === 'Manutenção' || item.status === 'Baixado' || Boolean(aberta);
            const tituloManutencao = item.status === 'Baixado'
                ? 'Patrimônio baixado não pode ir para manutenção'
                : (bloqueadoManutencao ? 'Este patrimônio já está em manutenção' : 'Encaminhar para manutenção');
            return `
                <tr>
                    <td>${esc(item.codigo)}</td>
                    <td>${esc(item.descricao)}</td>
                    <td>${esc(item.categoria)}</td>
                    <td>${esc(item.responsavel || SEM_RESPONSAVEL)}</td>
                    <td>${badge(item.status)}</td>
                    <td>
                        <div class="table-actions">
                            <button type="button" class="secondary-button btn-sm" data-asset-action="edit" data-asset-id="${esc(item.id || item.codigo)}" data-asset-code="${esc(item.codigo)}">Editar</button>
                            <button type="button" class="warning-button btn-sm" data-asset-action="maintenance" data-asset-id="${esc(item.id || item.codigo)}" data-asset-code="${esc(item.codigo)}" aria-disabled="${bloqueadoManutencao ? 'true' : 'false'}" title="${esc(tituloManutencao)}">Manutenção</button>
                            ${item.status === 'Baixado'
                                ? `<button type="button" class="secondary-button btn-sm" data-asset-action="reactivate" data-asset-id="${esc(item.id || item.codigo)}" data-asset-code="${esc(item.codigo)}">Reativar</button>`
                                : `<button type="button" class="secondary-button btn-sm" data-asset-action="deactivate" data-asset-id="${esc(item.id || item.codigo)}" data-asset-code="${esc(item.codigo)}" title="Dar baixa: o bem sai de uso, mas continua no histórico">Desativar</button>`}
                            <button type="button" class="danger-button btn-sm" data-asset-action="delete" data-asset-id="${esc(item.id || item.codigo)}" data-asset-code="${esc(item.codigo)}">Excluir</button>
                        </div>
                    </td>
                </tr>`;
        }), 6);
    }

    function renderManutencoes() {
        const resumo = resumoManutencoes();
        const totalEl = document.getElementById('manutencaoTotal');
        const esperaEl = document.getElementById('manutencaoEspera');
        const andamentoEl = document.getElementById('manutencaoAndamento');
        const concluidasEl = document.getElementById('manutencaoConcluidas');
        if (totalEl) totalEl.textContent = resumo.total;
        if (esperaEl) esperaEl.textContent = resumo.emEspera;
        if (andamentoEl) andamentoEl.textContent = resumo.emManutencao;
        if (concluidasEl) concluidasEl.textContent = resumo.concluidas;

        const filtroStatus = document.getElementById('filtroStatusManutencao');
        const filtroBusca = document.getElementById('filtroBuscaManutencao');
        const statusSelecionado = filtroStatus ? filtroStatus.value : 'todas';
        const termo = norm(filtroBusca ? filtroBusca.value : '');

        const lista = (Array.isArray(appState.manutencoes) ? appState.manutencoes : [])
            .filter((m) => {
                if (statusSelecionado === 'abertas') return m.status !== 'Concluído';
                if (statusSelecionado !== 'todas') return m.status === statusSelecionado;
                return true;
            })
            .filter((m) => {
                if (!termo) return true;
                return norm(m.patrimonioCodigo).includes(termo)
                    || norm(m.patrimonioDescricao).includes(termo)
                    || norm(m.patrimonioCategoria).includes(termo)
                    || norm(m.problema).includes(termo);
            });

        setRows($('#manutencaoTable'), lista.map((m) => {
            const controleStatus = m.status === 'Concluído'
                ? ''
                : `<select class="sf-status-select" data-maintenance-status-select data-maintenance-id="${esc(m.id)}" aria-label="Alterar status da manutenção de ${esc(m.patrimonioCodigo)}">
                        ${STATUS_MANUTENCAO.map((s) => `<option value="${esc(s)}" ${m.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                   </select>`;
            return `
                <tr data-maintenance-row="${esc(m.id)}" style="cursor:pointer">
                    <td><strong>${esc(m.patrimonioCodigo)}</strong></td>
                    <td>${esc(m.patrimonioDescricao)}</td>
                    <td>${esc(m.patrimonioCategoria)}</td>
                    <td>${badge(m.status)}</td>
                    <td>${toBR(m.dataAbertura)}</td>
                    <td>${m.dataConclusao ? toBR(m.dataConclusao) : '—'}</td>
                    <td>
                        <div class="table-actions">
                            ${controleStatus}
                            <button type="button" class="secondary-button btn-sm" data-maintenance-action="details" data-maintenance-id="${esc(m.id)}">Detalhes</button>
                        </div>
                    </td>
                </tr>`;
        }), 7);
    }

    const FUNCOES = { admin: 'Administrador', operator: 'Operador', client: 'Cliente' };

    function acoesUsuario(u) {
        if (!isAdministrador() || !u.id) return '<span style="color:#68778d">—</span>';
        const proprio = currentUser && currentUser.id === u.id;
        if (proprio) return '<span style="color:#68778d">Sua conta</span>';
        const opcoes = Object.keys(FUNCOES).map((papel) =>
            `<option value="${papel}"${papel === u.funcao ? ' selected' : ''}>${FUNCOES[papel]}</option>`).join('');
        const ativo = u.status === 'Ativo';
        return `
            <label class="sr-only" for="funcao-${esc(u.id)}" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Função de ${esc(u.nome)}</label>
            <select id="funcao-${esc(u.id)}" data-user-role="${esc(u.id)}" style="padding:6px 8px;border:1px solid #d6dde8;border-radius:6px">${opcoes}</select>
            <button type="button" class="action-button" data-user-reset="${esc(u.id)}">Resetar senha</button>
            <button type="button" class="action-button" data-user-toggle="${esc(u.id)}" data-user-active="${ativo ? '1' : '0'}">${ativo ? 'Desativar' : 'Reativar'}</button>
            <button type="button" class="danger-button btn-sm" data-user-delete="${esc(u.id)}">Excluir</button>`;
    }

    // Exclusão definitiva de usuário (somente admin). Os bens que estavam com a
    // pessoa voltam a ficar disponíveis; o histórico antigo é mantido.
    // O banco (admin_delete_user) aplica a mesma regra.
    function excluirUsuarioCore({ id, nome }, idUsuarioAtual) {
        const usuario = appState.usuarios.find((u) => (id && u.id === id) || (!id && u.nome === nome));
        if (!usuario) return { ok: false, erro: 'Usuário não encontrado.' };
        if (idUsuarioAtual && usuario.id === idUsuarioAtual) return { ok: false, erro: 'Você não pode excluir a sua própria conta.' };

        let liberados = 0;
        appState.patrimonios.forEach((bem) => {
            if (bem.responsavel !== usuario.nome) return;
            if (bem.status === 'Cautelado') {
                bem.status = 'Disponível';
                appState.movimentacoes.unshift({
                    data: hojeISO(), patrimonio: bem.codigo, acao: 'Devolução',
                    responsavel: SEM_RESPONSAVEL, registradoPor: autor()
                });
            }
            bem.responsavel = SEM_RESPONSAVEL;
            liberados += 1;
        });
        appState.usuarios = appState.usuarios.filter((u) => u !== usuario);
        return { ok: true, nome: usuario.nome, liberados };
    }

    // Desativar patrimônio = baixa (reversível pelo botão Reativar).
    function desativarPatrimonioCore({ id, codigo }) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) return { ok: false, erro: 'Patrimônio não encontrado.' };
        if (bem.status === 'Baixado') return { ok: false, erro: `${bem.codigo} já está desativado.` };
        if (bem.status === 'Cautelado') {
            return { ok: false, erro: `${bem.codigo} está cautelado com ${bem.responsavel}. Registre a devolução antes de desativar.` };
        }
        if (bem.status === 'Manutenção' || manutencaoAbertaDoPatrimonio(bem)) {
            return { ok: false, erro: `${bem.codigo} está em manutenção. Conclua a manutenção antes de desativar.` };
        }
        const resultado = registrarMovimentacaoCore({ patrimonio: bem.codigo, acao: 'Baixa', data: hojeISO() });
        return resultado.ok ? { ok: true, codigo: bem.codigo } : resultado;
    }

    function reativarPatrimonioCore({ id, codigo }) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) return { ok: false, erro: 'Patrimônio não encontrado.' };
        if (bem.status !== 'Baixado') return { ok: false, erro: `${bem.codigo} não está desativado.` };
        bem.status = 'Disponível';
        bem.responsavel = SEM_RESPONSAVEL;
        return { ok: true, codigo: bem.codigo };
    }

    function renderUsuarios() {
        const gerenciar = isAdministrador() && appState.usuarios.some((u) => u.id);
        const cabecalho = $('#usuarios thead tr');
        if (cabecalho) {
            cabecalho.innerHTML = '<th>Nome</th><th>Departamento</th><th>Patrimônios</th><th>Função</th><th>Status</th>'
                + (gerenciar ? '<th>Ações</th>' : '');
        }
        const colunas = gerenciar ? 6 : 5;
        setRows($('#usuarios tbody'), appState.usuarios.map((u) => `
            <tr><td>${esc(u.nome)}</td><td>${esc(u.departamento)}</td><td>${countByResponsavel(u.nome)}</td>
            <td>${esc(FUNCOES[u.funcao] || 'Responsável')}</td><td>${badge(u.status)}</td>
            ${gerenciar ? `<td style="white-space:nowrap">${acoesUsuario(u)}</td>` : ''}</tr>`), colunas);
    }

    function renderEstoque() {
        const cabecalho = $('#estoque thead tr');
        if (cabecalho && !cabecalho.querySelector('[data-product-actions]')) {
            const th = document.createElement('th');
            th.textContent = 'Ações';
            th.setAttribute('data-product-actions', '');
            cabecalho.appendChild(th);
        }

        setRows($('#estoque tbody'), appState.estoque.map((i) => `
            <tr>
                <td>${esc(i.produto)}</td><td>${esc(i.categoria)}</td>
                <td>${i.quantidade}</td><td>${i.minimo}</td>
                <td>${badge(situacaoEstoque(i))}</td>
                <td>
                    <button type="button" class="action-button" data-product-action="edit" data-product="${esc(i.produto)}">Editar</button>
                    <button type="button" class="action-button" data-product-action="delete" data-product="${esc(i.produto)}">Excluir</button>
                </td>
            </tr>`), 6);

        const alertas = $('#estoqueAlertas');
        if (alertas) {
            const produtosBaixos = appState.estoque.filter(estaComEstoqueBaixo);

            alertas.innerHTML = produtosBaixos.length
                ? `<strong>Atenção: ${produtosBaixos.length} produto(s) no limite ou abaixo do estoque mínimo.</strong>
                   <ul>${produtosBaixos.map((item) =>
                       `<li>${esc(item.produto)} — atual: ${Number(item.quantidade).toLocaleString('pt-BR')}; mínimo: ${Number(item.minimo).toLocaleString('pt-BR')}</li>`
                   ).join('')}</ul>`
                : '';

            alertas.style.display = produtosBaixos.length ? 'block' : 'none';
        }
        const valores = $$('#estoque .stat-card strong');
        const r = resumoEstoque();
        const dados = [r.totalItens, r.entradasMes, r.saidasMes, r.estoqueBaixo];
        valores.forEach((el, index) => { if (index < dados.length) el.textContent = dados[index].toLocaleString('pt-BR'); });
    }

    function renderMovimentacoes() {
        setRows($('#movimentacoes tbody'), appState.movimentacoes.map((m) => `
            <tr><td>${toBR(m.data)}</td><td>${esc(m.patrimonio)}</td><td>${esc(m.acao)}</td>
            <td>${esc(m.responsavel || SEM_RESPONSAVEL)}</td><td>${esc(m.registradoPor)}</td></tr>`), 5);
    }

    function renderEstoqueMovimentos() {
        const movimentos = [...appState.estoqueMovimentos]
            .sort((a, b) => String(b.data).localeCompare(String(a.data)));

        setRows($('#estoqueMovimentosTable'), movimentos.map((m) => `
            <tr>
                <td>${toBR(m.data)}</td>
                <td>${esc(m.produto)}</td>
                <td><span class="status ${m.tipo === 'Entrada' ? 'available' : 'maintenance'}">${esc(m.tipo)}</span></td>
                <td>${Number(m.quantidade).toLocaleString('pt-BR')}</td>
            </tr>`), 4);
    }

    function renderLanding() {
        const r = resumoPatrimonios();
        const campos = { liveTotal: r.total, liveCautelados: r.cautelados, liveDisponiveis: r.disponiveis, liveManutencao: r.manutencao };
        Object.keys(campos).forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.textContent = campos[id];
        });
    }

    function renderDashboardTotals() {
        const r = resumoPatrimonios();
        const dados = [r.total, r.disponiveis, r.cautelados, r.manutencao];

        $$('#dashboard .stat-card strong').forEach((el, index) => {
            if (index < dados.length) el.textContent = dados[index];
        });

        const estoque = resumoEstoque();
        const totalProdutos = document.getElementById('dashboardTotalProdutos');
        const estoqueBaixo = document.getElementById('dashboardEstoqueBaixo');

        if (totalProdutos) totalProdutos.textContent = appState.estoque.length;
        if (estoqueBaixo) estoqueBaixo.textContent = estoque.estoqueBaixo;
    }

    function renderClientPortal() {
        const cliente = currentUser && currentUser.tipo === 'cliente' ? currentUser : null;
        const nome = cliente ? cliente.nome : '';
        if (!cliente) return;

        const nameEl = $('#client-portal strong');
        if (nameEl) nameEl.textContent = nome;
        const top = $('.client-top-user');
        if (top) top.textContent = `${nome} · Cliente`;
        const welcome = $('#client-dashboard h1');
        if (welcome) welcome.textContent = `Olá, ${nome}.`;

        const meus = patrimoniosDoCliente(cliente);
        const r = resumoPatrimonios();
        const stats = $$('#client-dashboard .client-stat strong');
        [meus.length, r.disponiveis, r.manutencao].forEach((v, i) => { if (stats[i]) stats[i].textContent = v; });

        const linhaResumo = (p) => `<tr><td>${esc(p.codigo)}</td><td>${esc(p.descricao)}</td><td>${esc(p.categoria)}</td><td>${badge('Em uso')}</td></tr>`;
        setRows($('#client-dashboard tbody'), meus.slice(0, 3).map(linhaResumo), 4);

        setRows($('#client-patrimonios tbody'), meus.map((p) => `
            <tr><td>${esc(p.codigo)}</td><td>${esc(p.descricao)}</td><td>${esc(p.categoria)}</td>
            <td>${toBR(dataCautela(p.codigo, nome))}</td><td>${badge('Em uso')}</td></tr>`), 5);

        const codigosMeus = new Set(meus.map((p) => p.codigo));
        setRows($('#client-movimentacoes tbody'), movimentacoesDoCliente(cliente).map((m) => `
            <tr><td>${toBR(m.data)}</td><td>${esc(m.patrimonio)}</td><td>${esc(m.acao)}</td>
            <td>${badge(codigosMeus.has(m.patrimonio) ? 'Em uso' : 'Devolvido')}</td></tr>`), 4);
    }

    function syncDateField() {
        const field = document.getElementById('dataCadastro');
        if (!field) return;
        field.max = hojeISO();
        if (!field.value) field.value = hojeISO();
    }

    function setSelectOptions(select, options, placeholder) {
        if (!select) return;
        const atual = select.value;
        select.innerHTML = (placeholder ? `<option value="">${esc(placeholder)}</option>` : '')
            + options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
        if (options.includes(atual)) select.value = atual;
    }

    function renderForms() {
        setSelectOptions(document.getElementById('movPatrimonio'),
            appState.patrimonios.filter((p) => p.status !== 'Baixado').map((p) => p.codigo), 'Selecione');
        setSelectOptions(document.getElementById('movResponsavel'), usuariosAtivos().map((u) => u.nome), 'Selecione');
        setSelectOptions(document.getElementById('estProduto'), appState.estoque.map((i) => i.produto), 'Selecione');
        toggleResponsavel();
    }

    function renderAll() {
        try {
            renderPatrimonios();
            renderManutencoes();
            renderFiltros();
            renderUsuarios();
            renderEstoque();
            renderMovimentacoes();
            renderEstoqueMovimentos();
            renderDashboardTotals();
            renderLanding();
            renderClientPortal();
            renderForms();
            syncDateField();
        } catch (error) {
            console.error('Falha ao atualizar as telas do StockFlow:', error);
            showAlert('dashboard', 'Ocorreu um erro ao atualizar o sistema. Recarregue a página e tente novamente.', true);
        }
    }

    /* ---------- avisos ---------- */

    function showAlert(sectionId, message, erro = false) {
        const section = document.getElementById(sectionId);
        if (!section) return;
        let box = $('.alert.js-alert', section);
        if (!box) {
            box = document.createElement('div');
            box.className = 'alert js-alert';
            const header = $('.page-header', section);
            if (header) header.after(box); else section.prepend(box);
        }
        box.setAttribute('role', erro ? 'alert' : 'status');
        box.setAttribute('aria-live', erro ? 'assertive' : 'polite');
        box.setAttribute('aria-atomic', 'true');
        box.textContent = message;
        box.style.background = erro ? '#fdecea' : '#e7f6ed';
        box.style.color = erro ? '#8e2b20' : '#11653e';
        box.style.display = 'block';
        clearTimeout(box._timer);
        box._timer = setTimeout(() => { box.style.display = 'none'; }, 4000);
    }

    /* ---------- navegação ---------- */

    function setDisplay(ids, active) {
        ['landing', 'app', 'client-login', 'client-portal'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.style.display = id === active ? 'block' : 'none';
        });
    }

    function scrollTop() {
        if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
    }

    function showScreen(screen) {
        $$('.page').forEach((page) => page.classList.remove('active'));
        const target = document.getElementById(screen);
        if (target) target.classList.add('active');
        $$('.menu-button').forEach((button) => button.classList.toggle('active', button.dataset.screen === screen));
        scrollTop();
    }

    // Painel administrativo: exige login de administrador
    function openApp(tela = 'dashboard') {
        if (!isAdmin()) {
            telaPendente = tela;
            openClientLogin();
            return;
        }
        abrirPainel();
        if (tela !== 'dashboard') navigate(tela);
    }

    function abrirPainel() {
        const nome = document.getElementById('adminNome');
        if (nome) nome.textContent = `${currentUser.nome} · Administrador`;
        setDisplay(null, 'app');
        navigationHistory = [];
        currentScreen = 'dashboard';
        showScreen('dashboard');
    }

    // Navegação das telas administrativas, incluindo o suporte.
    function navigate(screen) {
        if (!screen) return;

        if (['solicitacoes-contato', 'suporte'].includes(screen) && !isAdmin()) {
            openApp(screen);
            return;
        }

        if (screen === currentScreen) {
            if (screen === 'solicitacoes-contato') {
                void sincronizarSolicitacoesContato();
            }
            if (screen === 'suporte') {
                window.STOCKFLOW_SUPPORT_ADMIN?.carregar();
            }
            return;
        }

        navigationHistory.push(currentScreen);
        currentScreen = screen;
        showScreen(screen);

        if (screen === 'solicitacoes-contato') {
            void sincronizarSolicitacoesContato();
        }
        if (screen === 'suporte') {
            window.STOCKFLOW_SUPPORT_ADMIN?.carregar();
        }
    }

    // Troca de tela sem deixar o formulário concluído no histórico
    function replaceWith(screen) {
        if (navigationHistory[navigationHistory.length - 1] === screen) navigationHistory.pop();
        currentScreen = screen;
        showScreen(screen);
    }

    function goBack() {
        if (navigationHistory.length === 0) {
            setDisplay(null, 'landing');
            scrollTop();
            return;
        }
        currentScreen = navigationHistory.pop();
        showScreen(currentScreen);
    }

    function openClientLogin() {
        setDisplay(null, 'client-login');
        ['loginUsuario', 'loginSenha'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
        const erro = document.getElementById('loginError');
        if (erro) erro.style.display = 'none';
        scrollTop();
    }

    function backToLanding() {
        setDisplay(null, 'landing');
        scrollTop();
    }

    function showClientScreen(screen) {
        $$('.client-page').forEach((page) => page.classList.remove('active'));
        const target = document.getElementById(screen);
        if (target) target.classList.add('active');
        $$('.client-menu').forEach((button) => button.classList.toggle('active', button.dataset.clientScreen === screen));
        scrollTop();
    }

    function autenticar(usuario, senha) {
        void usuario;
        void senha;
        return null;
    }

    // Conta com senha provisória (criada ou resetada pelo admin): exige a troca
    // antes de liberar o sistema. Se a pessoa escolher sair, encerra a sessão.
    async function garantirSenhaDefinitiva(session) {
        if (!session || !session.profile || !session.profile.must_change_password) return true;
        if (!window.StockFlowPassword) return true;
        const trocou = await window.StockFlowPassword.exigirTrocaDeSenha({
            nome: session.profile.name,
            service: window.STOCKFLOW_SERVICE
        });
        if (trocou) return true;
        try { await window.STOCKFLOW_SERVICE.signOut(); } catch (error) { console.error(error); }
        currentUser = null;
        gravarSessao(null);
        return false;
    }

    async function loginCliente(event) {
        event.preventDefault();
        const usuario = document.getElementById('loginUsuario').value;
        const senha = document.getElementById('loginSenha').value;
        const erro = document.getElementById('loginError');

        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            try {
                const session = await window.STOCKFLOW_SERVICE.signIn(usuario.trim(), senha);
                const role = session.profile.role;
                if (!['admin', 'operator'].includes(role)) {
                    window.location.assign('cliente.html');
                    return;
                }
                if (!(await garantirSenhaDefinitiva(session))) {
                    openClientLogin();
                    return;
                }
                currentUser = {
                    tipo: 'admin',
                    papel: role,
                    id: session.user.id,
                    nome: session.profile.name,
                    usuario: session.user.email
                };
                gravarSessao(currentUser);
                if (erro) erro.style.display = 'none';

                const destino = telaPendente || 'dashboard';
                telaPendente = null;
                openApp(destino);
                sincronizarPatrimoniosSupabase();
                sincronizarEstoqueSupabase();
                return;
            } catch (error) {
                if (!error || error.status !== 400) console.error(error);
                currentUser = null;
                gravarSessao(null);
                if (erro) {
                    const credenciaisInvalidas = !error || error.status === 400 || !error.message;
                    erro.textContent = credenciaisInvalidas ? 'E-mail ou senha inválidos.' : error.message;
                    erro.style.display = 'block';
                }
                return;
            }
        }

        const conta = autenticar(usuario, senha);

        if (!conta) {
            if (erro) erro.style.display = 'block';
            return;
        }
        if (erro) erro.style.display = 'none';
        currentUser = conta;
        gravarSessao(conta);

        if (conta.tipo === 'admin') {
            const destino = telaPendente || 'dashboard';
            telaPendente = null;
            openApp(destino);
            return;
        }
        setDisplay(null, 'client-portal');
        showClientScreen('client-dashboard');
        renderClientPortal();
        scrollTop();
    }

    function logoutCliente() {
        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            window.STOCKFLOW_SERVICE.signOut().catch((error) => console.error(error));
        }
        currentUser = null;
        telaPendente = null;
        gravarSessao(null);
        ['loginUsuario', 'loginSenha'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
        backToLanding();
    }

    /* ---------- formulários ---------- */

    async function cadastrarPatrimonio(event) {
        event.preventDefault();
        if (!event.target.checkValidity()) {
            event.target.reportValidity();
            return;
        }
        const val = (id) => (document.getElementById(id) ? document.getElementById(id).value : '');
        const resultado = cadastrarPatrimonioCore({
            codigo: val('numeroPatrimonio'),
            descricao: val('descricaoPatrimonio'),
            categoria: val('categoriaPatrimonio'),
            conservacao: val('conservacaoPatrimonio') || 'Bom',
            dataCadastro: val('dataCadastro')
        });

        if (!resultado.ok) {
            showAlert('cadastro-patrimonio', resultado.erro, true);
            return;
        }

        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            try {
                await window.STOCKFLOW_SERVICE.createAsset({
                    codigo: val('numeroPatrimonio').trim().toUpperCase(),
                    descricao: val('descricaoPatrimonio').trim(),
                    categoria: val('categoriaPatrimonio').trim(),
                    conservacao: val('conservacaoPatrimonio') || 'Bom',
                    dataCadastro: val('dataCadastro')
                });
                await sincronizarPatrimoniosSupabase();
                event.target.reset();
                syncDateField();
                replaceWith('patrimonios');
                showAlert('patrimonios', `Patrimônio ${resultado.codigo} cadastrado com sucesso.`);
                return;
            } catch (error) {
                console.error(error);
                await sincronizarPatrimoniosSupabase();
                showAlert('cadastro-patrimonio', error.message || 'Não foi possível cadastrar o patrimônio no banco.', true);
                return;
            }
        }

        if (!saveState()) {
            renderAll();
            showAlert('cadastro-patrimonio', 'Não foi possível salvar. A alteração foi desfeita.', true);
            return;
        }
        renderAll();
        event.target.reset();
        syncDateField();
        replaceWith('patrimonios');
        showAlert('patrimonios', `Patrimônio ${resultado.codigo} cadastrado com sucesso.`);
    }

    async function cadastrarUsuario(event) {
        event.preventDefault();
        if (!event.target.checkValidity()) {
            event.target.reportValidity();
            return;
        }
        const val = (id) => (document.getElementById(id) ? document.getElementById(id).value : '');
        const resultado = cadastrarUsuarioCore({
            nome: val('nomeUsuario'),
            departamento: val('departamentoUsuario'),
            matricula: val('matriculaUsuario')
        });

        if (!resultado.ok) {
            showAlert('cadastro-usuario', resultado.erro, true);
            return;
        }

        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            if (!isAdministrador()) {
                await sincronizarPatrimoniosSupabase();
                showAlert('cadastro-usuario', 'Somente o administrador pode cadastrar usuários.', true);
                return;
            }
            const botao = event.target.querySelector('button[type="submit"]');
            if (botao) botao.disabled = true;
            try {
                const emailNovo = val('emailUsuario').trim().toLowerCase();
                const conta = await window.STOCKFLOW_SERVICE.createUserAccount({
                    name: resultado.nome,
                    email: emailNovo,
                    password: val('senhaUsuario'),
                    role: val('funcaoUsuario') || 'client',
                    registration: val('matriculaUsuario').trim(),
                    department: val('departamentoUsuario').trim()
                });
                await sincronizarPatrimoniosSupabase();
                event.target.reset();
                replaceWith('usuarios');
                showAlert('usuarios', conta.emailConfirmationRequired
                    ? `Usuário ${resultado.nome} cadastrado. Confirme o e-mail ${emailNovo} antes do primeiro acesso; a troca da senha provisória será pedida no login.`
                    : `Usuário ${resultado.nome} cadastrado. Acesso: ${emailNovo} com a senha provisória; a troca será pedida no primeiro login.`);
            } catch (error) {
                await sincronizarPatrimoniosSupabase();
                showAlert('cadastro-usuario', error.message || 'Não foi possível cadastrar o usuário.', true);
            } finally {
                if (botao) botao.disabled = false;
            }
            return;
        }

        if (!saveState()) {
            renderAll();
            showAlert('cadastro-usuario', 'Não foi possível salvar. A alteração foi desfeita.', true);
            return;
        }
        renderAll();
        event.target.reset();
        replaceWith('usuarios');
        showAlert('usuarios', `Usuário ${resultado.nome} cadastrado com sucesso.`);
    }

    function toggleResponsavel() {
        const acao = document.getElementById('movAcao');
        const campo = document.getElementById('movResponsavelCampo');
        if (!acao || !campo) return;
        campo.style.display = acao.value === 'Cautela' || acao.value === 'Transferência' ? '' : 'none';
    }

    function injetarFormularios() {
        const movs = document.getElementById('movimentacoes');
        const boxMov = movs && $('.content-box', movs);
        if (boxMov && !document.getElementById('formMovimentacao')) {
            const wrap = document.createElement('div');
            wrap.className = 'content-box';
            wrap.style.cssText = 'padding:24px;margin-bottom:24px';
            wrap.innerHTML = `
                <div class="box-header"><h3>Registrar movimentação</h3></div>
                <form id="formMovimentacao" novalidate>
                    <div class="form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px">
                        <div class="field"><label for="movPatrimonio">Patrimônio</label><select id="movPatrimonio" required></select></div>
                        <div class="field"><label for="movAcao">Ação</label>
                            <select id="movAcao" required>${ACOES.map((a) => `<option>${a}</option>`).join('')}</select></div>
                        <div class="field" id="movResponsavelCampo"><label for="movResponsavel">Responsável</label><select id="movResponsavel"></select></div>
                    </div>
                    <div class="form-actions" style="margin-top:16px"><button type="submit" class="action-button">Registrar</button></div>
                </form>`;
            boxMov.before(wrap);
            document.getElementById('movAcao').addEventListener('change', toggleResponsavel);
            document.getElementById('formMovimentacao').addEventListener('submit', async (event) => {
                event.preventDefault();
                const resultado = registrarMovimentacaoCore({
                    patrimonio: document.getElementById('movPatrimonio').value,
                    acao: document.getElementById('movAcao').value,
                    responsavel: document.getElementById('movResponsavel').value
                });
                if (!resultado.ok) { showAlert('movimentacoes', resultado.erro, true); return; }

                if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    try {
                        await window.STOCKFLOW_SERVICE.createAssetMovement({
                            patrimonio: document.getElementById('movPatrimonio').value,
                            acao: document.getElementById('movAcao').value,
                            responsavel: document.getElementById('movResponsavel').value
                        });
                        await sincronizarPatrimoniosSupabase();
                        showAlert('movimentacoes', `Movimentação registrada. Novo status: ${resultado.status}.`);
                        return;
                    } catch (error) {
                        console.error(error);
                        await sincronizarPatrimoniosSupabase();
                        showAlert('movimentacoes', error.message || 'Não foi possível registrar a movimentação no banco.', true);
                        return;
                    }
                }

                if (!saveState()) {
                    renderAll();
                    showAlert('movimentacoes', 'Não foi possível salvar. A movimentação foi desfeita.', true);
                    return;
                }
                renderAll();
                showAlert('movimentacoes', `Movimentação registrada. Novo status: ${resultado.status}.`);
            });
        }

        const est = document.getElementById('estoque');
        const boxEst = est && $('.content-box', est);
        if (boxEst && !document.getElementById('formProduto')) {
            const wrapProduto = document.createElement('div');
            wrapProduto.className = 'content-box';
            wrapProduto.style.cssText = 'padding:24px;margin-bottom:24px';
            wrapProduto.innerHTML = `
                <div class="box-header"><h3 id="tituloFormProduto">Cadastrar produto</h3></div>
                <form id="formProduto" novalidate>
                    <input type="hidden" id="produtoOriginal">
                    <div class="form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px">
                        <div class="field">
                            <label for="produtoNome">Nome do produto</label>
                            <input id="produtoNome" type="text" minlength="2" maxlength="100" required>
                        </div>
                        <div class="field">
                            <label for="produtoCategoria">Categoria</label>
                            <input id="produtoCategoria" type="text" minlength="2" maxlength="80" required>
                        </div>
                        <div class="field">
                            <label for="produtoQuantidade">Quantidade inicial</label>
                            <input id="produtoQuantidade" type="number" min="0" step="1" value="0" required>
                        </div>
                        <div class="field">
                            <label for="produtoMinimo">Estoque mínimo</label>
                            <input id="produtoMinimo" type="number" min="0" step="1" value="0" required>
                        </div>
                    </div>
                    <div class="form-actions" style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
                        <button type="submit" class="action-button" id="produtoSalvar">Cadastrar produto</button>
                        <button type="button" class="action-button" id="produtoCancelar" hidden>Cancelar edição</button>
                    </div>
                </form>`;
            boxEst.before(wrapProduto);

            const formProduto = document.getElementById('formProduto');
            const campoOriginal = document.getElementById('produtoOriginal');

            function limparEdicaoProduto() {
                formProduto.reset();
                campoOriginal.value = '';
                document.getElementById('produtoQuantidade').value = '0';
                document.getElementById('produtoQuantidade').readOnly = false;
                document.querySelector('label[for="produtoQuantidade"]').textContent = 'Quantidade inicial';
                document.getElementById('produtoMinimo').value = '0';
                document.getElementById('tituloFormProduto').textContent = 'Cadastrar produto';
                document.getElementById('produtoSalvar').textContent = 'Cadastrar produto';
                document.getElementById('produtoCancelar').hidden = true;
            }

            document.getElementById('produtoCancelar').addEventListener('click', limparEdicaoProduto);

            formProduto.addEventListener('submit', async (event) => {
                event.preventDefault();
                if (!formProduto.checkValidity()) {
                    formProduto.reportValidity();
                    return;
                }

                const dados = {
                    produto: document.getElementById('produtoNome').value,
                    categoria: document.getElementById('produtoCategoria').value,
                    quantidade: document.getElementById('produtoQuantidade').value,
                    minimo: document.getElementById('produtoMinimo').value
                };

                const original = campoOriginal.value;
                const resultado = original
                    ? editarProdutoCore({ ...dados, produtoAtual: original })
                    : cadastrarProdutoCore(dados);

                if (!resultado.ok) {
                    showAlert('estoque', resultado.erro, true);
                    return;
                }

                if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    try {
                        if (original) {
                            await window.STOCKFLOW_SERVICE.updateStockItem(original, {
                                produto: dados.produto.trim(),
                                categoria: dados.categoria.trim(),
                                minimo: Number(dados.minimo)
                            });
                        } else {
                            await window.STOCKFLOW_SERVICE.createStockItem({
                                produto: dados.produto.trim(),
                                categoria: dados.categoria.trim(),
                                quantidade: Number(dados.quantidade),
                                minimo: Number(dados.minimo)
                            });
                        }
                        await sincronizarEstoqueSupabase();
                        limparEdicaoProduto();
                        showAlert('estoque', original ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.');
                        return;
                    } catch (error) {
                        console.error(error);
                        await sincronizarEstoqueSupabase();
                        showAlert('estoque', error.message || 'Não foi possível salvar o produto no banco.', true);
                        return;
                    }
                }

                if (!saveState()) {
                    renderAll();
                    showAlert('estoque', 'Não foi possível salvar. A alteração do produto foi desfeita.', true);
                    return;
                }
                limparEdicaoProduto();
                renderAll();
                showAlert('estoque', original ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.');
            });

            const tabelaEstoque = $('#estoque tbody');
            if (tabelaEstoque && !tabelaEstoque.dataset.productActionsBound) {
                tabelaEstoque.dataset.productActionsBound = 'true';
                tabelaEstoque.addEventListener('click', async (event) => {
                    const botao = event.target.closest('[data-product-action]');
                    if (!botao) return;

                    const produto = botao.getAttribute('data-product');
                    const acao = botao.getAttribute('data-product-action');

                    if (acao === 'edit') {
                        const item = appState.estoque.find((i) => norm(i.produto) === norm(produto));
                        if (!item) return;

                        campoOriginal.value = item.produto;
                        document.getElementById('produtoNome').value = item.produto;
                        document.getElementById('produtoCategoria').value = item.categoria;
                        document.getElementById('produtoQuantidade').value = item.quantidade;
                        document.getElementById('produtoQuantidade').readOnly = true;
                        document.querySelector('label[for="produtoQuantidade"]').textContent = 'Quantidade atual (somente leitura)';
                        document.getElementById('produtoMinimo').value = item.minimo;
                        document.getElementById('tituloFormProduto').textContent = 'Editar produto';
                        document.getElementById('produtoSalvar').textContent = 'Salvar alterações';
                        document.getElementById('produtoCancelar').hidden = false;
                        formProduto.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        document.getElementById('produtoNome').focus();
                        return;
                    }

                    if (acao === 'delete') {
                        if (!window.confirm(`Deseja excluir o produto "${produto}"?`)) return;

                        const resultado = excluirProdutoCore({ produto });
                        if (!resultado.ok) {
                            showAlert('estoque', resultado.erro, true);
                            return;
                        }

                        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                            try {
                                await window.STOCKFLOW_SERVICE.deleteStockItem(produto);
                                await sincronizarEstoqueSupabase();
                                showAlert('estoque', 'Produto excluído com sucesso.');
                                return;
                            } catch (error) {
                                console.error(error);
                                await sincronizarEstoqueSupabase();
                                showAlert('estoque', error.message || 'Não foi possível excluir o produto no banco.', true);
                                return;
                            }
                        }

                        if (!saveState()) {
                            renderAll();
                            showAlert('estoque', 'Não foi possível salvar. A exclusão foi desfeita.', true);
                            return;
                        }
                        renderAll();
                        showAlert('estoque', 'Produto excluído com sucesso.');
                    }
                });
            }
        }

        if (boxEst && !document.getElementById('formEstoque')) {
            const wrap = document.createElement('div');
            wrap.className = 'content-box';
            wrap.style.cssText = 'padding:24px;margin-bottom:24px';
            wrap.innerHTML = `
                <div class="box-header"><h3>Registrar entrada ou saída</h3></div>
                <form id="formEstoque" novalidate>
                    <div class="form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px">
                        <div class="field"><label for="estProduto">Produto</label><select id="estProduto" required></select></div>
                        <div class="field"><label for="estTipo">Tipo</label>
                            <select id="estTipo" required><option>Entrada</option><option>Saída</option></select></div>
                        <div class="field"><label for="estQuantidade">Quantidade</label>
                            <input id="estQuantidade" type="number" min="1" step="1" required></div>
                        <div class="field"><label for="estData">Data da movimentação</label>
                            <input id="estData" type="date" required max="${hojeISO()}" value="${hojeISO()}"></div>
                    </div>
                    <div class="form-actions" style="margin-top:16px"><button type="submit" class="action-button">Registrar</button></div>
                </form>`;
            boxEst.before(wrap);
            document.getElementById('formEstoque').addEventListener('submit', async (event) => {
                event.preventDefault();
                const formulario = document.getElementById('formEstoque');
                if (!formulario.checkValidity()) {
                    formulario.reportValidity();
                    return;
                }
                const resultado = registrarEstoqueCore({
                    produto: document.getElementById('estProduto').value,
                    tipo: document.getElementById('estTipo').value,
                    quantidade: document.getElementById('estQuantidade').value,
                    data: document.getElementById('estData').value
                });
                if (!resultado.ok) { showAlert('estoque', resultado.erro, true); return; }

                if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    try {
                        await window.STOCKFLOW_SERVICE.createStockMovement({
                            produto: document.getElementById('estProduto').value,
                            tipo: document.getElementById('estTipo').value,
                            quantidade: Number(document.getElementById('estQuantidade').value),
                            data: document.getElementById('estData').value
                        });
                        await sincronizarEstoqueSupabase();
                        document.getElementById('estQuantidade').value = '';
                        document.getElementById('estData').value = hojeISO();
                        showAlert('estoque', 'Movimento de estoque registrado com sucesso.');
                        return;
                    } catch (error) {
                        console.error(error);
                        await sincronizarEstoqueSupabase();
                        showAlert('estoque', error.message || 'Não foi possível registrar o movimento no banco.', true);
                        return;
                    }
                }

                if (!saveState()) {
                    renderAll();
                    showAlert('estoque', 'Não foi possível salvar. A movimentação de estoque foi desfeita.', true);
                    return;
                }
                document.getElementById('estQuantidade').value = '';
                document.getElementById('estData').value = hojeISO();
                renderAll();
                showAlert('estoque', `Movimento registrado. Saldo atual: ${resultado.saldo}.`);
            });
        }
    }

    function ligarRotulos() {
        $$('.field').forEach((field) => {
            const label = $('label', field);
            const control = $('input, select, textarea', field);
            if (label && control && control.id && !label.htmlFor) label.htmlFor = control.id;
        });
        const codigo = document.getElementById('numeroPatrimonio');
        if (codigo) codigo.addEventListener('input', () => { codigo.value = codigo.value.toUpperCase(); });
        const editCodigo = document.getElementById('editPatrimonioCodigo');
        if (editCodigo) editCodigo.addEventListener('input', () => { editCodigo.value = editCodigo.value.toUpperCase(); });
    }

    /* ---------- modais e ações de patrimônio e manutenção ---------- */

    function showModalAlert(id, message) {
        const box = document.getElementById(id);
        if (!box) return;
        box.textContent = message;
        box.style.background = '#fdecea';
        box.style.color = '#8e2b20';
        box.style.display = 'block';
    }

    function hideModalAlert(id) {
        const box = document.getElementById(id);
        if (!box) return;
        box.textContent = '';
        box.style.display = 'none';
    }

    function openModal(id) {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.hidden = false;
        const firstInput = $('input:not([type="hidden"]):not([readonly]), select:not(:disabled), textarea', modal);
        if (firstInput && typeof firstInput.focus === 'function') {
            firstInput.focus();
        }
    }

    function closeModal(id) {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.hidden = true;
    }

    function closeOpenModals() {
        $$('.sf-modal').forEach((modal) => { modal.hidden = true; });
    }

    function atualizarEstadoCamposEdicaoPatrimonio(bem) {
        const statusSelect = document.getElementById('editPatrimonioStatus');
        const respSelect = document.getElementById('editPatrimonioResponsavel');
        const avisoEl = document.getElementById('editPatrimonioStatusAviso');
        if (!statusSelect || !respSelect) return;

        const aberta = manutencaoAbertaDoPatrimonio(bem);
        const optManutencao = statusSelect.querySelector('option[value="Manutenção"]');

        if (aberta) {
            statusSelect.value = 'Manutenção';
            statusSelect.disabled = true;
            if (optManutencao) optManutencao.textContent = 'Manutenção';
            if (avisoEl) {
                avisoEl.textContent = `Este patrimônio possui uma solicitação de manutenção em aberto (${aberta.status}). Conclua a manutenção na aba Manutenção antes de alterar o status.`;
                avisoEl.hidden = false;
            }
        } else {
            statusSelect.disabled = false;
            if (optManutencao) {
                const jaEmManutencao = bem && bem.status === 'Manutenção';
                optManutencao.disabled = !jaEmManutencao;
                optManutencao.textContent = jaEmManutencao
                    ? 'Manutenção'
                    : 'Manutenção (use o botão Manutenção)';
            }
            if (avisoEl) avisoEl.hidden = true;
        }

        const statusAtual = statusSelect.value;
        if (aberta) {
            respSelect.disabled = true;
        } else if (statusAtual === 'Disponível' || statusAtual === 'Baixado') {
            respSelect.value = SEM_RESPONSAVEL;
            respSelect.disabled = true;
        } else {
            respSelect.disabled = false;
        }
    }

    function abrirModalEditarPatrimonio(id, codigo) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) {
            showAlert('patrimonios', 'Patrimônio não encontrado.', true);
            return;
        }

        hideModalAlert('editPatrimonioAlert');

        document.getElementById('editPatrimonioId').value = bem.id || bem.codigo;
        document.getElementById('editPatrimonioCodigoOriginal').value = bem.codigo;
        document.getElementById('editPatrimonioCodigo').value = bem.codigo;
        document.getElementById('editPatrimonioDescricao').value = bem.descricao;
        document.getElementById('editPatrimonioCategoria').value = bem.categoria;
        document.getElementById('editPatrimonioConservacao').value = bem.conservacao || 'Bom';

        const dataField = document.getElementById('editPatrimonioDataCadastro');
        dataField.max = hojeISO();
        dataField.value = bem.dataCadastro || hojeISO();

        const respSelect = document.getElementById('editPatrimonioResponsavel');
        const nomesAtivos = usuariosAtivos().map((u) => u.nome);
        const opcoesResp = [SEM_RESPONSAVEL, ...nomesAtivos];
        if (bem.responsavel && bem.responsavel !== SEM_RESPONSAVEL && !opcoesResp.includes(bem.responsavel)) {
            opcoesResp.push(bem.responsavel);
        }
        setSelectOptions(respSelect, opcoesResp, null);
        respSelect.value = bem.responsavel || SEM_RESPONSAVEL;

        const statusSelect = document.getElementById('editPatrimonioStatus');
        statusSelect.value = bem.status;

        atualizarEstadoCamposEdicaoPatrimonio(bem);
        openModal('modalEditarPatrimonio');
    }

    function abrirModalNovaManutencao(id, codigo) {
        const bem = findPatrimonioByIdOrCode(id, codigo);
        if (!bem) {
            showAlert('patrimonios', 'Patrimônio não encontrado.', true);
            return;
        }
        if (bem.status === 'Baixado') {
            showAlert('patrimonios', 'Patrimônio baixado não pode ser encaminhado para manutenção.', true);
            return;
        }
        if (bem.status === 'Manutenção' || manutencaoAbertaDoPatrimonio(bem)) {
            showAlert('patrimonios', `O patrimônio ${bem.codigo} já está em manutenção e não pode receber uma segunda solicitação aberta.`, true);
            return;
        }

        hideModalAlert('novaManutencaoAlert');

        const usuario = findUsuarioByName(bem.responsavel);
        const responsavelTexto = bem.responsavel && bem.responsavel !== SEM_RESPONSAVEL
            ? (usuario ? `${bem.responsavel} · ${usuario.departamento}${usuario.matricula ? ` (Mat. ${usuario.matricula})` : ''}` : bem.responsavel)
            : 'Sem responsável vinculado';

        document.getElementById('mntNovoAssetId').value = bem.id || bem.codigo;
        document.getElementById('mntNovoAssetCode').value = bem.codigo;
        document.getElementById('mntNovoTombo').textContent = bem.codigo;
        document.getElementById('mntNovoStatusAtual').innerHTML = badge(bem.status);
        document.getElementById('mntNovoDescricao').textContent = bem.descricao;
        document.getElementById('mntNovoCategoriaConservacao').textContent = `${bem.categoria} · Conservação: ${bem.conservacao || 'Bom'}`;
        document.getElementById('mntNovoResponsavelSetor').textContent = responsavelTexto;
        document.getElementById('mntNovoProblema').value = '';
        document.getElementById('mntNovoStatusInicial').value = 'Em espera';

        const dataAbertura = document.getElementById('mntNovoDataAbertura');
        dataAbertura.max = hojeISO();
        dataAbertura.value = hojeISO();

        document.getElementById('mntNovoAvisoStatus').textContent =
            `Ao confirmar, o status atual ("${bem.status}") será guardado e o patrimônio passará para "Manutenção" até a conclusão.`;

        openModal('modalNovaManutencao');
    }

    function atualizarDicaStatusDetalhes(mnt) {
        const select = document.getElementById('mntDetalheNovoStatus');
        const hint = document.getElementById('mntDetalheStatusHint');
        if (!select || !hint || !mnt) return;
        const escolhido = select.value;
        if (escolhido === 'Concluído') {
            hint.textContent = `Ao concluir, o sistema registrará a data de conclusão e restaurará automaticamente o patrimônio ${mnt.patrimonioCodigo} para "${mnt.statusAnterior}".`;
        } else if (escolhido === 'Em manutenção') {
            hint.textContent = `A solicitação ficará "Em manutenção" e o patrimônio ${mnt.patrimonioCodigo} continuará com o status geral "Manutenção".`;
        } else {
            hint.textContent = `A solicitação permanecerá "Em espera" e o patrimônio ${mnt.patrimonioCodigo} continuará com o status geral "Manutenção".`;
        }
    }

    function abrirModalDetalhesManutencao(maintenanceId) {
        const mnt = (appState.manutencoes || []).find((m) => m.id === maintenanceId);
        if (!mnt) {
            showAlert('manutencoes', 'Solicitação de manutenção não encontrada.', true);
            return;
        }

        hideModalAlert('detalhesManutencaoAlert');

        const bem = findPatrimonioByIdOrCode(mnt.assetId, mnt.patrimonioCodigo);
        const responsavelNome = (bem && bem.responsavel && bem.responsavel !== SEM_RESPONSAVEL)
            ? bem.responsavel
            : mnt.responsavel;
        const usuario = findUsuarioByName(responsavelNome);
        const dept = (usuario && usuario.departamento) || (mnt.departamento && mnt.departamento !== '—' ? mnt.departamento : '');
        const responsavelTexto = responsavelNome && responsavelNome !== SEM_RESPONSAVEL
            ? (dept ? `${responsavelNome} · ${dept}` : responsavelNome)
            : 'Sem responsável vinculado';

        document.getElementById('mntDetalheId').value = mnt.id;
        document.getElementById('mntDetalheSubtitulo').textContent = `Solicitação vinculada ao patrimônio ${mnt.patrimonioCodigo}`;
        document.getElementById('mntDetalheTombo').textContent = mnt.patrimonioCodigo;
        document.getElementById('mntDetalheCategoria').textContent = (bem && bem.categoria) || mnt.patrimonioCategoria;
        document.getElementById('mntDetalheDescricao').textContent = (bem && bem.descricao) || mnt.patrimonioDescricao;
        document.getElementById('mntDetalheConservacao').textContent = `Conservação: ${(bem && bem.conservacao) || mnt.patrimonioConservacao || 'Bom'}`;
        document.getElementById('mntDetalheResponsavelSetor').textContent = responsavelTexto;

        document.getElementById('mntDetalheStatusAtual').innerHTML = badge(mnt.status);
        document.getElementById('mntDetalheStatusAnterior').innerHTML = badge(mnt.statusAnterior);
        document.getElementById('mntDetalheDataAbertura').textContent = toBR(mnt.dataAbertura);
        document.getElementById('mntDetalheDataConclusao').textContent = mnt.dataConclusao ? toBR(mnt.dataConclusao) : 'Em aberto';
        document.getElementById('mntDetalheProblema').textContent = mnt.problema;

        const atualizarBox = document.getElementById('mntDetalheAtualizarBox');
        const statusSelect = document.getElementById('mntDetalheNovoStatus');
        if (mnt.status === 'Concluído') {
            atualizarBox.hidden = true;
        } else {
            atualizarBox.hidden = false;
            statusSelect.value = mnt.status;
            atualizarDicaStatusDetalhes(mnt);
        }

        const historico = historicoManutencoesDoPatrimonio({ id: mnt.assetId, codigo: mnt.patrimonioCodigo });
        const historicoEl = document.getElementById('mntDetalheHistorico');
        historicoEl.innerHTML = historico.length
            ? historico.map((item) => `
                <div class="sf-history-item ${item.id === mnt.id ? 'is-current' : ''}">
                    <div>
                        <strong>${toBR(item.dataAbertura)}${item.dataConclusao ? ` → ${toBR(item.dataConclusao)}` : ''}</strong>
                        <p>${esc(item.problema)}</p>
                    </div>
                    <div style="text-align:right;flex-shrink:0">
                        ${badge(item.status)}
                        <div style="margin-top:4px;color:#68778d;font-size:11px">Anterior: ${esc(item.statusAnterior)}</div>
                    </div>
                </div>`).join('')
            : '<p style="color:#68778d;font-size:13px">Nenhum registro encontrado.</p>';

        openModal('modalDetalhesManutencao');
    }

    async function executarAtualizacaoStatusManutencao(maintenanceId, novoStatus, origem = 'lista') {
        const snapshot = clone(appState);
        const resultado = atualizarStatusManutencaoCore({ id: maintenanceId, novoStatus });

        if (!resultado.ok) {
            if (origem === 'modal') showModalAlert('detalhesManutencaoAlert', resultado.erro);
            else showAlert('manutencoes', resultado.erro, true);
            renderAll();
            return false;
        }

        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            try {
                await window.STOCKFLOW_SERVICE.updateAssetMaintenanceStatus({
                    maintenanceId,
                    newStatus: novoStatus,
                    completedAt: novoStatus === 'Concluído' ? hojeISO() : null
                });
                await sincronizarPatrimoniosSupabase();
                const mensagem = novoStatus === 'Concluído'
                    ? `Manutenção concluída. Patrimônio ${resultado.manutencao.patrimonioCodigo} restaurado para "${resultado.patrimonioStatus}".`
                    : `Status da manutenção atualizado para "${novoStatus}".`;
                if (origem === 'modal') closeModal('modalDetalhesManutencao');
                showAlert('manutencoes', mensagem);
                return true;
            } catch (error) {
                console.error(error);
                appState = snapshot;
                await sincronizarPatrimoniosSupabase();
                const msg = error.message || 'Não foi possível atualizar o status da manutenção no banco.';
                if (origem === 'modal') showModalAlert('detalhesManutencaoAlert', msg);
                else showAlert('manutencoes', msg, true);
                return false;
            }
        }

        if (!saveState()) {
            appState = snapshot;
            renderAll();
            const msg = 'Não foi possível salvar. A atualização foi desfeita.';
            if (origem === 'modal') showModalAlert('detalhesManutencaoAlert', msg);
            else showAlert('manutencoes', msg, true);
            return false;
        }

        renderAll();
        const mensagem = novoStatus === 'Concluído'
            ? `Manutenção concluída. Patrimônio ${resultado.manutencao.patrimonioCodigo} restaurado para "${resultado.patrimonioStatus}".`
            : `Status da manutenção atualizado para "${novoStatus}".`;
        if (origem === 'modal') closeModal('modalDetalhesManutencao');
        showAlert('manutencoes', mensagem);
        return true;
    }

    function ligarEventosPatrimonioEManutencao() {
        document.addEventListener('click', (event) => {
            const closeBtn = event.target.closest('[data-close-modal]');
            if (closeBtn) {
                closeModal(closeBtn.getAttribute('data-close-modal'));
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                closeOpenModals();
            }
        });

        const tabelaPatrimonios = document.getElementById('patrimonioTable');
        if (tabelaPatrimonios && !tabelaPatrimonios.dataset.assetActionsBound) {
            tabelaPatrimonios.dataset.assetActionsBound = 'true';
            tabelaPatrimonios.addEventListener('click', async (event) => {
                const botao = event.target.closest('[data-asset-action]');
                if (!botao) return;
                const acao = botao.getAttribute('data-asset-action');
                const assetId = botao.getAttribute('data-asset-id');
                const assetCode = botao.getAttribute('data-asset-code');

                if (acao === 'edit') {
                    abrirModalEditarPatrimonio(assetId, assetCode);
                    return;
                }
                if (acao === 'maintenance') {
                    abrirModalNovaManutencao(assetId, assetCode);
                    return;
                }
                if (acao === 'deactivate' || acao === 'reactivate') {
                    await alternarAtivoPatrimonio(acao, assetId, assetCode);
                    return;
                }
                if (acao === 'delete' && isAdministrador() && window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    await excluirPatrimonioAdmin(assetId, assetCode);
                    return;
                }
                if (acao === 'delete') {
                    const bem = findPatrimonioByIdOrCode(assetId, assetCode);
                    if (!bem) return;
                    if (!window.confirm(`Deseja excluir o patrimônio "${bem.codigo} — ${bem.descricao}"?`)) return;

                    const snapshot = clone(appState);
                    const resultado = excluirPatrimonioCore({ id: assetId, codigo: assetCode });
                    if (!resultado.ok) {
                        showAlert('patrimonios', resultado.erro, true);
                        return;
                    }

                    if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                        try {
                            await window.STOCKFLOW_SERVICE.deleteAsset(bem.id || assetId);
                            await sincronizarPatrimoniosSupabase();
                            showAlert('patrimonios', `Patrimônio ${resultado.codigo} excluído com sucesso.`);
                            return;
                        } catch (error) {
                            console.error(error);
                            appState = snapshot;
                            await sincronizarPatrimoniosSupabase();
                            showAlert('patrimonios', error.message || 'Não foi possível excluir o patrimônio no banco.', true);
                            return;
                        }
                    }

                    if (!saveState()) {
                        appState = snapshot;
                        renderAll();
                        showAlert('patrimonios', 'Não foi possível salvar. A exclusão foi desfeita.', true);
                        return;
                    }
                    renderAll();
                    showAlert('patrimonios', `Patrimônio ${resultado.codigo} excluído com sucesso.`);
                }
            });
        }

        const editStatusSelect = document.getElementById('editPatrimonioStatus');
        if (editStatusSelect) {
            editStatusSelect.addEventListener('change', () => {
                const bem = findPatrimonioByIdOrCode(
                    document.getElementById('editPatrimonioId').value,
                    document.getElementById('editPatrimonioCodigoOriginal').value
                );
                atualizarEstadoCamposEdicaoPatrimonio(bem);
            });
        }

        const formEditar = document.getElementById('formEditarPatrimonio');
        if (formEditar && !formEditar.dataset.bound) {
            formEditar.dataset.bound = 'true';
            formEditar.addEventListener('submit', async (event) => {
                event.preventDefault();
                hideModalAlert('editPatrimonioAlert');

                const id = document.getElementById('editPatrimonioId').value;
                const codigoAtual = document.getElementById('editPatrimonioCodigoOriginal').value;
                const bem = findPatrimonioByIdOrCode(id, codigoAtual);
                const statusSelect = document.getElementById('editPatrimonioStatus');

                const payload = {
                    id,
                    codigoAtual,
                    codigo: document.getElementById('editPatrimonioCodigo').value,
                    descricao: document.getElementById('editPatrimonioDescricao').value,
                    categoria: document.getElementById('editPatrimonioCategoria').value,
                    conservacao: document.getElementById('editPatrimonioConservacao').value,
                    dataCadastro: document.getElementById('editPatrimonioDataCadastro').value,
                    responsavel: document.getElementById('editPatrimonioResponsavel').value,
                    status: statusSelect.disabled && bem ? bem.status : statusSelect.value
                };

                const snapshot = clone(appState);
                const resultado = editarPatrimonioCore(payload);
                if (!resultado.ok) {
                    showModalAlert('editPatrimonioAlert', resultado.erro);
                    return;
                }

                if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    try {
                        await window.STOCKFLOW_SERVICE.updateAsset(bem ? bem.id : id, {
                            codigo: resultado.bem.codigo,
                            descricao: resultado.bem.descricao,
                            categoria: resultado.bem.categoria,
                            conservacao: resultado.bem.conservacao,
                            dataCadastro: resultado.bem.dataCadastro,
                            responsavel: resultado.bem.responsavel,
                            status: resultado.bem.status
                        });
                        await sincronizarPatrimoniosSupabase();
                        closeModal('modalEditarPatrimonio');
                        showAlert('patrimonios', `Patrimônio ${resultado.codigo} atualizado com sucesso.`);
                        return;
                    } catch (error) {
                        console.error(error);
                        appState = snapshot;
                        await sincronizarPatrimoniosSupabase();
                        showModalAlert('editPatrimonioAlert', error.message || 'Não foi possível salvar as alterações no banco.');
                        return;
                    }
                }

                if (!saveState()) {
                    appState = snapshot;
                    renderAll();
                    showModalAlert('editPatrimonioAlert', 'Não foi possível salvar. A edição foi desfeita.');
                    return;
                }
                renderAll();
                closeModal('modalEditarPatrimonio');
                showAlert('patrimonios', `Patrimônio ${resultado.codigo} atualizado com sucesso.`);
            });
        }

        const formNovaManutencao = document.getElementById('formNovaManutencao');
        if (formNovaManutencao && !formNovaManutencao.dataset.bound) {
            formNovaManutencao.dataset.bound = 'true';
            formNovaManutencao.addEventListener('submit', async (event) => {
                event.preventDefault();
                hideModalAlert('novaManutencaoAlert');

                const assetId = document.getElementById('mntNovoAssetId').value;
                const assetCode = document.getElementById('mntNovoAssetCode').value;
                const problema = document.getElementById('mntNovoProblema').value;
                const dataAbertura = document.getElementById('mntNovoDataAbertura').value;

                const snapshot = clone(appState);
                const resultado = encaminharManutencaoCore({
                    id: assetId,
                    codigo: assetCode,
                    problema,
                    dataAbertura
                });

                if (!resultado.ok) {
                    showModalAlert('novaManutencaoAlert', resultado.erro);
                    return;
                }

                if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                    try {
                        await window.STOCKFLOW_SERVICE.openAssetMaintenance({
                            assetId,
                            problemDescription: resultado.manutencao.problema,
                            openedAt: resultado.manutencao.dataAbertura
                        });
                        await sincronizarPatrimoniosSupabase();
                        closeModal('modalNovaManutencao');
                        showAlert('patrimonios', `Patrimônio ${resultado.manutencao.patrimonioCodigo} encaminhado para manutenção.`);
                        return;
                    } catch (error) {
                        console.error(error);
                        appState = snapshot;
                        await sincronizarPatrimoniosSupabase();
                        showModalAlert('novaManutencaoAlert', error.message || 'Não foi possível encaminhar para manutenção no banco.');
                        return;
                    }
                }

                if (!saveState()) {
                    appState = snapshot;
                    renderAll();
                    showModalAlert('novaManutencaoAlert', 'Não foi possível salvar. A solicitação foi desfeita.');
                    return;
                }
                renderAll();
                closeModal('modalNovaManutencao');
                showAlert('patrimonios', `Patrimônio ${resultado.manutencao.patrimonioCodigo} encaminhado para manutenção.`);
            });
        }

        const tabelaManutencoes = document.getElementById('manutencaoTable');
        if (tabelaManutencoes && !tabelaManutencoes.dataset.maintenanceBound) {
            tabelaManutencoes.dataset.maintenanceBound = 'true';
            tabelaManutencoes.addEventListener('click', (event) => {
                if (event.target.closest('select')) return;
                const detailsBtn = event.target.closest('[data-maintenance-action="details"]');
                if (detailsBtn) {
                    abrirModalDetalhesManutencao(detailsBtn.getAttribute('data-maintenance-id'));
                    return;
                }
                const row = event.target.closest('tr[data-maintenance-row]');
                if (row) {
                    abrirModalDetalhesManutencao(row.getAttribute('data-maintenance-row'));
                }
            });

            tabelaManutencoes.addEventListener('change', async (event) => {
                const select = event.target.closest('[data-maintenance-status-select]');
                if (!select) return;
                const id = select.getAttribute('data-maintenance-id');
                const novoStatus = select.value;
                await executarAtualizacaoStatusManutencao(id, novoStatus, 'lista');
            });
        }

        const detalheSelect = document.getElementById('mntDetalheNovoStatus');
        if (detalheSelect) {
            detalheSelect.addEventListener('change', () => {
                const id = document.getElementById('mntDetalheId').value;
                const mnt = (appState.manutencoes || []).find((m) => m.id === id);
                atualizarDicaStatusDetalhes(mnt);
            });
        }

        const btnAtualizarDetalhe = document.getElementById('btnAtualizarStatusManutencao');
        if (btnAtualizarDetalhe) {
            btnAtualizarDetalhe.addEventListener('click', async () => {
                const id = document.getElementById('mntDetalheId').value;
                const novoStatus = document.getElementById('mntDetalheNovoStatus').value;
                await executarAtualizacaoStatusManutencao(id, novoStatus, 'modal');
            });
        }

        const filtroStatus = document.getElementById('filtroStatusManutencao');
        const filtroBusca = document.getElementById('filtroBuscaManutencao');
        if (filtroStatus) filtroStatus.addEventListener('change', renderManutencoes);
        if (filtroBusca) filtroBusca.addEventListener('input', renderManutencoes);
    }

    const LANDING_ANCHORS = ['produto', 'como-funciona', 'sobre', 'equipe'];

    function routeFromHash() {
        const hash = (window.location && window.location.hash ? window.location.hash : '').slice(1);
        if (APP_SCREENS.includes(hash)) {
            openApp(hash);
        } else if (hash === 'login') {
            window.location.replace('cliente.html');
        } else if (LANDING_ANCHORS.includes(hash)) {
            const landing = document.getElementById('landing');
            if (landing && landing.style.display === 'none') setDisplay(null, 'landing');
            const alvo = document.getElementById(hash);
            if (alvo && typeof alvo.scrollIntoView === 'function') alvo.scrollIntoView();
        }
    }

    function ligarBuscaPatrimonio() {
        const campo = document.getElementById('buscaPatrimonio');
        if (campo) campo.addEventListener('input', renderPatrimonios);
    }

    // Gestão de usuários (somente administrador): trocar função e ativar/desativar.
    // A desativação substitui a exclusão para preservar o histórico (RN10):
    // a conta deixa de entrar no sistema e de receber bens (RN04).
    function ligarGestaoUsuarios() {
        const tabela = $('#usuarios table');
        if (!tabela) return;

        const servico = () => window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured
            ? window.STOCKFLOW_SERVICE : null;

        tabela.addEventListener('change', async (event) => {
            const select = event.target.closest('[data-user-role]');
            if (!select || !isAdministrador() || !servico()) return;
            const usuario = appState.usuarios.find((u) => u.id === select.dataset.userRole);
            if (!usuario) return;
            const novaFuncao = select.value;
            if (!window.confirm(`Alterar a função de ${usuario.nome} para ${FUNCOES[novaFuncao]}?`)) {
                select.value = usuario.funcao;
                return;
            }
            select.disabled = true;
            try {
                await servico().updateProfile(usuario.id, { role: novaFuncao });
                await sincronizarPatrimoniosSupabase();
                showAlert('usuarios', `Função de ${usuario.nome} alterada para ${FUNCOES[novaFuncao]}.`);
            } catch (error) {
                select.value = usuario.funcao;
                showAlert('usuarios', error.message || 'Não foi possível alterar a função.', true);
            } finally {
                select.disabled = false;
            }
        });

        // Reset de senha: grava uma senha provisória e a pessoa troca no próximo login.
        tabela.addEventListener('click', async (event) => {
            const botao = event.target.closest('[data-user-reset]');
            if (!botao || !isAdministrador() || !servico()) return;
            const usuario = appState.usuarios.find((u) => u.id === botao.dataset.userReset);
            if (!usuario) return;
            const provisoria = window.prompt(
                `Nova senha provisória para ${usuario.nome} (mínimo de 6 caracteres).\nNo próximo acesso, ${usuario.nome} será obrigado(a) a criar uma senha própria.`,
                '123456'
            );
            if (provisoria === null) return;
            if (provisoria.length < 6) {
                showAlert('usuarios', 'A senha provisória deve ter pelo menos 6 caracteres.', true);
                return;
            }
            botao.disabled = true;
            try {
                await servico().adminResetPassword(usuario.id, provisoria);
                showAlert('usuarios', `Senha de ${usuario.nome} resetada. Informe a senha provisória; a troca será pedida no próximo acesso.`);
            } catch (error) {
                showAlert('usuarios', error.message || 'Não foi possível resetar a senha.', true);
            } finally {
                botao.disabled = false;
            }
        });

        tabela.addEventListener('click', async (event) => {
            const botao = event.target.closest('[data-user-toggle]');
            if (!botao || !isAdministrador() || !servico()) return;
            const usuario = appState.usuarios.find((u) => u.id === botao.dataset.userToggle);
            if (!usuario) return;
            const ativar = botao.dataset.userActive !== '1';
            const pergunta = ativar
                ? `Reativar a conta de ${usuario.nome}?`
                : `Desativar a conta de ${usuario.nome}? Ela não poderá mais entrar no sistema nem receber patrimônios. O histórico é mantido.`;
            if (!window.confirm(pergunta)) return;
            botao.disabled = true;
            try {
                await servico().updateProfile(usuario.id, { active: ativar });
                await sincronizarPatrimoniosSupabase();
                showAlert('usuarios', `Conta de ${usuario.nome} ${ativar ? 'reativada' : 'desativada'}.`);
            } catch (error) {
                showAlert('usuarios', error.message || 'Não foi possível alterar a conta.', true);
            } finally {
                botao.disabled = false;
            }
        });
    }

    async function alternarAtivoPatrimonio(acao, assetId, assetCode) {
        const bem = findPatrimonioByIdOrCode(assetId, assetCode);
        if (!bem) return;
        const desativar = acao === 'deactivate';
        const snapshot = clone(appState);
        const previa = desativar
            ? desativarPatrimonioCore({ id: assetId, codigo: assetCode })
            : reativarPatrimonioCore({ id: assetId, codigo: assetCode });
        appState = snapshot;
        if (!previa.ok) {
            renderAll();
            showAlert('patrimonios', previa.erro, true);
            return;
        }
        const pergunta = desativar
            ? `Desativar o patrimônio ${bem.codigo} — ${bem.descricao}?\n\nEle não poderá ser cautelado nem movimentado, mas continua no histórico. Dá para reativar depois.`
            : `Reativar o patrimônio ${bem.codigo} — ${bem.descricao}? Ele volta a ficar disponível.`;
        if (!window.confirm(pergunta)) {
            renderAll();
            return;
        }

        const servico = window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured ? window.STOCKFLOW_SERVICE : null;
        try {
            if (servico) {
                if (desativar) {
                    await servico.createAssetMovement({ patrimonio: bem.codigo, acao: 'Baixa', responsavel: SEM_RESPONSAVEL, data: hojeISO() });
                } else {
                    await servico.reactivateAsset(bem.id);
                }
                await sincronizarPatrimoniosSupabase();
            } else {
                const atual = findPatrimonioByIdOrCode(assetId, assetCode);
                if (desativar) desativarPatrimonioCore({ id: atual.id, codigo: atual.codigo });
                else reativarPatrimonioCore({ id: atual.id, codigo: atual.codigo });
                if (!saveState()) {
                    appState = snapshot;
                    renderAll();
                    showAlert('patrimonios', 'Não foi possível salvar. A alteração foi desfeita.', true);
                    return;
                }
                renderAll();
            }
            showAlert('patrimonios', `Patrimônio ${bem.codigo} ${desativar ? 'desativado' : 'reativado'}.`);
        } catch (error) {
            console.error(error);
            appState = snapshot;
            if (servico) await sincronizarPatrimoniosSupabase();
            else renderAll();
            showAlert('patrimonios', error.message || 'Não foi possível alterar o patrimônio.', true);
        }
    }

    // Admin exclui qualquer patrimônio, inclusive com histórico (apagado junto).
    async function excluirPatrimonioAdmin(assetId, assetCode) {
        const bem = findPatrimonioByIdOrCode(assetId, assetCode);
        if (!bem) return;
        const movs = appState.movimentacoes.filter((m) => m.patrimonio === bem.codigo).length;
        const mnts = appState.manutencoes.filter((m) => (bem.id && m.assetId === bem.id) || m.patrimonioCodigo === bem.codigo).length;
        const aviso = movs || mnts
            ? `\n\nATENÇÃO: também serão apagadas ${movs} movimentação(ões) e ${mnts} manutenção(ões) deste bem. Para manter o histórico, use "Desativar".`
            : '';
        if (!window.confirm(`Excluir DEFINITIVAMENTE o patrimônio "${bem.codigo} — ${bem.descricao}"?${aviso}`)) return;
        try {
            await window.STOCKFLOW_SERVICE.adminDeleteAsset(bem.id || assetId);
            await sincronizarPatrimoniosSupabase();
            showAlert('patrimonios', `Patrimônio ${bem.codigo} excluído.`);
        } catch (error) {
            console.error(error);
            await sincronizarPatrimoniosSupabase();
            showAlert('patrimonios', error.message || 'Não foi possível excluir o patrimônio.', true);
        }
    }

    function ligarExclusaoUsuarios() {
        const tabela = $('#usuarios table');
        if (!tabela) return;
        tabela.addEventListener('click', async (event) => {
            const botao = event.target.closest('[data-user-delete]');
            if (!botao || !isAdministrador()) return;
            const servico = window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured ? window.STOCKFLOW_SERVICE : null;
            if (!servico) return;
            const usuario = appState.usuarios.find((u) => u.id === botao.dataset.userDelete);
            if (!usuario) return;

            const snapshot = clone(appState);
            const previa = excluirUsuarioCore({ id: usuario.id }, currentUser && currentUser.id);
            appState = snapshot;
            if (!previa.ok) {
                showAlert('usuarios', previa.erro, true);
                return;
            }
            const pergunta = `Excluir DEFINITIVAMENTE a conta de ${usuario.nome}?\n\n`
                + '• O login e o perfil serão apagados (não dá para desfazer).\n'
                + (previa.liberados ? `• ${previa.liberados} patrimônio(s) com a pessoa voltarão a ficar disponíveis.\n` : '')
                + '• Movimentações e chamados antigos continuam no histórico, sem o nome.\n\n'
                + 'Para só bloquear o acesso, use "Desativar".';
            if (!window.confirm(pergunta)) return;

            botao.disabled = true;
            try {
                await servico.adminDeleteUser(usuario.id);
                await sincronizarPatrimoniosSupabase();
                showAlert('usuarios', `Conta de ${usuario.nome} excluída.`);
            } catch (error) {
                botao.disabled = false;
                await sincronizarPatrimoniosSupabase();
                showAlert('usuarios', error.message || 'Não foi possível excluir o usuário.', true);
            }
        });
    }

    function ligarMenuMovel() {
        const botao = document.getElementById('menuToggle');
        const nav = document.getElementById('siteNav');
        if (!botao || !nav) return;

        const alternar = (aberto) => {
            nav.classList.toggle('open', aberto);
            botao.setAttribute('aria-expanded', String(aberto));
            botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
        };

        botao.addEventListener('click', () => {
            alternar(!nav.classList.contains('open'));
        });

        nav.addEventListener('click', (event) => {
            if (event.target.closest('a, button')) alternar(false);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && nav.classList.contains('open')) {
                alternar(false);
                botao.focus();
            }
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 900) alternar(false);
        });
    }

    function bootstrap() {
        window.addEventListener('error', (event) => {
            console.error('Erro inesperado no StockFlow:', event.error || event.message);
            showAlert('dashboard', 'Ocorreu um erro inesperado. Recarregue a página e tente novamente.', true);
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('Operação assíncrona não concluída:', event.reason);
            showAlert('dashboard', 'Uma operação não pôde ser concluída. Tente novamente.', true);
        });

        Object.assign(window, {
            openApp, navigate, goBack, showScreen, loginCliente, showClientScreen, logoutCliente,
            logoutAdmin: logoutCliente, backToLanding, cadastrarPatrimonio, cadastrarUsuario, openClientLogin,
            sincronizarSolicitacoesContato, abrirFiltros
        });
        injetarFormularios();
        ligarRotulos();
        ligarEventosPatrimonioEManutencao();
        ligarMenuMovel();
        ligarBuscaPatrimonio();
        ligarFiltros();
        ligarGestaoUsuarios();
        ligarExclusaoUsuarios();
        renderAll();
        if (storageRecoveryWarning) {
            showAlert('dashboard', storageRecoveryWarning, true);
        }

        if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
            gravarSessao(null);
            window.STOCKFLOW_SERVICE.getSessionProfile().then(async (session) => {
                if (!session) return;
                if (!['admin', 'operator'].includes(session.profile.role)) {
                    window.location.replace('cliente.html');
                    return;
                }
                if (!(await garantirSenhaDefinitiva(session))) return;
                currentUser = {
                    tipo: 'admin',
                    papel: session.profile.role,
                    id: session.user.id,
                    nome: session.profile.name,
                    usuario: session.user.email
                };
                gravarSessao(currentUser);
                sincronizarPatrimoniosSupabase();
                sincronizarEstoqueSupabase();
                const hash = window.location.hash ? window.location.hash.slice(1) : '';
                openApp(APP_SCREENS.includes(hash) ? hash : 'dashboard');
            }).catch((error) => {
                currentUser = null;
                gravarSessao(null);
                console.warn('Não foi possível restaurar a sessão do Supabase:', error);
            });
        }

        routeFromHash();
        if (typeof window.addEventListener === 'function') window.addEventListener('hashchange', routeFromHash);
        window.StockFlow = {
            core: { cadastrarPatrimonioCore, editarPatrimonioCore, excluirPatrimonioCore,
                desativarPatrimonioCore, reativarPatrimonioCore, excluirUsuarioCore,
                    encaminharManutencaoCore, atualizarStatusManutencaoCore, manutencaoAbertaDoPatrimonio,
                    historicoManutencoesDoPatrimonio, resumoManutencoes,
                    cadastrarUsuarioCore, cadastrarProdutoCore, editarProdutoCore, excluirProdutoCore, registrarMovimentacaoCore, registrarEstoqueCore,
                    resumoPatrimonios, resumoEstoque, autenticar, patrimoniosDoCliente, dataCautela, esc, toBR,
                    situacaoEstoque, filtrarPatrimonios, filtrarEquipamentos },
            getState: () => appState,
            setCurrentUser: (conta) => { currentUser = conta; },
            resetState
        };
    }

    bootstrap();
})();