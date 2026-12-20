/* =========================================================
   Indique e Ganhe — Colégio CPPEM

   Grava na aba INDICAÇÕES da planilha de leads, pelo MESMO Apps Script que já
   recebe as LPs de captura e de venda direta. Lá, cada linha tem duas pessoas
   — quem indicou e quem foi indicado — e uma coluna BU que diz de qual
   unidade veio. O backend NÃO precisa de nenhuma alteração para esta página:
   INDICACAO_COLEGIO já está configurado nele.

   ---------------------------------------------------------
   ESTA PÁGINA É IRMÃ DA indicaçõesCPPEM
   ---------------------------------------------------------
   Mesma estrutura, mesmo HTML, mesmo CSS — muda o bloco BU aqui embaixo, os
   tokens de cor no <style> do index.html e o texto dos benefícios. Mantenha
   as duas parecidas: é o que faz uma correção feita numa valer para a outra.
   ========================================================= */

/* ---------- BU: o bloco que muda de uma página para a outra ---------- */

const BU = {
  /* Vai no ?aba= e é o que o backend usa para decidir a coluna BU.
     Valores aceitos: INDICACAO_CPPEM | INDICACAO_UNICIVE | INDICACAO_COLEGIO
     Escrever qualquer outra coisa manda a indicação para a aba IGNORADOS. */
  chave: "INDICACAO_COLEGIO",

  nome: "COLEGIO",

  /* WhatsApp da secretaria, usado no botão da tela de sucesso e no rodapé. */
  whatsapp: "5581997076388",
  whatsappMsg: "Oi! Acabei de indicar uma família pelo programa de indicação do Colégio CPPEM.",

  /* Crédito, em reais, por matrícula confirmada. Usado pelo simulador; os textos
     do index.html repetem o valor e precisam mudar junto. */
  creditoPorMatricula: 300
};

const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbxdFplWVSfhTjvyIA7HIWb645xRjGNhBVhTdTf5UMjo0lSpW_A_jCuys0qB4uImKXPQ/exec" +
  "?aba=" + BU.chave;

/* =========================================================
   UTMs — first touch

   As UTMs só existem na URL do PRIMEIRO acesso. Se a pessoa recarrega, volta
   pelo histórico ou indica uma segunda família depois de um tempo, o
   ?utm_source= já não está mais lá. Por isso gravamos na chegada e lemos do
   storage no envio. O try/catch cobre navegador com storage bloqueado (aba
   anônima, ITP), onde o comportamento volta a ser o de antes em vez de
   quebrar o formulário.
   ========================================================= */

const UTM_CAMPOS = ["utm_source", "utm_campaign"];

(function guardarUTMs() {
  const qs = new URLSearchParams(window.location.search);

  UTM_CAMPOS.forEach((chave) => {
    const valor = qs.get(chave);
    if (!valor) return;

    try {
      sessionStorage.setItem(chave, valor);
    } catch (e) {
      /* storage indisponível: segue sem persistir */
    }
  });
})();

function utm(chave) {
  const daUrl = new URLSearchParams(window.location.search).get(chave);
  if (daUrl) return daUrl;

  try {
    return sessionStorage.getItem(chave) || "";
  } catch (e) {
    return "";
  }
}

/* ---------- Elementos ---------- */

const form        = document.getElementById("form-indicacao");
const cartao      = document.getElementById("cartao-form");
const sucesso     = document.getElementById("sucesso");
const placarEl    = document.getElementById("sucesso-placar");
const botaoEnviar = document.getElementById("ind_enviar");
const botaoOutra  = document.getElementById("ind_outra");

const campos = {
  nome:              document.getElementById("ind_nome"),
  telefone:          document.getElementById("ind_telefone"),
  nomeIndicado:      document.getElementById("ind_nome_indicado"),
  telefoneIndicado:  document.getElementById("ind_telefone_indicado")
};

/* Campos que voltam a ficar em branco quando a pessoa indica outra família.
   Os dados de quem indica ficam — a graça de indicar várias é não redigitar. */
const CAMPOS_DO_INDICADO = [campos.nomeIndicado, campos.telefoneIndicado];

/* ---------- WhatsApp ---------- */

const linkWhats = "https://wa.me/" + BU.whatsapp + "?text=" + encodeURIComponent(BU.whatsappMsg);

["ind_whats", "rodape-whats"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.href = linkWhats;
});

/* ---------- Erros ---------- */

function marcarErro(input, msg) {
  const alvo = document.querySelector(`[data-erro-de="${input.id}"]`);

  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  if (alvo) alvo.textContent = msg;
}

function limparErro(input) {
  const alvo = document.querySelector(`[data-erro-de="${input.id}"]`);

  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
  if (alvo) alvo.textContent = "";
}

/* =========================================================
   Telefone
   ========================================================= */

/* Máscara visual. Só reescreve o que a pessoa digitou — a validação e o envio
   trabalham em cima dos dígitos, nunca do texto formatado. */
function mascararTelefone(valor) {
  const d = String(valor).replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);

  if (d.length <= 2)  return d.length ? "(" + d : "";
  if (d.length <= 6)  return "(" + d.slice(0, 2) + ") " + d.slice(2);
  if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);

  return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
}

/* Celular brasileiro: DDD (2) + 9 dígitos, com o 9 na terceira posição.
   O "55" inicial é removido antes de contar — se ficasse, "+55 81 9996-741"
   somaria 11 dígitos e passaria mesmo faltando dois do número real. */
function telefoneValido(valor) {
  const d = String(valor).replace(/\D/g, "").replace(/^55(?=\d{11}$)/, "");

  return d.length === 11 && d[2] === "9" && Number(d.slice(0, 2)) >= 11;
}

[campos.telefone, campos.telefoneIndicado].forEach((input) => {
  input.addEventListener("input", () => {
    input.value = mascararTelefone(input.value);
    limparErro(input);
  });
});

/* =========================================================
   Validação/* =========================================================
   Validação
   ========================================================= */

/* Nome de verdade tem pelo menos duas partes. A equipe liga para essa pessoa —
   "João" sozinho não identifica ninguém numa lista de indicações. */
function nomeValido(valor) {
  const partes = String(valor).trim().split(/\s+/).filter((p) => p.length >= 2);

  return partes.length >= 2;
}

function validar() {
  let ok = true;

  const regras = [
    [campos.nome,             nomeValido,     "Informe seu nome e sobrenome."],
    [campos.telefone,         telefoneValido, "Informe seu WhatsApp com DDD. Exemplo: (81) 90000-0000."],
    [campos.nomeIndicado,     nomeValido,     "Informe o nome e o sobrenome do responsável que você está indicando."],
    [campos.telefoneIndicado, telefoneValido, "Informe o WhatsApp do responsável com DDD. Exemplo: (81) 90000-0000."]
  ];

  regras.forEach(([input, teste, msg]) => {
    limparErro(input);

    if (!teste(input.value)) {
      marcarErro(input, msg);
      ok = false;
    }
  });

  /* Indicar a si mesmo não é indicação. Comparação por dígitos porque um dos
     campos pode estar com máscara e o outro não. */
  if (ok) {
    const meu = campos.telefone.value.replace(/\D/g, "");
    const dele = campos.telefoneIndicado.value.replace(/\D/g, "");

    if (meu === dele) {
      marcarErro(campos.telefoneIndicado, "Este é o seu próprio WhatsApp. Informe o do responsável que você está indicando.");
      ok = false;
    }
  }

  const primeiroErro = form.querySelector(".is-invalid");
  if (primeiroErro) primeiroErro.focus({ preventScroll: false });

  return ok;
}

/* =========================================================
   Placar local

   Só conta o que foi enviado NESTA sessão, e serve de confirmação visual de
   que a segunda e a terceira indicação também foram registradas. O placar que
   vale é o da escola, conferido na confirmação da matrícula — por isso o
   texto nunca promete nível nenhum a partir daqui.
   ========================================================= */

const CHAVE_PLACAR = "colegio_indicacoes_enviadas";

function lerPlacar() {
  try {
    return Number(sessionStorage.getItem(CHAVE_PLACAR)) || 0;
  } catch (e) {
    return 0;
  }
}

function somarPlacar() {
  const total = lerPlacar() + 1;

  try {
    sessionStorage.setItem(CHAVE_PLACAR, String(total));
  } catch (e) {
    /* storage bloqueado: o placar só não aparece */
  }

  return total;
}

function mostrarPlacar(total) {
  if (total < 2) {
    placarEl.hidden = true;
    return;
  }

  placarEl.textContent = total + " indicações enviadas por você";
  placarEl.hidden = false;
}

/* ---------- Tracking ---------- */

function track(evento, dados) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({ event: evento, bu: BU.nome }, dados || {}));
}

/* =========================================================
   Envio
   ========================================================= */

async function enviar() {
  if (!validar()) return;

  botaoEnviar.disabled = true;
  botaoEnviar.textContent = "Enviando...";

  const payload = {
    nome: campos.nome.value.trim(),
    telefone: campos.telefone.value.trim(),
    nome_indicado: campos.nomeIndicado.value.trim(),
    telefone_indicado: campos.telefoneIndicado.value.trim(),
    origem: BU.chave,
    pagina_url: window.location.href,
    utm_source: utm("utm_source"),
    utm_campaign: utm("utm_campaign")
  };

  try {
    /* mode "no-cors": o Apps Script não devolve cabeçalho de CORS, então a
       resposta chega opaca e não dá para ler o corpo. O que ainda dá para
       saber é se a requisição SAIU — o fetch rejeita quando a rede falha. É
       pouco, mas é a diferença entre mostrar sucesso de mentira e avisar que
       deu errado. Por isso este await existe, ao contrário do envio das LPs
       de captura, que dispara e redireciona sem esperar. */
    await fetch(SHEET_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    const total = somarPlacar();

    track("indicacao_enviada", { indicacao_numero: total });

    mostrarPlacar(total);
    cartao.dataset.enviado = "true";
    sucesso.dataset.ativo = "true";
    cartao.scrollIntoView({ behavior: "smooth", block: "center" });

  } catch (erro) {
    console.error("[Indicação] Falha ao enviar:", erro);

    marcarErro(campos.telefoneIndicado, "Não conseguimos enviar agora. Confira sua conexão e tente de novo.");
    track("indicacao_erro");

  } finally {
    botaoEnviar.disabled = false;
    botaoEnviar.textContent = "Enviar indicação";
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  enviar();
});

/* ---------- Indicar outra família ---------- */

botaoOutra.addEventListener("click", () => {
  CAMPOS_DO_INDICADO.forEach((input) => {
    input.value = "";
    limparErro(input);
  });

  cartao.dataset.enviado = "false";
  sucesso.dataset.ativo = "false";

  track("indicacao_nova_tentativa", { indicacao_numero: lerPlacar() + 1 });

  campos.nomeIndicado.focus({ preventScroll: true });
  cartao.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* Limpa o erro assim que a pessoa começa a corrigir — o texto vermelho só
   some quando o campo muda, não no próximo submit. */
Object.values(campos).forEach((input) => {
  input.addEventListener("input", () => limparErro(input));
});

/* =========================================================
   Simulador de desconto

   As contas são feitas em centavos: em reais, o resto da divisão acumula erro
   de ponto flutuante.
   ========================================================= */

(function simulador() {
  const el = (id) => document.getElementById(id);
  const mensalidade = el("sim_mensalidade");
  const quantidade = el("sim_qtd");
  if (!mensalidade || !quantidade) return;

  const reais = (centavos) =>
    (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  function atualizar() {
    const qtd = Number(quantidade.value);
    const credito = qtd * BU.creditoPorMatricula * 100;
    const valor = Math.round(Number(mensalidade.value) * 100);
    const valido = valor > 0;
    const sobra = valido ? credito % valor : 0;

    el("sim_qtd_texto").textContent = qtd;
    el("sim_total").textContent = reais(credito);
    el("sim_zeradas").textContent = valido ? Math.floor(credito / valor) : "—";
    el("sim_sobra").textContent = valido ? reais(sobra) : "—";
    el("sim_proxima").textContent = valido ? reais(valor - sobra) : "—";
  }

  mensalidade.addEventListener("input", atualizar);
  quantidade.addEventListener("input", atualizar);
  el("sim_menos").addEventListener("click", () => { quantidade.stepDown(); atualizar(); });
  el("sim_mais").addEventListener("click", () => { quantidade.stepUp(); atualizar(); });

  /* o navegador pode restaurar os campos ao voltar para a página */
  atualizar();
})();
