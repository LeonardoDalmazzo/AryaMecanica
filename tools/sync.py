"""Compõe as duas páginas públicas. Usa somente a biblioteca padrão do Python."""
import argparse
import json
from datetime import date
from html import escape
from pathlib import Path
from string import Template
from textwrap import indent
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
PAGES = {
    "home": ("index.html", "styles/home.css", "scripts/home.js",
             "ARYÁ MECÂNICA | Oficina de motos e scooters em São Paulo",
             "Revisão, diagnóstico e manutenção de motos e scooters na Freguesia do Ó, São Paulo. Acompanhe o serviço por vídeo e agende pelo WhatsApp."),
    "marcas": ("marcas.html", "marcas.css", "marcas.js",
               "Oficina multimarcas de motos em São Paulo | ARYÁ MECÂNICA",
               "Consulte a manutenção da sua BMW, Triumph, Ducati, KTM, Honda, Yamaha, Kawasaki ou Suzuki na Freguesia do Ó, Zona Norte de São Paulo."),
}
PHOTOS = [
    ("triumph", "Triumph Speed Triple no elevador"),
    ("medicao", "Medição do fluido de arrefecimento"),
    ("ferramentas", "Painel de ferramentas da oficina"),
    ("bancada", "Bancada e equipamento de trabalho"),
    ("fluido", "Teste do fluido de freio"),
    ("manutencao", "Motocicleta desmontada para manutenção"),
]


def read_config(name):
    return json.loads((ROOT / "config" / f"{name}.json").read_text(encoding="utf-8"))


SITE = read_config("site")
SERVICES = read_config("services")
BRANDS = read_config("brands")
SHARE = SITE["url"] + "aryamecanica%20files/capar-1640.jpg"
EXPAND = '<i data-lucide="plus" aria-hidden="true"></i>'


def render(file, **values):
    template = (ROOT / f"{file}.html").read_text(encoding="utf-8")
    return Template(template).substitute(values).rstrip()


def whatsapp(kind, name=""):
    message = SITE["messages"][kind].format(name=name)
    return "https://wa.me/" + SITE["phone"] + "?text=" + quote(message, safe="")


def schema():
    data = {
        "@context": "https://schema.org",
        "@type": "MotorcycleRepair",
        "@id": SITE["url"] + "#oficina",
        "name": SITE["name"], "url": SITE["url"], "image": SHARE,
        "logo": SITE["url"] + "aryamecanica%20files/REDLOGO%20(1).png",
        "telephone": "+" + SITE["phone"], "email": SITE["email"],
        "openingHours": SITE["openingHours"], "foundingDate": "2018",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": SITE["street"] + " – " + SITE["district"],
            "addressLocality": SITE["city"], "addressRegion": SITE["state"],
            "postalCode": SITE["zip"], "addressCountry": "BR",
        },
        "sameAs": list(SITE["networks"].values()),
    }
    return indent(json.dumps(data, ensure_ascii=False, indent=2), "    ")


def service_image(name):
    sizes = (640, 1080) if name == "oficina" else (460, 915)
    paths = [f"assets/images/{name}-{size}.webp" for size in sizes]
    return paths[-1], ", ".join(f"{path} {size}w" for path, size in zip(paths, sizes))


def services():
    for index, item in enumerate(SERVICES, 1):
        src, srcset = service_image(item["photo"])
        yield render("components/service", **{k: escape(v) for k, v in item.items()},
                     src=src, srcset=srcset,
                     initial=" open" if index == 1 else "", expand=EXPAND,
                     number=f"{index:02}", whatsapp=whatsapp("service", item["name"].lower()))


def photos():
    for index, (src, alt) in enumerate(PHOTOS):
        prefix = f"assets/images/{src}"
        size = "min(45vw, 51rem)" if index in (0, 5) else "min(23vw, 26rem)"
        mobile = "90vw" if index in (0, 5) else "45vw"
        yield (f'<a href="{prefix}-915.webp" data-photo aria-label="Ampliar foto. {alt}">\n'
               f'  <img src="{prefix}-460.webp" srcset="{prefix}-460.webp 460w, {prefix}-915.webp 915w"\n'
               f'    sizes="(min-width: 48rem) {size}, {mobile}" width="915" height="539" alt="{alt}" loading="lazy" decoding="async">\n'
               '  <i data-lucide="expand" aria-hidden="true"></i>\n</a>')


def brands():
    for index, brand in enumerate(BRANDS, 1):
        yield render("components/brand", id=brand["id"], name=escape(brand["name"]),
                     number=f"{index:02}", expand=EXPAND,
                     models="".join(f"<li>{escape(m)}</li>" for m in brand["models"]),
                     whatsapp=whatsapp("model", brand["name"]))


def compose(page):
    filename, css, js, title, description = PAGES[page]
    root = "" if page == "home" else "/"
    phone = SITE["phone"]
    data = {key: escape(value) for key, value in SITE.items() if isinstance(value, str)}
    data.update(
        root=root, page=page, priority="",
        bikeSet=", ".join(f"assets/images/r1-{w}.webp {w}w" for w in (540, 820, 1200, 1640)),
        bikeSizes="(min-width: 48rem) min(52vw, 60rem), 88vw", css=css, js=js, title=escape(title), description=escape(description),
        canonical=SITE["url"] + (filename if root else ""), share=SHARE, schema=schema(),
        formatted=f"({phone[2:4]}) {phone[4:9]}-{phone[9:]}",
        year=date.today().year, expand=EXPAND, schedule=whatsapp("schedule"), question=whatsapp("question"),
        logo='<img src="aryamecanica%20files/REDLOGO%20(1).png" srcset="assets/arya-192.webp 192w, aryamecanica%20files/REDLOGO%20(1).png 384w" sizes="(min-width: 64rem) 100px, 64px" width="384" height="384" alt="Aryá Mecânica">',
        networks=indent("\n".join(
            f'<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">{name} '
            '<i data-lucide="arrow-up-right" aria-hidden="true"></i></a>'
            for name, url in SITE["networks"].items()), " " * 10),
        serviceLinks=indent("\n".join(
            f'<a href="{root}#{s["id"]}">{escape(s["name"])}</a>' for s in SERVICES), " " * 8),
    )
    if page == "home":
        data["firstPhoto"], data["firstSet"] = service_image(SERVICES[0]["photo"])
        data["firstCaption"] = escape(SERVICES[0]["caption"])
        labels = ("Revisão preventiva", "Diagnóstico eletrônico", "Manutenção corretiva",
                  "Troca de óleo", "Scooters", "Acessórios")
        items = "".join(f"<span>{label}</span>" for label in labels)
        data["priority"] = ('<link rel="preload" as="image" fetchpriority="high" '
                            f'imagesrcset="{data["bikeSet"]}" imagesizes="{data["bikeSizes"]}">')
        data["strip"] = f'<div class="strip__group">{items}</div>'
        data.update(services=indent("\n".join(services()), " " * 6),
                    photos=indent("\n".join(photos()), " " * 6))
    else:
        data.update(brands=indent("\n".join(brands()), " " * 4),
                    brandLinks="".join(f'<a href="#{b["id"]}">{escape(b["name"])}</a>' for b in BRANDS))
    for part in ("header", "footer", "faq", "contact"):
        data[part] = indent(render(f"components/{part}", **data), " " * (2 if part in ("header", "footer") else 4))
    data["content"] = indent(render(f"pages/{page}", **data), "    ")
    return ROOT / filename, render("components/base", **data) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Detectar divergências sem gravar.")
    args = parser.parse_args()
    for route in PAGES:
        path, content = compose(route)
        if path.exists() and path.read_text(encoding="utf-8") == content:
            continue
        if args.check:
            raise SystemExit(f"Sincronize {path.name} com tools/sync.py")
        path.write_text(content, encoding="utf-8")
        print(path.name)
