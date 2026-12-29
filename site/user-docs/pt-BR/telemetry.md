---
description: "Saiba quais dados de diagnóstico e uso o Warplyn compartilha, o que permanece privado e como desativar o compartilhamento em Configurações."
---

# Compartilhar dados de diagnóstico e uso

Se você ativar o compartilhamento, o aplicativo para Windows ou Linux envia dados sobre o funcionamento e o uso do Warplyn ao PostHog Cloud, na Virgínia (Estados Unidos). Os eventos são associados a um identificador pseudônimo. Por padrão, ele fica desativado. Ative-o para nos ajudar a entender sua experiência e melhorar o Warplyn. Você pode alterar sua escolha em **Configurações** → **Em geral** → **Privacidade e diagnóstico**.

Ao desativar o compartilhamento, o Warplyn para de coletar dados e apaga do dispositivo os eventos que ainda não foram enviados e o ID de telemetria. Se você voltar a compartilhar dados, o Warplyn gera outro ID. Os eventos já enviados continuam registrados.

Os eventos pendentes ficam no perfil local do aplicativo para que o Warplyn possa tentar enviá-los novamente quando a conexão voltar. Eventos com mais de 24 horas são descartados na próxima verificação da fila pelo aplicativo. Desativar o compartilhamento remove a fila.

[![Configurações de privacidade e diagnóstico mostrando o controle de compartilhamento e os controles do ID de telemetria, com o ID oculto.](/images/diagnostic-and-usage-data.png)](/images/diagnostic-and-usage-data.png)

*Configurações de privacidade e diagnóstico no aplicativo desktop.*

## Dados coletados pelo Warplyn

Os eventos abrangem:

- Os identificadores do provedor e do modelo configurados também são compartilhados após operações de IA bem-sucedidas, somente se o compartilhamento estava ativado antes da operação e continua ativado na conclusão. O uso do Assistente e da geração de texto é registrado separadamente. Esses eventos não incluem instruções, texto gerado, contagens de tokens nem identificadores de artigos ou solicitações.
- verificações de conexão concluídas ou com falha, sem nomes de conexão nem detalhes do provedor
- inicializações do aplicativo e categorias seguras de falha na inicialização, no renderer ou em processos filhos
- operações e etapas de IA concluídas, com falha ou canceladas, incluindo a categoria da falha e o status HTTP quando disponível
- o resultado de cada execução do Assistente, o tipo de resultado salvo, o número de buscas sem ações disponíveis, a quantidade de etapas e a duração da execução e de suas etapas
- revisões explícitas de *propostas* e pontos de verificação de *rascunhos* agregados
- resultados de cópias de segurança e recuperações

Os eventos não incluem texto de *artigos*, instruções, respostas de IA nem chaves de API.

::: details Outros campos dos eventos
Cada evento inclui uma origem de análise do desktop, versão do esquema, versão do aplicativo, plataforma, arquitetura, versão do sistema operacional e data e hora. Os campos específicos do evento se limitam a categorias conhecidas, contadores não negativos ou durações limitadas.

Os eventos de operações e etapas de IA podem incluir um ID aleatório que relaciona eventos da mesma operação. Esse ID é separado dos IDs de artigos e solicitações.

Os eventos não incluem IDs ou títulos de *artigos* ou *versões salvas*, valores de variáveis de ambiente, caminhos de arquivos, URLs, erros brutos, detalhes de encerramento de processos nem corpos de solicitações e respostas.
:::

## Solicitar exclusão

Para solicitar acesso, correção ou outro atendimento relacionado à privacidade, consulte [Solicitações de dados](data-request.md).

1. Em **Configurações** → **Em geral** → **Privacidade e diagnóstico**, selecione **Copiar ID**.
2. Envie o ID para [kirill.taran@punk.link](mailto:kirill.taran@punk.link) e solicite a exclusão.
3. Desative **Compartilhe dados de diagnóstico e uso**.

Copie o ID antes de desativar o compartilhamento. A desativação apaga o ID do dispositivo. O responsável pelo projeto exclui o registro pseudônimo correspondente e confirma por e-mail.

## Análise de uso do site {#website-analytics}

As páginas iniciais e de planos usam o PostHog para medir visitas, origens das visitas e campanhas e cliques em links de download. Os eventos de download do PostHog incluem a localização do botão na página. O Google Analytics também registra um evento `download_clicked` quando alguém abre o link para a versão mais recente na página inicial, na página de planos ou no guia do usuário. Esses cliques não confirmam que houve download ou instalação.

O rastreamento do PostHog no site não usa cookies nem armazenamento do navegador, não cria perfis de pessoas e não registra reproduções de sessões nem atividade geral de cliques. O PostHog estima visitantes usando um hash gerado pelo servidor. Os eventos do site são separados dos IDs de telemetria do desktop, e a opção de compartilhamento no desktop não controla o rastreamento do site.

As páginas iniciais e o guia do usuário também usam o Google Analytics, que pode usar cookies para medir visitas e fontes de tráfego. O Google Analytics e o rastreamento do PostHog são desativados quando o navegador envia Do Not Track ou Global Privacy Control. O comportamento sem cookies descrito acima se aplica ao PostHog.
