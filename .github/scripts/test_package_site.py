import importlib.util
from pathlib import Path
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("package_site.py")
SPEC = importlib.util.spec_from_file_location("package_site", SCRIPT)
package_site = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(package_site)


class PackageSiteTests(unittest.TestCase):
    def test_only_public_site_content_is_staged(self):
        original_site = package_site.SITE
        try:
            with tempfile.TemporaryDirectory() as temporary_directory:
                package_site.SITE = Path(temporary_directory) / "_site"
                package_site.main()
                staged = package_site.SITE

                for name in package_site.PUBLIC_FILES:
                    self.assertTrue((staged / name).is_file(), name)
                for name in package_site.PUBLIC_DIRECTORIES:
                    self.assertTrue((staged / name).is_dir(), name)

                for name in (
                    "GDPR-AUDIT.md",
                    "README.md",
                    "package.json",
                    "package-lock.json",
                    ".github",
                ):
                    self.assertFalse((staged / name).exists(), name)
                self.assertFalse(any(staged.rglob(".gitkeep")))
        finally:
            package_site.SITE = original_site


if __name__ == "__main__":
    unittest.main()
