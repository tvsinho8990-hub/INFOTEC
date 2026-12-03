(() => {
    'use strict';

    const supabase = window.STOCKFLOW_SUPABASE;
    const client = supabase && supabase.client;

    window.STOCKFLOW_SERVICE = {
        configured: Boolean(client),

        async signIn(email, password) {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client.auth.signInWithPassword({ email, password });
            if (error) throw error;

            const { data: profile, error: profileError } = await client
                .from('profiles')
                .select('id,name,role,active')
                .eq('id', data.user.id)
                .single();
            if (profileError) {
                await client.auth.signOut();
                throw profileError;
            }
            if (!profile.active) {
                await client.auth.signOut();
                throw new Error('Esta conta está desativada.');
            }

            return { user: data.user, profile };
        },

        async signOut() {
            if (!client) return;
            const { error } = await client.auth.signOut();
            if (error) throw error;
        },

        async getSessionProfile() {
            if (!client) return null;
            const { data: sessionData, error: sessionError } = await client.auth.getSession();
            if (sessionError) throw sessionError;
            if (!sessionData.session) return null;

            const { data: profile, error } = await client
                .from('profiles')
                .select('id,name,role,active')
                .eq('id', sessionData.session.user.id)
                .single();
            if (error) {
                await client.auth.signOut();
                throw error;
            }
            if (!profile.active) {
                await client.auth.signOut();
                return null;
            }
            return { user: sessionData.session.user, profile };
        },

        async listAssets() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('assets')
                .select('id,code,description,status,condition,registered_at,responsible_id,asset_categories(name),profiles(name)')
                .order('code');
            if (error) throw error;
            return data || [];
        },

        async listAssetMovements() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('asset_movements')
                .select('id,action,movement_date,assets(code),profiles_to:to_responsible_id(name),profiles_registered:registered_by(name)')
                .order('movement_date', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async listProfiles() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('profiles')
                .select('id,name,registration,active,departments(name)')
                .eq('active', true)
                .order('name');
            if (error) throw error;
            return data || [];
        },

        async createAsset(asset) {
            if (!client) throw new Error('Supabase não configurado.');

            let categoryId = null;
            const { data: existingCategory } = await client
                .from('asset_categories')
                .select('id')
                .eq('name', asset.categoria)
                .maybeSingle();

            if (existingCategory) {
                categoryId = existingCategory.id;
            } else {
                const { data: newCategory, error: categoryError } = await client
                    .from('asset_categories')
                    .insert({ name: asset.categoria })
                    .select('id')
                    .single();
                if (categoryError) throw categoryError;
                categoryId = newCategory.id;
            }

            const { data, error } = await client
                .from('assets')
                .insert({
                    code: asset.codigo,
                    description: asset.descricao,
                    category_id: categoryId,
                    status: 'Disponível',
                    condition: asset.conservacao,
                    registered_at: asset.dataCadastro
                })
                .select('id,code')
                .single();
            if (error) throw error;
            return data;
        },

        async createAssetMovement(movement) {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: asset, error: assetError } = await client
                .from('assets')
                .select('id,status,responsible_id')
                .eq('code', movement.patrimonio)
                .single();
            if (assetError) throw assetError;

            let toResponsibleId = null;
            if (movement.responsavel) {
                const { data: responsible, error: responsibleError } = await client
                    .from('profiles')
                    .select('id')
                    .eq('name', movement.responsavel)
                    .maybeSingle();
                if (responsibleError) throw responsibleError;
                toResponsibleId = responsible ? responsible.id : null;
                if (!toResponsibleId) throw new Error('Responsável não encontrado no banco.');
            }

            const { data: sessionData } = await client.auth.getSession();
            const registeredBy = sessionData.session ? sessionData.session.user.id : null;

            const { data, error } = await client
                .from('asset_movements')
                .insert({
                    asset_id: asset.id,
                    action: movement.acao,
                    from_responsible_id: asset.responsible_id,
                    to_responsible_id: toResponsibleId,
                    registered_by: registeredBy,
                    movement_date: movement.data || new Date().toISOString().slice(0, 10)
                })
                .select('id')
                .single();
            if (error) throw error;
            return data;
        },

        async listStockItems() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('stock_items')
                .select('id,name,quantity,minimum,stock_categories(name)')
                .order('name');
            if (error) throw error;
            return data || [];
        },

        async listStockMovements() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('stock_movements')
                .select('id,type,quantity,movement_date,stock_items(name),profiles_registered:registered_by(name)')
                .order('movement_date', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async createStockMovement(movement) {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: item, error: itemError } = await client
                .from('stock_items')
                .select('id,quantity')
                .eq('name', movement.produto)
                .single();
            if (itemError) throw itemError;
            if (movement.tipo === 'Saída' && item.quantity < movement.quantidade) {
                throw new Error(`Saída maior que o saldo (${item.quantity}).`);
            }

            const { data: sessionData } = await client.auth.getSession();
            const registeredBy = sessionData.session ? sessionData.session.user.id : null;

            const { data, error } = await client
                .from('stock_movements')
                .insert({
                    stock_item_id: item.id,
                    type: movement.tipo,
                    quantity: movement.quantidade,
                    registered_by: registeredBy,
                    movement_date: movement.data
                })
                .select('id')
                .single();
            if (error) throw error;
            return data;
        },

        async createStockItem(item) {
            if (!client) throw new Error('Supabase não configurado.');

            let categoryId = null;
            const { data: existingCategory } = await client
                .from('stock_categories')
                .select('id')
                .eq('name', item.categoria)
                .maybeSingle();

            if (existingCategory) {
                categoryId = existingCategory.id;
            } else {
                const { data: newCategory, error: categoryError } = await client
                    .from('stock_categories')
                    .insert({ name: item.categoria })
                    .select('id')
                    .single();
                if (categoryError) throw categoryError;
                categoryId = newCategory.id;
            }

            const { data, error } = await client
                .from('stock_items')
                .insert({
                    name: item.produto,
                    category_id: categoryId,
                    quantity: item.quantidade,
                    minimum: item.minimo
                })
                .select('id,name')
                .single();
            if (error) throw error;
            return data;
        },

        async updateStockItem(itemAtual, item) {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: existingCategory } = await client
                .from('stock_categories')
                .select('id')
                .eq('name', item.categoria)
                .maybeSingle();

            let categoryId = existingCategory ? existingCategory.id : null;
            if (!categoryId) {
                const { data: newCategory, error: categoryError } = await client
                    .from('stock_categories')
                    .insert({ name: item.categoria })
                    .select('id')
                    .single();
                if (categoryError) throw categoryError;
                categoryId = newCategory.id;
            }

            const { error } = await client
                .from('stock_items')
                .update({
                    name: item.produto,
                    category_id: categoryId,
                    minimum: item.minimo
                })
                .eq('name', itemAtual);
            if (error) throw error;
        },

        async updateProfile(profileId, changes) {
            if (!client) throw new Error('Supabase não configurado.');

            const payload = {};
            if (changes.name !== undefined) payload.name = changes.name;
            if (changes.registration !== undefined) payload.registration = changes.registration;
            if (changes.active !== undefined) payload.active = changes.active;
            if (changes.role !== undefined) payload.role = changes.role;

            const { error } = await client
                .from('profiles')
                .update(payload)
                .eq('id', profileId);
            if (error) throw error;
        },

        async listAuditLogs(limit = 100) {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('audit_logs')
                .select('id,entity,entity_id,action,old_value,new_value,created_at,profiles(name)')
                .order('created_at', { ascending: false })
                .limit(limit);
            if (error) throw error;
            return data || [];
        },

        async deleteStockItem(produto) {
            if (!client) throw new Error('Supabase não configurado.');
            const { error } = await client
                .from('stock_items')
                .delete()
                .eq('name', produto);
            if (error) throw error;
        },

        async uploadSupportAttachment(protocol, file) {
            if (!client) throw new Error('Supabase não configurado.');
            if (!file) return null;

            const safeProtocol = String(protocol).replace(/[^A-Za-z0-9_-]/g, '');
            const extension = file.name.includes('.')
                ? file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
                : 'bin';
            const uniqueId = window.crypto && window.crypto.randomUUID
                ? window.crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
            const path = `${safeProtocol}/${Date.now()}-${uniqueId}.${extension}`;

            const { data, error } = await client.storage
                .from('support-attachments')
                .upload(path, file, {
                    cacheControl: '3600',
                    upsert: false,
                    contentType: file.type || 'application/octet-stream'
                });
            if (error) throw error;
            return data.path;
        },

        async getSupportAttachmentUrl(path) {
            if (!client) throw new Error('Supabase não configurado.');
            if (!path) return null;
            const { data, error } = await client.storage
                .from('support-attachments')
                .createSignedUrl(path, 3600);
            if (error) throw error;
            return data.signedUrl;
        },

        async createSupportRequest(request) {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('support_requests')
                .insert({
                    protocol: request.protocolo,
                    name: request.nome,
                    email: request.email,
                    category: request.categoria,
                    priority: request.prioridade,
                    subject: request.assunto,
                    message: request.mensagem,
                    attachment_name: request.anexo,
                    status: 'Aberta'
                })
                .select('protocol')
                .single();
            if (error) throw error;
            return data;
        },

        async getSupportRequestCount() {
            if (!client) throw new Error('Supabase não configurado.');
            const { count, error } = await client
                .from('support_requests')
                .select('*', { count: 'exact', head: true });
            if (error) throw error;
            return count || 0;
        },

        async listContactRequests() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('contact_requests')
                .select('protocol,name,email,service,budget,message,status,created_at')
                .order('created_at', { ascending: false })
                .limit(100);
            if (error) throw error;
            return data || [];
        },

        async createContactRequest(request) {
            if (!client) throw new Error('Supabase não configurado.');
            const { error } = await client
                .from('contact_requests')
                .insert({
                    protocol: request.protocolo,
                    name: request.nome,
                    email: request.email,
                    service: request.servico,
                    budget: request.orcamento,
                    message: request.mensagem,
                    terms_accepted: true,
                    status: 'Registrada'
                });
            if (error) throw error;
        }
    };
})();
