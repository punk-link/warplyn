---
description: "Instale o Warplyn, conecte a assistência opcional de IA e revise uma primeira proposta de alteração no seu próprio texto."
prev:
  text: "Índice do guia"
  link: "/"
next:
  text: "Instalar o Warplyn"
  link: "/installation"
---

# Faça sua primeira revisão útil

Comece com um trecho que você escreveu e algo que queira melhorar. É possível escrever no Warplyn sem IA. Para esta primeira sessão editorial, conecte um provedor compatível e revise uma proposta.

## Instale o Warplyn

Siga [Instalar o Warplyn](installation.md) para Windows ou Linux. Baixe o instalador na página oficial de lançamentos. Os instaladores do Windows não têm assinatura digital; leia a explicação no guia de instalação antes de prosseguir após um aviso.

## Comece sem IA {#start-without-ai}

Na **Biblioteca de artigos**, escolha **Novo artigo** e cole um trecho que você escreveu. Dê um nome ao *artigo*. Você também pode [carregar um artigo de um arquivo](article-files.md).

O Warplyn salva um ponto de verificação recuperável do *rascunho* enquanto você escreve. Escolha **Salvar versão** para guardar um estado no *histórico de versões*. O ponto de verificação e a *versão* salva têm funções diferentes. Você pode continuar escrevendo sem conectar um modelo.

## Conecte a assistência opcional de IA

Você precisa de acesso à internet e de uma conta com acesso à API em um provedor compatível. As cobranças da API podem ser separadas da assinatura de chat. Leia [Custos dos provedores de IA](provider-costs.md) antes de enviar solicitações.

Abra **Configurações** → **Assistente de IA**. Escolha **Adicione uma chave de API**, selecione o provedor, dê um nome à conexão e informe a chave de API privada fornecida por ele. Atualize a lista de modelos disponíveis e escolha um **Modelo padrão**. O guia [Provedores e modelos de IA](providers.md) explica como verificar a conexão, os requisitos do chaveiro do Linux e a opção de variável de ambiente.

Quando você pede ajuda à IA, o texto e o contexto relevantes são enviados ao provedor. O armazenamento local não torna local uma solicitação de IA. Confira o aviso no campo de mensagem antes de enviar um texto confidencial.

Se a configuração falhar, verifique a conexão e o acesso à API usando o guia do provedor. Você pode voltar a escrever enquanto resolve o problema.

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

Um primeiro resultado útil é uma alteração que você analisou e decidiu manter. Se a proposta não corresponde ao que você queria, rejeite-a ou faça outro pedido com uma orientação mais específica. Uma solicitação com falha ou cancelada não altera o *artigo*. Se outra versão tornar uma proposta desatualizada, peça uma nova.

Se você repetir as mesmas instruções, [crie um fluxo editorial pessoal](personal-editor.md). Comece com uma preferência ou uma nota para um trecho. Acrescente *habilidades* reutilizáveis quando um procedimento for útil em vários artigos.
