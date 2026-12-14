# NaCal

**NaCal** é um aplicativo de controle de dieta simples e amigável: "Controle sua dieta de forma simples." O usuário registra suas refeições em segundos através de uma **foto do prato**, uma **nota de voz de até 30 segundos** ou uma **frase digitada**, que são analisadas automaticamente por IA para identificar os alimentos, quantidades e macronutrientes (proteínas, carboidratos e gorduras). A partir de um onboarding curto, o backend calcula um plano diário personalizado de calorias e macros, e a home mostra em um único olhar o progresso do dia contra esse plano.

Diferente de contadores de calorias tradicionais, não há busca manual de alimentos, leitura de código de barras nem preenchimento de macros: mesmo quando o usuário prefere escrever, basta uma frase. A interface é toda em **português brasileiro**, com voz acolhedora e sem julgamentos.

Este repositório contém o **app frontend** (web + iOS + Android). O backend é uma API serverless separada; ver [Documentação relacionada](#documentação-relacionada).

> **Novo no projeto?** Comece pelo [Guia do app](docs/guide/README.md): visão geral, arquitetura do código, sessão, cache e fluxos com diagramas.

## Demonstração

<!-- Preencha a URL quando houver deploy publicado. -->

**Web (PWA):** _em breve_

|                                                                                                       |                                                                                               |                                                                                            |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| <sub>**Boas-vindas**</sub>                                                                            | <sub>**Onboarding**</sub>                                                                     | <sub>**Home**</sub>                                                                        |
| <img src="docs/screenshots/welcome.png" width="230" alt="Tela de boas-vindas">                        | <img src="docs/screenshots/onboarding.png" width="230" alt="Onboarding: qual é seu objetivo"> | <img src="docs/screenshots/home.png" width="230" alt="Home com calendário e MacroRainbow"> |
| <sub>**Criar refeição**</sub>                                                                         | <sub>**Detalhes da refeição**</sub>                                                           | <sub>**Suas Metas**</sub>                                                                  |
| <img src="docs/screenshots/create-meal.png" width="230" alt="Registro de refeição por foto ou áudio"> | <img src="docs/screenshots/meal-details.png" width="230" alt="Detalhes da refeição">          | <img src="docs/screenshots/goals.png" width="230" alt="Edição das metas diárias">          |

## Funcionalidades

- **Autenticação completa**: Cadastro e login com e-mail/senha, **confirmação de e-mail por código**, recuperação de senha por código e login com **Google (OAuth 2.0 + PKCE)**;
- **Beta fechado**: e-mails fora da allowlist da API recebem uma mensagem amigável, tanto no cadastro por e-mail quanto no login com Google;
- **Sessão silenciosa**: Tokens persistem em AsyncStorage e o access token é renovado automaticamente em respostas `401` (interceptor de refresh no axios): um único refresh por vez para os `401` que chegam juntos (timeout de 15 s), a requisição é repetida até duas vezes com o token novo e o token já renovado por outra aba é reaproveitado. Com o app aberto, só desloga sem tokens guardados ou com `401`/`400` no refresh (com o toast "Sua sessão expirou. Faça login novamente."); sem rede, timeout, `429` e `5xx` só fazem a requisição falhar. Na abertura do app, se o primeiro `/me` (timeout de 15 s) ou o refresh dele falhar por rede, timeout, `429` ou `5xx`, os tokens ficam guardados e aparece a tela `ConnectionError` ("Não foi possível carregar sua conta", com "Tentar de novo" e "Sair da conta"; se a nova tentativa falhar, toast "Ainda não conseguimos conectar. Tente de novo em instantes."); os outros erros da abertura (por exemplo `404` do `/me`) deslogam. Um 401 atrasado de uma sessão anterior (depois de sair da conta) é rejeitado, sem repetir com o token da sessão nova;
- **Onboarding em 8 etapas**: Aceite dos Termos de Uso e da Política de Privacidade (com links para as duas páginas), objetivo, gênero, data de nascimento, altura, peso, nível de atividade e criação de conta: o backend deriva o plano diário de calorias e macros (TDEE/BMR);
- **Home com visão do dia**: Calendário semanal, progresso dos macros no **MacroRainbow**, lista das refeições do dia e pull-to-refresh;
- **Registro de refeição por foto ou áudio**: Captura de câmera (permissão usada somente no momento da foto) ou nota de voz com limite de **30 segundos** e playback para revisar antes de enviar; depois de tirar a foto, um campo opcional ("Quer contar algum detalhe?", até 300 caracteres) permite completar o que a foto não mostra, como uma bebida em copo opaco, um ingrediente escondido, a quantidade ou qual refeição foi; as fotos são normalizadas para JPEG (lado maior de 1024px, qualidade 0.9) e o app envia o **fuso do dispositivo** para a API nomear e classificar a refeição pelo horário local e agrupá-la no dia local correto;
- **Registro de refeição por texto**: Terceira opção do FAB ("Texto"): o usuário descreve a refeição numa frase (até 500 caracteres, ex.: "no almoço comi arroz, feijão, um bife e salada") e a API devolve a refeição pronta numa chamada síncrona, sem upload nem polling. Consome 1 refeição da cota, como foto e áudio;
- **Processamento assíncrono**: Upload da refeição e acompanhamento do status `UPLOADING → QUEUED → PROCESSING → SUCCESS | REJECTED | FAILED` (polling de 2 s nos primeiros 20 s, depois intervalo crescente até 10 s, com limite de 3 min);
- **Rejeição amigável**: Fotos sem comida, áudios sem fala e arquivos inválidos viram `REJECTED`, com toast explicativo, reset da captura e atualização da cota;
- **Detalhes da refeição**: Total de calorias e quebra de macros por alimento e da refeição;
- **Adicionar item por texto**: Na tela de detalhes, o botão "Adicionar item" abre um modal para completar a refeição com um texto curto ("um copo de coca 350ml"); a IA identifica só os itens novos, que entram na lista e atualizam os totais. Disponível nas primeiras 24h, até 5 vezes por refeição;
- **Remover item e excluir refeição**: Na tela de detalhes, cada item tem um ícone de lixeira que remove na hora, com toast "Desfazer"; no fim da lista, "Excluir refeição" pede confirmação num bottom sheet. Remover o único item leva à mesma confirmação;
- **Aviso do que não foi identificado**: Quando a IA vê algo na foto que não consegue identificar (copo opaco, embalagem fechada, recipiente tampado), um card discreto ("Tinha algo no copo?") aparece no lugar do botão "Adicionar item" e abre o mesmo modal com texto adaptado;
- **Metas editáveis**: Override manual do plano derivado (calorias, proteínas, carboidratos e gorduras);
- **Perfil**: tela de ajustes com um card de identidade (avatar, nome e "idade · altura · peso") que leva para `EditProfile`, onde ficam nome, data de nascimento, altura, peso e gênero; abaixo, Plano, instalação do app, "Sobre" (Termos de Uso e Política de Privacidade em `www.nacal.app`) e "Conta" (sair e excluir conta). "Excluir conta" abre o `DeleteAccountSheet`, que explica o processo e abre o pedido de exclusão por e-mail, já com o e-mail da conta no corpo (vem do `GET /me`), para o suporte saber qual conta excluir mesmo que o pedido saia de outro endereço (URLs, e-mail e `getDeleteAccountUrl` em `src/app/config/legal.ts`);
- **Planos e assinatura**: Free com **20 refeições AI/mês** e Pro (**R$ 9,99/mês** ou **R$ 89,90/ano**) com **até 20 refeições AI por dia** (uso justo); **trial de 7 dias grátis** sem cartão (1 por conta), checkout via Asaas, cancelamento na tela de Planos (trial e mensal; o anual é pagamento único, sem renovação, então mostra "Acesso até" e não tem botão de cancelar; nos últimos 30 dias e depois de vencido o app avisa na Home, no Perfil e em Planos e oferece "Renovar") e ativação via webhook refletida em `GET /me`;
- **Web + PWA**: Export estático instalável com ícones, manifest e splash, além dos builds nativos iOS e Android;
- **Paridade web/nativo**: branching por `Platform.OS` para date picker, vídeo, toasts, handling de arquivos e animações;
- **Toasts**: `sonner` na web e `sonner-native` no nativo, com import centralizado em `@/app/libs/sonner`.

## Telas

### AuthStack

| Tela              | Descrição                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `Welcome`         | Boas-vindas com login (e-mail/senha e Google) e links de cadastro/recuperação de senha                                    |
| `OnboardingIntro` | Introdução exibida antes do onboarding                                                                                    |
| `Onboarding`      | 8 etapas: `TermsStep`, `GoalStep`, `GenderStep`, `BirthDateStep`, `HeightStep`, `WeightStep`, `ActivityLevelStep`, `CreateAccountStep` |
| `ConfirmEmail`    | Código de 6 dígitos enviado por e-mail, com reenvio (espera de 30s); pede a senha quando ela não está guardada na sessão |
| `ForgotPassword`  | Solicitação do código de recuperação de senha                                                                             |
| `ResetPassword`   | Redefinição da senha com o código recebido                                                                                |

### AppStack

| Tela          | Descrição                                                                               |
| ------------- | --------------------------------------------------------------------------------------- |
| `Home`        | Calendário semanal, MacroRainbow, refeições do dia, FAB de criação e pull-to-refresh    |
| `MealDetails` | Detalhes da refeição: status de processamento, calorias e macros (por alimento e total), "Adicionar item" (`AddItemModal`), remover item e excluir refeição (`DeleteMealSheet`) |
| `EditGoals`   | Edição manual das metas diárias de calorias e macros                                    |
| `Profile`     | Ajustes: card do perfil, plano, instalar app, termos, sair e excluir conta (`DeleteAccountSheet`) |
| `EditProfile` | Edição de nome, data de nascimento, altura, peso e gênero                               |
| `Plans`       | Planos Free vs Pro, trial, cota mensal, checkout (Asaas), aviso com links de Termos e Privacidade antes do checkout e cancelamento |

A troca entre as stacks é dirigida pelo `AuthContext`: `RootStack` renderiza `ConnectionError` quando a abertura do app não conseguiu carregar a conta por falha passageira (`sessionRestoreFailed`), `Auth` enquanto `!isSignedIn || shouldShowOnboarding`, e `App` caso contrário.

## Arquitetura

O app é dividido em **duas camadas** com path aliases definidos no `tsconfig.json`, `@/app/*` (lógica) e `@/ui/*` (apresentação):

```text
┌──────────────────────────────────────────────────────────────────┐
│  src/ui  ·  apresentação  (alias @/ui/*)                         │
│                                                                  │
│  screens/     welcome · onboarding · forgotPassword              │
│               home · mealDetails · editGoals · profile ·         │
│               editProfile                                        │
│               (convenção: index.tsx · styles.ts · use*.ts        │
│                · schema.ts)                                      │
│  components/  AppText · Button · Input · MacroRainbow ·          │
│               PhotoModal · AudioModal · TextMealModal · ...      │
└───────────────┬──────────────────────────────────────────────────┘
                │  tela → hook local (use*) → query/mutation
                ▼
┌──────────────────────────────────────────────────────────────────┐
│  src/app  ·  lógica  (alias @/app/*)                             │
│                                                                  │
│  hooks/queries/     useAccount · useListMealByDay ·              │
│                     useGetMealById · useGetPlans                 │
│  hooks/mutations/   useCreateMeal · useCreateTextMeal ·          │
│                     useUpdateGoal · useUpdateProfile ·           │
│                     billing (trial/checkout/cancel)              │
│  services/          Service (axios + interceptor 401→refresh) ·  │
│                     AuthService · AccountsService ·              │
│                     MealsService · GoalService · BillingService  │
│  contexts/          AuthContext (isSignedIn · onboarding)        │
│  navigation/        RootStack → AuthStack | AppStack             │
│  libs/              AuthTokenManager · queryClient · sonner      │
│  config/env.ts      validação zod das EXPO_PUBLIC_*              │
└───────────────┬──────────────────────────────────────────────────┘
                │  axios (baseURL = EXPO_PUBLIC_API_URL)
                ▼
        NaCal API (serverless AWS)
```

### Fluxo de dados

```text
Tela (src/ui)
  → hook da tela (useHome, useOnboarding, useProfile, ...)
    → hook de query/mutation (TanStack Query)
      → Service (axios, interceptor 401 → refresh token)
        → API NaCal
          → retorno via react-query (cache, staleTime: Infinity)
```

### Fluxo de criação de refeição

1. Usuário toca no FAB da home e escolhe **foto** ou **áudio** (máx. 30s); o **texto** segue um fluxo próprio, descrito abaixo;
2. `PhotoModal` (câmera) ou `AudioModal` (gravação + playback) captura o arquivo; na revisão da foto, o `PhotoDescriptionInput` (`InputApp` com `tone='dark'`) recebe a descrição opcional;
3. `useCreateMeal` (via `getFileInfo`) normaliza imagens para JPEG e envia para `MealsService.create`, que chama `POST /create-meal` (com o `timeZone` IANA do dispositivo, via `expo-localization`, e a `description` da foto quando preenchida) e faz o upload direto no S3 via **Presigned POST** (assinatura em base64). O `201` traz `mealQuota` e `dailyMealQuota`, e o app atualiza a cota em `['accounts']` com `setQueryData` (`updateMealQuotaInCache`), sem refazer o `GET /me` (API sem esses campos, ou cota de plano diferente do que está em cache, cai no `invalidateQueries`);
4. O backend valida o arquivo e dispara o processamento: o status avança por `UPLOADING → QUEUED → PROCESSING`;
5. Enquanto o status é de processamento, `useGetMealById` refaz a consulta até um status terminal (`SUCCESS`, `REJECTED` ou `FAILED`), contando a partir do fim do upload: a cada **2 s** nos primeiros 20 s, depois com o intervalo multiplicado por 1,5 até **10 s**, e para em **3 min**. No limite, faz uma última consulta (o timer corre mesmo com a aba oculta ou o app em segundo plano) e, se a refeição ainda estiver em andamento, o modal fecha com o toast "Sua refeição está demorando mais que o normal. Ela vai aparecer na sua lista assim que ficar pronta." e a lista do dia e a query da refeição são marcadas como desatualizadas sem nova busca (`refetchType: 'none'`), para a lista ser buscada de novo quando o app volta ao foco (web) ou no pull-to-refresh (nativo);
6. Em `SUCCESS`, o modal insere a refeição na lista `['meals', dia]` em cache (`insertMealIntoDayList`, ordenada por `createdAt`, sem refetch, porque o índice da listagem na API é eventualmente consistente), e a tela de detalhes mostra o nome/ícone da refeição (definidos pela API a partir do horário ou da refeição declarada no áudio ou na descrição da foto) e os alimentos, calorias e macros;
7. Em `REJECTED`, o modal mostra um toast amigável com o motivo, limpa a captura (foto e descrição), remove a query da refeição e invalida `['accounts']` para atualizar a cota;
8. Em `FAILED`, o modal mostra um erro de processamento, limpa a captura (foto e descrição), remove a query da refeição e invalida `['accounts']` (a API estorna a cota), permitindo tentar novamente.

### Fluxo de refeição por texto

1. No FAB da home, a opção **Texto** abre o `TextMealModal` (mesmo layout do `AddItemModal`, com `LimitedTextInput` de até 500 caracteres e o aviso de cota);
2. Ao tocar em "Registrar", `useCreateTextMeal` chama `MealsService.createFromText` → `POST /meals/text` com o `timeZone` do dispositivo (`getDeviceTimeZone`, compartilhado com `useCreateMeal`). A chamada é síncrona, com timeout de 35s no axios (o API Gateway corta em 30s, então o modal nunca fica preso no loader); o `CreateMealLoader` cobre o modal enquanto ela roda e fechar o modal fica bloqueado nesse intervalo;
3. No sucesso, a resposta já traz a refeição: o app grava `['meal', id]` no cache, insere a refeição direto na lista `['meals', dia]` (`insertMealIntoDayList`, sem refetch, porque o índice da listagem na API é eventualmente consistente e poderia voltar sem ela), atualiza a cota em `['accounts']` com a `mealQuota`/`dailyMealQuota` do `201` (sem refazer o `GET /me`), navega para `MealDetails` e fecha o modal (sem polling). Se a API descartou menções que não diziam o que era (`unidentifiedFoodsCount > 0`), um toast avisa e, quando a refeição ainda aceita itens (`canAddItems`), sugere completar em "Adicionar item";
4. `NO_FOOD_IDENTIFIED` e `RATE_LIMIT_EXCEEDED` mostram um toast dentro do modal e mantêm o texto para editar; `FREE_QUOTA_EXCEEDED` fecha o modal e leva para `Plans`; `DAILY_MEAL_LIMIT_REACHED` (Pro com 20 refeições no dia) fecha o modal com toast, sem levar para `Plans`; outros erros mostram um toast de erro e também mantêm o texto. Em qualquer erro, `['meals', hoje]` e `['accounts']` são invalidadas: se a API gravou a refeição mas a resposta se perdeu (rede, app em segundo plano), ela aparece na home e o usuário não reenvia o texto sem saber;
5. Texto sem nenhum alimento não consome cota; o horário da refeição é o do envio, e "no almoço comi…" só muda o nome e o ícone.

### Fluxo de adicionar item

1. Em `MealDetails`, o botão "Adicionar item" aparece no fim da lista só quando `GET /meals/{id}` devolve `canAddItems: true` (refeição `SUCCESS`, nas primeiras 24h e abaixo dos limites);
2. O `AddItemModal` recebe o texto (até 300 caracteres, via `LimitedTextInput`) e `useAddMealItems` chama `MealsService.addItems` → `POST /meals/{id}/items` (síncrono, sem polling);
3. No sucesso, a resposta substitui a query `['meal', id]`, que é buscada de novo (leitura consistente) e copia os itens para a refeição nas listas `['meals', ...]` da home, sem refetch da listagem (ver "Fluxo de remover item"). Depois o modal fecha e um toast confirma; se a API descartou itens por falta de vaga (`skippedFoodsCount > 0`) ou porque o texto não dizia qual alimento era (`unidentifiedFoodsCount > 0`, ex.: "alguma coisa no pote"), o toast avisa e sugere descrever com mais detalhes;
4. `NO_FOOD_IDENTIFIED` e `RATE_LIMIT_EXCEEDED` mostram um toast dentro do modal, que continua aberto; `MEAL_NOT_EDITABLE`, `MEAL_ITEM_LIMIT_REACHED`, `FREE_QUOTA_EXCEEDED` e `RESOURCE_NOT_FOUND` fecham o modal com toast. Em qualquer erro, `['meal', id]` é invalidada para atualizar `canAddItems`;
5. Adicionar item não consome cota, mas é bloqueado para Free sem cota restante; o limite diário do Pro não bloqueia.
6. Se `GET /meals/{id}` devolver `unidentified` (`DRINK`, `PACKAGED`, `COVERED` ou `OTHER`), o card `UnidentifiedHint` substitui o botão; o `AddItemModal` recebe a categoria (`hint`) e troca título, subtítulo e placeholder (cópia em `UnidentifiedHint/copy.ts`). A API zera `unidentified` depois da primeira adição, então o botão normal volta. Uma categoria que o app não conhece (API publicada antes do app) é ignorada por `isUnidentifiedKind`, e a tela mostra o botão normal.

### Fluxo de remover item e excluir refeição

1. Em `MealDetails`, cada item mostra um ícone de lixeira quando `GET /meals/{id}` devolve `canRemoveItems: true` (refeição `SUCCESS`, sem janela de tempo). A `key` da lista é o `id` do item;
2. Remover é otimista: `useRemoveMealItem` tira o item de `['meal', id]` e da refeição nas listas `['meals', ...]` antes de chamar `DELETE /meals/{id}/items/{itemId}`, e um toast "Item removido." com a ação "Desfazer" fica 5s na tela. Se a chamada falhar, o toast some e um toast de erro aparece (`MEAL_LAST_ITEM`, `MEAL_NOT_EDITABLE` e `RATE_LIMIT_EXCEEDED` têm cópia própria);
3. "Desfazer" espera a remoção terminar e chama `POST /meals/{id}/items/{itemId}/restore` (`useRestoreMealItem`), também otimista: o item volta na posição pela `order`. Se a remoção falhou, não há o que desfazer;
4. Remover, restaurar e adicionar item compartilham a `mutationKey` `['meal-items', mealId]` (`mealItemsCache.ts`). Só a última a terminar sincroniza: grava a resposta, busca `['meal', id]` de novo (a API lê com consistência forte) e copia os itens para as listas da home. A listagem não é buscada de novo porque o índice dela na API é eventualmente consistente e poderia trazer o item de volta;
5. No único item, a lixeira abre o `DeleteMealSheet` com texto próprio ("Esse é o único item da refeição…"), porque a API não deixa a refeição vazia;
6. "Excluir refeição" (no rodapé, só em refeições `SUCCESS`) abre o `DeleteMealSheet` (bottom sheet com "Manter" e "Sim, excluir"). `useDeleteMeal` chama `DELETE /meals/{id}` (`404` conta como sucesso), tira a refeição das listas `['meals', ...]`, fecha os toasts de "Desfazer" pendentes, volta para a tela anterior e mostra "Refeição excluída."; a query `['meal', id]` é removida quando a tela desmonta. Não há "Desfazer", e a cota do mês não é estornada.

### Fluxo de cadastro por e-mail

1. O usuário passa pelo onboarding (com o aceite dos termos) e cria a conta em `CreateAccountStep` → `POST /auth/sign-up`. A API cria um cadastro **pendente**, envia um código por e-mail e o app guarda a senha só em memória (`AuthContext`);
2. O app abre `ConfirmEmail`. A senha é aparada (`trim`) nos formulários de cadastro, login, redefinição e confirmação, antes da validação de tamanho (8 caracteres, exceto na confirmação, que só exige preenchimento) e da conferência de igualdade (o Cognito recusa espaço nas pontas). O código é enviado com a senha para `POST /auth/confirm-sign-up`: a API usa a senha para provar que quem confirma é quem criou o cadastro;
3. Se a senha bater, o app faz login automático e segue para a home com o onboarding concluído;
4. Se a API responder `passwordResetRequired: true` (senha diferente da do cadastro), a tela mostra "Por segurança, crie uma nova senha" e leva ao fluxo de esqueci a senha;
5. Login com uma conta ainda não confirmada (`403 EMAIL_NOT_CONFIRMED`) leva para `ConfirmEmail`, que reenvia o código automaticamente. Se o app foi reaberto e a senha não está mais em memória, a tela mostra um campo de senha acima do código.
6. Se o código não for confirmado e o dono do e-mail entrar com Google, a API descarta o cadastro pendente (o Google prova o e-mail, não quem preencheu o cadastro): pela tela de login ele cai no onboarding; se terminou o onboarding com o Google, valem os dados preenchidos nessa vez (`completeSocialOnboarding`).

### Planos e pagamento (billing)

A tela `Plans` consome a API de billing (gateway Asaas). O webhook é exclusivo da API — o app nunca fala com o gateway:

| Endpoint             | Auth | Uso no app                                                                       |
| -------------------- | ---- | -------------------------------------------------------------------------------- |
| `GET /billing/plans` | JWT  | Catálogo (preço, ciclo, features) — `staleTime: Infinity`                        |
| `POST /billing/trial` | JWT | Trial de 7 dias (1 por conta) → `{ trialEndsAt }`                                |
| `POST /billing/checkout` | JWT | Cria o checkout Asaas (ou devolve a fatura vencida) → `{ checkoutUrl, expiresAt, type }` |
| `POST /billing/cancel` | JWT | Cancela trial (local) ou assinatura (gateway)                                   |
| `GET /me`            | JWT  | Reflete `subscription` (plan, status, trialEndsAt, paidUntil) + `mealQuota` (mês) e `dailyMealQuota` (dia, só Pro) |

- **Web**: redirect na mesma aba — flag `nacal:checkout:pending` no `sessionStorage`, retorno em `/billing/return`, confirmação automática no `/me` (botão "Já paguei" como retry manual);
- **Native**: `WebBrowser.openAuthSessionAsync` + loop de confirmação no `/me`;
- **Pagamento pendente** (`PAST_DUE` com o Pro ainda na carência, conforme o `plan` do `/me`): a Home mostra a faixa `PastDueNotice` (borda laranja, sem dispensar) com "Não conseguimos cobrar a mensalidade no seu cartão." e o link "Pagar agora" para Planos (a API põe `PAST_DUE` também quando o cartão é recusado e o Asaas não avisa, via reconciliação horária); Planos mostra "Pagar agora" só com o ciclo atual, e a API devolve a fatura vencida da assinatura (`type: 'INVOICE'`) em vez de um checkout novo. No web, a fatura abre em outra aba (a janela é aberta no clique, antes da request, para não ser bloqueada) e o painel "Já paguei" aparece na hora; se a aba for bloqueada, cai no redirect na mesma aba. No PWA instalado no iOS (testado em dev em 2026-11-15), ao fechar a página do Asaas o app volta e atualiza sozinho para o Pro ativo, sem precisar do "Já paguei". Com o Pro já vencido (`PAST_DUE`, ou mensal `ACTIVE` com `plan: 'FREE'` no `/me`), a tela vira "Assinar agora" com seletor de ciclo e a API cancela a assinatura antiga antes do checkout novo;
- **`409 SUBSCRIPTION_ALREADY_ACTIVE`** (a API recusou criar outra assinatura): toast e recarga de `['accounts']`, para a tela mostrar a situação real;
- **Cota FREE**: estourou a 21ª refeição do mês → `403 FREE_QUOTA_EXCEEDED` → toast + navegação para `Plans`. A API conta só as refeições feitas no Free: quem volta do trial ou do Pro pago no meio do mês tem as 20 menos o que já usou no Free naquele mês;
- **Vencimento do Pro Anual**: `getYearlyExpiry` (`src/ui/utils`) lê `subscription` do `/me` (`ACTIVE` + `PRO_YEARLY` + `paidUntil`) e devolve `EXPIRING` (faltam 30 dias ou menos; `isUrgent` com 7 ou menos) ou `EXPIRED` (passou do dia do `paidUntil`; a API ainda responde `PRO` nos 3 dias de carência). O `YearlyExpiryNotice` aparece no topo da Home ("Seu Pro Anual vence em N dias." / "venceu em DD/MM/AAAA." + "Renovar", leva para Planos). Depois de vencido, a faixa da Home some sozinha após 7 dias (`YEARLY_EXPIRED_NOTICE_DAYS`) e tem um botão de dispensar, guardado no aparelho por data de vencimento (`YearlyExpiryNoticeStorage`, `@nacal:yearly-expiry-notice-dismissed`); antes de vencer não dá para dispensar. Perfil e Planos continuam mostrando o vencido sem prazo; o Perfil mostra "Vence em N dias (data)" ou "Venceu em data" e o botão vira "Renovar plano"; em Planos, o anual perto do vencimento ganha o aviso e o botão "Renovar — R$ 89,90/ano" (só o anual, sem seletor de ciclo) e o anual vencido vira o status `YEARLY_EXPIRED`, com seletor de ciclo e o anual pré-selecionado. Renovar antes do vencimento soma um ano ao vencimento atual (regra da API). Como a assinatura já está `ACTIVE` na renovação, a confirmação do pagamento só dá sucesso quando o `paidUntil` avança além do valor anterior, guardado junto da flag `nacal:checkout:pending` (`<timestamp>|<paidUntil>`);
- **Limite diário do Pro** (trial incluído): 20 refeições por dia, com o dia em `America/Sao_Paulo` → `429 DAILY_MEAL_LIMIT_REACHED` → foto, áudio e texto fecham o modal com toast ("Você chegou ao limite de 20 refeições de hoje…") e invalidam `['accounts']`. O `MealQuotaNotice` (no FAB e nos modais de foto, áudio e texto) mostra a cota do mês no Free e, no Pro, só aparece quando restam 5 refeições ou menos no dia; com a cota do dia ou do mês esgotada, o FAB desativa as opções de criação;
- `POST /billing/webhooks/asaas` (público) roda só na API e é a fonte da verdade da ativação.

## Pré-requisitos

- [Node.js 20 ou superior](https://nodejs.org/en/)
- [Yarn](https://yarnpkg.com/) (o projeto usa `yarn.lock`, não npm/pnpm)
- **Web**: nenhum extra (roda pelo Metro);
- **iOS**: [Xcode](https://developer.apple.com/xcode/) + CocoaPods (para `expo run:ios`);
- **Android**: [Android Studio](https://developer.android.com/studio) com SDK + emulador ou dispositivo (para `expo run:android`);
- **Backend**: uma instância da [NaCal API](https://github.com/nivaldoandrade/nacal-api) deployada na AWS, com o Cognito User Pool e o Client ID; ver [Variáveis de ambiente](#variáveis-de-ambiente).

## Passo a passo

### 1. Clone o repositório

```bash
git clone https://github.com/nivaldoandrade/nacal-app.git

cd nacal-app
```

### 2. Instale as dependências

```bash
yarn
```

> **Atenção:** o script `postinstall` roda o **patch-package** e aplica os patches de `patches/` (hoje 1 patch em `expo-modules-jsi`, que corrige o build iOS no Xcode 26.3/Swift 6.2). Não remova o `postinstall` nem edite `node_modules` à mão.

### 3. Configure as variáveis de ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o arquivo .env e preencha os valores
```

```env
EXPO_PUBLIC_API_URL=https://xxx.execute-api.sa-east-1.amazonaws.com
EXPO_PUBLIC_COGNITO_DOMAIN=https://xxxx.auth.sa-east-1.amazoncognito.com
EXPO_PUBLIC_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx

# Opcional: returnUrl do checkout web (deve bater com o allowlist APP_WEB_URL da API)
# EXPO_PUBLIC_WEB_URL=https://<ip-da-sua-maquina-na-lan>:8443
```

### 4. Inicie a aplicação

```bash
# Servidor de desenvolvimento (Metro)
yarn start

# Em outro terminal, escolha a plataforma:
yarn web      # navegador
yarn ios      # simulador/dispositivo iOS (expo run:ios)
yarn android  # emulador/dispositivo Android (expo run:android)
```

- **Web**: abre em `http://localhost:8081` (porta padrão do Metro). Para testar no celular (câmera e microfone exigem HTTPS), use um proxy HTTPS com certificado do mkcert; passo a passo em [Testar no celular em dev](docs/guide/06-plataformas-build-deploy.md#testar-no-celular-em-dev);
- **iOS/Android**: a primeira execução gera as pastas `ios/` e `android/` via prebuild (essas pastas são gitignored).

## Variáveis de ambiente

| Variável                        | Descrição                                                                           | Obrigatório |
| ------------------------------- | ----------------------------------------------------------------------------------- | ----------- |
| `EXPO_PUBLIC_API_URL`           | URL base da NaCal API                                                               | Sim         |
| `EXPO_PUBLIC_COGNITO_DOMAIN`    | Domínio do Cognito User Pool (ex.: `https://xxxx.auth.sa-east-1.amazoncognito.com`) | Sim         |
| `EXPO_PUBLIC_COGNITO_CLIENT_ID` | Client ID do aplicativo no User Pool                                                | Sim         |
| `EXPO_PUBLIC_WEB_URL`           | URL pública do app web usada como `returnUrl` do checkout — deve passar pelo allowlist `APP_WEB_URL` da API (fallback web: `window.location.origin`; fallback native: `makeRedirectUri`) | Não         |

**Regras importantes:**

- As `EXPO_PUBLIC_*` só podem ser lidas através de **listas explícitas de propriedades**: `src/app/config/env.ts` (validado com zod) e `useSocialAuth.ts`. Não faça leitura genérica de `process.env`: o Metro precisa inlinear estaticamente cada variável para o export web de produção;
- O `.env` é gitignored. Consulte o `.env.example` para a lista completa;
- Após alterar env vars, reinicie o Metro (`yarn start -c` para limpar cache).

## Comandos

```bash
# Dependências
yarn                    # instalar (roda patch-package no postinstall)

# Desenvolvimento
yarn start              # inicia o Metro
yarn web                # app no navegador
yarn ios                # build + run no iOS (expo run:ios)
yarn android            # build + run no Android (expo run:android)

# Web (produção)
yarn export:web         # export estático para dist/ (o postexport ajusta os assets)
yarn serve:web          # serve o dist/ localmente
yarn preview            # export + wrangler dev (Worker local)
yarn deploy             # deploy de produção no Cloudflare Workers

# Qualidade
yarn lint               # ESLint (expo lint): único check com script
npx tsc --noEmit        # typecheck (não há script dedicado)

# Nativo
npx expo prebuild --clean   # regenera pastas ios/ e android/

# Ícones e splash
python3 scripts/generate-icons.py   # ver scripts/README.md
```

Não há suíte de testes nem script de typecheck no projeto: `yarn lint` e `npx tsc --noEmit` são as verificações.

## Estrutura do código

```text
src/
├── app/                        # Lógica (alias @/app/*)
│   ├── config/
│   │   ├── env.ts              # validação zod das EXPO_PUBLIC_*
│   │   └── mealImage.ts        # limite de dimensão e qualidade JPEG
│   ├── contexts/
│   │   └── AuthContext/        # isSignedIn, shouldShowOnboarding, refresh
│   ├── errors/
│   ├── hooks/
│   │   ├── queries/            # useAccount, useListMealByDay, useGetMealById,
│   │   │                       # useGetPlans
│   │   ├── mutations/          # useCreateMeal, useCreateTextMeal, useUpdateGoal, useUpdateProfile,
│   │   │                       # useStartTrial, useCreateCheckout, useCancelSubscription
│   │   └── useSocialAuth.ts    # Google OAuth 2.0 + PKCE
│   ├── libs/
│   │   ├── AuthTokenManager.ts # persistência de tokens (AsyncStorage)
│   │   ├── queryClient.ts      # retry: false
│   │   ├── sonner.ts           # platform-split de toast (web/native)
│   │   ├── getCheckoutReturnUrl.ts  # returnUrl do checkout Asaas
│   │   ├── getDeviceTimeZone.ts  # fuso IANA do aparelho (expo-localization → Intl)
│   │   ├── getFileInfo.ts      # normalização de imagem e MIME
│   │   └── getMealRejectionMessage.ts  # copy de REJECTED
│   ├── navigation/             # RootStack, AuthStack, AppStack, OnboardingStack
│   ├── services/               # Service (axios + interceptor 401)
│   │                           # AuthService, AccountsService,
│   │                           # MealsService, GoalService, BillingService
│   ├── types/                  # Meal, Food, Subscription, ...
│   └── utils/
│
└── ui/                         # Apresentação (alias @/ui/*)
    ├── App.tsx
    ├── components/             # Button, Input, FormGroup, MacroRainbow,
    │                           # PhotoModal, AudioModal, TextMealModal, LimitedTextInput, DesktopGate, ...
    ├── screens/
    │   ├── welcome/            # index.tsx · styles.ts
    │   ├── onboarding/         # steps/ · context/ · schema.ts · use*.ts
    │   ├── forgotPassword/
    │   ├── home/               # components/ (WeekCalendar, CurrentGoal, Fab, ...)
    │   ├── mealDetails/
    │   ├── editGoals/
    │   ├── profile/            # ajustes: ProfileCard, PlanSection, AccountSection, DeleteAccountSheet, ...
    │   ├── editProfile/        # formulário do perfil (schema.ts, BirthDateField)
    │   ├── plans/               # index.tsx · styles.ts · usePlansScreen.ts · components/
    │   └── connectionError/     # falha ao carregar a conta na abertura do app (index.tsx · styles.ts)
    ├── hooks/
    ├── styles/
    └── utils/
```

### Convenções por feature (pasta de tela/componente)

- `index.tsx`: componente da tela;
- `styles.ts`: estilos (StyleSheet);
- `use*.ts`: hook de dados/comportamento da tela;
- `schema.ts`: schemas zod pareados com react-hook-form (quando há formulário);
- `components/`: subcomponentes locais da tela.

### Regras de lint (`eslint.config.js`)

- Interfaces com prefixo **`I`** (`IFoo`), aspas simples, ponto e vírgula, trailing comma sempre em múltiplas linhas, `curly: all`, `eqeqeq` e `no-console: warn`.

### Convenções de dados

- Meal queries usam `staleTime: Infinity`; o refresh é manual (pull-to-refresh), exceto o polling de status em `useGetMealById` (com backoff e limite de 3 min);
- O polling só roda em `UPLOADING`, `QUEUED` e `PROCESSING`; `SUCCESS`, `REJECTED` e `FAILED` são terminais;
- `queryClient` roda com `retry: false`;
- Toasts sempre importados de `@/app/libs/sonner` (split de plataforma).

## Tecnologias

### App

- [Expo SDK 57](https://docs.expo.dev/) / [React Native 0.86](https://reactnative.dev/) / React 19;
- TypeScript (strict);
- [React Navigation 7](https://reactnavigation.org/) (native-stack);
- [TanStack Query 5](https://tanstack.com/query): cache e mutações;
- [react-hook-form](https://react-hook-form.com/) + [Zod](https://zod.dev/): formulários e validação;
- [Axios](https://axios-http.com/): client HTTP com interceptor de refresh;
- Expo modules: `camera`, `audio`, `video`, `auth-session`, `crypto`, `file-system`, `font`, `image-manipulator`, `localization`, `splash-screen`, `web-browser`, `linear-gradient`;
- `react-native-reanimated` 4 + `react-native-worklets`: animações;
- `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `react-native-keyboard-controller`;
- `@gorhom/bottom-sheet`;
- `@expo-google-fonts/host-grotesk`: tipografia;
- `lucide-react-native`: ícones;
- `sonner` / `sonner-native`: toasts;
- `patch-package`: patches sobre `node_modules`.

## Design

A identidade do NaCal é definida em [`DESIGN.md`](./DESIGN.md), fontes de verdade de tokens e componentes:

- **Marca**: wordmark **NaCal** com traço de destaque lime (`#D2F676`);
- **Tipografia**: Host Grotesk (300/400/500/600);
- **Paleta**: família lime como acento, cinzas neutros, preto/branco e cores reservadas para macros: tomate = calorias, teal = proteínas, amarelo = carboidratos, laranja = gorduras;
- **Componente assinatura**: **MacroRainbow**, progresso dos macros em uma única visão;
- **Estilo**: interface clara, voz amigável e acolhedora em pt-BR.

## Web e PWA

```bash
yarn export:web   # gera o build estático em dist/
yarn serve:web    # serve dist/ localmente (npx serve dist)
```

- O bundler é o **Metro** com `web.output: "single"` (aplicativo de página única);
- O `public/` traz manifest, ícones 192/512/maskable, apple-touch-icon e splash para o app ser **instalável como PWA**;
- `DesktopGate` bloqueia viewports com mais de **480px** no web (o produto é mobile-first); ao redimensionar para largura desktop, um aviso é exibido no lugar do app;
- Ícones e splash são regenerados por `python3 scripts/generate-icons.py`; ver [`scripts/README.md`](./scripts/README.md).

### Cloudflare Workers

O deploy de produção usa o Worker `nacal-app` em `app.nacal.app`:

- **Deploy**: `yarn deploy` (executa `scripts/deploy-prod.mjs`);
- O script injeta as envs públicas de produção, roda `check-web-env.mjs`, gera `dist/`, move assets de `assets/node_modules` para `assets/vendor` e executa `wrangler deploy`;
- `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_COGNITO_CLIENT_ID`, `EXPO_PUBLIC_COGNITO_DOMAIN` e `EXPO_PUBLIC_WEB_URL` são públicas e ficam no script/config;
- O check de ambiente falha o build se faltar variável ou se alguma URL apontar para localhost, LAN, `nafoodiary` ou `execute-api`;
- O SPA fallback é feito por `assets.not_found_handling: "single-page-application"` em `wrangler.jsonc`;
- O custom domain `app.nacal.app` é configurado em `wrangler.jsonc` (`routes` com `custom_domain: true`);
- Headers de segurança e cache ficam em `public/_headers` (copiado para `dist/`): `X-Frame-Options: DENY` (anti-clickjacking), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (câmera e microfone só no próprio app), cache imutável de 1 ano para `/_expo/static/*` e `/assets/*` e revalidação do `index.html`;
- Para conferir depois do deploy: `curl -I https://app.nacal.app`.

## Documentação relacionada

| Documento                                                | Conteúdo                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Guia do app](docs/guide/README.md)                      | Guia para devs com diagramas: arquitetura, sessão, cache, erros, plataformas e um fluxo por funcionalidade |
| [`PRODUCT.md`](./PRODUCT.md)                             | Plataforma, usuários, capacidades, restrições e princípios do produto    |
| [`DESIGN.md`](./DESIGN.md)                               | Design system: cores, tipografia, layout, componentes e regras nomeadas  |
| [`AGENTS.md`](./AGENTS.md)                               | Convenções do código, comandos e gotchas (o `CLAUDE.md` aponta para ele) |
| [`scripts/README.md`](./scripts/README.md)               | Geração de ícones e arte de splash                                       |
| [NaCal API](https://github.com/nivaldoandrade/nacal-api) | Backend serverless consumido pelo app (auth, perfil, metas, refeições e billing)     |

## Troubleshooting

### `yarn` falha ou o `postinstall` não roda
- Verifique se o script `postinstall` (`patch-package`) está intacto no `package.json`;
- Os patches em `patches/` são obrigatórias (hoje `expo-modules-jsi+57.0.7.patch`); nunca edite `node_modules` à mão;
- Rode `yarn` novamente na raiz do projeto.

### Build iOS falha no Xcode 26.3 / Swift 6.2
- É o bug upstream corrigido pelo patch (expo/expo#49214, `SWIFT_RETURNS_RETAINED` em `RuntimeScheduler.h`);
- Garanta que o patch foi aplicado (`yarn` + `patches/` presente) e **não** o remova;
- Depois, `npx expo prebuild --clean` e rode `yarn ios` de novo.

### Variáveis de ambiente não sobem no build web de produção
- `EXPO_PUBLIC_*` precisa estar numa **lista explícita de propriedades** (`src/app/config/env.ts` ou `useSocialAuth.ts`); leitura genérica de `process.env` não é inlineada pelo Metro;
- Confirme que o `.env` está preenchido e reinicie o Metro com cache limpo: `yarn start -c`;
- Veja a tabela em [Variáveis de ambiente](#variáveis-de-ambiente).

### Pastas `ios/` ou `android/` não existem ou estão desatualizadas
- Ambas são gitignored e regeneradas pelo prebuild;
- Rode `npx expo prebuild --clean` e depois `yarn ios` / `yarn android`.

### Login com Google não abre (ou não força o seletor de contas)
- Verifique `EXPO_PUBLIC_COGNITO_DOMAIN` e `EXPO_PUBLIC_COGNITO_CLIENT_ID` no `.env`;
- O scheme do app é `nacal` (definido no `app.json`); confirme o callback configurado no Cognito;
- O fluxo é Authorization Code + PKCE (`useSocialAuth.ts`); veja também o fluxo OAuth na documentação da API.

### Refeição fica em `PROCESSING` (ou nunca atualiza)
- O status é acompanhado pelo `useGetMealById` no modal de criação (2 s nos primeiros 20 s, depois com backoff até 10 s, por até 3 min) e na tela de detalhes (a cada 2 s);
- Na home, o refresh é manual: use o pull-to-refresh (`staleTime: Infinity`);
- O polling termina em `SUCCESS`, `REJECTED` ou `FAILED`; se ficar em `FAILED`, veja os logs da Lambda `processMeal` na API.

### Refeição aparece no dia errado (ou some do dia)
- O dia pedido em `GET /meals?date=` e as chaves `['meals', YYYY-MM-DD]` usam a **data local** do aparelho (`toLocalIsoDate` em `src/app/utils/`), nunca `toISOString()`: em UTC, refeições registradas depois das 21h no Brasil cairiam no dia seguinte;
- A API grava o dia da refeição no fuso enviado no `create-meal` (fallback `America/Sao_Paulo`); app e API precisam concordar nessa regra.
- A hora exibida na home usa o `timeZone` devolvido pelo `GET /meals` (o fuso do registro), não o fuso atual do aparelho: uma refeição feita em viagem continua com a hora de onde foi registrada. Sem `timeZone` (ou com um fuso inválido), cai no fuso do aparelho.

### Refeição rejeitada (`REJECTED`)
- É uma rejeição esperada: o arquivo é inválido, a foto não tem comida/bebida ou o áudio não tem fala/alimentos;
- O modal mostra uma mensagem amigável e limpa a captura; a cota é atualizada via invalidação de `['accounts']`;
- Motivos retornados pela API: `INVALID_FILE`, `NOT_A_MEAL` e `NO_FOOD_DETECTED`;
- `REJECTED` não abre a tela de detalhes e não deve ser tratado como erro de infraestrutura.

### Toasts não aparecem
- Importe sempre de `@/app/libs/sonner`: o módulo faz split de plataforma (`sonner` na web, `sonner-native` no nativo);
- Importar `sonner` diretamente no nativo (ou `sonner-native` na web) não renderiza.

### Tela branca/bloqueada no navegador em tela larga
- É o `DesktopGate` agindo por design: viewports acima de **480px** são bloqueados (produto mobile-first);
- Use as DevTools responsivas (largura ≤ 480px) para testar o web.

### Typecheck não roda com `yarn`
- Não há script de typecheck no `package.json`; rode manualmente: `npx tsc --noEmit`.

### `yarn lint` acusa erros
- Rode `yarn lint` e corrija; as regras mais comuns são aspas simples, ponto e vírgula, trailing comma em múltiplas linhas e interfaces com prefixo `I`.

## Licença

[MIT](./LICENSE)
