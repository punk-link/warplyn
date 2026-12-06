---
description: "Instale o Warplyn, conecte a assistência opcional de IA e revise uma primeira proposta de alteração no seu próprio texto."
prev:
  text: "Índice do guia"
  link: "/pt-BR/"
next:
  text: "Instalar o Warplyn"
  link: "/pt-BR/installation"
---

# Sua primeira revisão com IA

Escolha um trecho que você escreveu e algo que queira melhorar. No Warplyn, dá para escrever sem IA. Este guia mostra como conectar um provedor, pedir uma revisão e avaliar as sugestões.

## Instale o Warplyn

Siga [Instalar o Warplyn](installation.md) para Windows ou Linux. Baixe o instalador na página oficial de lançamentos. Os instaladores do Windows não têm assinatura digital; leia a explicação no guia de instalação antes de prosseguir após um aviso.

## Comece sem IA {#start-without-ai}

Na **Biblioteca de artigos**, escolha **Novo artigo** e cole um trecho que você escreveu. Dê um nome ao *artigo*. Você também pode [carregar um artigo de um arquivo](article-files.md).

Enquanto você escreve, o Warplyn atualiza um ponto de recuperação do *rascunho*. Escolha **Salvar versão** quando quiser guardar um estado específico no *histórico de versões*. O ponto de recuperação ajuda a retomar o trabalho em andamento; as *versões* salvas permitem voltar a textos anteriores. Os dois funcionam sem conectar a IA.

## Conecte a assistência opcional de IA {#connect-optional-ai-assistance}

O Warplyn é gratuito. Para usar IA, você o conecta a um serviço separado, chamado provedor. A conexão por API permite que o Warplyn peça ajuda diretamente a esse serviço, sem você precisar copiar texto para o assistente no navegador. Essas solicitações precisam de internet.

### Sua primeira conexão com um provedor de IA

Para a primeira revisão, basta um provedor e um modelo. Os passos abaixo usam a OpenAI como exemplo concreto; você pode escolher outro provedor compatível. Deixe o Perfil de estilo, as Habilidades e os modelos por tarefa para depois. Não é preciso programar nem usar o terminal.

1. **Abra uma conta de API.** Se você já tem acesso à API de um provedor compatível, use essa conta. Caso contrário, entre ou crie uma conta na [plataforma de API da OpenAI](https://platform.openai.com/). Você não precisa de contas em vários serviços.
2. **Confira os custos antes de enviar texto.** Abra o [faturamento da API](https://platform.openai.com/account/billing/overview) e confira os créditos disponíveis, os preços atuais e os requisitos de pagamento. Uma assinatura do assistente online pode não incluir a API; veja se o seu plano oferece créditos que precisam ser ativados. Se houver essa opção, defina um limite baixo de gastos ou um alerta. O Warplyn não impõe esse limite. Veja [Custos dos provedores de IA](provider-costs.md).
3. **Crie uma chave de API.** Abra [Chaves de API](https://platform.openai.com/api-keys) e crie uma chave. Ela é um código de acesso privado, não a senha da sua conta. Copie-a para o próximo passo. Não cole a chave em um artigo nem em uma mensagem ao assistente.
4. **Conecte no Warplyn.** Abra **Configurações** → **Assistente de IA** → **Adicione uma chave de API**. Escolha o mesmo provedor, dê um nome à conexão e insira a chave.
5. **Escolha o primeiro modelo.** Selecione **Atualizar modelos** e depois um **Modelo padrão**. Com a OpenAI, comece pelo **GPT-6 Luna**, se ele aparecer na lista da sua conta ([detalhes e preço atual](https://developers.openai.com/api/docs/models/gpt-6-luna)). Com outro provedor, escolha um modelo de texto de custo parecido. Teste uma revisão curta antes de pagar por um modelo mais potente. A disponibilidade e as operações aceitas variam por modelo.

Uma chave de API, por si só, não garante que o faturamento ou o acesso a um modelo estejam habilitados. Se uma solicitação falhar, confira primeiro esses dois pontos na conta do provedor. Para testes de conexão, chaveiro do Linux e outras opções, veja [Provedores e modelos de IA](providers.md).

As solicitações de IA enviam o texto e o contexto necessários ao provedor escolhido, mesmo que os artigos estejam salvos localmente. Leia o aviso no campo de entrada antes de enviar textos confidenciais. Você pode continuar escrevendo enquanto resolve problemas de configuração.

## Peça uma revisão específica {#ask-for-one-focused-revision}

Abra seu *artigo* e selecione um trecho curto. No campo de mensagem, descreva o que deve melhorar e o que precisa ser mantido. Para "O rio ao entardecer", por exemplo:

> Melhore a fluidez, mantendo o ponto de vista da Ana e o clima tranquilo. Não acrescente acontecimentos.

Adapte a solicitação ao seu texto e escolha **Enviar solicitação editorial**. Em uma solicitação com seleção, o Warplyn envia o trecho escolhido e até 500 caracteres de cada lado como contexto somente para leitura. Somente o trecho selecionado pode ser substituído. Consulte [Assistente editorial](editorial-assistant.md) para entender o alcance das solicitações e a privacidade.

Você não precisa de um Perfil de estilo nem de uma *habilidade* personalizada nesta primeira sessão.

## Compare e decida

Abra **Revisão da proposta** no resultado concluído. Compare **Original** e **Proposto**. Escolha **Aceitar** ou **Rejeitar** para cada alteração e edite o texto proposto se necessário. Se o Warplyn não conseguir separar uma *proposta* com segurança, revise-a por inteiro.

Escolha **Aplicar** depois de decidir sobre cada alteração. O texto aceito cria uma nova *versão*. Se rejeitar todas as alterações, o *artigo* não muda e nenhuma *versão* é criada. Abrir uma proposta ou marcar uma decisão, por si só, não altera o texto.

Para acompanhar o processo com capturas de tela, siga [Revisar um artigo com IA e conferir cada alteração](revise-an-article-with-ai.md).

## Guarde o resultado e teste outro trecho

Abra o **Histórico de versões** para consultar as versões salvas. Restaurar uma versão anterior adiciona outra *versão* e preserva o histórico entre elas. Configure [backups](backups-and-recovery.md) para proteger o espaço de trabalho caso o dispositivo seja perdido ou pare de funcionar.

Se a proposta não refletir o que você queria, rejeite ou peça outra revisão com uma instrução mais precisa. Pedidos que falham ou são cancelados não mudam o *artigo*. Se você salvar outra versão e a proposta ficar desatualizada, peça uma nova.

Se você repetir as mesmas instruções, [crie um fluxo editorial pessoal](personal-editor.md). Comece com uma preferência ou uma nota para um trecho. Acrescente *habilidades* reutilizáveis quando um procedimento for útil em vários artigos.
