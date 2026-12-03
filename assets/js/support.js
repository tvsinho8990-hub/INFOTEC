(() => {
    'use strict';

    const form = document.getElementById('supportForm');
    if (!form) return;

    const message = document.getElementById('message');
    const characterCount = document.getElementById('characterCount');
    const attachment = document.getElementById('attachment');
    const fileName = document.getElementById('fileName');
    const formStatus = document.getElementById('formStatus');
    const requestsKey = 'stockflowSupportRequests';
    const maxFileSize = 10 * 1024 * 1024;
    let manterStatus = false; // o reset do envio não deve apagar a mensagem de sucesso
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];

    const readRequests = () => {
        try {
            const raw = localStorage.getItem(requestsKey);
            if (raw === null) return [];

            const saved = JSON.parse(raw);
            if (!Array.isArray(saved) ||
                saved.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
                return null;
            }

            return saved;
        } catch (error) {
            return null;
        }
    };

    const showStatus = (type, text) => {
        formStatus.className = `form-status ${type}`;
        formStatus.textContent = text;
    };

    const clearStatus = () => {
        formStatus.className = 'form-status';
        formStatus.textContent = '';
    };

    const updateCharacterCount = () => {
        characterCount.textContent = `${message.value.length}/1000`;
    };

    // Valida pela extensão: alguns navegadores não informam o tipo MIME de .doc/.docx
    const arquivoValido = (file) => {
        const extension = file.name.split('.').pop().toLowerCase();
        return file.size <= maxFileSize && allowedExtensions.includes(extension);
    };

    const gerarProtocolo = () => {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const sufixo = window.crypto && typeof window.crypto.randomUUID === 'function'
            ? window.crypto.randomUUID().toUpperCase()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 14).toUpperCase()}`;
        return `SF-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${sufixo}`;
    };

    message.addEventListener('input', updateCharacterCount);

    attachment.addEventListener('change', () => {
        clearStatus();
        const file = attachment.files[0];

        if (!file) {
            fileName.textContent = '';
            return;
        }
        if (!arquivoValido(file)) {
            attachment.value = '';
            fileName.textContent = '';
            showStatus('error', 'Escolha um arquivo JPG, PNG, PDF, DOC ou DOCX de até 10 MB.');
            return;
        }
        fileName.textContent = `Arquivo selecionado: ${file.name}`;
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearStatus();

        if (!form.reportValidity()) return;

        const campo = (id) => document.getElementById(id).value.trim();
        const remote = window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured;
        const requests = remote ? null : readRequests();

        if (!remote && requests === null) {
            showStatus('error', 'O histórico de solicitações está inválido ou inacessível. Os dados anteriores foram preservados; não é possível registrar uma nova solicitação.');
            return;
        }

        const arquivo = attachment.files[0];
        if (arquivo && !arquivoValido(arquivo)) {
            attachment.value = '';
            fileName.textContent = '';
            showStatus('error', 'Escolha um arquivo JPG, PNG, PDF, DOC ou DOCX de até 10 MB.');
            return;
        }

        const protocolo = gerarProtocolo();
        if (!remote) requests.push({
            protocolo,
            nome: campo('name'),
            email: campo('email'),
            categoria: campo('category'),
            prioridade: campo('priority'),
            assunto: campo('subject'),
            mensagem: message.value.trim(),
            anexo: attachment.files[0] ? attachment.files[0].name : null,
            aceiteTermos: true,
            status: 'Aberta',
            criadoEm: new Date().toISOString()
        });

        const nome = campo('name');
        const payload = {
            protocolo,
            nome,
            email: campo('email'),
            categoria: campo('category'),
            prioridade: campo('priority'),
            assunto: campo('subject'),
            mensagem: message.value.trim(),
            anexo: attachment.files[0] ? attachment.files[0].name : null
        };

        const finalizarEnvio = () => {
            manterStatus = true;
            form.reset();
            updateCharacterCount();
            fileName.textContent = '';
            showStatus('success', `Solicitação enviada, ${nome}. Protocolo ${protocolo}.`);
        };

        if (remote) {
            (async () => {
                try {
                    const attachmentPath = await window.STOCKFLOW_SERVICE.uploadSupportAttachment(
                        protocolo,
                        attachment.files[0] || null
                    );
                    payload.anexo = attachmentPath || payload.anexo;
                    await window.STOCKFLOW_SERVICE.createSupportRequest(payload);
                    finalizarEnvio();
                } catch (error) {
                    console.error(error);
                    showStatus('error', 'Não foi possível enviar a solicitação ao servidor.');
                }
            })();
            return;
        }

        try {
            localStorage.setItem(requestsKey, JSON.stringify(requests));
        } catch (error) {
            showStatus('error', 'Não foi possível salvar a solicitação neste navegador.');
            return;
        }

        manterStatus = true;
        form.reset();
        updateCharacterCount();
        fileName.textContent = '';
        showStatus('success', `Solicitação enviada, ${nome}. Protocolo ${protocolo} salvo neste navegador.`);
    });

    form.addEventListener('reset', () => {
        window.setTimeout(() => {
            updateCharacterCount();
            fileName.textContent = '';
            if (!manterStatus) clearStatus();
            manterStatus = false;
        }, 0);
    });

    const notification = document.getElementById('notificationButton');
    if (notification) {
        notification.addEventListener('click', () => {
            if (window.STOCKFLOW_SERVICE && window.STOCKFLOW_SERVICE.configured) {
                window.STOCKFLOW_SERVICE.getSupportRequestCount().then((count) => {
                    showStatus('success', count
                        ? `Você tem ${count} solicitação(ões) registrada(s).`
                        : 'Nenhuma solicitação registrada.');
                    formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }).catch((error) => {
                    console.error(error);
                    showStatus('error', 'Não foi possível consultar o servidor.');
                });
                return;
            }

            const requests = readRequests();

            if (requests === null) {
                showStatus('error', 'Não foi possível ler o histórico de solicitações. Os dados existentes foram preservados.');
                formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                return;
            }

            const count = requests.length;
            showStatus('success', count
                ? `Você tem ${count} solicitação(ões) registrada(s) neste navegador.`
                : 'Nenhuma solicitação registrada neste navegador.');
            formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    }

    // Mostra o administrador logado no topo, quando houver sessão
    try {
        const sessao = JSON.parse(sessionStorage.getItem('stockflowSession'));
        if (sessao && sessao.tipo === 'admin' && sessao.nome) {
            const nomeEl = document.querySelector('.user-info strong');
            const avatar = document.querySelector('.user-avatar');
            const papelEl = document.querySelector('.user-info span');
            if (papelEl) papelEl.textContent = 'Administrador';
            if (nomeEl) nomeEl.textContent = sessao.nome;
            if (avatar) avatar.textContent = sessao.nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
        }
    } catch (error) { /* sem sessão */ }

    updateCharacterCount();
})();
