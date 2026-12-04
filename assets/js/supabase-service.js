
(() => {
    'use strict';

    const supabase = window.STOCKFLOW_SUPABASE;
    const client = supabase && supabase.client;

    const VALID_ROLES = ['admin', 'operator', 'client'];
    const SUPPORT_STATUSES = [
        'Aberta',
        'Aceita',
        'Recusada',
        'Em andamento',
        'Concluída'
    ];

    function authError(code, message) {
        const error = new Error(message);
        error.code = code;
        return error;
    }

    async function loadOwnProfile(userId) {
        // select('*') também traz must_change_password (troca de senha obrigatória).
        const { data: profile, error } = await client
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle();

        if (error) {
            console.error('Falha ao consultar o perfil do usuário:', error);
            throw authError('PROFILE_QUERY_FAILED', 'Não foi possível carregar o perfil desta conta. Tente novamente em instantes.');
        }

        if (!profile) {
            throw authError('PROFILE_NOT_FOUND', 'Seu login foi aceito, mas esta conta ainda não tem um perfil de acesso cadastrado. Peça ao administrador para concluir o cadastro.');
        }

        if (!VALID_ROLES.includes(profile.role)) {
            throw authError('PROFILE_INVALID_ROLE', 'O perfil desta conta tem uma permissão inválida. Peça ao administrador para revisar o cadastro.');
        }

        if (!profile.active) {
            throw authError('PROFILE_INACTIVE', 'Esta conta está desativada.');
        }

        return profile;
    }

    function translateError(error) {
        if (!error || typeof error !== 'object') return error;
        if (typeof error.code === 'string' && error.code.startsWith('PROFILE_')) return error;

        const code = String(error.code || error.error_code || '');
        const raw = String(error.message || '');
        const text = raw.toLowerCase();
        let message = null;

        if (code === 'invalid_credentials' || text.includes('invalid login credentials')) {
            message = 'E-mail ou senha inválidos.';
        } else if (code === 'email_not_confirmed' || text.includes('email not confirmed')) {
            message = 'Confirme seu e-mail pelo link enviado antes de entrar.';
        } else if (code === 'user_already_exists' || code === 'email_exists' || text.includes('already registered')) {
            message = 'Já existe uma conta com este e-mail.';
        } else if (code === 'weak_password' || text.includes('password should be')) {
            message = 'A senha é fraca. Use pelo menos 6 caracteres, misturando letras e números.';
        } else if (code === 'same_password' || text.includes('should be different')) {
            message = 'A nova senha precisa ser diferente da senha atual.';
        } else if (code === 'reauthentication_needed' || text.includes('reauthentication')) {
            message = 'Por segurança, saia e entre novamente antes de trocar a senha.';
        } else if (code === 'PGRST202' || text.includes('could not find the function')) {
            message = 'A troca de senha ainda não foi ativada no banco. Peça ao administrador para aplicar a atualização do banco de dados.';
        } else if (code === 'signup_disabled' || text.includes('signups not allowed')) {
            message = 'O cadastro de novas contas está desativado no Supabase (Authentication → Sign In / Providers).';
        } else if (code === 'email_address_invalid' || text.includes('invalid format') || text.includes('email address') && text.includes('invalid')) {
            message = 'Informe um e-mail válido.';
        } else if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || error.status === 429) {
            message = 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
        } else if (code === 'PGRST116' || text.includes('cannot coerce the result')) {
            message = 'Registro não encontrado ou duplicado no banco de dados.';
        } else if (code === 'PGRST202' || code === 'PGRST205' || text.includes('in the schema cache')) {
            message = 'Estrutura de manutenção não encontrada no Supabase. Aplique a migration 2026120501_asset_maintenances.sql no SQL Editor do Supabase e recarregue o schema.';
        } else if (code === '23505') {
            message = 'Já existe um registro com esses dados. Verifique código, nome ou matrícula.';
        } else if (code === '23503') {
            message = 'Este registro está vinculado a outros dados (movimentações ou manutenções, por exemplo) e não pode ser alterado ou excluído.';
        } else if (code === '23502' || code === '23514' || code === '22P02') {
            message = 'Algum campo obrigatório está vazio ou com valor inválido.';
        } else if (code === '42501' || text.includes('row-level security') || text.includes('permission denied')) {
            message = 'Você não tem permissão para realizar esta operação.';
        } else if (code === 'PGRST301' || code === 'PGRST303' || text.includes('jwt expired') || code === 'session_not_found') {
            message = 'Sua sessão expirou. Entre novamente.';
        } else if (text.includes('failed to fetch') || text.includes('networkerror') || text.includes('load failed')) {
            message = 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
        }

        if (!message) return error;

        const friendly = new Error(message);
        friendly.code = error.code;
        friendly.status = error.status;
        friendly.cause = error;
        return friendly;
    }

    async function resolveAssetCategoryId(categoryName) {
        const { data: existingCategory, error: findError } = await client
            .from('asset_categories')
            .select('id')
            .eq('name', categoryName)
            .maybeSingle();
        if (findError) throw findError;
        if (existingCategory) return existingCategory.id;

        const { data: newCategory, error: categoryError } = await client
            .from('asset_categories')
            .insert({ name: categoryName })
            .select('id')
            .single();
        if (categoryError) throw categoryError;
        return newCategory.id;
    }

    async function resolveResponsibleId(responsibleName) {
        if (!responsibleName || responsibleName === '—') return null;
        // Nome não é único em profiles: busca até 2 para detectar homônimos.
        const { data: responsibles, error: responsibleError } = await client
            .from('profiles')
            .select('id')
            .eq('name', responsibleName)
            .eq('active', true)
            .limit(2);
        if (responsibleError) throw responsibleError;
        if (!responsibles || responsibles.length === 0) throw new Error('Responsável não encontrado no banco.');
        if (responsibles.length > 1) {
            throw new Error(`Há mais de um usuário ativo chamado "${responsibleName}". Diferencie os nomes no cadastro antes de continuar.`);
        }
        return responsibles[0].id;
    }

    const service = {
        configured: Boolean(client),

        async signIn(email, password) {
            if (!client) throw new Error('Supabase não configurado.');

            const { data, error } = await client.auth.signInWithPassword({ email, password });
            if (error) throw error;

            try {
                const profile = await loadOwnProfile(data.user.id);
                return { user: data.user, profile };
            } catch (profileError) {
                await client.auth.signOut();
                throw profileError;
            }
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

            try {
                const profile = await loadOwnProfile(sessionData.session.user.id);
                return { user: sessionData.session.user, profile };
            } catch (profileError) {
                await client.auth.signOut();

                if (profileError.code === 'PROFILE_INACTIVE') return null;

                throw profileError;
            }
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

        // Lista todos os perfis (ativos e inativos). Quem pode receber bens é
        // filtrado na tela por status "Ativo" (RN04).
        async listProfiles() {
            if (!client) throw new Error('Supabase não configurado.');

            const { data, error } = await client
                .from('profiles')
                .select('id,name,registration,role,active,departments(name)')
                .order('name');

            if (error) throw error;
            return data || [];
        },

        // Cria uma conta de acesso a partir do painel do administrador.
        // Usa um segundo cliente sem sessão persistida: assim o signUp não
        // substitui a sessão do administrador logado. A chave continua sendo a
        // pública; o perfil nasce como 'client' pelo trigger handle_new_user e
        // só depois o administrador define a função (RLS: apenas admin altera).
        async createUserAccount({ name, email, password, role, registration, department }) {
            if (!client) throw new Error('Supabase não configurado.');
            if (!VALID_ROLES.includes(role)) throw new Error('Função inválida.');

            const config = window.STOCKFLOW_SUPABASE_CONFIG;
            const signupClient = window.supabase.createClient(config.url, config.anonKey, {
                auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'stockflow-admin-signup' }
            });

            const { data, error } = await signupClient.auth.signUp({
                email,
                password,
                options: { data: { name } }
            });
            if (error) throw translateError(error);
            if (!data.user || (Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
                throw new Error('Já existe uma conta com este e-mail.');
            }
            if (data.session) await signupClient.auth.signOut();

            let departmentId = null;
            if (department) {
                const { data: existing, error: depError } = await client
                    .from('departments').select('id').eq('name', department).maybeSingle();
                if (depError) throw translateError(depError);
                if (existing) {
                    departmentId = existing.id;
                } else {
                    const { data: created, error: createError } = await client
                        .from('departments').insert({ name: department }).select('id').single();
                    if (createError) throw translateError(createError);
                    departmentId = created.id;
                }
            }

            // A senha criada pelo administrador é provisória: a pessoa troca no primeiro acesso.
            const changes = { name, role, active: true, must_change_password: true };
            if (registration) changes.registration = registration;
            if (departmentId) changes.department_id = departmentId;
            await service.updateProfile(data.user.id, changes);

            return { id: data.user.id, emailConfirmationRequired: !data.session };
        },

        async createAsset(asset) {
            if (!client) throw new Error('Supabase não configurado.');

            const categoryId = await resolveAssetCategoryId(asset.categoria);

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

        async updateAsset(assetId, asset) {
            if (!client) throw new Error('Supabase não configurado.');
            if (!assetId) throw new Error('Identificador do patrimônio não informado.');

            const [categoryId, responsibleId] = await Promise.all([
                resolveAssetCategoryId(asset.categoria),
                resolveResponsibleId(asset.responsavel)
            ]);

            const payload = {
                code: asset.codigo,
                description: asset.descricao,
                category_id: categoryId,
                condition: asset.conservacao,
                registered_at: asset.dataCadastro,
                responsible_id: responsibleId
            };
            if (asset.status) payload.status = asset.status;

            const { data, error } = await client
                .from('assets')
                .update(payload)
                .eq('id', assetId)
                .select('id,code')
                .single();
            if (error) throw error;
            return data;
        },

        async deleteAsset(assetId) {
            if (!client) throw new Error('Supabase não configurado.');
            if (!assetId) throw new Error('Identificador do patrimônio não informado.');

            const { data, error } = await client
                .from('assets')
                .delete()
                .eq('id', assetId)
                .select('id');
            if (error) throw error;
            if (!data || data.length === 0) {
                throw new Error('Patrimônio não encontrado ou sem permissão para excluir.');
            }
        },

        async listMaintenances() {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client
                .from('asset_maintenances')
                .select('id,asset_id,previous_status,previous_responsible_id,problem_description,status,opened_at,completed_at,created_at,assets(id,code,description,condition,status,asset_categories(name),profiles(name,registration,departments(name))),previous_responsible:previous_responsible_id(name,registration,departments(name))')
                .order('opened_at', { ascending: false })
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async openAssetMaintenance({ assetId, problemDescription, openedAt }) {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client.rpc('open_asset_maintenance', {
                p_asset_id: assetId,
                p_problem_description: problemDescription,
                p_opened_at: openedAt || null
            });
            if (error) throw error;
            return data;
        },

        async updateAssetMaintenanceStatus({ maintenanceId, newStatus, completedAt }) {
            if (!client) throw new Error('Supabase não configurado.');
            const { data, error } = await client.rpc('update_asset_maintenance_status', {
                p_maintenance_id: maintenanceId,
                p_new_status: newStatus,
                p_completed_at: completedAt || null
            });
            if (error) throw error;
            return data;
        },

        async createAssetMovement(movement) {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: asset, error: assetError } = await client
                .from('assets')
                .select('id,status,responsible_id')
                .eq('code', movement.patrimonio)
                .maybeSingle();

            if (assetError) throw assetError;
            if (!asset) throw new Error(`Patrimônio "${movement.patrimonio}" não encontrado no banco.`);

            const toResponsibleId = await resolveResponsibleId(movement.responsavel);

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
                .maybeSingle();

            if (itemError) throw itemError;
            if (!item) throw new Error(`Produto "${movement.produto}" não encontrado no estoque.`);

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

            const { data, error } = await client
                .from('stock_items')
                .update({
                    name: item.produto,
                    category_id: categoryId,
                    minimum: item.minimo
                })
                .eq('name', itemAtual)
                .select('id');

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error(`Produto "${itemAtual}" não encontrado ou sem permissão para editar.`);
            }
        },

        async updateProfile(profileId, changes) {
            if (!client) throw new Error('Supabase não configurado.');

            const payload = {};

            if (changes.name !== undefined) payload.name = changes.name;
            if (changes.registration !== undefined) payload.registration = changes.registration;
            if (changes.active !== undefined) payload.active = changes.active;
            if (changes.role !== undefined) payload.role = changes.role;
            if (changes.department_id !== undefined) payload.department_id = changes.department_id;
            if (changes.must_change_password !== undefined) payload.must_change_password = changes.must_change_password;

            const { data, error } = await client
                .from('profiles')
                .update(payload)
                .eq('id', profileId)
                .select('id');
            if (error) throw translateError(error);
            // RLS não gera erro ao bloquear um UPDATE: ele só não altera nenhuma linha.
            if (!data || data.length === 0) {
                throw new Error('Você não tem permissão para alterar este usuário.');
            }
        },

        // Troca de senha feita pelo próprio usuário (primeiro acesso ou depois de um reset).
        async changeOwnPassword(newPassword) {
            if (!client) throw new Error('Supabase não configurado.');
            const { error } = await client.auth.updateUser({ password: newPassword });
            if (error) throw error;
            const { error: flagError } = await client.rpc('clear_password_change_flag');
            if (flagError) throw flagError;
        },

        // Reset pelo administrador: grava uma senha provisória e exige nova troca.
        async adminResetPassword(profileId, temporaryPassword) {
            if (!client) throw new Error('Supabase não configurado.');
            const { error } = await client.rpc('admin_reset_password', {
                target_user: profileId,
                new_password: temporaryPassword
            });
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

            const { data, error } = await client
                .from('stock_items')
                .delete()
                .eq('name', produto)
                .select('id');

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error(`Produto "${produto}" não encontrado ou sem permissão para excluir.`);
            }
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

            const { data: authData, error: authError } = await client.auth.getUser();

            if (authError) throw authError;
            if (!authData.user) throw new Error('Faça login para abrir uma solicitação de suporte.');

            const { data, error } = await client
                .from('support_requests')
                .insert({
                    protocol: request.protocolo,
                    name: request.nome,
                    email: request.email || authData.user.email,
                    category: request.categoria,
                    priority: request.prioridade,
                    subject: request.assunto,
                    message: request.mensagem,
                    attachment_name: request.anexo || null,
                    status: 'Aberta'
                })
                .select('id,protocol,status,created_at')
                .single();

            if (error) throw error;
            return data;
        },

        async listMySupportRequests() {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: authData, error: authError } = await client.auth.getUser();

            if (authError) throw authError;
            if (!authData.user || !authData.user.email) {
                throw new Error('Faça login para consultar suas solicitações.');
            }

            const { data, error } = await client
                .from('support_requests')
                .select('id,protocol,name,email,category,priority,subject,message,attachment_name,status,created_at')
                .eq('email', authData.user.email)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data || [];
        },

        async listSupportRequestsForStaff() {
            if (!client) throw new Error('Supabase não configurado.');

            const { data: authData, error: authError } = await client.auth.getUser();

            if (authError) throw authError;
            if (!authData.user) throw new Error('Faça login para consultar as solicitações.');

            const { data, error } = await client
                .from('support_requests')
                .select('id,protocol,name,email,category,priority,subject,message,attachment_name,status,created_at')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data || [];
        },

        async updateSupportRequestStatus(requestId, status) {
            if (!client) throw new Error('Supabase não configurado.');

            if (!requestId) {
                throw new Error('Solicitação não identificada.');
            }

            if (!SUPPORT_STATUSES.includes(status)) {
                throw new Error('Status de solicitação inválido.');
            }

            const { data: authData, error: authError } = await client.auth.getUser();

            if (authError) throw authError;
            if (!authData.user) throw new Error('Faça login para atualizar a solicitação.');

            const { data, error } = await client
                .from('support_requests')
                .update({ status })
                .eq('id', requestId)
                .select('id,protocol,status')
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

    Object.keys(service).forEach((name) => {
        const method = service[name];

        if (typeof method !== 'function') return;

        service[name] = async (...args) => {
            try {
                return await method(...args);
            } catch (error) {
                const friendly = translateError(error);

                if (friendly !== error) {
                    console.error(`STOCKFLOW_SERVICE.${name}:`, error);
                }

                throw friendly;
            }
        };
    });

    window.STOCKFLOW_SERVICE = service;
})();
