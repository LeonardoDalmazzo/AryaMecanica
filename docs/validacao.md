# Auditoria do redesign industrial

Base local `develop` em `fcf0a00`. Trabalho em `feature/redesign-industrial-premium`. Avaliação local em 17 de dezembro de 2026.

## Diagnóstico e decisões

A estrutura anterior concentrava a Home em uma folha de estilos e um script global, repetia navegação e dados de contato, apresentava os serviços em lista e iniciava o vídeo perto da área visível. A página de marcas dependia dos recursos da Home. Não havia uma suíte de navegador no projeto.

A nova composição usa a Yamaha R1 recortada do acervo sobre a foto da oficina e faixas diagonais. A imagem dá escala ao título sem cobrir o texto. A área clara da galeria separa seis registros reais dos painéis técnicos escuros. A área laranja concentra agendamento, endereço, horários e rota. Os sete serviços levam a mensagens específicas. O leva e traz permanece identificado como indicação de terceiros sem vínculo. Não foram adicionadas avaliações, preços ou credenciais.

Os componentes estáticos compartilhados mantêm as duas rotas acessíveis sem JavaScript. A arquitetura de referência orientou a divisão de estilos, composição e testes. O material visual e os dados comerciais vêm da Aryá. Não foram identificados IDs de GA4, GTM, Ads, Pixel, código de consentimento ou verificação no HTML anterior. O PHP mantém a sessão técnica do contato.

## Capturas integrais

| Rota | Desktop 1440 × 900 | Celular 390 × 844 |
| --- | --- | --- |
| Home | [Abrir PNG](screenshots/home-1440x900.png) | [Abrir PNG](screenshots/home-390x844.png) |
| Marcas | [Abrir PNG](screenshots/marcas-1440x900.png) | [Abrir PNG](screenshots/marcas-390x844.png) |

As dimensões indicam o viewport. Os PNGs incluem todo o documento, com movimento reduzido e imagens carregadas após percorrer as seções.

## Ajustes após a revisão visual

- Em 320 px, a soma das larguras do logo, CTA, botão e espaços superava a largura útil. O CTA compacto e a linha flexível sem quebra mantêm o menu ao lado da marca.
- A sombra da moto cobria o indicador. O controle passou a ter camada própria e a moto recebeu mais espaço inferior.
- A faixa tinha extensão fixa menor que algumas telas. Dois grupos com largura mínima de uma tela mantêm a continuidade durante o deslocamento ligado à rolagem. O movimento é desativado com redução de animações.
- A abertura do menu libera a visibilidade imediatamente para o primeiro link receber foco. A saída continua animada.
- O conteúdo da galeria e a foto da oficina têm espaço reservado. O carregamento se aproxima do momento de uso. O vídeo é solicitado por ação do visitante. A versão de exibição silenciosa tem 7.678.771 bytes, contra 67.291.613 bytes do original preservado.
- As imagens foram transcodificadas a partir das matrizes da própria Aryá no histórico `a56ec28`. A moto de 2.000 px originou quatro variantes. A marca usa o PNG original e uma redução WebP de 192 px com codificação sem perdas.

## Validações realizadas

- Playwright em Chrome e WebKit nas duas rotas, nas larguras de 320, 360, 375, 390, 412, 768, 1024, 1280, 1440, 1920 e 2560 px. Inspeção visual de ambas as páginas em Chrome, verificação de largura, posição do menu, imagens e cobertura da faixa. Sem overflow horizontal detectado.
- Fluxos em desktop e celular com e sem JavaScript, menu, foco, Escape, carrossel, sete serviços, FAQ, seis fotos, oito listas de modelos, mensagens do WhatsApp e oito eventos locais. Foram conferidos 56 destinos distintos. Sem erros de console na execução normal.
- Cenários adicionais em Chrome com CDN bloqueado, movimento normal, vídeo sob demanda, retorno de foco, reabertura do mesmo serviço e formulário com erro. O bloqueio intencional acionou o sprite local. Sem JavaScript também foram verificados os modelos em detalhes nativos e o aviso de retorno do formulário.
- HTML analisado com html5lib, CSS com tinycss2, JS com Node em modo de verificação, XML e SVG analisados, imagens WebP verificadas, metadados e consistência dos HTML gerados conferidos. O sitemap, os canônicos e robots mantêm as duas URLs.
- axe-core 4.10.3 nas duas páginas em 390 e 1440 px, sem violações encontradas nas regras executadas. Essa verificação automática não certifica conformidade integral com WCAG.
- Requisições HEAD aos três perfis, rota do Maps e WhatsApp sem texto retornaram HTTP 200 após redirecionamentos. A resposta HTTP não confirma a titularidade das contas ou entrega de mensagens.
- PHP 8.4 com sintaxe válida. Nove cenários locais com `mail()` substituída em ambiente de teste, cobrindo método, tamanho, origem, antispam, validação, retorno 303, sucesso simulado, frequência e falha simulada.
- Empacotador executado em cópia descartável com versão de ensaio 0.0.0. ZIP íntegro com 70 arquivos públicos e sem arquivos extras. Nenhum pacote foi gravado no repositório.

## Lighthouse na Home

Lighthouse 12.8.2 e Chrome em ambiente local HTTP com compressão gzip para texto e CSP sem a atualização forçada de HTTP para HTTPS. Resultados de laboratório em uma execução de cada perfil com simulação padrão.

| Perfil | Desempenho | Acessibilidade | Boas práticas | SEO | FCP | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Móvel | 92 | 100 | 100 | 100 | 1,14 s | 3,35 s | 0 | 10,5 ms |
| Desktop | 100 | 100 | 100 | 100 | 0,34 s | 0,79 s | 0 | 0 ms |

O LCP móvel ficou acima da meta de 2,5 s. Vale medir novamente com o servidor e o cache reais e investigar o caminho crítico das imagens e estilos. INP de campo, entrega real por e-mail, indexação, redirecionamentos Apache e dispositivos físicos permanecem sem confirmação. Não houve publicação.
