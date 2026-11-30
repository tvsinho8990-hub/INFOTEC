/*
 * StockFlow - cliente opcional do Supabase.
 * O app continua funcionando no LocalStorage quando o Supabase não está configurado.
 */
(() => {
    'use strict';

    const config = window.STOCKFLOW_SUPABASE_CONFIG;
    const placeholder = (value) => !value || value.includes('SEU-PROJETO') || value.includes('SUA_CHAVE');

    window.STOCKFLOW_SUPABASE = {
        configured: Boolean(window.supabase && config && !placeholder(config.url) && !placeholder(config.anonKey)),
        client: null
    };

    if (window.STOCKFLOW_SUPABASE.configured) {
        window.STOCKFLOW_SUPABASE.client = window.supabase.createClient(config.url, config.anonKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true
            }
        });
    }
})();
