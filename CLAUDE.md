# Pós-Crédito, um app Sublu

## Regra de ouro: tudo tem que ser S.U.B.L.U.
**Simples, Útil, Bonito, Leve e Único.** Vale para todo recurso, tela, texto e ajuste deste app e de qualquer outro app da Sublu.
Antes de propor ou entregar algo, passe por este filtro:

- **Simples:** abre e a pessoa já entende. Sem tutorial para usar o básico, sem telas a mais, sem opções que ninguém pediu.
  Novidades entram de forma discreta (um link, um "Mais detalhes", um item dentro de um bloco), nunca poluindo o Início.
- **Útil:** resolve algo real do dia a dia. Se não dá para explicar em uma frase para que serve, não entra.
- **Bonito:** segue o visual do app (fundo escuro, degradê coral `#ff6b5b` → vermelho `#e5284d`, dourado `#f5c451` de destaque, cantos arredondados).
  Confira em print no celular (Pixel 7) antes de publicar.
- **Leve:** rápido e econômico. Nada de biblioteca pesada para algo pequeno, buscas de rede só quando a pessoa precisa
  (ex.: detalhes do TMDB só ao abrir "Mais detalhes"), funciona offline sempre que possível.
- **Único:** tem um jeito próprio (textos em português do Brasil, próximos e bem-humorados na medida, como "Já vi", "Sua bolha").

Se um pedido conflitar com a regra (ex.: algo que deixaria a tela poluída), diga isso e proponha a versão S.U.B.L.U.

## Posicionamento
*Filmes, séries e animes do jeito brasileiro, para assistir junto.* Pilares: **Brasil** (dublagem, cinemas, datas BR) e **a dois** (assistir junto, bolha).
Escolhas de propósito: **sem comunidade pública** (resenhas/comentários de desconhecidos) e a nota que importa é a **da bolha**.
Detalhes em `marca/diferenciais.md`.

## Jeito de trabalhar com o dono do app
- Antes de começar uma tarefa, revisar tudo e fazer perguntas **numeradas**, de preferência de **sim ou não**.
- Escrever para o usuário em português do Brasil, sem jargão técnico.
- Publicar etapa por etapa. Testes automáticos ficam em `tests/e2e/` (dados simulados, `npm test`) e rodam no GitHub antes de cada publicação: se falhar, não publica. Recurso novo ou erro corrigido ganha um teste.
- Espaço no aparelho: todo cache novo no localStorage entra na lista `CACHE` de `src/storage.js` (dados da pessoa nunca entram); ao trocar a versão de um cache, registrar a atual em `CURRENT` para a antiga ser apagada.
- Telas pouco usadas carregam sob demanda (`lazy` no `App.jsx`).
- Mudanças no Supabase vão em scripts SQL com **um comando completo por linha** (o usuário cola pelo celular).
- Toda função nova no banco: `revoke execute ... from public, anon;` + `grant execute ... to authenticated;` (só abrir para anon de propósito). Funções do servidor (Edge Functions) públicas precisam de senha interna ou checar o login.
- Nunca usar a chave `service_role` no app. Segredos ficam no GitHub Secrets e no Supabase Secrets.
- Lista de pendências e histórico: `AJUSTES.md`. Marca, logo e página da Sublu: `marca/` (paleta da Sublu: verde-mar `#34d399`→`#0f9f8f` + ouro `#fbbf24`; o Pós-Crédito mantém o coral/vermelho).
