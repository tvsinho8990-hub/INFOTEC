
(() => {
    'use strict';

    const service = window.STOCKFLOW_SERVICE;
    const state = {
        profile: null,
        assets: [],
        movements: [],
        supportRequests: []
    };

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
            movements: 'Minhas movimentações',
            support: 'Central de suporte'
        };

        portal.querySelectorAll('.client-page').forEach((page) => {
            page.classList.toggle('active', page.id === `client-${name}`);
        });

        portal.querySelectorAll('.client-menu[data-client-view]').forEach((control) => {
            control.classList.toggle('active', control.dataset.clientView === name);
        });

        byId('client-view-title').textContent = titles[name] || 'Portal do cliente';

        if (name === 'support') {
            fillSupportAssets();
            void loadSupportRequests();
        }
    }

    function getRelation(value) {
        return Array.isArray(value) ? value[0] || null : value;
    }

    function formatDate(value) {
        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return String(value);

        return new Intl.DateTimeFormat('pt-BR', {
            dateStyle: 'short',
            timeStyle: String(value).includes('T') ? 'short' : undefined
        }).format(date);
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
        const ownAssets = state.assets.filter(
            (asset) => asset.responsible_id === state.profile.id
        );

        byId('client-assets-total').textContent = String(ownAssets.length);

        byId('client-assets-in-use').textContent = String(
            ownAssets.filter((asset) => asset.status === 'Cautelado').length
        );

        byId('client-assets-maintenance').textContent = String(
            ownAssets.filter((asset) => asset.status === 'Manutenção').length
        );

        renderAssets(ownAssets);
        renderMovements(state.movements);
    }

    async function refreshData() {
        const refreshButton = byId('client-refresh');
        refreshButton.disabled = true;

        showDataMessage(
            'Carregando dados',
            'Buscando os patrimônios e movimentações vinculados ao seu perfil.'
        );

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
                error && error.message
                    ? error.message
                    : 'Tente novamente em alguns instantes.',
                true
            );
        } finally {
            refreshButton.disabled = false;
        }
    }

    // CENTRAL DE SUPORTE

    function addSupportStyles() {
        if (byId('client-support-styles')) return;

        const style = document.createElement('style');
        style.id = 'client-support-styles';

        style.textContent = `
            #client-support {
                box-sizing: border-box;
                width: 100%;
                min-width: 0;
                padding: 28px;
            }

            #client-support .support-container {
                width: 100%;
                max-width: 1100px;
                margin: 0 auto;
                box-sizing: border-box;
            }

            #client-support .support-heading {
                margin-bottom: 24px;
            }

            #client-support .support-heading h2 {
                margin: 0 0 8px;
                font-size: 24px;
                font-weight: 700;
                color: #172b4d;
            }

            #client-support .support-heading p {
                margin: 0;
                color: #718096;
                font-size: 14px;
            }

            #client-support .support-card {
                background: #fff;
                border: 1px solid #e8edf4;
                border-radius: 12px;
                padding: 24px;
                margin-bottom: 28px;
                box-shadow: 0 2px 8px rgba(20, 40, 80, 0.04);
                box-sizing: border-box;
            }

            #client-support .support-card h3,
            #client-support .support-list-heading h3 {
                margin: 0;
                color: #253858;
                font-size: 17px;
                font-weight: 700;
            }

            #client-support .support-fields {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 18px;
                margin-top: 20px;
            }

            #client-support .support-field {
                display: flex;
                flex-direction: column;
                min-width: 0;
                gap: 7px;
            }

            #client-support .support-field.full {
                margin-top: 18px;
            }

            #client-support .support-field label {
                color: #40516b;
                font-size: 13px;
                font-weight: 600;
            }

            #client-support .support-field input,
            #client-support .support-field select,
            #client-support .support-field textarea {
                width: 100%;
                min-width: 0;
                box-sizing: border-box;
                border: 1px solid #dce3ed;
                border-radius: 7px;
                padding: 11px 13px;
                background: #fff;
                color: #26364d;
                font: inherit;
                font-size: 14px;
                outline: none;
            }

            #client-support .support-field input:focus,
            #client-support .support-field select:focus,
            #client-support .support-field textarea:focus {
                border-color: #3478d4;
                box-shadow: 0 0 0 3px rgba(52, 120, 212, 0.10);
            }

            #client-support .support-field textarea {
                resize: vertical;
                min-height: 120px;
            }

            #client-support .support-submit {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border: 0;
                border-radius: 7px;
                padding: 12px 20px;
                background: #2874d0;
                color: #fff;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                margin-top: 14px;
            }

            #client-support .support-submit:hover {
                background: #1d61b5;
            }

            #client-support button:disabled {
                opacity: .6;
                cursor: not-allowed;
            }

            #client-support .support-form-message {
                margin: 12px 0 0;
                color: #2874d0;
                font-size: 13px;
            }

            #client-support .support-list-heading {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 12px;
                margin-bottom: 14px;
            }

            #client-support .support-refresh {
                border: 1px solid #dce3ed;
                background: #fff;
                color: #40516b;
                border-radius: 7px;
                padding: 9px 15px;
                font-size: 13px;
                cursor: pointer;
            }

            #client-support .support-refresh:hover {
                background: #f4f7fb;
            }

            #client-support .support-table-wrapper {
                width: 100%;
                overflow-x: auto;
                background: #fff;
                border: 1px solid #e8edf4;
                border-radius: 10px;
            }

            #client-support table {
                width: 100%;
                min-width: 600px;
                border-collapse: collapse;
                text-align: left;
            }

            #client-support thead {
                background: #f6f8fb;
            }

            #client-support th {
                padding: 14px 16px;
                color: #64748b;
                font-size: 12px;
                font-weight: 700;
                border-bottom: 1px solid #e8edf4;
            }

            #client-support td {
                padding: 14px 16px;
                color: #40516b;
                font-size: 13px;
                border-bottom: 1px solid #edf0f5;
            }

            #client-support tbody tr:last-child td {
                border-bottom: 0;
            }

            #client-support .client-empty {
                text-align: center;
                padding: 28px 16px;
                color: #8995a7;
            }

            #client-support-form > .support-fields,
            #client-support-form > .support-field.full,
            #client-support-form > #support-submit {
                grid-column: 1 / -1;
            }

            #client-support-form > .support-fields {
                margin-top: 0;
            }

            #client-support-form > .support-field.full {
                margin-top: 0;
            }

            #client-support-form > #support-submit {
                justify-self: end;
                align-self: start;
            }

            #client-support .support-field-pair {
                display: grid;
                grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
                gap: 12px;
            }

            #client-support .support-details summary {
                cursor: pointer;
                font-weight: 600;
                color: #253858;
            }

            #client-support .support-details-body {
                margin-top: 10px;
                font-size: 13px;
                color: #40516b;
            }

            #client-support .support-details-body p {
                margin: 4px 0;
            }

            #client-support .support-history {
                list-style: none;
                margin: 12px 0 0;
                padding: 0 0 0 14px;
                border-left: 2px solid #dce3ed;
            }

            #client-support .support-history li {
                margin-bottom: 10px;
            }

            #client-support .support-history span {
                display: block;
                font-size: 11px;
                color: #8995a7;
            }

            #client-support .support-history p {
                margin: 2px 0 0;
                white-space: pre-wrap;
            }

            @media (max-width: 700px) {
                #client-support {
                    padding: 18px 14px;
                }

                #client-support .support-card {
                    padding: 18px;
                }

                #client-support .support-fields {
                    grid-template-columns: 1fr;
                }

                #client-support .support-heading h2 {
                    font-size: 21px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    function createSupportArea() {
        if (byId('client-support')) return;

        addSupportStyles();

        const menuButton = document.createElement('button');
        menuButton.type = 'button';
        menuButton.className = 'client-menu';
        menuButton.dataset.clientView = 'support';
        menuButton.textContent = 'Central de suporte';

        const existingMenu = portal.querySelector('.client-menu[data-client-view]');

        if (existingMenu && existingMenu.parentElement) {
            existingMenu.parentElement.appendChild(menuButton);
        }

        const section = document.createElement('section');
        section.id = 'client-support';
        section.className = 'client-page';

        section.innerHTML = `
            <div class="support-container">

                <div class="support-heading">
                    <h2>Central de suporte</h2>
                    <p>Envie uma solicitação e acompanhe o atendimento da equipe.</p>
                </div>

                <div class="support-card">
                    <h3>Nova solicitação</h3>

                    <form id="client-support-form">

                        <div class="support-fields">
                            <div class="support-field">
                                <label for="support-category">Categoria</label>
                                <select id="support-category" required>
                                    <option value="">Selecione uma categoria</option>
                                    <option>Problema no sistema</option>
                                    <option>Patrimônio e tombamento</option>
                                    <option>Estoque e movimentações</option>
                                    <option>Acesso e permissões</option>
                                    <option>Equipamentos</option>
                                    <option>Solicitação de melhoria</option>
                                    <option>Dúvida</option>
                                    <option>Outros</option>
                                </select>
                            </div>

                            <div class="support-field">
                                <label for="support-priority">Prioridade</label>
                                <select id="support-priority" required>
                                    <option value="Baixa">Baixa</option>
                                    <option value="Média" selected>Média</option>
                                    <option value="Alta">Alta</option>
                                    <option value="Urgente">Urgente</option>
                                </select>
                            </div>

                            <div class="support-field">
                                <label for="support-asset">Patrimônio relacionado</label>
                                <select id="support-asset">
                                    <option value="">Nenhum / não se aplica</option>
                                </select>
                            </div>

                            <div class="support-field">
                                <label for="support-impact">Impacto no seu trabalho</label>
                                <select id="support-impact" required>
                                    <option value="">Selecione</option>
                                    <option>Não impede minhas atividades</option>
                                    <option>Prejudica parcialmente minhas atividades</option>
                                    <option>Impede totalmente minhas atividades</option>
                                </select>
                            </div>

                            <div class="support-field">
                                <label for="support-phone">Telefone para contato</label>
                                <input id="support-phone" type="tel" maxlength="20" required
                                       pattern="[0-9()+ -]{8,20}" title="Use apenas números, espaços, parênteses, + ou -"
                                       placeholder="(69) 99999-9999" autocomplete="tel">
                            </div>

                            <div class="support-field support-field-pair">
                                <div class="support-field">
                                    <label for="support-extension">Ramal</label>
                                    <input id="support-extension" type="text" inputmode="numeric" maxlength="10"
                                           pattern="[0-9]{1,10}" title="Use apenas números" placeholder="Opcional">
                                </div>
                                <div class="support-field">
                                    <label for="support-contact">Prefere retorno por</label>
                                    <select id="support-contact">
                                        <option>E-mail</option>
                                        <option>Telefone</option>
                                        <option>WhatsApp</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="support-field full">
                            <label for="support-subject">Assunto</label>
                            <input
                                id="support-subject"
                                type="text"
                                maxlength="150"
                                required
                                placeholder="Informe o assunto da solicitação"
                            >
                        </div>

                        <div class="support-field full">
                            <label for="support-message">Descrição</label>
                            <textarea
                                id="support-message"
                                rows="5"
                                maxlength="3000"
                                required
                                placeholder="Descreva o que aconteceu ou como podemos ajudar."
                            ></textarea>
                        </div>

                        <p id="support-form-message" class="support-form-message" role="status"></p>

                        <button id="support-submit" class="support-submit" type="submit">
                            Enviar solicitação
                        </button>
                    </form>
                </div>

                <div class="support-list-section">
                    <div class="support-list-heading">
                        <h3>Minhas solicitações</h3>

                        <button id="support-refresh" class="support-refresh" type="button">
                            Atualizar
                        </button>
                    </div>

                    <div class="support-table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Protocolo</th>
                                    <th>Assunto e andamento</th>
                                    <th>Data</th>
                                    <th>Prazo</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody id="support-requests-list">
                                <tr>
                                    <td colspan="5" class="client-empty">
                                        Carregando solicitações...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        `;

        // Insere a Central de suporte junto das outras telas,
        // e não no final de toda a área do cliente.
        const existingPage = portal.querySelector('.client-page');

        if (existingPage && existingPage.parentElement) {
            existingPage.parentElement.appendChild(section);
        } else {
            portal.appendChild(section);
        }

        menuButton.addEventListener('click', () => showView('support'));

        byId('client-support-form').addEventListener('submit', submitSupportRequest);

        byId('support-refresh').addEventListener('click', () => {
            void loadSupportRequests();
        });
    }

    function generateProtocol() {
        const date = new Date();

        const datePart = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ].join('');

        const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();

        return `SF-${datePart}-${randomPart}`;
    }

    async function submitSupportRequest(event) {
        event.preventDefault();

        const button = byId('support-submit');
        const message = byId('support-form-message');

        if (!service || typeof service.createSupportRequest !== 'function') {
            message.textContent = 'O serviço de suporte não está disponível.';
            return;
        }

        button.disabled = true;
        message.textContent = 'Enviando solicitação...';

        try {
            const request = {
                protocolo: generateProtocol(),
                nome: state.profile.name,
                email: state.profile.email || byId('client-email').value.trim(),
                categoria: byId('support-category').value,
                prioridade: byId('support-priority').value,
                assunto: byId('support-subject').value.trim(),
                mensagem: byId('support-message').value.trim(),
                patrimonio: byId('support-asset').value,
                impacto: byId('support-impact').value,
                telefone: byId('support-phone').value.trim(),
                ramal: byId('support-extension').value.trim(),
                contato: byId('support-contact').value,
                anexo: null
            };

            await service.createSupportRequest(request);

            byId('client-support-form').reset();
            fillSupportAssets();
            message.textContent = 'Solicitação enviada com sucesso!';

            await loadSupportRequests();
        } catch (error) {
            console.error('Falha ao enviar solicitação de suporte:', error);

            message.textContent = error && error.message
                ? error.message
                : 'Não foi possível enviar sua solicitação. Tente novamente.';
        } finally {
            button.disabled = false;
        }
    }

    // Patrimônios do próprio cliente para vincular ao chamado.
    function fillSupportAssets() {
        const select = byId('support-asset');
        if (!select) return;
        const current = select.value;
        const options = [new Option('Nenhum / não se aplica', '')];
        state.assets.forEach((asset) => {
            options.push(new Option(`${asset.code} · ${asset.description || ''}`, asset.code));
        });
        select.replaceChildren(...options);
        if (state.assets.some((asset) => asset.code === current)) select.value = current;
    }

    function addDetailLine(container, label, value) {
        if (!value) return;
        const line = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = `${label}: `;
        line.append(strong, String(value));
        container.appendChild(line);
    }

    function renderSupportRequests(requests) {
        const tbody = byId('support-requests-list');
        tbody.replaceChildren();

        if (!requests.length) {
            renderEmpty(tbody, 5, 'Você ainda não possui solicitações de suporte.');
            return;
        }

        requests.forEach((request) => {
            const row = document.createElement('tr');

            addCell(row, request.protocol);

            const subjectCell = document.createElement('td');
            const details = document.createElement('details');
            details.className = 'support-details';
            const summary = document.createElement('summary');
            summary.textContent = request.subject || '—';
            details.appendChild(summary);

            const body = document.createElement('div');
            body.className = 'support-details-body';
            addDetailLine(body, 'Categoria', request.category);
            addDetailLine(body, 'Patrimônio', request.asset_code);
            addDetailLine(body, 'Impacto', request.impact);
            addDetailLine(body, 'Retorno da equipe', request.staff_note);

            const history = request.history || [];
            if (history.length) {
                const list = document.createElement('ol');
                list.className = 'support-history';
                history.forEach((item) => {
                    const li = document.createElement('li');
                    const when = document.createElement('span');
                    when.textContent = formatDate(item.created_at);
                    const what = document.createElement('strong');
                    what.textContent = item.status;
                    li.append(when, what);
                    if (item.note) {
                        const note = document.createElement('p');
                        note.textContent = item.note;
                        li.appendChild(note);
                    }
                    list.appendChild(li);
                });
                body.appendChild(list);
            }
            details.appendChild(body);
            subjectCell.appendChild(details);
            row.appendChild(subjectCell);

            addCell(row, formatDate(request.created_at));
            addCell(row, request.due_date ? request.due_date.split('-').reverse().join('/') : '—');
            addStatusCell(row, request.status);

            tbody.appendChild(row);
        });
    }

    async function loadSupportRequests() {
        const tbody = byId('support-requests-list');

        if (!tbody) return;

        if (!service || typeof service.listMySupportRequests !== 'function') {
            renderEmpty(tbody, 5, 'O serviço de suporte não está disponível.');
            return;
        }

        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="client-empty">
                    Carregando solicitações...
                </td>
            </tr>
        `;

        try {
            state.supportRequests = await service.listMySupportRequests();
            renderSupportRequests(state.supportRequests);
        } catch (error) {
            console.error('Falha ao buscar solicitações de suporte:', error);

            renderEmpty(
                tbody,
                5,
                error && error.message
                    ? error.message
                    : 'Não foi possível carregar suas solicitações.'
            );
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

        createSupportArea();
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
            const session = await service.signIn(
                byId('client-email').value.trim(),
                byId('client-password').value
            );

            await openPortal(session);
        } catch (error) {
            console.error('Falha no acesso do portal do cliente:', error);

            showLoginMessage(
                error && error.status === 400
                    ? 'E-mail ou senha inválidos.'
                    : error && error.message
                        ? error.message
                        : 'Não foi possível entrar. Tente novamente.'
            );
        } finally {
            loginSubmit.disabled = false;
        }
    });

    portal.querySelectorAll('[data-client-view]').forEach((control) => {
        control.addEventListener('click', () => {
            showView(control.dataset.clientView);
        });
    });

    byId('client-refresh').addEventListener('click', () => {
        void refreshData();
    });

    byId('client-sign-out').addEventListener('click', async () => {
        const signOutButton = byId('client-sign-out');
        signOutButton.disabled = true;

        try {
            await service.signOut();

            state.profile = null;
            state.assets = [];
            state.movements = [];
            state.supportRequests = [];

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

            if (session) {
                await openPortal(session);
            }
        } catch (error) {
            console.error('Falha ao restaurar a sessão do portal do cliente:', error);

            showLoginMessage(
                error && error.message
                    ? `Não foi possível restaurar a sessão: ${error.message}`
                    : 'Não foi possível restaurar sua sessão. Entre novamente.'
            );
        }
    }

    void restoreSession();
})();
