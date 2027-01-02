> **Pausado em 02/01/2027 (decisão do Gui):** o Pós-Crédito segue só como plataforma online. Este guia fica guardado para o caso de retomar.

# App Android do Pós-Crédito na Google Play

O app da Play é uma "janela" do Android que abre o `https://poscredito.sublu.com.br` em tela cheia, sem a barra
do navegador (tecnologia **TWA**, Trusted Web Activity, do Google). Quem usa o app da Play entra com a mesma conta,
no mesmo banco, e vê as mesmas marcações do site. Nada do app em si mudou: é só outra porta de entrada.

**Atualizar o site atualiza o app da Play na hora.** Só é preciso mandar um pacote novo para a Play quando mudar algo
do "lado Android": nome, ícone, cores, versão do Android exigida pela Play (todo ano) ou a tecnologia TWA.

## Decisões (16/12/2026)

| Item | Valor |
|---|---|
| Nome do pacote | `br.com.sublu.poscredito` (igual ao criado no Play Console) |
| Nome na tela do celular | Pós-Crédito |
| Endereço aberto | `https://poscredito.sublu.com.br/` |
| Ferramenta | Bubblewrap (`@bubblewrap/core` 1.28.1, do Google), sem o PWABuilder |
| Android alvo (targetSdk) | **36 (Android 16)**; mínimo 24 (Android 7) |
| Cores | fundo, barra de status e de navegação `#0B0C10` |
| Ícone | o símbolo atual (barras + play vermelho, sem círculo), de `public/icon-512.png` e `icon-maskable-512.png` |
| Tela de abertura | `simbolo.svg` centralizado no fundo `#0B0C10` (`android/ferramentas/splash.cjs`) |
| Notificações | ligadas: os avisos do site chegam como notificação do app (ícone pequeno = `badge-96.png`) |
| Sem Chrome no aparelho | abre numa aba do navegador padrão (Custom Tabs) |
| Links do site | links `https://poscredito.sublu.com.br/...` (inclusive os de divulgação por rede) abrem dentro do app de quem tem o app |
| "Apoie" (Pix) | continua escondido no app da Play (`isStoreApp()` em `src/config.js`, já existia) |

**Fonte da versão do Android:** página oficial "Meet Google Play's target API level requirement"
(developer.android.com/google/play/requirements/target-sdk, atualizada em 04/12/2026, lida em 16/12/2026):
"Starting August 31 2026: New apps and app updates must target Android 16 (API level 36) or higher".
A Play sobe essa exigência todo ano em agosto: em julho, conferir a página e subir o `targetSdkVersion`.

## Onde fica cada coisa

- `android/`: o projeto Android gerado pelo Bubblewrap. `android/twa-manifest.json` guarda as escolhas.
- `android/ferramentas/`: os scripts que geraram o projeto (para gerar de novo do mesmo jeito).
- `.github/workflows/android-chave.yml`: cria a chave de envio, uma vez só.
- `.github/workflows/android-pacote.yml`: monta e assina o `.aab` (roda sozinho quando muda algo em `android/`).
- `public/.well-known/assetlinks.json`: o arquivo que prova ao Android que o app e o site são do mesmo dono.
  Sem ele (ou com a impressão digital errada), o app abre **com a barra do navegador** no topo.
  Tem duas impressões digitais (SHA-256), ambas públicas:
  - **Chave de assinatura do app** (a da Play, que vale no celular de quem instala pela loja), copiada pelo Guilherme
    do Play Console em 17/12/2026: `40:B7:71:DA:A5:76:12:73:0D:68:3F:1F:87:50:95:73:5D:C1:17:36:C4:7D:4A:E8:04:F8:6E:37:75:D1:48:65`
  - **Chave de envio** (a nossa, `android/chave-de-envio.sha256`), para um pacote instalado direto, fora da loja.
  O teste `tests/e2e/android.spec.js` confere as duas. Só muda se a Play trocar a chave dela (raro) ou se a chave de
  envio for redefinida.

## A chave de envio (upload key)

- É a chave que assina o `.aab` antes de subir na Play. A Play confere essa assinatura e depois **troca pela chave
  dela** (Play App Signing) antes de entregar o app às pessoas.
- **Onde ela fica:** nos segredos do GitHub (`ANDROID_KEYSTORE_BASE64` = o arquivo, `ANDROID_KEY_PASSWORD` = a senha).
  Os segredos não podem ser lidos de volta, nem por quem tem acesso ao repositório: só a fábrica do pacote usa.
- **Nunca no repositório**: `android/.gitignore` bloqueia `.p12`, `.jks`, `.keystore` e o texto em base64.
- **Backup (fora do GitHub), feito pelo Guilherme:** o arquivo `chave-de-envio.zip` (baixado uma vez, no passo 3) no
  Google Drive pessoal e num pendrive; a senha no gerenciador de senhas dele, com o nome "Pós-Crédito, chave de envio
  da Play". A senha nunca vai para chat, PR, documento ou e-mail.
- Se a chave se perder: o app não se perde. No Play Console → Integridade do app → "Solicitar redefinição da chave de
  envio" e cria-se outra (leva uns dias). Por isso o backup é importante, mas não é o fim do mundo.
- A impressão digital (SHA-256) da chave de envio é pública e fica em `android/chave-de-envio.sha256`: a fábrica
  recusa assinar com outra chave por engano.

## Primeira vez (passo a passo)

1. **Senha da chave:** no GitHub, abra o repositório → **Settings** → **Secrets and variables** → **Actions** →
   **New repository secret**. Nome: `ANDROID_KEY_PASSWORD`. Valor: uma senha forte (16 caracteres ou mais) criada e
   salva antes no seu gerenciador de senhas. **Add secret**.
2. **Criar a chave:** aba **Actions** → "Android - criar a chave de envio" → última execução → **Re-run jobs**
   (ou avise o Claude, que dispara de novo). Termina em menos de 1 minuto.
3. **Guardar a chave:** na mesma execução, em **Artifacts**, baixe `chave-de-envio` (um .zip). Salve uma cópia no
   Google Drive e no pendrive. Abra `chave-de-envio-base64.txt`, copie todo o texto e crie outro segredo:
   nome `ANDROID_KEYSTORE_BASE64`, valor = o texto copiado. Depois apague o artefato (ícone de lixeira ao lado dele).
4. **Gerar o pacote:** "Android - gerar o pacote para a Play" → **Re-run jobs** (ou o Claude dispara). Em
   **Artifacts**, baixe `pacote-play` e tire o `.aab` de dentro do .zip.
5. **Subir no teste interno:** Play Console → Pós-Crédito → **Testar e lançar** → **Teste interno** → **Criar nova
   versão** → arraste o `.aab` → nome da versão `1.0.0 (1)` → notas: "Primeira versão de teste." → **Próxima** →
   **Salvar e publicar**. Em **Testadores**, crie uma lista com o seu e-mail e copie o link de participação.
6. **Impressão digital da Play:** Play Console → **Testar e lançar** → **Configuração** → **Integridade do app** →
   aba **Assinatura de apps**. Copie o **SHA-256** da "Chave de assinatura do app" (não o da chave de envio) e mande
   para o Claude. Ele entra no `assetlinks.json` junto com o da chave de envio, num PR. Junte o PR (publica o site).
7. **Instalar e conferir** pelo link de participação no celular (lista abaixo).

## Conferir depois do upload (no celular)

- [ ] Abre sem barra de endereço no topo. Se aparecer barra: confira se o `assetlinks.json` no ar tem o SHA-256 da
      **chave de assinatura do app** (passo 6); depois, em Configurações do Android → Apps → Pós-Crédito → Armazenamento
      → Limpar dados, e abra de novo.
- [ ] Ícone e nome "Pós-Crédito" certos na tela inicial; tela de abertura com o símbolo no fundo escuro.
- [ ] Entrar com Google funciona e volta para o app já logado (durante o login aparece uma barra fininha do Google,
      é normal); entrar com e-mail e senha também.
- [ ] Suas marcações e listas estão lá (mesma conta).
- [ ] Botão voltar do Android volta tela por tela e, no Início, fecha o app.
- [ ] Links de fora (trailer, onde assistir, Dublagem Wiki) abrem por cima e o voltar retorna ao app.
- [ ] Um link `https://poscredito.sublu.com.br/...` mandado no WhatsApp abre dentro do app.
- [ ] Notificações: aceitar a permissão e receber um aviso de teste do painel.
- [ ] O aviso "Instalar o app" não aparece dentro do app da Play.

## Próximos uploads (versões)

- **Código da versão (`versionCode`)**: número inteiro que **sempre sobe 1** a cada `.aab` enviado (1, 2, 3...).
  A Play recusa número repetido, mesmo de um envio cancelado.
- **Nome da versão (`versionName`)**: `MAIOR.MENOR.CORREÇÃO`, mostrado na loja.
  CORREÇÃO (1.0.1): ajuste visual do lado Android (ícone, cor). MENOR (1.1.0): algo novo do lado Android
  (ex.: atalho, widget). MAIOR (2.0.0): mudança grande de tecnologia. Mudanças do site não mudam a versão.
- Onde mudar: `android/app/build.gradle` (`versionCode` e `versionName`) **e** `android/twa-manifest.json`
  (`appVersionCode` e `appVersionName`), num PR. Ao juntar, a fábrica gera o `.aab` novo.

| Data | versionCode | versionName | O que mudou |
|---|---|---|---|
| 16/12/2026 | 1 | 1.0.0 | Primeira versão (teste interno) |

## Gerar o projeto de novo (raro)

Quando mudar ícone, cores ou subir a versão do Bubblewrap: instale `@bubblewrap/core` numa pasta à parte, rode
`npx vite build`, sirva `dist/` no computador (`python3 -m http.server 8899 -d dist`) e rode
`node android/ferramentas/gerar.cjs <pasta-do-bubblewrap> android http://127.0.0.1:8899` e depois
`node android/ferramentas/splash.cjs <pasta-do-bubblewrap> public/simbolo.svg android`. Mantenha o
`packageId` e suba o `versionCode`. Se o PR 23 (ícones com `-v2` no nome) já estiver no ar, troque os nomes dos
ícones nos dois scripts e no `twa-manifest.json`.
