import copy
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

import scopus_sync as sync


ENTRY = {
    "eid": "2-s2.0-example",
    "prism:doi": "10.1234/Example",
    "dc:title": "An example publication",
    "prism:coverDate": "2026-01-01",
    "dc:creator": "First, A.",
}
WORK = {
    "message": {
        "DOI": "10.1234/example",
        "title": ["An example publication"],
        "container-title": ["Example Journal"],
        "author": [
            {"family": "First", "given": "Alice"},
            {"family": "Lasaponara", "given": "Stefano"},
            {"family": "Last", "given": "Beatrice"},
        ],
        "published-online": {"date-parts": [[2026, 1, 1]]},
    }
}


class SyncTests(unittest.TestCase):
    def test_crossref_supplies_complete_ordered_authors_without_scopus_key(self):
        with patch.object(sync, "_get", return_value=WORK) as get:
            pub = sync.crossref_to_pub(ENTRY)
        self.assertEqual(pub["authors"], "First, Alice; Lasaponara, Stefano; Last, Beatrice")
        self.assertEqual(get.call_args.args, (sync.CROSSREF_URL + "10.1234/example",))
        self.assertEqual(get.call_args.kwargs, {})

    def test_doi_normalization_does_not_strip_characters(self):
        self.assertEqual(sync._norm_doi(" HTTPS://doi.org/10.1037/XHP0001456 "), "10.1037/xhp0001456")
        self.assertEqual(sync._norm_doi("doi:10.1234/doi"), "10.1234/doi")
        self.assertEqual(sync._norm_doi("10.1234/https"), "10.1234/https")

    def test_duplicate_and_curated_metadata_preserved(self):
        curated = {"title": ENTRY["dc:title"], "year": 2026, "authors": "Curated",
                   "doi": "https://doi.org/10.1234/EXAMPLE", "tech": ["EEG"],
                   "project": ["Attention"], "pdf": "https://example.org/a.pdf"}
        with patch.object(sync, "_get") as get:
            merged, count = sync.merge_publications([curated], [ENTRY])
        self.assertEqual(merged, [curated])
        self.assertEqual(count, 0)
        get.assert_not_called()

    def test_missing_inconsistent_or_unverifiable_metadata_fails(self):
        variants = []
        for field in ("author", "title", "container-title", "published-online"):
            work = copy.deepcopy(WORK)
            del work["message"][field]
            variants.append(work)
        work = copy.deepcopy(WORK)
        work["message"]["author"][1]["given"] = "S."
        variants.append(work)
        work = copy.deepcopy(WORK)
        work["message"]["author"][0].pop("given")
        variants.append(work)
        work = copy.deepcopy(WORK)
        work["message"]["DOI"] = "10.1234/different"
        variants.append(work)
        work = copy.deepcopy(WORK)
        work["message"]["title"] = ["A completely different article"]
        variants.append(work)
        for work in variants:
            with self.subTest(work=work), patch.object(sync, "_get", return_value=work):
                with self.assertRaises(ValueError):
                    sync.crossref_to_pub(ENTRY)
        with self.assertRaises(ValueError):
            sync.crossref_to_pub({**ENTRY, "prism:doi": ""})

    def test_scopus_authors_must_agree_with_crossref(self):
        with patch.object(sync, "_get", return_value=WORK):
            sync.crossref_to_pub({**ENTRY, "author": [{"surname": "First"}, {"surname": "Last"}]})
            for entry in (
                {**ENTRY, "dc:creator": "Different, A."},
                {**ENTRY, "author": [{"surname": "First"}, {"surname": "Missing"}]},
                {**ENTRY, "author": [{"surname": "Last"}, {"surname": "First"}]},
            ):
                with self.subTest(entry=entry), self.assertRaises(ValueError):
                    sync.crossref_to_pub(entry)

    def test_scopus_year_must_match_a_crossref_publication_date(self):
        work = copy.deepcopy(WORK)
        work["message"]["published-print"] = {"date-parts": [[2027]]}
        with patch.object(sync, "_get", return_value=work):
            self.assertEqual(sync.crossref_to_pub({**ENTRY, "prism:coverDate": "2027-01-01"})["year"], 2026)
            with self.assertRaises(ValueError):
                sync.crossref_to_pub({**ENTRY, "prism:coverDate": "2028-01-01"})

    def test_no_new_publications_does_not_write(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "publications.json"
            original = '[{"authors":"A","title":"A","year":2020,"doi":""}]'
            path.write_text(original, encoding="utf-8")
            with patch.object(sync, "PUB_JSON_PATH", path), patch.object(sync, "API_KEY", "key"), \
                    patch.object(sync, "fetch_all_documents", return_value=[]):
                sync.main()
            self.assertEqual(path.read_text(encoding="utf-8"), original)

    def test_failure_after_valid_record_leaves_file_unchanged(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "publications.json"
            path.write_text("[]", encoding="utf-8")
            bad = {**ENTRY, "prism:doi": "10.1234/other", "dc:title": "Another publication"}
            with patch.object(sync, "PUB_JSON_PATH", path), patch.object(sync, "API_KEY", "key"), \
                    patch.object(sync, "fetch_all_documents", return_value=[ENTRY, bad]), \
                    patch.object(sync, "_get", side_effect=[WORK, RuntimeError("API down")]):
                with self.assertRaises(RuntimeError):
                    sync.main()
            self.assertEqual(path.read_text(encoding="utf-8"), "[]")

    def test_retry_http_rate_limit_and_network_error(self):
        rate_limit = HTTPError("https://example.test", 429, "rate limit", {"Retry-After": "5"}, None)
        with patch.object(sync, "urlopen", side_effect=[rate_limit, URLError("temporary"), io.BytesIO(b'{"ok": true}')]), \
                patch.object(sync.time, "sleep") as sleep:
            self.assertEqual(sync._get("https://example.test"), {"ok": True})
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [5, 4])
        with patch.object(sync, "urlopen", side_effect=URLError("down")), patch.object(sync.time, "sleep"):
            with self.assertRaises(RuntimeError):
                sync._get("https://example.test")

    def test_scopus_errors_do_not_become_empty_success(self):
        for response in ({}, {"search-results": {"entry": []}},
                         {"search-results": {"opensearch:totalResults": "1", "entry": []}},
                         {"search-results": {"opensearch:totalResults": "1", "entry": [{"error": "failure"}]}}):
            with self.subTest(response=response), patch.object(sync, "_get", return_value=response):
                with self.assertRaises(ValueError):
                    sync.fetch_all_documents()
        with patch.object(sync, "_get", return_value={"search-results": {
                "opensearch:totalResults": "0", "entry": [{"error": "Result set was empty"}]}}):
            self.assertEqual(sync.fetch_all_documents(), [])

    def test_conflicting_doi_and_duplicate_existing_records_fail(self):
        existing = {"authors": "A", "title": ENTRY["dc:title"], "year": 2026, "doi": "10.1234/other"}
        with self.assertRaises(ValueError):
            sync.merge_publications([existing], [ENTRY])
        with self.assertRaises(ValueError):
            sync.validate_publications([existing, {**existing, "title": "Different"}])


class PublishTests(unittest.TestCase):
    def test_commit_and_push_only_publications_then_no_change(self):
        script = Path(__file__).with_name("publish_publications.sh").resolve()
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            remote = root / "remote.git"
            repo = root / "repo"
            def run(*args, cwd=root, env=None):
                test_env = {**os.environ, "GIT_CONFIG_COUNT": "0", "GH_TOKEN": "", **(env or {})}
                return subprocess.run(args, cwd=cwd, env=test_env, check=True, text=True,
                                      stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout.strip()
            run("git", "init", "--bare", str(remote))
            run("git", "init", "-b", "main", str(repo))
            run("git", "config", "user.name", "Test", cwd=repo)
            run("git", "config", "user.email", "test@example.invalid", cwd=repo)
            (repo / "assets").mkdir()
            (repo / "assets/publications.json").write_text("[]")
            (repo / "unrelated.txt").write_text("original")
            run("git", "add", ".", cwd=repo)
            run("git", "commit", "-m", "initial", cwd=repo)
            run("git", "remote", "add", "origin", str(remote), cwd=repo)
            run("git", "push", "-u", "origin", "main", cwd=repo)
            (repo / "assets/publications.json").write_text('[{"new":true}]')
            (repo / "unrelated.txt").write_text("staged change")
            run("git", "add", "unrelated.txt", cwd=repo)
            output = root / "output"
            env = {"GITHUB_OUTPUT": str(output)}
            run("bash", str(script), cwd=repo, env=env)
            revision = run("git", "rev-parse", "HEAD", cwd=repo)
            self.assertEqual(output.read_text().strip(), f"revision={revision}")
            self.assertEqual(run("git", "show", "--format=", "--name-only", "HEAD", cwd=repo),
                             "assets/publications.json")
            self.assertEqual(run("git", "rev-parse", "refs/heads/main", cwd=remote), revision)
            run("bash", str(script), cwd=repo, env=env)
            self.assertEqual(run("git", "rev-parse", "HEAD", cwd=repo), revision)

    def test_workflow_deploys_the_tested_revision_explicitly(self):
        workflows = Path(__file__).resolve().parents[1] / "workflows"
        sync_workflow = (workflows / "scopus-sync.yml").read_text()
        pages_workflow = (workflows / "pages.yml").read_text()
        self.assertIn("uses: ./.github/workflows/pages.yml", sync_workflow)
        self.assertIn("needs: sync", sync_workflow)
        self.assertIn("revision: ${{ needs.sync.outputs.revision }}", sync_workflow)
        self.assertLess(sync_workflow.index("npm run test:privacy"),
                        sync_workflow.index("bash .github/scripts/publish_publications.sh"))
        self.assertIn("workflow_call:", pages_workflow)
        self.assertIn("ref: ${{ inputs.revision || github.sha }}", pages_workflow)


if __name__ == "__main__":
    unittest.main()
