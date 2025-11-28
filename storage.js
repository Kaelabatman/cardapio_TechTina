/* =========================
   storage.js – Sprint 3
   Repositório local + seed
   TechTina 🍊
   ========================= */

/** Chaves usadas no localStorage */
const DB_KEYS = {
  recursos: 'techtina_recursos',
  reservas: 'techtina_reservas',
  usuarios: 'techtina_usuarios',
  carrinho: 'techtina_carrinho' // ✅ NOVO: Carrinho de compras
};

/** Repositório minimalista para manipular arrays no localStorage */
const repo = {
  get(key) {
    return JSON.parse(localStorage.getItem(key) || '[]');
  },
  set(key, arr) {
    localStorage.setItem(key, JSON.stringify(arr));
  },
  push(key, item) {
    const arr = repo.get(key);
    arr.push(item);
    repo.set(key, arr);
    return item;
  },
  updateById(key, id, updater) {
    const arr = repo.get(key);
    const ix = arr.findIndex(x => x.id === id);
    if (ix >= 0) {
      arr[ix] = updater(arr[ix]);
      repo.set(key, arr);
      return arr[ix];
    }
    return null;
  },
  deleteById(key, id) {
    const arr = repo.get(key);
    const filtered = arr.filter(x => x.id !== id);
    repo.set(key, filtered);
    return filtered;
  }
};

/** Dados iniciais (seed) — executa uma única vez por navegador */
function seedSeNecessario() {
  if (!localStorage.getItem(DB_KEYS.recursos)) {
    repo.set(DB_KEYS.recursos, [
      { id: 1, nome: 'Pão de Queijo', tipo: 'salgado', preco: 3.50, status: 'ativo' },
      { id: 2, nome: 'Coxinha', tipo: 'salgado', preco: 4.00, status: 'ativo' },
      { id: 3, nome: 'Sanduíche Natural', tipo: 'sanduiche', preco: 8.50, status: 'ativo' },
      { id: 4, nome: 'Suco de Laranja', tipo: 'bebida', preco: 5.00, status: 'ativo' },
      { id: 5, nome: 'Guaraná', tipo: 'bebida', preco: 4.50, status: 'ativo' },
      { id: 6, nome: 'Strogonoff', tipo: 'prato', preco: 12.00, status: 'ativo' },
      { id: 7, nome: 'Bauru', tipo: 'sanduiche', preco: 7.50, status: 'ativo' },
      { id: 8, nome: 'Coca-Cola', tipo: 'bebida', preco: 5.50, status: 'ativo' }
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.reservas)) repo.set(DB_KEYS.reservas, []);
  if (!localStorage.getItem(DB_KEYS.usuarios)) repo.set(DB_KEYS.usuarios, []);
  if (!localStorage.getItem(DB_KEYS.carrinho)) repo.set(DB_KEYS.carrinho, []); // ✅ NOVO: Carrinho vazio
}

/** Normaliza reservas antigas para o novo formato */
function normalizarReservasAntigas() {
  const arr = repo.get(DB_KEYS.reservas);
  if (!Array.isArray(arr)) return;

  let mudou = false;

  const pad = (hhmm) => {
    if (!hhmm || typeof hhmm !== 'string') return hhmm;
    const [h = '0', m = '0'] = hhmm.split(':');
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  arr.forEach(r => {
    // migra 'recurso' -> 'recursoId'
    if (r.recurso && !r.recursoId) {
      r.recursoId = Number(r.recurso);
      delete r.recurso;
      mudou = true;
    }

    // garante tipo numérico em recursoId
    if (typeof r.recursoId === 'string') {
      r.recursoId = Number(r.recursoId);
      mudou = true;
    }

    // padroniza horas
    const hi = pad(r.horaInicio);
    const hf = pad(r.horaFim);
    if (hi !== r.horaInicio) {
      r.horaInicio = hi;
      mudou = true;
    }
    if (hf !== r.horaFim) {
      r.horaFim = hf;
      mudou = true;
    }

    // status padrão
    if (!r.status) {
      r.status = 'pendente';
      mudou = true;
    }

    // ✅ CORREÇÃO: Garantir formato de data correto
    if (r.data && !r.data.match(/^\d{4}-\d{2}-\d{2}$/)) {
      // Tentar converter data no formato incorreto para o correto
      const partes = r.data.split('/');
      if (partes.length === 3) {
        r.data = `${partes[2]}-${partes[1]}-${partes[0]}`;
        mudou = true;
      }
    }
  });

  if (mudou) {
    console.log('📦 Dados normalizados:', arr);
    repo.set(DB_KEYS.reservas, arr);
  }
}

/** Mapa id->nome de recursos */
function mapRecursos() {
  return Object.fromEntries(repo.get(DB_KEYS.recursos).map(r => [r.id, r.nome]));
}

/** Preenche os selects de recursos dinamicamente */
function popularRecursos() {
  const selects = document.querySelectorAll('select[name="recurso"]');
  if (!selects.length) return;

  const recursos = repo.get(DB_KEYS.recursos);
  const optionsHTML = recursos
    .map(r => `<option value="${r.id}">${r.nome} - R$ ${r.preco.toFixed(2)}</option>`)
    .join('');

  selects.forEach(select => {
    const opcaoPadrao = select.querySelector('option[value=""]');
    select.innerHTML = '';
    if (opcaoPadrao) select.appendChild(opcaoPadrao);
    select.insertAdjacentHTML('beforeend', optionsHTML);
  });
}

/** SPRINT 3: Adiciona 5 minutos ao horário "HH:MM" para fim padrão */
function adicionar5Minutos(hhmm) {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setMinutes(d.getMinutes() + 5);
  return d.toTimeString().slice(0, 5);
}

/** SPRINT 3: Detecção de conflito COM DEBUG */
function haConflito({ recursoId, data, horaInicio, horaFim, ignorarReservaId = null }) {
  console.log('🔍 VERIFICANDO CONFLITO:', { recursoId, data, horaInicio, horaFim, ignorarReservaId });
  
  const existentes = repo.get(DB_KEYS.reservas)
    .filter(r => {
      if (ignorarReservaId && r.id === ignorarReservaId) return false;
      
      const mesmoRecurso = r.recursoId === recursoId;
      const mesmaData = r.data === data;
      const ativa = r.status === 'aprovada' || r.status === 'pendente';
      
      console.log(`   📋 Reserva ${r.id}: recurso=${r.recursoId}, data=${r.data}, status=${r.status}, horario=${r.horaInicio}-${r.horaFim}, match=${mesmoRecurso && mesmaData && ativa}`);
      
      return mesmoRecurso && mesmaData && ativa;
    });

  console.log(`   📊 ${existentes.length} reservas existentes para verificação`);

  const conflito = existentes.some(r => {
    const sobrepoe = !(r.horaFim <= horaInicio || r.horaInicio >= horaFim);
    console.log(`   ⏰ Comparando: ${r.horaInicio}-${r.horaFim} vs ${horaInicio}-${horaFim} → Sobrepõe: ${sobrepoe}`);
    return sobrepoe;
  });

  console.log(`   ❌ Conflito detectado: ${conflito}`);
  return conflito;
}

// ✅ NOVO: Funções globais de aprovação para administradores
window.aprovarReserva = function(reservaId, elementoLi) {
  const reserva = repo.get(DB_KEYS.reservas).find(r => r.id === reservaId);
  if (!reserva) return;

  console.log('🔄 Tentando aprovar reserva:', reserva);

  // Verificar se há conflito com outras reservas aprovadas
  const conflito = haConflito({
    recursoId: reserva.recursoId,
    data: reserva.data,
    horaInicio: reserva.horaInicio,
    horaFim: reserva.horaFim,
    ignorarReservaId: reservaId // Ignorar a própria reserva sendo aprovada
  });

  if (conflito) {
    if (typeof mostrarToast === 'function') {
      mostrarToast('⛔ Não é possível aprovar: conflito com outro pedido aprovado.', 'err');
    } else {
      alert('⛔ Não é possível aprovar: conflito com outro pedido aprovado.');
    }
    
    // Oferecer opção de cancelar a reserva conflitante
    if (confirm('Deseja cancelar este pedido devido ao conflito?')) {
      window.rejeitarReserva(reservaId, elementoLi, 'Conflito de horário');
    }
    return;
  }

  // Aprovar a reserva
  reserva.status = 'aprovada';
  repo.updateById(DB_KEYS.reservas, reservaId, () => reserva);

  // Atualizar UI
  const statusElement = elementoLi.querySelector('.status');
  statusElement.textContent = '✅ Aprovada';
  statusElement.className = 'status aprovada';

  // Remover botões de admin
  const botoesAdmin = elementoLi.querySelector('.botoes-admin');
  if (botoesAdmin) botoesAdmin.remove();

  // Remover botão de cancelar do usuário comum
  const btnCancelar = elementoLi.querySelector('.btn-cancelar');
  if (btnCancelar) btnCancelar.remove();

  if (typeof mostrarToast === 'function') {
    mostrarToast('✅ Pedido aprovado com sucesso!', 'ok');
  } else {
    alert('✅ Pedido aprovado com sucesso!');
  }
};

// ✅ NOVO: Função global para rejeitar/cancelar reserva
window.rejeitarReserva = function(reservaId, elementoLi, motivo = 'Rejeitado pelo administrador') {
  const reserva = repo.get(DB_KEYS.reservas).find(r => r.id === reservaId);
  if (!reserva) return;

  reserva.status = 'cancelada';
  reserva.motivoCancelamento = motivo;
  repo.updateById(DB_KEYS.reservas, reservaId, () => reserva);

  // Atualizar UI
  const statusElement = elementoLi.querySelector('.status');
  statusElement.textContent = '❌ Cancelada';
  statusElement.className = 'status cancelada';

  // Remover botões de admin
  const botoesAdmin = elementoLi.querySelector('.botoes-admin');
  if (botoesAdmin) botoesAdmin.remove();

  // Remover botão de cancelar
  const btnCancelar = elementoLi.querySelector('.btn-cancelar');
  if (btnCancelar) btnCancelar.remove();

  elementoLi.setAttribute('aria-disabled', 'true');

  if (typeof mostrarToast === 'function') {
    mostrarToast('❌ Pedido rejeitado/cancelado.', 'warn');
  } else {
    alert('❌ Pedido rejeitado/cancelado.');
  }
};

/** ✅ NOVO: Sistema de carrinho */
window.carrinho = {
  /** Adiciona item ao carrinho */
  adicionar(item) {
    const carrinhoAtual = repo.get(DB_KEYS.carrinho);
    const novoItem = {
      id: Date.now() + Math.random(), // ID único
      recursoId: item.recursoId,
      recursoNome: item.recursoNome,
      preco: item.preco,
      data: item.data,
      horaInicio: item.horaInicio,
      horaFim: item.horaFim,
      justificativa: item.justificativa,
      adicionadoEm: new Date().toISOString()
    };
    
    carrinhoAtual.push(novoItem);
    repo.set(DB_KEYS.carrinho, carrinhoAtual);
    
    console.log('🛒 Item adicionado ao carrinho:', novoItem);
    return novoItem;
  },

  /** Remove item do carrinho */
  remover(itemId) {
    const carrinhoAtual = repo.get(DB_KEYS.carrinho);
    const carrinhoFiltrado = carrinhoAtual.filter(item => item.id !== itemId);
    repo.set(DB_KEYS.carrinho, carrinhoFiltrado);
    
    console.log('🗑️ Item removido do carrinho:', itemId);
    return carrinhoFiltrado;
  },

  /** Limpa todo o carrinho */
  limpar() {
    repo.set(DB_KEYS.carrinho, []);
    console.log('🧹 Carrinho limpo');
  },

  /** Retorna todos os itens do carrinho */
  obterItens() {
    return repo.get(DB_KEYS.carrinho);
  },

  /** Calcula o valor total do carrinho */
  calcularTotal() {
    const itens = repo.get(DB_KEYS.carrinho);
    return itens.reduce((total, item) => total + item.preco, 0);
  },

  /** Retorna quantidade de itens no carrinho */
  obterQuantidade() {
    return repo.get(DB_KEYS.carrinho).length;
  },

  /** Confirma todos os pedidos do carrinho */
  confirmarPedidos() {
    const itens = repo.get(DB_KEYS.carrinho);
    if (itens.length === 0) {
      if (typeof mostrarToast === 'function') {
        mostrarToast('🛒 Carrinho vazio! Adicione itens antes de confirmar.', 'warn');
      }
      return false;
    }

    const usuario = window.usuarioAtual;
    if (!usuario) {
      if (typeof mostrarToast === 'function') {
        mostrarToast('Faça login antes de confirmar pedidos.', 'warn');
      }
      return false;
    }

    let pedidosConfirmados = 0;
    let pedidosComConflito = 0;

    itens.forEach(item => {
      // Verificar conflito antes de confirmar
      const conflito = haConflito({
        recursoId: item.recursoId,
        data: item.data,
        horaInicio: item.horaInicio,
        horaFim: item.horaFim
      });

      if (conflito) {
        pedidosComConflito++;
        console.log(`⛔ Conflito detectado para item: ${item.recursoNome}`);
      } else {
        const status = usuario.admin ? 'aprovada' : 'pendente';
        const novaReserva = {
          id: Date.now() + Math.random(),
          recursoId: item.recursoId,
          usuarioId: usuario.login,
          data: item.data,
          horaInicio: item.horaInicio,
          horaFim: item.horaFim,
          justificativa: item.justificativa,
          status,
          criadoEm: new Date().toISOString()
        };

        repo.push(DB_KEYS.reservas, novaReserva);
        pedidosConfirmados++;
        console.log(`✅ Pedido confirmado: ${item.recursoNome}`);
      }
    });

    // Limpar carrinho após confirmação
    this.limpar();

    // Mostrar resumo
    if (pedidosConfirmados > 0) {
      if (typeof mostrarToast === 'function') {
        mostrarToast(
          `✅ ${pedidosConfirmados} pedido(s) confirmado(s)! ${pedidosComConflito > 0 ? `⛔ ${pedidosComConflito} com conflito.` : ''}`,
          'ok'
        );
      }
    } else {
      if (typeof mostrarToast === 'function') {
        mostrarToast('⛔ Nenhum pedido pôde ser confirmado devido a conflitos.', 'err');
      }
    }

    // Atualizar histórico
    carregarHistorico();
    return pedidosConfirmados > 0;
  }
};

/** ✅ NOVO: Renderiza o carrinho na UI */
function renderizarCarrinho() {
  const containerCarrinho = document.getElementById('carrinhoContainer');
  const listaCarrinho = document.getElementById('listaCarrinho');
  const totalCarrinho = document.getElementById('totalCarrinho');
  const contadorCarrinho = document.getElementById('contadorCarrinho');
  const contadorCarrinhoHeader = document.getElementById('contadorCarrinhoHeader');

  if (!listaCarrinho) return;

  const itens = window.carrinho.obterItens();
  const total = window.carrinho.calcularTotal();
  const quantidade = window.carrinho.obterQuantidade();

  // Atualizar contador no header
  if (contadorCarrinhoHeader) {
    contadorCarrinhoHeader.textContent = quantidade;
    contadorCarrinhoHeader.style.display = quantidade > 0 ? 'flex' : 'none';
  }

  // Atualizar contador no carrinho
  if (contadorCarrinho) {
    contadorCarrinho.textContent = quantidade;
    contadorCarrinho.style.display = quantidade > 0 ? 'flex' : 'none';
  }

  // Renderizar itens do carrinho
  listaCarrinho.innerHTML = '';

  if (itens.length === 0) {
    listaCarrinho.innerHTML = `
      <div class="carrinho-vazio">
        <span>🛒</span>
        <p>Seu carrinho está vazio</p>
        <small>Adicione itens na aba de pesquisa</small>
      </div>
    `;
    if (totalCarrinho) {
      totalCarrinho.textContent = 'R$ 0,00';
    }
    return;
  }

  itens.forEach(item => {
    const li = document.createElement('li');
    li.className = 'item-carrinho';
    li.innerHTML = `
      <div class="carrinho-info">
        <strong>${item.recursoNome}</strong>
        <span class="carrinho-data">${item.data.split('-').reverse().join('/')} • ${item.horaInicio}–${item.horaFim}</span>
        <span class="carrinho-observacao">${item.justificativa || 'Sem observações'}</span>
      </div>
      <div class="carrinho-preco">
        <span class="preco">R$ ${item.preco.toFixed(2)}</span>
        <button class="btn-remover" aria-label="Remover item">🗑️</button>
      </div>
    `;

    // Evento para remover item
    const btnRemover = li.querySelector('.btn-remover');
    btnRemover.addEventListener('click', () => {
      window.carrinho.remover(item.id);
      renderizarCarrinho();
      if (typeof mostrarToast === 'function') {
        mostrarToast('Item removido do carrinho', 'warn');
      }
    });

    listaCarrinho.appendChild(li);
  });

  // Atualizar total
  if (totalCarrinho) {
    totalCarrinho.textContent = `R$ ${total.toFixed(2)}`;
  }
}

/** SPRINT 3: Render a partir do storage - COM BOTÕES DE APROVAÇÃO PARA ADMINS */
function renderItemReservaPersistida(r, recursosMap = null) {
  const listaReservas = document.getElementById('listaReservas');
  if (!listaReservas) return;

  const recursos = recursosMap || mapRecursos();
  
  // ✅ CORREÇÃO: Formato de data mais robusto
  let dataFormatada;
  try {
    if (r.data.includes('-')) {
      const [ano, mes, dia] = r.data.split('-');
      dataFormatada = `${dia}/${mes}/${ano}`;
    } else {
      dataFormatada = r.data; // Fallback
    }
  } catch (e) {
    dataFormatada = r.data; // Fallback
  }
  
  const quando = `${dataFormatada} • ${r.horaInicio}–${r.horaFim}`;
  const li = document.createElement('li');
  li.className = 'item-reserva';
  li.dataset.id = r.id;
  li.dataset.status = r.status;

  const simbolo = r.status === 'aprovada' ? '✅' : r.status === 'cancelada' ? '❌' : '⏳';

  // ✅ NOVO: Botões de aprovação para administradores
  const isAdmin = window.usuarioAtual && window.usuarioAtual.admin;
  const botoesAdmin = isAdmin && r.status === 'pendente' ? 
    `<div class="botoes-admin">
      <button class="btn-aprovar" aria-label="Aprovar pedido">✅ Aprovar</button>
      <button class="btn-rejeitar" aria-label="Rejeitar pedido">❌ Rejeitar</button>
    </div>` : '';

  li.innerHTML = `
    <div class="reserva-info">
      <strong>${recursos[r.recursoId] || r.recursoId}</strong>
      <span class="reserva-data">${quando}</span>
      <span class="reserva-usuario">👤 ${r.usuarioId}</span>
      <span class="reserva-observacao">${r.justificativa || ''}</span>
    </div>
    <div class="reserva-status">
      <span class="status ${r.status}">
        ${simbolo} ${r.status.charAt(0).toUpperCase() + r.status.slice(1)}
      </span>
      ${r.status !== 'cancelada' ? '<button class="btn-cancelar" aria-label="Cancelar pedido">❌ Cancelar</button>' : ''}
      ${botoesAdmin}
    </div>
  `;

  if (r.status === 'cancelada') {
    li.setAttribute('aria-disabled', 'true');
  }

  // Cancelamento com botão dedicado
  const btnCancelar = li.querySelector('.btn-cancelar');
  if (btnCancelar) {
    btnCancelar.addEventListener('click', (e) => {
      e.stopPropagation();
      if (r.status === 'cancelada') return;

      r.status = 'cancelada';
      repo.updateById(DB_KEYS.reservas, r.id, () => r);

      const statusElement = li.querySelector('.status');
      statusElement.textContent = '❌ Cancelada';
      statusElement.className = 'status cancelada';

      btnCancelar.remove();
      li.setAttribute('aria-disabled', 'true');
      
      // Remover botões de admin se existirem
      const botoesAdmin = li.querySelector('.botoes-admin');
      if (botoesAdmin) botoesAdmin.remove();
      
      if (typeof mostrarToast === 'function') {
        mostrarToast('Pedido cancelado com sucesso.', 'warn');
      } else {
        alert('Pedido cancelado com sucesso.');
      }
    });
  }

  // ✅ NOVO: Botões de aprovação para administradores
  if (isAdmin) {
    const btnAprovar = li.querySelector('.btn-aprovar');
    const btnRejeitar = li.querySelector('.btn-rejeitar');
    
    if (btnAprovar) {
      btnAprovar.addEventListener('click', (e) => {
        e.stopPropagation();
        window.aprovarReserva(r.id, li);
      });
    }
    
    if (btnRejeitar) {
      btnRejeitar.addEventListener('click', (e) => {
        e.stopPropagation();
        window.rejeitarReserva(r.id, li);
      });
    }
  }

  listaReservas.appendChild(li);
}

/** Carrega o histórico de reservas da "base" para a UI */
function carregarHistorico() {
  const ul = document.getElementById('listaReservas');
  if (!ul) return;
  ul.innerHTML = '';
  const recursosMap = mapRecursos();
  const reservas = repo.get(DB_KEYS.reservas);
  
  // Ordenar reservas: pendentes primeiro, depois por data
  reservas.sort((a, b) => {
    if (a.status === 'pendente' && b.status !== 'pendente') return -1;
    if (a.status !== 'pendente' && b.status === 'pendente') return 1;
    return new Date(b.criadoEm) - new Date(a.criadoEm);
  });
  
  console.log('📚 Carregando histórico:', reservas);
  reservas.forEach(r => {
    renderItemReservaPersistida(r, recursosMap);
  });
}

/** Inicialização do storage */
function inicializarStorage() {
  seedSeNecessario();
  normalizarReservasAntigas();
  popularRecursos();
  carregarHistorico();
  
  // ✅ NOVO: Renderizar carrinho na inicialização
  setTimeout(() => {
    renderizarCarrinho();
  }, 100);
}

// Inicializar quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarStorage);
} else {
  inicializarStorage();
}