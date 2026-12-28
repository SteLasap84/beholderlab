from pathlib import Path
import shutil


ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "_site"
PUBLIC_FILES = (
    "CNAME",
    "robots.txt",
    "sitemap.xml",
    "index.html",
    "people.html",
    "research.html",
    "publications.html",
    "news.html",
    "media.html",
    "photo-gallery.html",
    "contact.html",
    "privacy.html",
    "cookies.html",
)
PUBLIC_DIRECTORIES = ("assets", "photo-gallery")


def main():
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir()

    for name in PUBLIC_FILES:
        source = ROOT / name
        if not source.is_file():
            raise FileNotFoundError(f"Required public website file is missing: {name}")
        shutil.copy2(source, SITE / name)

    for name in PUBLIC_DIRECTORIES:
        source = ROOT / name
        if not source.is_dir():
            raise FileNotFoundError(f"Required public website directory is missing: {name}")
        shutil.copytree(
            source,
            SITE / name,
            ignore=shutil.ignore_patterns(".gitkeep", "__pycache__"),
        )

    forbidden = ("GDPR-AUDIT.md", "README.md", "package.json", "package-lock.json", ".github")
    leaked = [name for name in forbidden if (SITE / name).exists()]
    if leaked:
        raise RuntimeError(f"Internal files must not be published: {', '.join(leaked)}")


if __name__ == "__main__":
    main()
