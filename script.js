/* =========================
   script.js – TechTina Sprint 3
   Sistema de Pedidos da Cantina Escolar 🍊
   ========================= */

// ====== TOAST ACESSÍVEL ======
let $toast = null;
let __toastTimer = null;

function mostrarToast(mensagem, tipo = 'ok') {
    if (!$toast) $toast = document.getElementById('toast');
    if (!$toast) {
        alert(mensagem);
        return;
    }

    $toast.classList.remove('warn', 'err', 'ok', 'visivel');

    const t = tipo.toLowerCase();
    if (t === 'warn' || t === 'warning') $toast.classList.add('warn');
    else if (t === 'err' || t === 'error') $toast.classList.add('err');
    else $toast.classList.add('ok');

    $toast.textContent = mensagem;
    void $toast.offsetWidth;
    $toast.classList.add('visivel');

    clearTimeout(__toastTimer);
    __toastTimer = setTimeout(() => $toast.classList.remove('visivel'), 4000);
}

// ====== AVISOS E FERIADOS ======
const avisosCantina = [
    { data: '2025-10-12', texto: '🚫 Cantina fechada — Dia da Consciência Negra (feriado nacional).' },
    { data: '2025-11-15', texto: '🚫 Cantina fechada — Dia do Diretor.' },
    { data: '2025-12-20', texto: '🎉 Último dia de aula! Lanche especial: Strogonoff de carne ou frango com arroz e batata palha (compra por fichas).' },
    { data: '2025-12-25', texto: '🎄 Escola fechada — Natal.' },
    { data: '2026-01-01', texto: '🎆 Cantina fechada — Confraternização Anual.' }
];

function atualizarAvisos() {
    const lista = document.querySelector('#listaAvisos');
    if (!lista) return;

    const hoje = new Date();
    lista.innerHTML = '';

    avisosCantina.forEach(aviso => {
        const dataAviso = new Date(aviso.data);
        const diferencaDias = Math.ceil((dataAviso - hoje) / (1000 * 60 * 60 * 24));
        let mensagemExtra = '';

        if (diferencaDias === 0) mensagemExtra = ' (📅 Hoje)';
        else if (diferencaDias === 1) mensagemExtra = ' (⏰ Amanhã)';
        else if (diferencaDias > 1 && diferencaDias <= 7) mensagemExtra = ` (em ${diferencaDias} dias)`;

        const li = document.createElement('li');
        li.textContent = `${aviso.texto}${mensagemExtra}`;
        lista.appendChild(li);
    });
}

// ====== VALIDAÇÃO RÁPIDA (LEGADO) ======
function inicializarValidacaoRapida() {
    const form = document.querySelector('.formRapido');
    if (!form) return;

    const seletorRecurso = form.querySelector('select');
    const campoData = form.querySelector('input[type="date"]');
    const campoInicio = form.querySelector('input[placeholder="Início"]');
    const campoFim = form.querySelector('input[placeholder="Fim"]');

    [seletorRecurso, campoData, campoInicio, campoFim].forEach(el => {
        if (!el) return;
        el.addEventListener('input', () => {
            el.style.borderColor = '';
            el.setAttribute('aria-invalid', 'false');
        });
    });

    form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        let valido = true;

        if (seletorRecurso && seletorRecurso.selectedIndex === 0) {
            seletorRecurso.style.borderColor = 'red';
            seletorRecurso.setAttribute('aria-invalid', 'true');
            valido = false;
        }
        if (campoData && !campoData.value) {
            campoData.style.borderColor = 'red';
            campoData.setAttribute('aria-invalid', 'true');
            valido = false;
        }

        const hInicio = campoInicio?.value || '';
        const hFim = campoFim?.value || '';
        if (!hInicio) {
            campoInicio.style.borderColor = 'red';
            campoInicio.setAttribute('aria-invalid', 'true');
            valido = false;
        }
        if (!hFim) {
            campoFim.style.borderColor = 'red';
            campoFim.setAttribute('aria-invalid', 'true');
            valido = false;
        }

        if (hInicio && hFim && hFim <= hInicio) {
            mostrarToast('O horário final precisa ser maior que o horário inicial.', 'warn');
            campoInicio.style.borderColor = 'red';
            campoFim.style.borderColor = 'red';
            return;
        }

        if (!valido) {
            mostrarToast('Por favor, preencha todos os campos obrigatórios.', 'warn');
            return;
        }

        mostrarToast('Reserva simulada com sucesso! (fluxo rápido/legado)', 'ok');
        form.reset();
    });
}

// ====== ESTADO DO SISTEMA ======
function dadosDoForm(form) {
    return Object.fromEntries(new FormData(form).entries());
}

// ✅ CORREÇÃO: usuarioAtual agora é global para acesso pelo storage.js
window.usuarioAtual = null;
let ultimoFiltroPesquisa = null;

// ====== MENU ATIVO ======
const menuLinks = document.querySelectorAll('.menu a, header .acoesNav a');

function atualizarMenuAtivo() {
    const hash = location.hash || '#secLogin';
    
    // Esconder todas as seções primeiro
    document.querySelectorAll('main section.cartao').forEach(sec => {
        sec.style.display = 'none';
    });
    
    // Mostrar apenas a seção ativa
    const secAtiva = document.querySelector(hash);
    if (secAtiva) {
        secAtiva.style.display = 'block';
    }
    
    // Atualizar menu
    menuLinks.forEach(a => {
        const ativo = a.getAttribute('href') === hash;
        a.setAttribute('aria-current', ativo ? 'true' : 'false');
        a.classList.toggle('ativo', ativo);
    });
}

// ====== VALIDAÇÃO DE DATAS ======
function verificarDisponibilidadeData(dataSelecionada) {
    if (!dataSelecionada) return false;

    const data = new Date(dataSelecionada + "T00:00:00");
    if (isNaN(data)) return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    if (data < hoje) {
        mostrarToast('Não é possível selecionar datas passadas.', 'warn');
        return false;
    }

    const diaSemana = data.getDay();
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const formato = `${dia}-${mes}`;

    const feriados = [
        '01-01', '21-04', '01-05', '07-09',
        '12-10', '02-11', '15-11', '25-12'
    ];

    if (diaSemana === 0 || diaSemana === 6) {
        mostrarToast('🍞 A cantina não abre aos finais de semana. Escolha um dia útil!', 'warn');
        return false;
    }

    if (feriados.includes(formato)) {
        mostrarToast('🎉 A cantina estará fechada nesse feriado. Escolha outro dia.', 'warn');
        return false;
    }

    return true;
}

// ====== VALIDAÇÃO DE HORÁRIO ======
function validarHorarioComercial(hora) {
    if (!hora) return false;

    const [horas, minutos] = hora.split(':').map(Number);
    const totalMinutos = horas * 60 + minutos;

    const aberto = totalMinutos >= 7 * 60 && totalMinutos <= 18 * 60;

    if (!aberto) {
        mostrarToast('⏰ Cantina funciona apenas das 7h às 18h.', 'warn');
    }

    return aberto;
}

// ====== SISTEMA PRINCIPAL ======

// LOGIN MELHORADO
function inicializarLogin() {
    const formLogin = document.getElementById('formLogin');
    if (!formLogin) return;

    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const { usuario, senha } = dadosDoForm(formLogin);

        if (!usuario || (senha || '').length < 3) {
            mostrarToast('Usuário/senha inválidos (mín. 4 caracteres).', 'warn');
            return;
        }

        const isAdmin = /Tio|Tia|Admin/i.test(usuario);
        // ✅ CORREÇÃO: Atualizar a variável global
        window.usuarioAtual = {
            login: usuario,
            admin: isAdmin,
            timestamp: new Date().toISOString()
        };

        // Adicionar classe admin ao body se for administrador
        if (isAdmin) {
            document.body.classList.add('admin');
            mostrarToast(`🍽️ Bem-vindo(a), ${window.usuarioAtual.login}! (Modo Administrador)`, 'ok');
        } else {
            document.body.classList.remove('admin');
            mostrarToast(`🍽️ Bem-vindo(a), ${window.usuarioAtual.login}!`, 'ok');
        }

        try {
            localStorage.setItem('techtina_usuario', JSON.stringify(window.usuarioAtual));
        } catch (e) {
            console.warn('Não foi possível salvar no localStorage');
        }

        location.hash = isAdmin ? '#secDashboard' : '#secPesquisa';
        atualizarMenuAtivo();
    });
}

// SPRINT 3: Adiciona 5 minutos ao horário "HH:MM" para fim padrão
function adicionar5Minutos(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    d.setMinutes(d.getMinutes() + 5);
    return d.toTimeString().slice(0, 5);
}

// PESQUISAR LANCHES COM CONFLITO (5 MINUTOS) - AGORA ADICIONA AO CARRINHO
function inicializarPesquisa() {
    const formPesquisa = document.getElementById('formPesquisa');
    if (!formPesquisa) return;

    formPesquisa.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!window.usuarioAtual) {
            mostrarToast('Faça login antes de pesquisar.', 'warn');
            location.hash = '#secLogin';
            atualizarMenuAtivo();
            return;
        }

        const { recurso, data, hora } = dadosDoForm(formPesquisa);
        
        // ✅ VALIDAÇÃO EXTRA: Verificar se recurso é numérico
        const recursoId = Number(recurso);
        if (isNaN(recursoId) || recursoId === 0) {
            mostrarToast('Selecione um lanche válido.', 'warn');
            return;
        }

        if (!data || !hora) {
            mostrarToast('Preencha todos os campos (lanche, data e horário).', 'warn');
            return;
        }

        if (!verificarDisponibilidadeData(data)) return;
        if (!validarHorarioComercial(hora)) return;

        const horaInicio = hora;
        const horaFim = adicionar5Minutos(horaInicio);

        console.log('🚀 INICIANDO VERIFICAÇÃO DE CONFLITO:', {
            recursoId, data, horaInicio, horaFim
        });

        // SPRINT 3: Checa conflito na etapa de pesquisa
        if (haConflito({ recursoId, data, horaInicio, horaFim })) {
            mostrarToast('⛔ Indisponível: já existe pedido nesse horário (janela de 5 minutos).', 'err');
            return;
        }

        // ✅ NOVO: Obter informações do recurso para o carrinho
        const recursosMap = mapRecursos();
        const recursoInfo = repo.get(DB_KEYS.recursos).find(r => r.id === recursoId);
        
        if (!recursoInfo) {
            mostrarToast('Erro: recurso não encontrado.', 'err');
            return;
        }

        // ✅ NOVO: Armazenar dados para o carrinho
        ultimoFiltroPesquisa = {
            recurso: recursoId,
            recursoNome: recursoInfo.nome,
            preco: recursoInfo.preco,
            data,
            hora: horaInicio
        };

        const nomeRecurso = recursosMap[recursoId] || `Recurso ${recursoId}`;
        const quando = new Date(`${data}T${hora}`).toLocaleString('pt-BR');
        mostrarToast(`✅ Disponível! ${nomeRecurso} em ${quando} (janela de 5 minutos)`, 'ok');
        
        // ✅ NOVO: Ir para a seção de carrinho em vez de solicitação direta
        location.hash = '#secCarrinho';
        atualizarMenuAtivo();
    });
}

// ✅ NOVO: SISTEMA DE CARRINHO
function inicializarCarrinho() {
    const formCarrinho = document.getElementById('formCarrinho');
    const btnAdicionarMais = document.getElementById('btnAdicionarMais');
    const btnConfirmarPedidos = document.getElementById('btnConfirmarPedidos');
    const btnLimparCarrinho = document.getElementById('btnLimparCarrinho');

    if (!formCarrinho) {
        console.error('❌ Formulário do carrinho não encontrado!');
        return;
    }

    console.log('🛒 Inicializando sistema de carrinho...');

    // Adicionar item ao carrinho
    formCarrinho.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (!ultimoFiltroPesquisa) {
            mostrarToast('Pesquise a disponibilidade antes de adicionar ao carrinho.', 'warn');
            location.hash = '#secPesquisa';
            atualizarMenuAtivo();
            return;
        }

        const { justificativa } = dadosDoForm(formCarrinho);
        if (!justificativa || justificativa.trim().length < 3) {
            mostrarToast('Descreva as observações do pedido (mín. 3 caracteres).', 'warn');
            return;
        }

        // Adicionar ao carrinho
        const itemCarrinho = {
            ...ultimoFiltroPesquisa,
            justificativa: justificativa.trim(),
            horaFim: adicionar5Minutos(ultimoFiltroPesquisa.hora)
        };

        window.carrinho.adicionar(itemCarrinho);
        renderizarCarrinho();

        mostrarToast('✅ Item adicionado ao carrinho!', 'ok');
        formCarrinho.reset();

        // Manter os dados da pesquisa para próximo item
        mostrarToast('🛒 Continue adicionando itens ou confirme o pedido.', 'ok');
    });

    // Botão "Adicionar Mais"
    if (btnAdicionarMais) {
        btnAdicionarMais.addEventListener('click', () => {
            location.hash = '#secPesquisa';
            atualizarMenuAtivo();
        });
    }

    // Botão "Confirmar Pedidos"
    if (btnConfirmarPedidos) {
        btnConfirmarPedidos.addEventListener('click', () => {
            const sucesso = window.carrinho.confirmarPedidos();
            if (sucesso) {
                location.hash = '#secHistorico';
                atualizarMenuAtivo();
            }
        });
    }

    // Botão "Limpar Carrinho"
    if (btnLimparCarrinho) {
        btnLimparCarrinho.addEventListener('click', () => {
            if (confirm('Tem certeza que deseja limpar o carrinho?')) {
                window.carrinho.limpar();
                renderizarCarrinho();
                mostrarToast('🧹 Carrinho limpo!', 'warn');
            }
        });
    }

    // Renderizar carrinho inicial
    renderizarCarrinho();
}

// BLOQUEAR DATAS
function bloquearDiasIndisponiveis() {
    const campoData = document.getElementById('campoData');
    if (!campoData) return;

    const hoje = new Date().toISOString().split('T')[0];
    campoData.setAttribute('min', hoje);

    campoData.addEventListener('input', () => {
        const dataSelecionada = campoData.value;
        if (!verificarDisponibilidadeData(dataSelecionada)) {
            campoData.value = '';
        }
    });
}

function verificarDiaAtual() {
    const hoje = new Date();
    const diaSemana = hoje.getDay();
    const feriados = ['01-01', '21-04', '01-05', '07-09', '12-10', '02-11', '15-11', '25-12'];
    const diaMes = `${String(hoje.getDate()).padStart(2, '0')}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;

    if (diaSemana === 0 || diaSemana === 6) {
        mostrarToast('⛔ A cantina está fechada hoje (fim de semana).', 'warn');
    } else if (feriados.includes(diaMes)) {
        mostrarToast('🎉 Hoje é feriado! A cantina estará fechada.', 'warn');
    }
}

// RESTAURAR SESSÃO
function restaurarSessao() {
    try {
        const usuarioSalvo = localStorage.getItem('techtina_usuario');
        if (usuarioSalvo) {
            // ✅ CORREÇÃO: Atualizar a variável global
            window.usuarioAtual = JSON.parse(usuarioSalvo);

            // Restaurar classe admin se necessário
            if (window.usuarioAtual.admin) {
                document.body.classList.add('admin');
            }

            mostrarToast(`👋 Bem-vindo de volta, ${window.usuarioAtual.login}!`, 'ok');
        }
    } catch (e) {
        console.warn('Não foi possível restaurar sessão');
    }
}

// INICIALIZAÇÃO
function inicializarSistema() {
    console.log('🚀 Inicializando sistema TechTina...');
    
    inicializarValidacaoRapida();
    inicializarLogin();
    inicializarPesquisa();
    inicializarCarrinho(); // ✅ NOVO: Inicializar carrinho

    atualizarAvisos();
    bloquearDiasIndisponiveis();
    verificarDiaAtual();
    restaurarSessao();

    atualizarMenuAtivo();
    $toast = document.getElementById('toast');

    window.addEventListener('hashchange', atualizarMenuAtivo);

    setTimeout(() => {
        mostrarToast('Sistema TechTina Sprint 3 iniciado com sucesso! 🍊 (Carrinho + Conflitos: 5 minutos)', 'ok');
    }, 1000);
}

// INICIAR SISTEMA
document.addEventListener('DOMContentLoaded', inicializarSistema);