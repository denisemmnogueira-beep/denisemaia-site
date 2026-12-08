# Site Denise Maia Advocacia — "Saúde & Família em Pauta"

Site estático gerado por `node build.js` (sem dependências) a partir das matérias em `content/posts/`. O resultado vai para `dist/`, publicado pelo GitHub Pages (`.github/workflows/publicar.yml`), no domínio denisemaia.adv.br (arquivo `static/CNAME`).

## Como adicionar um conteúdo

Crie `content/posts/AAAA-MM-DD-assunto-curto.md` (minúsculas, sem acentos, com hífens):

```
---
titulo: Título claro, de preferência como a pessoa pesquisaria
tema: planos-de-saude
formato: pergunta
data: 2026-12-14
descricao: Resposta curta em uma ou duas frases (até ~160 caracteres); aparece no Google e no topo do texto.
fonteNome: Nome do veículo ou órgão (opcional)
fonteUrl: https://endereco-da-fonte (opcional)
---

Texto em markdown simples: parágrafos, "## Título", "### Subtítulo",
listas com "- " ou "1. " e tabelas "| coluna | coluna |".
```

- **tema**: `planos-de-saude`, `medicamentos-e-tratamentos`, `pensao`, `guarda-e-convivencia` ou `divorcio-e-uniao-estavel`. Não há tema de inventário/sucessões (área em que a Denise não atua no escritório próprio).
- **formato**:
  - `noticia` — notícia comentada: o que aconteceu + "## O que isso significa na prática".
  - `pergunta` — pergunta prática: título-pergunta, resposta direta no 1º parágrafo, explicação curta.
  - `diferenca` — entenda a diferença: explicação curta + tabela comparativa.
  - `guia` — guia completo: seções com "##" (o índice é gerado sozinho), passo a passo, documentos e "## Perguntas frequentes" com cada pergunta em "###". Pode ter `atualizado: AAAA-MM-DD`.
- Sempre que fizer sentido, inclua um link para o guia do tema: `[guia sobre negativa do plano](/materias/arquivo-do-guia/)`.

Regras: texto próprio (sem copiar a fonte), linguagem simples, e conteúdo apenas informativo, conforme o Provimento 205/2021 da OAB (sem captação, sem promessa de resultado, sem valores, sem casos de clientes, sem chamadas como "fale comigo").

Foto da Denise: quando houver, salve como `static/denise.jpg` (quadrada, ~800 px) e ela aparece na caixa da autora e na página Sobre.

## Fluxo semanal

A tarefa agendada cria as matérias numa branch nova e abre um Pull Request. A Denise lê e clica em **Merge** para publicar. O GitHub Pages atualiza o site sozinho em cerca de 1 minuto.
