/*
 * StockFlow - janela de troca de senha obrigatória.
 * Abre quando a conta entra com uma senha provisória (criada ou resetada pelo
 * administrador) e só libera o sistema depois que a pessoa cria a própria senha.
 * Usada pelo painel (app.js) e pela área do cliente (client-portal.js).
 */
(() => {
    'use strict';

    const SENHAS_PROIBIDAS = ['123456', '1234567', '12345678', '000000', '111111', 'senha123', 'stockflow'];

    function validarNovaSenha(senha, confirmacao) {
        if (!senha || senha.length < 6) return 'A nova senha deve ter pelo menos 6 caracteres.';
        if (senha.length > 72) return 'A nova senha pode ter no máximo 72 caracteres.';
        if (SENHAS_PROIBIDAS.includes(senha.toLowerCase())) return 'Essa senha é muito fácil. Escolha uma senha só sua.';
        if (senha !== confirmacao) return 'As senhas não conferem.';
        return '';
    }

    function criarJanela(nome) {
        const overlay = document.createElement('div');
        overlay.id = 'stockflow-password-modal';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'sfPwdTitle');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(8,15,30,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';

        const primeiroNome = String(nome || '').trim().split(/\s+/)[0] || '';
        overlay.innerHTML = `
            <form novalidate style="background:#fff;color:#0f172a;max-width:420px;width:100%;border-radius:14px;padding:28px;box-shadow:0 20px 60px rgba(0,0,0,.35)">
                <h2 id="sfPwdTitle" style="margin:0 0 6px;font-size:22px">Crie sua senha</h2>
                <p style="margin:0 0 18px;color:#475569;line-height:1.5">
                    ${primeiroNome ? `Olá, ${primeiroNome.replace(/[&<>"']/g, '')}! ` : ''}Você entrou com uma senha provisória.
                    Para continuar, crie uma senha pessoal.
                </p>
                <label for="sfPwdNew" style="display:block;font-weight:600;margin-bottom:6px">Nova senha</label>
                <input id="sfPwdNew" type="password" minlength="6" maxlength="72" autocomplete="new-password" required
                       style="width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;margin-bottom:14px">
                <label for="sfPwdConfirm" style="display:block;font-weight:600;margin-bottom:6px">Confirme a nova senha</label>
                <input id="sfPwdConfirm" type="password" minlength="6" maxlength="72" autocomplete="new-password" required
                       style="width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:8px;font:inherit">
                <p style="margin:8px 0 0;font-size:13px;color:#64748b">Mínimo de 6 caracteres. Não use 123456.</p>
                <p id="sfPwdError" role="alert" style="display:none;margin:12px 0 0;padding:10px 12px;border-radius:8px;background:#fdecea;color:#8e2b20"></p>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px">
                    <button type="button" data-sf-pwd-cancel
                            style="padding:10px 16px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;cursor:pointer;font:inherit">Sair</button>
                    <button type="submit"
                            style="padding:10px 16px;border:0;background:#2563eb;color:#fff;border-radius:8px;cursor:pointer;font:inherit;font-weight:600">Salvar nova senha</button>
                </div>
            </form>`;
        return overlay;
    }

    /**
     * Exige a troca de senha.
     * @param {{nome?: string, service: object}} opcoes
     * @returns {Promise<boolean>} true quando a senha foi trocada; false se a pessoa escolheu sair.
     */
    function exigirTrocaDeSenha({ nome, service }) {
        return new Promise((resolve) => {
            const antiga = document.getElementById('stockflow-password-modal');
            if (antiga) antiga.remove();

            const overlay = criarJanela(nome);
            document.body.appendChild(overlay);
            const form = overlay.querySelector('form');
            const nova = overlay.querySelector('#sfPwdNew');
            const confirmar = overlay.querySelector('#sfPwdConfirm');
            const erro = overlay.querySelector('#sfPwdError');
            const salvar = overlay.querySelector('button[type="submit"]');

            const mostrarErro = (mensagem) => {
                erro.textContent = mensagem;
                erro.style.display = mensagem ? 'block' : 'none';
            };

            overlay.querySelector('[data-sf-pwd-cancel]').addEventListener('click', () => {
                overlay.remove();
                resolve(false);
            });

            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                const problema = validarNovaSenha(nova.value, confirmar.value);
                if (problema) {
                    mostrarErro(problema);
                    return;
                }
                mostrarErro('');
                salvar.disabled = true;
                salvar.textContent = 'Salvando...';
                try {
                    await service.changeOwnPassword(nova.value);
                    overlay.remove();
                    resolve(true);
                } catch (error) {
                    console.error('Falha ao trocar a senha:', error);
                    mostrarErro(error && error.message ? error.message : 'Não foi possível trocar a senha. Tente novamente.');
                    salvar.disabled = false;
                    salvar.textContent = 'Salvar nova senha';
                }
            });

            setTimeout(() => nova.focus(), 0);
        });
    }

    window.StockFlowPassword = { exigirTrocaDeSenha, validarNovaSenha };
})();
