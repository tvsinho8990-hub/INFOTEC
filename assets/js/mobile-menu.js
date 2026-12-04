/*
 * StockFlow - menu lateral em telas pequenas (painel admin e área do cliente).
 * Ideia trazida da versão da main (toggleAdminSidebar / toggleClientSidebar):
 * no celular o menu fica escondido e abre como gaveta pelo botão "☰ Menu".
 */
(() => {
    'use strict';

    const PARES = [
        { sidebar: '.sidebar', topo: '.app-top', id: 'adminSidebar' },
        { sidebar: '.client-sidebar', topo: '.client-top', id: 'clientSidebar' }
    ];

    function criarOverlay() {
        let overlay = document.getElementById('sfSidebarOverlay');
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'sfSidebarOverlay';
        overlay.className = 'sf-sidebar-overlay';
        document.body.appendChild(overlay);
        return overlay;
    }

    function iniciar() {
        const overlay = criarOverlay();
        const abertos = [];

        const fechar = () => {
            abertos.splice(0).forEach(({ sidebar, botao }) => {
                sidebar.classList.remove('mobile-open');
                botao.setAttribute('aria-expanded', 'false');
            });
            overlay.classList.remove('active');
        };

        PARES.forEach((par) => {
            const sidebar = document.querySelector(par.sidebar);
            const topo = document.querySelector(par.topo);
            if (!sidebar || !topo || topo.querySelector('.mobile-toggle-btn')) return;

            if (!sidebar.id) sidebar.id = par.id;

            const botao = document.createElement('button');
            botao.type = 'button';
            botao.className = 'mobile-toggle-btn';
            botao.setAttribute('aria-controls', sidebar.id);
            botao.setAttribute('aria-expanded', 'false');
            botao.innerHTML = '<span aria-hidden="true">☰</span> Menu';
            topo.prepend(botao);

            botao.addEventListener('click', () => {
                const abrir = !sidebar.classList.contains('mobile-open');
                fechar();
                if (!abrir) return;
                sidebar.classList.add('mobile-open');
                botao.setAttribute('aria-expanded', 'true');
                overlay.classList.add('active');
                abertos.push({ sidebar, botao });
                const primeiro = sidebar.querySelector('button, a');
                if (primeiro) primeiro.focus();
            });

            // Escolher uma tela no menu fecha a gaveta.
            sidebar.addEventListener('click', (event) => {
                if (event.target.closest('button, a')) fechar();
            });
        });

        overlay.addEventListener('click', fechar);
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && abertos.length) {
                const { botao } = abertos[0];
                fechar();
                botao.focus();
            }
        });
        // Voltando para tela larga, não deixa a gaveta presa aberta.
        window.addEventListener('resize', () => {
            if (window.innerWidth > 650 && abertos.length) fechar();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
