# ARYÁ MECÂNICA

Site institucional e campanha de marcas. HTML, CSS, ES Modules e o formulário PHP existente. A Home fica em `/`. A campanha `/marcas.html` continua no sitemap e fora da navegação principal.

## Visualização local

Execute na raiz do repositório em PowerShell.

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Abra [a Home](http://127.0.0.1:8000/) ou [a campanha](http://127.0.0.1:8000/marcas.html). Esse servidor é para prévia estática local. Os módulos precisam de HTTP. Para executar o endpoint, use PHP 8.1 ou superior com `php -S 127.0.0.1:8000` no lugar do servidor Python. O envio real depende do serviço de e-mail da hospedagem.

## Manutenção

| Caminho | Responsabilidade |
| --- | --- |
| `config/site.json` | Dados comerciais, perfis, mensagens, telefone e domínio |
| `config/services.json`, `config/brands.json` | Serviços, fotos, marcas e modelos consultáveis |
| `components/`, `pages/` | Estrutura comum, seções compartilhadas e conteúdo específico das rotas |
| `tools/sync.py` | Gera `index.html` e `marcas.html` com links completos e dados estruturados |
| `style.css`, `styles/`, `marcas.css` | Camadas, tokens, base, componentes, animações e páginas |
| `script.js`, `scripts/core/`, `scripts/components/` | Inicialização, eventos, ícones, menu, formulário e galerias |
| `scripts/home.js`, `marcas.js` | Serviços, vídeo, destaques e diálogos da campanha |
| `aryamecanica files/`, `assets/` | Originais preservados, variantes de exibição, fontes e licenças |
| `enviar-contato.php` | POST, validação, proteção antispam, limite de frequência e respostas JSON ou 303 |
| `scripts/gerar-deploy.ps1` | Empacotamento de recursos públicos sem incluir fontes de autoria, testes ou capturas |

Edite os modelos ou os JSON e sincronize as páginas. Os dois HTML gerados ficam versionados e prontos para servir. Python é usado apenas na manutenção e nos testes.

```powershell
py -B tools/sync.py
py -B tools/sync.py --check
```

Mantenha os IDs das âncoras públicas. Para trocar a caixa de destino do formulário, confira também `EMAIL_DESTINO` no PHP. Ao alterar o domínio, revise as regras do Apache, robots, sitemap e expectativas dos testes. Para novas imagens de serviço use as variantes WebP definidas em `service_image`.

## Sistema visual

Anton nos títulos e Manrope variável para leitura, ambas em WOFF2 local. Os tokens em `styles/tokens.css` definem base carbono `#090909`, grafites `#121212` e `#1C1C1C`, metal `#343434`, tons de texto `#A3A3A3`, `#C6C6C6`, `#F5F5F5` e branco. Laranja `#FF650B` para ação e `#FF7B27` nos estados de destaque, com texto carbono nos botões preenchidos.

O logotipo mantém as cores e proporções originais. Lucide 0.468.0 entra uma vez pelo jsDelivr com integridade SHA-384. Ao atualizar a biblioteca, revise a URL e o hash em `scripts/core/icons.js`, a permissão exata na CSP de `.htaccess` e os símbolos de `assets/lucide.svg` usados na indisponibilidade do CDN. Esta implementação segue o pedido específico de Lucide da reformulação, que diverge da orientação histórica de Font Awesome em AGENTS.md.

## Mensuração

O evento local `arya:interaction` em `window` contém `detail.event`, `page_type`, `placement` e, conforme a ação, `service_name`, `cta_label` e `contact_method`. Eventos disponíveis incluem `whatsapp_click`, `phone_click`, `directions_click`, `social_click`, `service_view`, `gallery_open`, `schedule_click` e `faq_open`. Um clique de agendamento pelo WhatsApp emite os dois eventos correspondentes. Eles medem intenção de contato. Nenhum dado do formulário, mensagem ou URL é destinado à mensuração. Nenhum rastreador externo foi instalado.

## Verificação

Use Python 3.9 ou superior com Playwright, Chrome instalado e, para a segunda opção, o navegador WebKit do Playwright. Em outro terminal, com a prévia ativa, execute os comandos abaixo. A suíte intercepta o POST e cancela a navegação para contatos externos.

```powershell
py -B tools/qa.py http://127.0.0.1:8000 --screenshots "$env:TEMP\arya-qa"
py -B tools/qa.py http://127.0.0.1:8000 --browser webkit
git diff --check
```

Consulte o [relatório visual e técnico](docs/validacao.md) para resultados e limitações. O [guia de hospedagem](deploy/README.md) descreve o processo de publicação separado.
