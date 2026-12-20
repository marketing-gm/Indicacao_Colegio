# Indique e Ganhe — Colégio CPPEM

Página do programa de indicação do Colégio. Uma pessoa indica outra, e as duas
aparecem na **mesma linha** da aba `INDICAÇÕES` da planilha de leads, com
`COLEGIO` na coluna BU.

Regra de 2027: cada novo aluno com **matrícula efetivada e pagamento
confirmado** gera **R$ 300 de crédito** para quem indicou, usado só como desconto
em mensalidades. Pais e responsáveis participam, mesmo sem filho matriculado.
Quem é indicado recebe uma **bolsa especial** (a página não informa percentual
nem valor; as condições são explicadas no atendimento).

Nasceu como irmã da `indicaçõesCPPEM`: o formulário e o envio continuam os
mesmos, mas os textos, as seções e o simulador são só desta página.

```
index.html     a página inteira (HTML + CSS)
script.js      validação, envio e o fluxo de "indicar outra família"
public/        brasão do Colégio
vercel.json    cache dos estáticos
```

---

## 1. Backend: nada a fazer

O Apps Script é **um só** para as três BUs, já está publicado e já reconhece
`INDICACAO_COLEGIO`. Esta pasta **não tem cópia dele de propósito** — duas
cópias do mesmo backend viram duas versões divergentes na primeira correção.

O arquivo vive em `../indicaçõesCPPEM/google-apps-script.js`, e o passo a passo
de publicação está no README de lá.

O que chega na planilha:

| campo | coluna |
|---|---|
| data | A — Data |
| nome | B — Nome |
| telefone | C — Telefone |
| chave_pix | D — Chave pix indicador → **vazia nesta BU**, ver abaixo |
| nome_indicado | E — Nome Indicado |
| telefone_indicado | F — Telefone Indicado |
| bu | G — BU → `COLEGIO` |
| url | H — Página URL |

---

## 2. Publicar a página

Site estático. Na Vercel, importar o repositório e publicar sem build.

Domínio no ar: **`indica.colegio.cppem.com.br`**, projeto Vercel
`indicacao-colegio`, conectado ao repositório (um `git push` publica sozinho).

O endereço `indicacao-colegio.vercel.app` continua valendo.

Os dois estão na lista `DOMINIOS` do Apps Script, que é a rede que segura um
link compartilhado sem o `?aba=`.

---

## 3. O bloco BU

É o único ponto obrigatório ao replicar. Tudo que varia entre as três páginas
mora aqui:

```js
const BU = {
  chave: "INDICACAO_COLEGIO",   // decide a coluna BU no backend
  nome: "COLEGIO",              // vai junto nos eventos de dataLayer
  whatsapp: "5581997076388",
  whatsappMsg: "...",
  creditoPorMatricula: 300
};
```

### A chave PIX não existe nesta página

O benefício do Colégio é **desconto na mensalidade**, aplicado pela própria
escola. Não existe pagamento em dinheiro, então a chave
nunca teve uso aqui.

Ela foi **removida de vez**, não escondida: saiu do HTML, do CSS e do JS, junto
com a validação que só existia para ela. Campo escondido continua no
código-fonte e volta a aparecer se o `script.js` falhar ao carregar.

A **UniCive é a única das três que pede a chave**, porque lá o prêmio cai no
Pix do indicador. Para trazer o campo de volta, copie da `indicaçõesUNICIVE` o
bloco `#campo-pix` do `index.html` e a seção `Chave Pix` do `script.js`.

A coluna `Chave pix indicador` fica vazia nas linhas de BU `COLEGIO`, e isso é
o esperado.

### O simulador

Pede a mensalidade e a quantidade de matrículas e mostra o crédito acumulado,
quantas mensalidades ele cobre, o que sobra e quanto fica a mensalidade
seguinte. As contas são em centavos. O valor por matrícula vem de
`creditoPorMatricula`; os textos do `index.html` repetem os R$ 300 e precisam
mudar junto.

---

## 4. Identidade visual

Segue o **site novo do Colégio** (`siteColegioCPPEM-Novo`, rebranding 2026). Os
tokens do bloco `:root` no topo do `<style>` são os mesmos do
`app/globals.css` de lá — é o único lugar onde as cores são definidas.

| | Colégio | CPPEM |
|---|---|---|
| fundo | navy iluminado (`#0a2356` → `#06163a`) alternado com branco | `#0a0a0b` (preto) |
| destaque | `#f2b01e` (dourado do brasão) | `#af9256` |
| títulos | Anton | Oxanium |
| subtítulos, botões e etiquetas | Montserrat | — |
| texto | Inter | Inter |

O que veio do site, com o mesmo nome de classe de lá:

- **`.surface-night`**: navy com luz vinda de cima e grade sutil. Hero,
  cabeçalho do formulário, galeria e rodapé. O hero leva também os orbes de
  luz (`.light-orbs`).
- **`.surface-day`**: branco com halo azul, nas seções claras. O ritmo da
  página é escuro ↔ claro, como no site.
- **`.gold-line`**: a linha dourada com brilho que fecha o header e o hero.
- **Botões em pílula**, o dourado com gradiente e luz (`.btn--gold`).
- **Formulário**: cartão branco com cabeçalho navy, igual ao da inscrição em
  `/matriculas`.

Dourado como **texto sobre branco** é sempre `--gold-700`; o `--gold` puro não
dá leitura em fundo claro.

---

## 5. O formulário

Quatro campos, todos obrigatórios:

| campo | validação |
|---|---|
| Seu nome completo | nome e sobrenome |
| Seu WhatsApp | DDD válido + 9 dígitos, o 9 na terceira posição |
| Nome do responsável indicado | nome e sobrenome |
| WhatsApp do responsável | mesma regra, e não pode ser igual ao seu |

O envio espera a requisição sair antes de mostrar sucesso (`await`), ao
contrário das LPs de captura, que disparam e redirecionam. Como a pessoa
**fica na página**, mostrar "enviado" sem ter enviado seria mentira visível na
próxima indicação.

### Indicar mais de uma família

Na tela de sucesso, **"Indicar outra família"** limpa apenas os dois campos do
indicado e devolve o formulário com nome e WhatsApp do indicador ainda
preenchidos. A partir da segunda aparece um contador — ele é local (só desta
sessão) e serve de confirmação visual. O placar que vale é o da escola,
conferido na confirmação da matrícula.

---

## 6. A seção "O que você está indicando"

Quem indica precisa de duas coisas: saber o que ganha e saber que pode botar a
cara no fogo. O benefício resolve a primeira; esta seção resolve a segunda —
sem ela a página só fala de prêmio, e indicar escola para um amigo é uma
decisão de reputação, não de prêmio.

O conteúdo veio todo de material que já existe, nada foi inventado:

| o quê | de onde |
|---|---|
| 8 fotos da escola (`public/colegio/`) | `pages captura leads/convitecolegio/public/colegio` — já reduzidas para 880×660 em webp, 368 KB as oito |
| textos alternativos das fotos | os mesmos do `convitecolegio`, mantidos palavra por palavra |
| "Colégio cristão com disciplina militarizada" | `SiteColegioCPPEM/components/features/Hero.tsx` |
| "Do 1º ano do Ensino Fundamental ao 3º ano do Ensino Médio" | idem |
| "Educação cristã, hierarquia, formação moral e preparação para concursos públicos desde a base escolar" | `SiteColegioCPPEM/app/page.tsx` (JSON-LD) |
| "Disciplina, fé e excelência acadêmica no mesmo lugar" | `convitecolegio/index.html` |
| @colegiocppem | `convitecolegio/index.html` |

As fotos foram **copiadas**, não referenciadas do outro deploy — mesma decisão
que o `convitecolegio` documenta para os depoimentos dele: a página não pode
quebrar se o outro projeto mudar de rota.

A escolha das legendas não é aleatória. **Cavalaria, Tatame e Xadrez** vêm
antes de Biblioteca e Auditório de propósito: são o que diferencia a escola de
qualquer outra e o que faz alguém lembrar dela numa conversa. Biblioteca toda
escola tem.

Detalhe de layout: oito fotos numa grade de quatro colunas, com a primeira
ocupando 2×2, deixam **uma célula vazia** no fim da última linha. Por isso a
última foto ocupa as duas que sobram — e por isso ela tem `aspect-ratio` 8/3 em
vez de 4/3, para a altura bater com as vizinhas.

---

## 7. O que NÃO está na página

O **procedimento interno** (conferir duplicidade, validar matrícula e
pagamento, lançar o crédito e avisar o indicador) ficou de fora, salvo o resumo
no passo a passo: é rotina da equipe, não informação para quem indica.

---

## 8. Rastreamento

GTM server-side (`sgtm.cppem.com.br`), igual às outras páginas. Eventos no
`dataLayer`, todos com `bu: "COLEGIO"`:

| evento | quando |
|---|---|
| `indicacao_enviada` | envio aceito, com `indicacao_numero` |
| `indicacao_erro` | a requisição não saiu |
| `indicacao_nova_tentativa` | clique em "Indicar outra família" |

Não há evento de `Lead` aqui: indicação não é lead de venda e contaria como
conversão nas campanhas.

---

## O carrossel

As três páginas usam o mesmo carrossel infinito, com a mesma classe
`.carrossel`. Uma correção feita numa transfere para as outras.

Como funciona: duas cópias da mesma fita, lado a lado, e a animação arrasta o
conjunto para a esquerda. Quando a primeira cópia acaba de sair, a segunda
está exatamente onde a primeira começou, então o salto de volta ao início não
se vê.

O deslocamento é **`-50% - metade do gap`**, não `-50%` puro. Com duas cópias
separadas por um gap, metade da largura total cai no meio desse espaço, e a
emenda daria um solavanco a cada volta. Medido no navegador nas três páginas,
o deslocamento do CSS bate com a largura de uma cópia inteira na casa do
centésimo de pixel.

Outros detalhes que não são óbvios:

- A segunda cópia é `aria-hidden`. Sem isso, um leitor de tela leria a mesma
  lista duas vezes.
- As fotos individuais têm `alt=""` e quem carrega a descrição é o contêiner,
  com `role="img"` e um `aria-label` do conjunto. São várias fotos da mesma
  cena; descrever uma a uma só encheria o leitor de tela de repetição.
- A segunda cópia usa os **mesmos `src`**, então o navegador não baixa nada de
  novo: 368 KB as 8 fotos no total.
- Passar o mouse pausa. `:focus-within` também, para quem navega por teclado.
- Com "reduzir movimento" ligado no sistema, a animação some, a fita vira uma
  faixa rolável com scroll-snap e a cópia duplicada é escondida.

A velocidade fica no `style="--duracao:"` do próprio elemento, para cada página
ajustar sem mexer no CSS: 44s aqui, proporcional à quantidade de fotos.
