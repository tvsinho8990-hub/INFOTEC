
/*
 * StockFlow - gerenciamento de solicitações de suporte
 * Tela exclusiva para administradores e operadores.
 * Atendimento com status, prazo, observação e histórico (vindos da versão SQLite da main).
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

    const STATUS_CLASS = {
        'Aberta': 'waiting',
        'Aceita': 'cautioned',
        'Em andamento': 'maintenance',
        'Concluída': 'available',
        'Recusada': 'danger'
    };

    let solicitacoes = [];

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
            : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    };

    // Datas sem hora (prazo) vêm como AAAA-MM-DD: converte sem fuso horário.
    const formatDay = (value) => (value ? String(value).split('-').reverse().join('/') : '—');

    const statusBadge = (status) => `<span class="status ${STATUS_CLASS[status] || 'waiting'}">${esc(status || 'Aberta')}</span>`;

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
                <div class="box-header box-header-wrap">
                    <h3>Chamados recebidos</h3>
                    <div class="maintenance-filters">
                        <select id="supportStatusFilter" aria-label="Filtrar chamados por status">
                            <option value="">Todos os status</option>
                            <option value="abertos">Em aberto (Aberta, Aceita, Em andamento)</option>
                            ${STATUS_OPTIONS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <p id="supportAdminStatus" class="filter-summary" role="status" aria-live="polite">
                    Carregando solicitações...
                </p>

                <div style="overflow-x:auto">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Protocolo</th>
                                <th>Cliente</th>
                                <th>Categoria</th>
                                <th>Prioridade / impacto</th>
                                <th>Assunto</th>
                                <th>Abertura</th>
                                <th>Prazo</th>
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
        criarModal();
    }

    function criarModal() {
        if (document.getElementById('modalAtenderSuporte')) return;

        const modal = document.createElement('div');
        modal.className = 'sf-modal';
        modal.id = 'modalAtenderSuporte';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'tituloAtenderSuporte');
        modal.hidden = true;

        modal.innerHTML = `
            <div class="sf-modal-backdrop" data-close-modal="modalAtenderSuporte"></div>
            <div class="sf-modal-dialog sf-modal-dialog-lg">
                <div class="sf-modal-header">
                    <div>
                        <h2 id="tituloAtenderSuporte">Atender chamado</h2>
                        <p id="supAtenderSubtitulo">—</p>
                    </div>
                    <button type="button" class="sf-modal-close" data-close-modal="modalAtenderSuporte" aria-label="Fechar janela">×</button>
                </div>
                <form id="formAtenderSuporte" novalidate>
                    <div class="sf-modal-body">
                        <div class="alert js-modal-alert" id="supAtenderAlerta" role="alert"></div>
                        <input type="hidden" id="supAtenderId">

                        <div class="sf-section-label">Solicitante</div>
                        <div class="sf-detail-grid" id="supAtenderSolicitante"></div>

                        <div class="sf-section-label" style="margin-top:20px">Chamado</div>
                        <div class="sf-detail-grid" id="supAtenderChamado"></div>

                        <div class="sf-section-label" style="margin-top:20px">Atendimento</div>
                        <div class="sf-detail-grid">
                            <div class="field">
                                <label for="supAtenderStatus">Status</label>
                                <select id="supAtenderStatus" required>
                                    ${STATUS_OPTIONS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="field">
                                <label for="supAtenderPrazo">Prazo para solução</label>
                                <input id="supAtenderPrazo" type="date">
                            </div>
                            <div class="field" style="grid-column:1 / -1">
                                <label for="supAtenderObservacao">Observação para o cliente</label>
                                <textarea id="supAtenderObservacao" rows="3" maxlength="2000"
                                          placeholder="Ex.: técnico agendado para amanhã às 9h."></textarea>
                            </div>
                        </div>

                        <div style="margin-top:22px">
                            <div class="sf-section-label">Histórico do atendimento</div>
                            <div id="supAtenderHistorico" class="sf-history-list"></div>
                        </div>
                    </div>
                    <div class="sf-modal-footer">
                        <button type="button" class="cancel-button" data-close-modal="modalAtenderSuporte">Fechar</button>
                        <button type="submit" class="action-button" id="supAtenderSalvar">Salvar atendimento</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);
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

    function filtrar(requests) {
        const filtro = document.getElementById('supportStatusFilter');
        const valor = filtro ? filtro.value : '';

        if (!valor) return requests;
        if (valor === 'abertos') {
            return requests.filter((r) => ['Aberta', 'Aceita', 'Em andamento'].includes(r.status));
        }
        return requests.filter((r) => r.status === valor);
    }

    function renderizarSolicitacoes() {
        const tabela = document.getElementById('supportAdminTable');

        if (!tabela) return;

        const lista = filtrar(solicitacoes);

        mostrarMensagem(`${lista.length} de ${solicitacoes.length} solicitação(ões).`);

        if (!lista.length) {
            tabela.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align:center">
                        Nenhuma solicitação encontrada.
                    </td>
                </tr>
            `;
            return;
        }

        tabela.innerHTML = lista.map((request) => `
            <tr>
                <td><strong>${esc(request.protocol)}</strong></td>
                <td>
                    ${esc(request.name)}
                    <br><small>${esc(request.email)}</small>
                    ${request.phone ? `<br><small>${esc(request.phone)}${request.extension ? ` · ramal ${esc(request.extension)}` : ''}</small>` : ''}
                </td>
                <td>
                    ${esc(request.category)}
                    ${request.asset_code ? `<br><small>Patrimônio ${esc(request.asset_code)}</small>` : ''}
                </td>
                <td>
                    ${esc(request.priority)}
                    ${request.impact ? `<br><small>${esc(request.impact)}</small>` : ''}
                </td>
                <td>${esc(request.subject)}</td>
                <td>${esc(formatDate(request.created_at))}</td>
                <td>${esc(formatDay(request.due_date))}</td>
                <td>${statusBadge(request.status)}</td>
                <td>
                    <button type="button" class="secondary-button btn-sm" data-support-open="${esc(request.id)}">
                        Atender
                    </button>
                </td>
            </tr>
        `).join('');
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
            solicitacoes = await service.listSupportRequestsForStaff();
            renderizarSolicitacoes();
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

    const item = (rotulo, valor, cheio = false) => `
        <div class="sf-detail-item${cheio ? ' sf-detail-full' : ''}">
            <small>${esc(rotulo)}</small>
            <strong>${esc(valor || '—')}</strong>
        </div>`;

    function mostrarAlertaModal(mensagem, erro = true) {
        const alerta = document.getElementById('supAtenderAlerta');
        if (!alerta) return;
        alerta.textContent = mensagem;
        alerta.style.display = mensagem ? 'block' : 'none';
        alerta.style.background = erro ? '#fdecea' : '#e7f6ed';
        alerta.style.color = erro ? '#8e2b20' : '#11653e';
    }

    function abrirAtendimento(id) {
        const request = solicitacoes.find((r) => String(r.id) === String(id));
        const modal = document.getElementById('modalAtenderSuporte');

        if (!request || !modal) return;

        mostrarAlertaModal('');
        document.getElementById('supAtenderId').value = request.id;
        document.getElementById('supAtenderSubtitulo').textContent =
            `Protocolo ${request.protocol} · aberto em ${formatDate(request.created_at)}`;

        document.getElementById('supAtenderSolicitante').innerHTML = [
            item('Nome', request.name),
            item('E-mail', request.email),
            item('Telefone', request.phone ? `${request.phone}${request.extension ? ` · ramal ${request.extension}` : ''}` : ''),
            item('Prefere retorno por', request.contact_preference)
        ].join('');

        document.getElementById('supAtenderChamado').innerHTML = [
            item('Categoria', request.category),
            item('Prioridade', request.priority),
            item('Patrimônio relacionado', request.asset_code),
            item('Impacto', request.impact),
            item('Assunto', request.subject, true),
            `<div class="sf-detail-item sf-detail-full">
                <small>Descrição</small>
                <div class="sf-problem-box">${esc(request.message)}</div>
            </div>`
        ].join('');

        document.getElementById('supAtenderStatus').value = request.status || 'Aberta';
        document.getElementById('supAtenderPrazo').value = request.due_date || '';
        document.getElementById('supAtenderObservacao').value = request.staff_note || '';

        const historico = request.history || [];
        document.getElementById('supAtenderHistorico').innerHTML = historico.length
            ? historico.slice().reverse().map((h) => `
                <div class="sf-history-item">
                    <div>
                        <strong>${esc(formatDate(h.created_at))}</strong>
                        <p>${esc(h.note || 'Status atualizado')}${h.due_date ? ` · prazo ${esc(formatDay(h.due_date))}` : ''}</p>
                    </div>
                    <div style="flex-shrink:0">${statusBadge(h.status)}</div>
                </div>`).join('')
            : '<p class="sf-inline-notice">O histórico aparece depois que a migration 2026120504 for aplicada no Supabase.</p>';

        modal.hidden = false;
        document.getElementById('supAtenderStatus').focus();
    }

    async function salvarAtendimento(event) {
        event.preventDefault();

        const service = SERVICE();
        const id = document.getElementById('supAtenderId').value;
        const status = document.getElementById('supAtenderStatus').value;
        const prazo = document.getElementById('supAtenderPrazo').value;
        const observacao = document.getElementById('supAtenderObservacao').value;
        const botao = document.getElementById('supAtenderSalvar');

        if (!STATUS_OPTIONS.includes(status)) {
            mostrarAlertaModal('Selecione um status válido.');
            return;
        }
        if (observacao.length > 2000) {
            mostrarAlertaModal('A observação pode ter no máximo 2000 caracteres.');
            return;
        }
        if (!service || !service.configured) {
            mostrarAlertaModal('O Supabase não está configurado.');
            return;
        }

        botao.disabled = true;
        botao.textContent = 'Salvando...';

        try {
            await service.updateSupportRequest(id, { status, prazo, observacao });
            await carregarSolicitacoes();
            abrirAtendimento(id);
            mostrarAlertaModal('Atendimento salvo. O cliente já vê o novo status na área dele.', false);
        } catch (error) {
            console.error('Erro ao atualizar solicitação:', error);
            mostrarAlertaModal(error.message || 'Não foi possível salvar o atendimento.');
        } finally {
            botao.disabled = false;
            botao.textContent = 'Salvar atendimento';
        }
    }

    function ligarEventos() {
        const atualizar = document.getElementById('supportRefresh');

        if (atualizar) {
            atualizar.addEventListener('click', carregarSolicitacoes);
        }

        const filtro = document.getElementById('supportStatusFilter');

        if (filtro) {
            filtro.addEventListener('change', renderizarSolicitacoes);
        }

        const tabela = document.getElementById('supportAdminTable');

        if (tabela) {
            tabela.addEventListener('click', (event) => {
                const botao = event.target.closest('[data-support-open]');

                if (botao) abrirAtendimento(botao.dataset.supportOpen);
            });
        }

        const form = document.getElementById('formAtenderSuporte');

        if (form) {
            form.addEventListener('submit', salvarAtendimento);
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
