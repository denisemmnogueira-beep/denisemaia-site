# Site Denise Maia Advocacia — "Saúde & Família em Pauta"

Site estático gerado por `node build.js` (sem dependências) a partir das matérias em `content/posts/`. O resultado vai para `dist/`, publicado pelo GitHub Pages (`.github/workflows/publicar.yml`), no domínio denisemaia.adv.br (arquivo `static/CNAME`).

## Como adicionar uma matéria

Crie `content/posts/AAAA-MM-DD-assunto-curto.md` (minúsculas, sem acentos, com hífens):

```
---
titulo: Título claro e informativo
area: Saúde            # ou Família
data: 2026-12-14       # data de publicação no site
descricao: Uma ou duas frases para o Google e para os cartões (até ~160 caracteres).
fonteNome: Nome do veículo ou órgão
fonteUrl: https://endereco-da-fonte
---

Parágrafos explicando o que aconteceu, separados por linha em branco.

## O que isso significa na prática

Um ou dois parágrafos de orientação geral para pacientes e famílias.
```

Regras: texto próprio (sem copiar a fonte), linguagem simples, e conteúdo apenas informativo, conforme o Provimento 205/2021 da OAB (sem captação, sem promessa de resultado, sem valores).

## Fluxo semanal

A tarefa agendada cria as matérias numa branch nova e abre um Pull Request. A Denise lê e clica em **Merge** para publicar. O GitHub Pages atualiza o site sozinho em cerca de 1 minuto.
