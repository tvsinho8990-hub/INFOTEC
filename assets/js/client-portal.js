(() => {
    'use strict';

    const service = window.STOCKFLOW_SERVICE;
    const state = { profile: null, assets: [], movements: [] };
    const byId = (id) => document.getElementById(id);
    const login = byId('client-login');
    const portal = byId('client-portal');
    const loginForm = byId('client-login-form');
    const loginSubmit = byId('client-login-submit');
    const loginMessage = byId('client-login-message');
    const dataMessage = byId('client-data-message');

    function showLoginMessage(message) {
        loginMessage.textContent = message;
        loginMessage.hidden = !message;
        loginMessage.style.display = message ? 'block' : 'none';
    }

    function showDataMessage(title, message, isError = false) {
        byId('client-data-message-title').textContent = title;
        byId('client-data-message-text').textContent = message;
        dataMessage.dataset.state = isError ? 'error' : 'info';
        dataMessage.hidden = !message;
        dataMessage.style.display = message ? 'block' : 'none';
    }

    function showView(name) {
        const titles = {
            overview: 'Visão geral',
            assets: 'Meus patrimônios',
            movements: 'Minhas movimentações'
        };
        document.querySelectorAll('.client-page').forEach((page) => {
            page.classList.toggle('active', page.id === `client-${name}`);
        });
        document.querySelectorAll('.client-menu[data-client-view]').forEach((control) => {
            control.classList.toggle('active', control.dataset.clientView === name);
        });
        byId('client-view-title').textContent = titles[name];
    }

    function getRelation(value) {
        return Array.isArray(value) ? value[0] || null : value;
    }

    function formatDate(value) {
        if (!value) return '—';
        const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
        if (Number.isNaN(date.getTime())) return String(value);
        return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(date);
    }

    function addCell(row, value) {
        const cell = document.createElement('td');
        cell.textContent = value == null || value === '' ? '—' : String(value);
        row.appendChild(cell);
        return cell;
    }

    function addStatusCell(row, value) {
        const cell = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'client-status';
        badge.textContent = value || '—';
        cell.appendChild(badge);
        row.appendChild(cell);
    }

    function renderEmpty(tbody, columns, message) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.className = 'client-empty';
        cell.colSpan = columns;
        cell.textContent = message;
        row.appendChild(cell);
        tbody.replaceChildren(row);
    }

    function renderAssets(assets) {
        const overview = byId('client-overview-assets');
        const list = byId('client-assets-list');
        overview.replaceChildren();
        list.replaceChildren();

        if (!assets.length) {
            renderEmpty(overview, 4, 'Nenhum patrimônio está vinculado ao seu perfil.');
            renderEmpty(list, 6, 'Nenhum patrimônio está vinculado ao seu perfil.');
            return;
        }

        assets.forEach((asset) => {
            const category = getRelation(asset.asset_categories);
            const overviewRow = document.createElement('tr');
            addCell(overviewRow, asset.code);
            addCell(overviewRow, asset.description);
            addCell(overviewRow, category ? category.name : '');
            addStatusCell(overviewRow, asset.status);
            overview.appendChild(overviewRow);

            const row = document.createElement('tr');
            addCell(row, asset.code);
            addCell(row, asset.description);
            addCell(row, category ? category.name : '');
            addStatusCell(row, asset.status);
            addCell(row, asset.condition);
            addCell(row, formatDate(asset.registered_at));
            list.appendChild(row);
        });
    }

    function renderMovements(movements) {
        const tbody = byId('client-movements-list');
        tbody.replaceChildren();
        if (!movements.length) {
            renderEmpty(tbody, 3, 'Nenhuma movimentação foi encontrada para seu perfil.');
            return;
        }

        movements.forEach((movement) => {
            const asset = getRelation(movement.assets);
            const row = document.createElement('tr');
            addCell(row, formatDate(movement.movement_date));
            addCell(row, asset ? asset.code : '');
            addCell(row, movement.action);
            tbody.appendChild(row);
        });
    }

    function renderData() {
        const ownAssets = state.assets.filter((asset) => asset.responsible_id === state.profile.id);
        byId('client-assets-total').textContent = String(ownAssets.length);
        byId('client-assets-in-use').textContent = String(ownAssets.filter((asset) => asset.status === 'Cautelado').length);
        byId('client-assets-maintenance').textContent = String(ownAssets.filter((asset) => asset.status === 'Manutenção').length);
        renderAssets(ownAssets);
        renderMovements(state.movements);
    }

    async function refreshData() {
        const refreshButton = byId('client-refresh');
        refreshButton.disabled = true;
        showDataMessage('Carregando dados', 'Buscando os patrimônios e movimentações vinculados ao seu perfil.');

        try {
            const [assets, movements] = await Promise.all([
                service.listAssets(),
                service.listAssetMovements()
            ]);
            state.assets = assets;
            state.movements = movements;
            renderData();
            showDataMessage('', '');
        } catch (error) {
            console.error('Falha ao carregar os dados do portal do cliente:', error);
            showDataMessage(
                'Não foi possível carregar os dados',
                error && error.message ? error.message : 'Tente novamente em alguns instantes.',
                true
            );
        } finally {
            refreshButton.disabled = false;
        }
    }

    async function openPortal(session) {
        const role = session.profile.role;
        if (role === 'admin' || role === 'operator') {
            window.location.replace('index.html');
            return false;
        }
        if (role !== 'client') {
            await service.signOut();
            showLoginMessage('Esta conta não tem permissão para acessar a área do cliente.');
            return false;
        }

        // Senha provisória (criada ou resetada pelo administrador): exige a troca antes de abrir o portal.
        if (session.profile.must_change_password && window.StockFlowPassword) {
            const trocou = await window.StockFlowPassword.exigirTrocaDeSenha({ nome: session.profile.name, service });
            if (!trocou) {
                await service.signOut();
                loginForm.reset();
                showLoginMessage('Você saiu sem trocar a senha. Entre novamente quando quiser continuar.');
                return false;
            }
        }

        state.profile = session.profile;
        byId('client-name').textContent = session.profile.name;
        byId('client-welcome-name').textContent = session.profile.name;
        byId('client-top-user').textContent = `${session.profile.name} · Cliente`;
        showLoginMessage('');
        login.style.display = 'none';
        portal.style.display = 'block';
        showView('overview');
        await refreshData();
        return true;
    }

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!service || !service.configured) {
            showLoginMessage('O acesso ao banco de dados não está configurado neste ambiente.');
            return;
        }

        loginSubmit.disabled = true;
        showLoginMessage('');
        try {
            const session = await service.signIn(byId('client-email').value.trim(), byId('client-password').value);
            await openPortal(session);
        } catch (error) {
            console.error('Falha no acesso do portal do cliente:', error);
            showLoginMessage(error && error.status === 400
                ? 'E-mail ou senha inválidos.'
                : error && error.message ? error.message : 'Não foi possível entrar. Tente novamente.');
        } finally {
            loginSubmit.disabled = false;
        }
    });

    document.querySelectorAll('[data-client-view]').forEach((control) => {
        control.addEventListener('click', () => showView(control.dataset.clientView));
    });

    byId('client-refresh').addEventListener('click', () => { void refreshData(); });

    byId('client-sign-out').addEventListener('click', async () => {
        const signOutButton = byId('client-sign-out');
        signOutButton.disabled = true;
        try {
            await service.signOut();
            state.profile = null;
            state.assets = [];
            state.movements = [];
            portal.style.display = 'none';
            login.style.display = 'block';
            loginForm.reset();
            showDataMessage('', '');
            showLoginMessage('');
        } catch (error) {
            console.error('Falha ao encerrar a sessão do cliente:', error);
            showDataMessage(
                'Não foi possível sair da conta',
                error && error.message ? error.message : 'Tente novamente.',
                true
            );
        } finally {
            signOutButton.disabled = false;
        }
    });

    async function restoreSession() {
        if (!service || !service.configured) {
            loginSubmit.disabled = true;
            showLoginMessage('O acesso ao banco de dados não está configurado neste ambiente.');
            return;
        }

        try {
            const session = await service.getSessionProfile();
            if (session) await openPortal(session);
        } catch (error) {
            console.error('Falha ao restaurar a sessão do portal do cliente:', error);
            showLoginMessage(error && error.message
                ? `Não foi possível restaurar a sessão: ${error.message}`
                : 'Não foi possível restaurar sua sessão. Entre novamente.');
        }
    }

    void restoreSession();
})();
