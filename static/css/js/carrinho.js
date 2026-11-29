
let catalogo = null;
const carrinho = [];

let produtoSelecionado = null;
let bebidaSelecionada = null;

const modal = document.getElementById('modal-personalizacao');
const modalBebida = document.getElementById('modal-bebida');

const dinheiro = valor =>
  Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

// Sabores disponíveis para cada tipo de refrigerante.
const saboresBebidas = {
  201: [
    'Coca-Cola',
    'Coca-Cola zero',
    'Guaraná'
  ],
  202: [
    'Coca-Cola',
    'Coca-Cola zero'
  ]
};

// ==========================================
// INICIALIZAÇÃO
// ==========================================

async function iniciar() {
  try {
    const resposta = await fetch('produtos.json');

    if (!resposta.ok) {
      throw new Error('Não foi possível carregar o cardápio.');
    }

    catalogo = await resposta.json();

    renderizarCatalogo();
    renderizarCarrinho();

  } catch (erro) {
    document.getElementById('grade-massas').textContent =
      'Não foi possível carregar o cardápio. Atualize a página.';

    console.error(erro);
  }
}

// ==========================================
// EXIBIÇÃO DO CARDÁPIO
// ==========================================

function renderizarCatalogo() {
  const massas = catalogo.produtos.filter(p => p.categoria === 'massa');
  const batatas = catalogo.produtos.filter(p => p.categoria === 'batata');

  document.getElementById('quantidade-massas').textContent =
    `${massas.length} sabores`;

  document.getElementById('quantidade-batatas').textContent =
    `${batatas.length} opções`;

  document.getElementById('grade-massas').innerHTML =
    massas.map(criarCard).join('');

  document.getElementById('grade-batatas').innerHTML =
    batatas.map(criarCard).join('');

  document.getElementById('resumo-extras').innerHTML =
    catalogo.adicionais.map(a => `
      <div class="extra-resumo">
        <span>${a.nome}</span>
        <strong>${dinheiro(a.preco)}</strong>
      </div>
    `).join('');

  document.getElementById('lista-bebidas').innerHTML =
    catalogo.bebidas.map(b => `
      <div class="extra-resumo">
        <span>${b.nome}</span>
        <strong>${dinheiro(b.preco)}</strong>
        <button type="button" class="botao-adicionar"
          data-bebida-id="${b.id}">
          Adicionar
        </button>
      </div>
    `).join('');

  document.querySelectorAll('[data-produto-id]').forEach(btn => {
    btn.addEventListener('click', () =>
      abrirModal(Number(btn.dataset.produtoId))
    );
  });

  document.querySelectorAll('[data-bebida-id]').forEach(btn => {
    btn.addEventListener('click', () =>
      adicionarBebida(Number(btn.dataset.bebidaId))
    );
  });
}

function criarCard(p) {
  const preco = p.categoria === 'massa'
    ? `
      <div class="precos">
        <span>P <strong>${dinheiro(p.precos.pequeno)}</strong></span>
        <span>M <strong>${dinheiro(p.precos.medio)}</strong></span>
      </div>
    `
    : `
      <div class="precos">
        <span><strong>${dinheiro(p.precos.unico)}</strong></span>
      </div>
    `;

  return `
    <article class="card-produto">
      <div class="imagem-produto">
        <img src="static/img/${p.imagem}" alt="${p.nome}" loading="lazy">
      </div>

      <div class="conteudo-produto">
        <h3>${p.nome}</h3>
        <p>${p.descricao}</p>
        ${preco}

        <button class="botao-adicionar" type="button"
          data-produto-id="${p.id}">
          Personalizar pedido
        </button>
      </div>
    </article>
  `;
}

// ==========================================
// PERSONALIZAÇÃO DE MASSAS E BATATAS
// ==========================================

function abrirModal(id) {
  produtoSelecionado = catalogo.produtos.find(p => p.id === id);

  if (!produtoSelecionado) return;

  const massa = produtoSelecionado.categoria === 'massa';

  document.getElementById('modal-nome-produto').textContent =
    produtoSelecionado.nome;

  document.getElementById('modal-descricao').textContent =
    produtoSelecionado.descricao;

  document.getElementById('area-tamanho').hidden = !massa;
  document.getElementById('area-tipo-massa').hidden = !massa;

  document.getElementById('preco-pequeno').textContent =
    massa ? dinheiro(produtoSelecionado.precos.pequeno) : '';

  document.getElementById('preco-medio').textContent =
    massa ? dinheiro(produtoSelecionado.precos.medio) : '';

  document.querySelector(
    'input[name="tamanho"][value="pequeno"]'
  ).checked = true;

  document.getElementById('tipo-massa').innerHTML =
    catalogo.tiposMassa.map(t => `
      <option value="${t}"
        ${t === produtoSelecionado.massa_padrao ? 'selected' : ''}>
        ${t}
      </option>
    `).join('');

  document.getElementById('area-molhos').innerHTML = massa
    ? `
      <label class="campo-modal">
        Escolha o molho
        <select id="molho" required>
          ${produtoSelecionado.molhos.map(m =>
            `<option value="${m}">${m}</option>`
          ).join('')}
        </select>
      </label>
    `
    : '';

  document.getElementById('lista-adicionais').innerHTML =
    catalogo.adicionais.map(a => `
      <label class="opcao-extra">
        <input type="checkbox" value="${a.id}" class="checkbox-adicional">
        <span>${a.nome}</span>
        <strong>+ ${dinheiro(a.preco)}</strong>
      </label>
    `).join('');

  document.getElementById('quantidade').value = 1;

  atualizarSubtotalModal();
  modal.showModal();
}

function precoBaseAtual() {
  if (produtoSelecionado.categoria === 'batata') {
    return produtoSelecionado.precos.unico;
  }

  const tamanho = document.querySelector(
    'input[name="tamanho"]:checked'
  ).value;

  return produtoSelecionado.precos[tamanho];
}

function adicionaisAtuais() {
  return [...document.querySelectorAll('.checkbox-adicional:checked')]
    .map(c =>
      catalogo.adicionais.find(a => a.id === Number(c.value))
    )
    .filter(Boolean);
}

function atualizarSubtotalModal() {
  if (!produtoSelecionado) return;

  const qtd = Math.max(
    1,
    Number(document.getElementById('quantidade').value) || 1
  );

  const extras = adicionaisAtuais().reduce(
    (s, a) => s + a.preco,
    0
  );

  document.getElementById('subtotal-modal').textContent =
    dinheiro((precoBaseAtual() + extras) * qtd);
}

document.querySelectorAll('input[name="tamanho"]').forEach(c => {
  c.addEventListener('change', atualizarSubtotalModal);
});

document.getElementById('quantidade').addEventListener(
  'input',
  atualizarSubtotalModal
);

document.getElementById('lista-adicionais').addEventListener(
  'change',
  atualizarSubtotalModal
);

document.getElementById('fechar-modal').addEventListener(
  'click',
  () => {
    modal.close();
    produtoSelecionado = null;
  }
);

document.getElementById('form-personalizacao').addEventListener(
  'submit',
  evento => {
    evento.preventDefault();

    if (!produtoSelecionado) return;

    const quantidade = Number(
      document.getElementById('quantidade').value
    );

    if (
      !Number.isInteger(quantidade) ||
      quantidade < 1 ||
      quantidade > 20
    ) {
      return alert('Escolha uma quantidade entre 1 e 20.');
    }

    const extras = adicionaisAtuais();

    const tamanho = produtoSelecionado.categoria === 'massa'
      ? document.querySelector('input[name="tamanho"]:checked').value
      : null;

    const molho = produtoSelecionado.categoria === 'massa'
      ? document.getElementById('molho').value
      : '';

    const tipoMassa = produtoSelecionado.categoria === 'massa'
      ? document.getElementById('tipo-massa').value
      : '';

    const subtotal = (
      precoBaseAtual() +
      extras.reduce((s, a) => s + a.preco, 0)
    ) * quantidade;

    carrinho.push({
      chave: Date.now() + Math.random(),
      nome: produtoSelecionado.nome,
      categoria: produtoSelecionado.categoria,
      tamanho,
      tipoMassa,
      molho,
      extras: extras.map(a => a.nome),
      quantidade,
      subtotal
    });

    renderizarCarrinho();

    modal.close();
    produtoSelecionado = null;
  }
);

// ==========================================
// PERSONALIZAÇÃO DE BEBIDAS
// ==========================================

function adicionarBebida(id) {
  bebidaSelecionada = catalogo.bebidas.find(b => b.id === id);

  if (!bebidaSelecionada) return;

  const sabores = saboresBebidas[id];

  if (!sabores || sabores.length === 0) return;

  document.getElementById('nome-bebida').textContent =
    bebidaSelecionada.nome;

  document.getElementById('preco-bebida').textContent =
    dinheiro(bebidaSelecionada.preco);

  document.getElementById('valor-bebida').textContent =
    dinheiro(bebidaSelecionada.preco);

  document.getElementById('opcoes-sabores').innerHTML =
    sabores.map((sabor, indice) => `
      <label class="opcao-sabor">
        <input
          type="radio"
          name="sabor-bebida"
          value="${sabor}"
          ${indice === 0 ? 'checked' : ''}
          required
        >
        <span>${sabor}</span>
      </label>
    `).join('');

  modalBebida.showModal();
}

// Fecha o modal de bebidas.
document.getElementById('fechar-modal-bebida').addEventListener(
  'click',
  () => {
    modalBebida.close();
    bebidaSelecionada = null;
  }
);

// Adiciona a bebida com o sabor escolhido.
document.getElementById('form-bebida').addEventListener(
  'submit',
  evento => {
    evento.preventDefault();

    if (!bebidaSelecionada) return;

    const saborSelecionado = document.querySelector(
      'input[name="sabor-bebida"]:checked'
    );

    if (!saborSelecionado) return;

    const sabor = saborSelecionado.value;

    carrinho.push({
      chave: Date.now() + Math.random(),
      nome: bebidaSelecionada.nome,
      categoria: 'bebida',
      sabor,
      quantidade: 1,
      subtotal: bebidaSelecionada.preco,
      extras: []
    });

    renderizarCarrinho();

    modalBebida.close();
    bebidaSelecionada = null;
  }
);

// ==========================================
// EXIBIÇÃO DO CARRINHO
// ==========================================

function renderizarCarrinho() {
  const area = document.getElementById('itens-carrinho');

  const total = carrinho.reduce(
    (s, i) => s + i.subtotal,
    0
  );

  document.getElementById('contador-carrinho').textContent =
    carrinho.reduce((s, i) => s + i.quantidade, 0);

  document.getElementById('valor-total').textContent =
    dinheiro(total);

  if (!carrinho.length) {
    area.innerHTML =
      '<p class="carrinho-vazio">Seu carrinho ainda está vazio.</p>';
    return;
  }

  area.innerHTML = carrinho.map(i => `
    <article class="item-carrinho">
      <div>
        <strong>
          ${i.quantidade}x ${i.nome}
          ${i.tamanho ? ` (${i.tamanho})` : ''}
        </strong>

        ${i.sabor ? `<small>Sabor: ${i.sabor}</small>` : ''}
        ${i.tipoMassa ? `<small>${i.tipoMassa}</small>` : ''}
        ${i.molho ? `<small>Molho: ${i.molho}</small>` : ''}
        ${i.extras?.length
          ? `<small>Extras: ${i.extras.join(', ')}</small>`
          : ''}
      </div>

      <div class="preco-item">
        <strong>${dinheiro(i.subtotal)}</strong>
        <button type="button" class="link-remover"
          data-remover="${i.chave}">
          Remover
        </button>
      </div>
    </article>
  `).join('');

  area.querySelectorAll('[data-remover]').forEach(b => {
    b.addEventListener('click', () => {
      const idx = carrinho.findIndex(
        i => String(i.chave) === b.dataset.remover
      );

      if (idx >= 0) carrinho.splice(idx, 1);

      renderizarCarrinho();
    });
  });
}

// ==========================================
// FINALIZAÇÃO E ENVIO PELO WHATSAPP
// ==========================================

document.getElementById('form-finalizacao').addEventListener(
  'submit',
  evento => {
    evento.preventDefault();

    const erro = document.getElementById('mensagem-erro');
    erro.textContent = '';

    if (!carrinho.length) {
      erro.textContent =
        'Adicione pelo menos um produto ao carrinho.';
      return;
    }

    const nome = document.getElementById('nome').value.trim();
    const endereco = document.getElementById('endereco').value.trim();

    if (!nome || !endereco) {
      erro.textContent = 'Informe seu nome e endereço.';
      return;
    }

    // Monta cada item do pedido.
    const linhas = carrinho.map(i => {
      let linha = `- ${i.quantidade}x ${i.nome}`;

      // Identifica explicitamente as batatas recheadas.
      if (i.categoria === 'batata') {
        linha += `\n  Categoria: BATATA RECHEADA`;
      }

      if (i.tamanho) linha += ` (${i.tamanho})`;
      if (i.sabor) linha += `\n  Sabor: ${i.sabor}`;
      if (i.tipoMassa) linha += `\n  Massa: ${i.tipoMassa}`;
      if (i.molho) linha += `\n  Molho: ${i.molho}`;

      if (i.extras?.length) {
        linha += `\n  Extras: ${i.extras.join(', ')}`;
      }

      return linha + `\n  Subtotal: ${dinheiro(i.subtotal)}`;
    });

    let mensagem =
      `Olá! Gostaria de fazer um pedido na Poderosa Massa.\n\n` +
      `Nome: ${nome}\nEndereço: ${endereco}`;

    const referencia =
      document.getElementById('referencia').value.trim();

    const observacoes =
      document.getElementById('observacoes').value.trim();

    if (referencia) mensagem += `\nReferência: ${referencia}`;

    mensagem +=
      `\n\nPEDIDO:\n${linhas.join('\n\n')}` +
      `\n\nTOTAL DOS PRODUTOS: ${
        dinheiro(carrinho.reduce((s, i) => s + i.subtotal, 0))
      }` +
      `\nTaxa de entrega: a confirmar.` +
      `\nPagamento: a combinar.`;

    if (observacoes) {
      mensagem += `\n\nObservações: ${observacoes}`;
    }

    window.open(
      `https://wa.me/557996630127?text=${encodeURIComponent(mensagem)}`,
      '_blank'
    );
  }
);

// Inicia o site.
iniciar();
