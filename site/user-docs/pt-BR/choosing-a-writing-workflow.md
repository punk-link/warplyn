---
description: "Compare fluxos de escrita com um cálculo reproduzível dos custos da API."
---

# Escolha suas ferramentas de escrita

Para revisões ocasionais, seu editor e um chat de IA podem bastar, se você não se importar em copiar trechos e comparar respostas à mão. Um assistente por assinatura pode valer a pena se os recursos, a praticidade e a forma de cobrança atenderem ao que você precisa. O Warplyn reúne propostas, versões salvas e instruções no mesmo lugar em que você escreve. É preciso instalar o aplicativo e conectar um provedor para usar a IA.

Essas opções se sobrepõem. Este guia não afirma que outras ferramentas não tenham histórico, personalização ou controle editorial. Antes de trocar, compare-as usando seus próprios trechos e tarefas recorrentes.

## Um exemplo de custo reproduzível {#a-reproducible-cost-example}

Preços consultados em 3 de dezembro de 2026. Em dólares americanos. Cálculo ilustrativo, não baseado em uma sessão medida do Warplyn nem uma recomendação de modelo.

Imagine que você escreva um *artigo* de cerca de 3.000 caracteres por semana. Você faz de 8 a 10 revisões ao longo de 3 ou 4 pedidos ao Assistente sobre o artigo inteiro. Em quatro semanas, são quatro artigos e de 12 a 16 pedidos.

Para o cálculo, consideramos 4.000 tokens de entrada e 1.000 de saída por pedido, contando todas as chamadas ao modelo necessárias. São quantidades de exemplo, não consumo medido nem uma conversão dos 3.000 caracteres. A entrada inclui instruções, texto, histórico da conversa e outros dados de contexto. Tokens são unidades de texto, não palavras. Cada revisão não exige um pedido separado, e um pedido pode envolver várias chamadas ao modelo.

Com as tarifas Standard publicadas do [OpenAI GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), de US$ 0,10 por milhão de tokens de entrada sem cache e US$ 0,50 por milhão de tokens de saída:

| Componente | Cálculo | Custo |
| --- | --- | --- |
| Entrada | 12–16 × 4.000 ÷ 1.000.000 × US$ 0,10 | US$ 0,0048–0,0064 |
| Saída | 12–16 × 1.000 ÷ 1.000.000 × US$ 0,50 | US$ 0,006–0,008 |
| Total de tokens do modelo | Entrada + saída | US$ 0,0108–0,0144 |

Com essas quantidades e tarifas, os tokens de quatro artigos em quatro semanas custam cerca de 1,1 a 1,4 centavo de dólar. Em 52 semanas, 52 artigos e de 156 a 208 pedidos custam cerca de US$ 0,14–0,19. São estimativas de edição, não medições desse processo nem preços para gerar um artigo. Textos mais longos, mais contexto e mais pedidos aumentam o consumo. Um pedido pode trazer várias sugestões úteis ou nenhuma que você queira manter.

O cálculo usa tarifas padrão de texto, sem descontos de cache ou processamento em lote. A quantidade de saída usada no cálculo inclui tokens de raciocínio faturados, além da resposta visível. Ele não inclui impostos, conversão de moeda, pagamentos mínimos ao provedor, ferramentas como busca na web, novas tentativas, chamadas adicionais, adicionais por região ou nível de processamento e outras cobranças. Confira a disponibilidade e os preços atuais antes de escolher um modelo. Essas tarifas ilustram o cálculo, mas não indicam se uma revisão será boa para sua tarefa.

Substitua a quantidade de solicitações, os tokens e as tarifas pelos seus próprios valores. Solicitações frequentes, contexto mais longo ou modelos mais caros podem custar mais do que uma assinatura. O Warplyn não exige assinatura, mas uma chave de API não reduz os preços cobrados pelo provedor.

## Referências de preços de assinatura

Em 3 de dezembro de 2026, o [Grammarly Pro](https://support.grammarly.com/hc/en-us/articles/115000090011-How-much-does-Grammarly-Pro-cost) listava US$ 30 por mês ou US$ 144 por ano, o equivalente a US$ 12 por mês. [Sudowrite Hobby & Student](https://feedback.sudowrite.com/en/help/articles/2690807-what-plans-are-available) listava US$ 19 por mês ou US$ 10 por mês no pagamento anual. Os preços anuais exigem compromisso por um ano. Os preços regionais e os impostos podem variar.

Esses valores servem como referência, não representam pacotes de recursos equivalentes. Compare as tarefas incluídas, os limites de uso, a praticidade e os resultados. Uma estimativa baixa de tokens, por si só, não prova que a troca economize dinheiro ou produza textos comparáveis.

## Teste primeiro com um trecho

Veja [Gaste menos com edição por IA](reduce-ai-costs.md) para aprender a fazer solicitações específicas, dar orientações concisas e comparar modelos.

Configure os controles de orçamento disponíveis no provedor, peça uma revisão específica e confira o uso na conta do provedor antes de ampliar o trabalho. O Warplyn não impõe limites de gastos do provedor. Consulte também [Custos dos provedores](provider-costs.md) e [Configurar um provedor](providers.md).
