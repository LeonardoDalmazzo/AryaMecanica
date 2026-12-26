"""Verificações locais do site. Requer Python 3.9+, Playwright e Chrome ou WebKit."""

import argparse
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

TELAS = {
    320: 568, 360: 800, 375: 812, 390: 844, 412: 915, 768: 1024,
    1024: 768, 1280: 800, 1440: 900, 1920: 1080, 2560: 1440,
}
DOMINIO = "https://aryamecanica.com"
EVENTOS = {
    "whatsapp_click", "phone_click", "directions_click", "social_click",
    "service_view", "gallery_open", "schedule_click", "faq_open",
}


def verificar_layout(pagina, largura, destino=None):
    pagina.set_viewport_size({"width": largura, "height": TELAS[largura]})
    # Ativar o carregamento nativo das imagens sem alterar o HTML nem a política de rede.
    falhas = pagina.evaluate("""async () => {
        const quadro = () => new Promise(resolve => requestAnimationFrame(resolve));
        await quadro();
        await document.fonts.ready;
        const erros = [];
        for (const group of document.querySelectorAll('[data-defer-images]')) {
            group.scrollIntoView({behavior: 'instant', block: 'center'});
            await quadro();
            await quadro();
        }
        if (document.querySelector('[data-defer-images]')) erros.push('Imagem ainda oculta');
        const menu = document.querySelector('[data-menu-toggle]').getBoundingClientRect();
        const header = document.querySelector('.masthead').getBoundingClientRect();
        if (menu.height && Math.abs(menu.top + menu.height / 2 - header.top - header.height / 2) > 2)
            erros.push('Menu desalinhado');
        const controles = document.querySelector('[data-hero-controls]');
        if (controles && controles.offsetHeight > controles.querySelector('button').offsetHeight)
            erros.push('Quebra de linha nos controles do carrossel');
        const faixa = document.querySelector('.strip__rail')?.getBoundingClientRect();
        if (faixa && faixa.right < innerWidth) erros.push('Faixa incompleta');
        for (const img of document.images) {
            if (!img.getClientRects().length) continue;
            img.scrollIntoView({behavior: 'instant', block: 'center'});
            await quadro();
            try { await img.decode(); } catch { erros.push(img.currentSrc || img.outerHTML); }
            if (!img.hasAttribute('alt') || !img.hasAttribute('width') || !img.hasAttribute('height'))
                erros.push(img.outerHTML);
        }
        window.scrollTo({top: 0, behavior: 'instant'});
        await quadro();
        await quadro();
        const raiz = document.documentElement;
        if (raiz.scrollWidth > raiz.clientWidth) erros.push('overflow: ' + raiz.scrollWidth);
        return erros;
    }""")
    assert not falhas, (pagina.url, largura, falhas)
    if destino and largura in (390, 1440):
        pagina_id = pagina.locator("body").get_attribute("data-page")
        nome = destino / f"{pagina_id}-{largura}x{TELAS[largura]}.png"
        pagina.screenshot(path=nome, full_page=True, animations="disabled")


def verificar_documento(pagina, rota, ids, links):
    expect(pagina.locator("main h1")).to_have_count(1)
    expect(pagina.locator('link[rel="canonical"]')).to_have_attribute("href", DOMINIO + rota)
    for seletor in ('meta[name="description"]', 'meta[property="og:image"]', 'meta[name="twitter:card"]'):
        assert pagina.locator(seletor).get_attribute("content"), seletor
    dados = pagina.locator('script[type="application/ld+json"]').all_text_contents()
    assert dados and all(json.loads(item) for item in dados), "JSON-LD ausente ou vazio"
    nomes = pagina.locator("[id]").evaluate_all("els => els.map(e => e.id)")
    assert len(nomes) == len(set(nomes)), f"IDs repetidos em {rota}"
    ids[rota] = set(nomes)
    links.update(pagina.locator("a").evaluate_all("els => els.map(e => e.href)"))
    sem_nome = pagina.locator("a, button, summary").evaluate_all("""els => els.filter(e =>
        !e.textContent.trim() && !e.getAttribute('aria-label') && !e.hasAttribute('aria-labelledby')
        && !e.querySelector('img[alt]:not([alt=""])')).map(e => e.outerHTML)""")
    assert not sem_nome, sem_nome


def verificar_links(contexto, base, ids, links):
    for href in sorted(links):
        url = urlsplit(href)
        assert url.scheme in ("http", "https", "tel", "mailto"), href
        if url.netloc == urlsplit(base).netloc:
            if url.path in ids:
                assert not url.fragment or unquote(url.fragment) in ids[url.path], href
            else:
                assert contexto.request.get(href).ok, href
        elif url.hostname == "wa.me":
            assert url.path == "/5511965300212" and parse_qs(url.query).get("text"), href
        elif url.scheme == "tel":
            assert href == "tel:+5511965300212", href
        elif url.scheme == "mailto":
            assert href == "mailto:aryamecanica@gmail.com", href
        else:
            assert url.scheme == "https", href
    sitemap = contexto.request.get(base + "/sitemap.xml")
    assert sitemap.ok and all(f"<loc>{DOMINIO}{rota}</loc>" in sitemap.text() for rota in ids)
    assert DOMINIO + "/sitemap.xml" in contexto.request.get(base + "/robots.txt").text()


def verificar_menu(pagina):
    botao = pagina.locator("[data-menu-toggle]")
    botao.click()
    expect(botao).to_have_attribute("aria-expanded", "true")
    expect(pagina.locator("#navigation")).to_be_visible()
    expect(pagina.locator("#navigation a").first).to_be_focused()
    pagina.keyboard.press("Shift+Tab")
    expect(botao).to_be_focused()
    pagina.keyboard.press("Tab")
    expect(pagina.locator("#navigation a").first).to_be_focused()
    pagina.keyboard.press("Escape")
    expect(botao).to_be_focused()
    expect(botao).to_have_attribute("aria-expanded", "false")


def verificar_galeria(pagina):
    fotos = pagina.locator("#trabalho a[data-photo]")
    modal = pagina.locator("dialog[data-gallery]")
    expect(fotos).to_have_count(6)
    for indice, link in enumerate(fotos.all()):
        link.click()
        expect(modal).to_be_visible()
        imagem = modal.locator("img")
        expect(imagem).to_have_attribute("src", link.evaluate("e => e.href"))
        imagem.evaluate("img => img.decode()")
        if indice == 0:
            modal.locator("[data-next]").click()
            expect(imagem).to_have_attribute("src", fotos.nth(1).evaluate("e => e.href"))
            modal.locator("[data-prev]").click()
            pagina.keyboard.press("ArrowLeft")
            expect(imagem).to_have_attribute("src", fotos.last.evaluate("e => e.href"))
            pagina.keyboard.press("ArrowRight")
            expect(imagem).to_have_attribute("src", link.evaluate("e => e.href"))
            pagina.keyboard.press("Escape")
        else:
            modal.locator("[data-close]").click()
        expect(modal).to_be_hidden()
        expect(link).to_be_focused()


def verificar_formulario(pagina):
    formulario = pagina.locator("#contato form[data-contact-form]")
    if not formulario.is_visible():
        pagina.locator("details:has(form[data-contact-form]) > summary").click()
    expect(formulario).to_have_attribute("method", re.compile("post", re.I))
    assert not formulario.evaluate("f => f.checkValidity()")
    formulario.locator('[name="nome"]').fill("Teste")
    formulario.locator('[name="email"]').fill("teste@example.invalid")
    formulario.locator('[name="mensagem"]').fill("Mensagem de teste local.")
    formulario.locator('[type="submit"]').click()
    expect(pagina.locator("[data-form-status]")).to_contain_text("Resposta simulada")


def verificar_autoplay(pagina):
    botao = pagina.locator("[data-hero-toggle]")
    numero = pagina.locator("[data-hero-current]")
    barra = pagina.locator("[data-hero-progress]")
    # A suíte usa movimento reduzido. Só a ativação explícita inicia o ciclo.
    pagina.mouse.move(0, 0)
    expect(botao).to_have_accessible_name("Iniciar reprodução automática")
    assert barra.evaluate("e => e.getAnimations()[0].playState === 'paused'")
    botao.press("Enter")
    expect(botao).to_have_accessible_name("Pausar reprodução automática")
    for esperado in ("02", "03", "01"):
        pagina.wait_for_function("""() => {
            const [relogio] = document.querySelector('[data-hero-progress]').getAnimations();
            return relogio.playState === 'running' && relogio.currentTime > 0;
        }""")
        # Avança o relógio real da barra sem aguardar cinco segundos por teste.
        barra.evaluate("e => e.getAnimations()[0].finish()")
        expect(numero).to_have_text(esperado)
    botao.press("Space")
    botao.press("ArrowLeft")
    expect(numero).to_have_text("03")
    botao.press("ArrowRight")
    expect(numero).to_have_text("01")
    expect(botao).to_be_focused()
    assert barra.evaluate("""e => {
        const clocks = e.getAnimations();
        return clocks.length === 1 && clocks[0].playState === 'paused' && clocks[0].currentTime === 0;
    }""")


def verificar_home(pagina, largura):
    pagina.set_viewport_size({"width": largura, "height": TELAS[largura]})
    pagina.evaluate("""() => {
        if (!window.eventosQA)
            window.addEventListener('arya:interaction', e => window.eventosQA.push(e.detail.event));
        window.eventosQA = [];
    }""")
    if largura == 390:
        verificar_menu(pagina)
        pagina.locator("[data-menu-toggle]").press("Enter")
    pagina.locator('#navigation a[href$="#servicos"]').click()
    pagina.wait_for_url("**/#servicos")
    if largura == 390:
        expect(pagina.locator("[data-menu-toggle]")).to_have_attribute("aria-expanded", "false")
    expect(pagina.locator("[data-hero-current]")).to_contain_text("01")
    for acao, numero in (("next", "02"), ("next", "03"), ("next", "01"), ("prev", "03"), ("next", "01")):
        pagina.locator(f"[data-hero-{acao}]").click()
        expect(pagina.locator("[data-hero-current]")).to_contain_text(numero)

    verificar_autoplay(pagina)
    mensagens = set()
    for grupo in ('#servicos details[name="services"]', "#duvidas details"):
        itens = pagina.locator(grupo).all()
        assert itens, grupo
        for item in itens:
            if not item.evaluate("e => e.open"):
                item.locator("summary").press("Enter")
            expect(item).to_have_js_property("open", True)
            if grupo.startswith("#servicos"):
                href = item.locator('a[href*="wa.me"]').first.get_attribute("href")
                mensagens.add(parse_qs(urlsplit(href).query)["text"][0])
                expect(pagina.locator(grupo + "[open]")).to_have_count(1)
            item.locator("summary").press("Enter")
            expect(item).to_have_js_property("open", False)
        if grupo.startswith("#servicos"):
            assert len(mensagens) == len(itens), "Mensagens de serviços repetidas"
    verificar_galeria(pagina)
    verificar_formulario(pagina)
    # O listener em window cancela a navegação depois que document mediu o clique.
    pagina.evaluate("""() => {
        const cancelar = e => e.preventDefault();
        window.addEventListener('click', cancelar);
        for (const a of document.links) if (a.origin !== location.origin) a.click();
        window.removeEventListener('click', cancelar);
    }""")
    faltantes = EVENTOS - set(pagina.evaluate("window.eventosQA"))
    assert not faltantes, faltantes


def verificar_marcas(pagina):
    botoes = pagina.locator("[data-models-open]")
    expect(botoes).to_have_count(8)
    for indice, botao in enumerate(botoes.all()):
        botao.click()
        modal = pagina.locator("#" + botao.get_attribute("data-models-open"))
        expect(modal).to_be_visible()
        if indice % 2:
            pagina.keyboard.press("Escape")
        else:
            modal.locator('form[method="dialog"] button').click()
        expect(modal).to_be_hidden()
        expect(botao).to_be_focused()


def executar(navegador, base, destino):
    erros, avisos, links, ids = set(), set(), set(), {}

    def registrar(url, mensagem):
        if "lucide" in url.lower() and re.search(
            r"Failed to load resource|net::ERR_|offline|hostname|timed out|could not connect", mensagem, re.I
        ):
            avisos.add(f"CDN Lucide indisponível em {url} ({mensagem})")
        else:
            erros.add(f"{url} {mensagem}")

    def interceptar(rota):
        pedido = rota.request
        if pedido.method == "POST" and pedido.url == base + "/enviar-contato.php":
            rota.fulfill(json={"success": True, "message": "Resposta simulada"})
        elif pedido.method != "GET" or (
            pedido.is_navigation_request() and not pedido.url.startswith(base + "/")
        ):
            erros.add(f"Requisição bloqueada {pedido.method} {pedido.url}")
            rota.abort()
        else:
            rota.continue_()

    for js in (True, False):
        contexto = navegador.new_context(java_script_enabled=js, reduced_motion="reduce")
        contexto.route("**/*", interceptar)
        pagina = contexto.new_page()
        pagina.set_default_timeout(6000)
        pagina.on("pageerror", lambda erro: erros.add(str(erro)))
        pagina.on("console", lambda msg: registrar(msg.location.get("url", ""), msg.text)
                  if msg.type == "error" else None)
        pagina.on("requestfailed", lambda req: registrar(req.url, req.failure or "Falha de rede")
                  if req.resource_type not in ("image", "media") else None)
        pagina.on("response", lambda r: registrar(r.url, f"HTTP {r.status}") if r.status >= 400 else None)
        for rota in ("/", "/marcas.html"):
            print(f"Testando {rota} com JavaScript {'ativo' if js else 'inativo'}", flush=True)
            pagina.set_viewport_size({"width": 390, "height": TELAS[390]})
            pagina.goto(base + rota, timeout=30000)
            if not js:
                expect(pagina.locator("main h1")).to_be_visible()
                expect(pagina.locator('main a[href*="wa.me"]').first).to_be_visible()
                if rota == "/":
                    expect(pagina.locator("#duvidas summary").first).to_be_visible()
                    servico = pagina.locator('#servicos details[name="services"]').first
                    if not servico.evaluate("e => e.open"):
                        servico.locator("summary").click()
                    expect(servico.locator('a[href*="wa.me"]').first).to_be_visible()
                    expect(pagina.locator("#trabalho a[data-photo]")).to_have_count(6)
                continue
            verificar_documento(pagina, rota, ids, links)
            for largura in TELAS:
                verificar_layout(pagina, largura, destino)
            if rota == "/":
                verificar_home(pagina, 1440)
                verificar_home(pagina, 390)
            else:
                verificar_marcas(pagina)
                pagina.set_viewport_size({"width": 390, "height": TELAS[390]})
                verificar_menu(pagina)
                verificar_marcas(pagina)
        if js:
            verificar_links(contexto, base, ids, links)
        contexto.close()

    for aviso in sorted(avisos):
        print(f"AVISO - {aviso}")
    assert not erros, "\n".join(sorted(erros))
    print(f"OK - {len(ids)} páginas, {len(TELAS)} larguras, {len(links)} destinos distintos.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Endereço do servidor local, por exemplo http://127.0.0.1:8000")
    parser.add_argument("--browser", choices=["chrome", "webkit"], default="chrome")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    base = args.url.rstrip("/")
    url = urlsplit(base)
    if url.scheme != "http" or url.hostname not in ("127.0.0.1", "localhost") or (
        url.path or url.query or url.fragment
    ):
        parser.error("Informe a raiz de um servidor HTTP local.")
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        navegador = pw.chromium.launch(channel="chrome") if args.browser == "chrome" else pw.webkit.launch()
        try:
            executar(navegador, base, args.screenshots)
        finally:
            navegador.close()


if __name__ == "__main__":
    main()
