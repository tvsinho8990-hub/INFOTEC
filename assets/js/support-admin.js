
/*
 * StockFlow - gerenciamento de solicitações de suporte
 * Tela exclusiva para administradores e operadores.
 */
(() => {
    'use strict';

    const SERVICE = () => window.STOCKFLOW_SERVICE;

    const STATUS_OPTIONS = [
        'Aberta',
        'Aceita',
        'Recusada',
        'Em andamento',
        'Concluída'
    ];

    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[c]);

    const formatDate = (value) => {
        if (!value) return '—';

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? '—'
            : date.toLocaleString('pt-BR');
    };

    function criarTela() {
        if (document.getElementById('suporte')) return;

        const primeiraTela = document.querySelector('.page');

        if (!primeiraTela) {
            console.error('StockFlow: não foi possível localizar a área das telas.');
            return;
        }

        const tela = document.createElement('section');

        tela.id = 'suporte';
        tela.className = 'page';

        tela.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Solicitações de suporte</h1>
                    <p>Gerencie os chamados enviados pelos clientes.</p>
                </div>

                <button type="button" class="action-button" id="supportRefresh">
                    Atualizar solicitações
                </button>
            </div>

            <div class="content-box">
                <div class="box-header">
                    <h3>Chamados recebidos</h3>
                </div>

                <p id="supportAdminStatus" role="status" aria-live="polite">
                    Carregando solicitações...
                </p>

                <div style="overflow-x:auto">
                    <table>
                        <thead>
                            <tr>
                                <th>Protocolo</th>
                                <th>Cliente</th>
                                <th>Categoria</th>
                                <th>Prioridade</th>
                                <th>Assunto</th>
                                <th>Mensagem</th>
                                <th>Data</th>
                                <th>Status</th>
                                <th>Ação</th>
                            </tr>
                        </thead>

                        <tbody id="supportAdminTable">
                            <tr>
                                <td colspan="9">Carregando...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        primeiraTela.parentElement.appendChild(tela);
    }

    function criarMenu() {
        if (document.querySelector('[data-screen="suporte"]')) return;

        const menuContato = document.querySelector(
            '[data-screen="solicitacoes-contato"]'
        );

        if (!menuContato) {
            console.warn('StockFlow: botão do menu não encontrado.');
            return;
        }

        const botao = menuContato.cloneNode(true);

        botao.dataset.screen = 'suporte';
        botao.removeAttribute('onclick');
        botao.textContent = 'Suporte';

        menuContato.insertAdjacentElement('afterend', botao);

        botao.addEventListener('click', (event) => {
            event.preventDefault();

            if (typeof window.navigate === 'function') {
                window.navigate('suporte');
            }
        });
    }

    function mostrarMensagem(mensagem, erro = false) {
        const elemento = document.getElementById('supportAdminStatus');

        if (!elemento) return;

        elemento.textContent = mensagem;
        elemento.style.color = erro ? '#b42318' : '';
    }

    function renderizarSolicitacoes(requests) {
        const tabela = document.getElementById('supportAdminTable');

        if (!tabela) return;

        if (!requests.length) {
            tabela.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align:center">
                        Nenhuma solicitação encontrada.
                    </td>
                </tr>
            `;
            return;
        }

        tabela.innerHTML = requests.map((request) => {
            const statusOptions = STATUS_OPTIONS.map((status) => `
                <option
                    value="${esc(status)}"
                    ${request.status === status ? 'selected' : ''}
                >
                    ${esc(status)}
                </option>
            `).join('');

            return `
                <tr>
                    <td>
                        <strong>${esc(request.protocol)}</strong>
                    </td>

                    <td>
                        ${esc(request.name)}
                        <br>
                        <small>${esc(request.email)}</small>
                    </td>

                    <td>${esc(request.category)}</td>

                    <td>${esc(request.priority)}</td>

                    <td>${esc(request.subject)}</td>

                    <td>
                        <details>
                            <summary>Ver mensagem</summary>
                            <p style="white-space:pre-wrap">
                                ${esc(request.message)}
                            </p>
                        </details>
                    </td>

                    <td>${esc(formatDate(request.created_at))}</td>

                    <td>
                        <span class="status">
                            ${esc(request.status || 'Aberta')}
                        </span>
                    </td>

                    <td>
                        <div style="display:flex;gap:8px;flex-direction:column;min-width:140px">
                            <select
                                data-support-status="${esc(request.id)}"
                                aria-label="Novo status do protocolo ${esc(request.protocol)}"
                            >
                                ${statusOptions}
                            </select>

                            <button
                                type="button"
                                class="action-button"
                                data-support-update="${esc(request.id)}"
                            >
                                Atualizar
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function carregarSolicitacoes() {
        const tabela = document.getElementById('supportAdminTable');

        if (!tabela) return;

        const service = SERVICE();

        if (!service || !service.configured) {
            mostrarMensagem('O Supabase não está configurado.', true);
            return;
        }

        tabela.innerHTML = `
            <tr>
                <td colspan="9">Carregando solicitações...</td>
            </tr>
        `;

        mostrarMensagem('Consultando solicitações...');

        try {
            const requests = await service.listSupportRequestsForStaff();

            renderizarSolicitacoes(requests);

            mostrarMensagem(
                `${requests.length} solicitação(ões) encontrada(s).`
            );
        } catch (error) {
            console.error('Erro ao carregar solicitações:', error);

            tabela.innerHTML = `
                <tr>
                    <td colspan="9">
                        Não foi possível carregar as solicitações.
                    </td>
                </tr>
            `;

            mostrarMensagem(
                error.message || 'Erro ao consultar as solicitações.',
                true
            );
        }
    }

    async function atualizarStatus(id, botao) {
        const select = document.querySelector(
            `[data-support-status="${CSS.escape(String(id))}"]`
        );

        if (!select) return;

        const novoStatus = select.value;
        const service = SERVICE();

        if (!STATUS_OPTIONS.includes(novoStatus)) {
            mostrarMensagem('Selecione um status válido.', true);
            return;
        }

        if (!service || !service.configured) {
            mostrarMensagem('O Supabase não está configurado.', true);
            return;
        }

        botao.disabled = true;
        botao.textContent = 'Salvando...';

        try {
            await service.updateSupportRequestStatus(id, novoStatus);

            mostrarMensagem('Status atualizado com sucesso.');

            await carregarSolicitacoes();
        } catch (error) {
            console.error('Erro ao atualizar solicitação:', error);

            mostrarMensagem(
                error.message || 'Não foi possível atualizar o status.',
                true
            );

            botao.disabled = false;
            botao.textContent = 'Atualizar';
        }
    }

    function ligarEventos() {
        const atualizar = document.getElementById('supportRefresh');

        if (atualizar) {
            atualizar.addEventListener('click', carregarSolicitacoes);
        }

        const tabela = document.getElementById('supportAdminTable');

        if (tabela) {
            tabela.addEventListener('click', (event) => {
                const botao = event.target.closest('[data-support-update]');

                if (!botao) return;

                const id = botao.dataset.supportUpdate;

                atualizarStatus(id, botao);
            });
        }
    }

    function iniciar() {
        criarTela();
        criarMenu();
        ligarEventos();

        window.STOCKFLOW_SUPPORT_ADMIN = {
            carregar: carregarSolicitacoes
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
