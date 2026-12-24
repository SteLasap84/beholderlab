#!/usr/bin/env python3
"""Discover publications in Scopus and verify new records against Crossref."""

import difflib
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import json
import os
import re
import sys
import time
import unicodedata
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

API_KEY = os.environ.get("SCOPUS_API_KEY", "")
AUTHOR_ID = os.environ.get("SCOPUS_AUTHOR_ID", "36437362600")
PUB_JSON_PATH = Path(os.environ.get("PUBLICATIONS_JSON", "assets/publications.json"))
SCOPUS_URL = "https://api.elsevier.com/content/search/scopus"
CROSSREF_URL = "https://api.crossref.org/works/"
PAGE_SIZE = 25
MAX_RETRIES = 3


def _retry_delay(value, attempt):
    if value.isdigit():
        delay = int(value)
    elif value:
        try:
            date = parsedate_to_datetime(value)
            if date.tzinfo is None:
                date = date.replace(tzinfo=timezone.utc)
            delay = max((date - datetime.now(timezone.utc)).total_seconds(), 0)
        except (TypeError, ValueError, OverflowError):
            delay = 2 ** (attempt + 1)
    else:
        delay = 2 ** (attempt + 1)
    if delay > 300:
        raise RuntimeError(f"API requested a retry after {delay:.0f}s; retry in a later run")
    return delay


def _get(url, params=None, headers=None):
    if params:
        url += "?" + urlencode(params)
    request = Request(url, headers={"Accept": "application/json", **(headers or {})})
    for attempt in range(MAX_RETRIES):
        try:
            with urlopen(request, timeout=30) as response:
                return json.load(response)
        except HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == MAX_RETRIES - 1:
                raise RuntimeError(f"HTTP {exc.code} from {url}") from exc
            retry_after = exc.headers.get("Retry-After", "") if exc.headers else ""
            delay = _retry_delay(retry_after, attempt)
        except (URLError, TimeoutError, OSError) as exc:
            if attempt == MAX_RETRIES - 1:
                raise RuntimeError(f"Request failed for {url}: {exc}") from exc
            delay = 2 ** (attempt + 1)
        print(f"Retrying {url} in {delay}s", file=sys.stderr)
        time.sleep(delay)
    raise RuntimeError(f"Request failed for {url}")


def fetch_all_documents():
    docs = []
    start = 0
    while True:
        data = _get(SCOPUS_URL, {
            "query": f"AU-ID({AUTHOR_ID})",
            "field": "eid,doi,title,coverDate,creator,author",
            "count": PAGE_SIZE,
            "start": start,
            "sort": "-coverDate",
        }, {"X-ELS-APIKey": API_KEY})
        results = data.get("search-results")
        if not isinstance(results, dict):
            raise ValueError("Invalid Scopus search response")
        try:
            total = int(results["opensearch:totalResults"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError("Missing or invalid Scopus result count") from exc
        entries = results.get("entry", [])
        if total == 0 and entries == [{"error": "Result set was empty"}]:
            return docs
        if not isinstance(entries, list) or any(not isinstance(e, dict) or "error" in e for e in entries):
            raise ValueError(f"Scopus search returned an error: {entries}")
        if total < 0 or (start < total and not entries):
            raise ValueError("Incomplete Scopus search response")
        docs.extend(entries)
        start += len(entries)
        if start >= total:
            return docs
        time.sleep(0.5)


def _norm_doi(doi):
    doi = doi.strip()
    doi = re.sub(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", "", doi, flags=re.I)
    return doi.strip().lower()


def _norm_title(title):
    title = unicodedata.normalize("NFKD", title.casefold())
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", title)).strip()


def _extract_year(entry):
    value = entry.get("prism:coverDate", "") or entry.get("coverDate", "")
    return int(value[:4]) if isinstance(value, str) and re.match(r"^\d{4}", value) else None


def _extract_doi(entry):
    return _norm_doi(entry.get("prism:doi", ""))


def _title_year(pub):
    title = _norm_title(pub.get("title", ""))
    year = pub.get("year")
    return (title, year) if title and year else None


def validate_publications(pubs):
    if not isinstance(pubs, list):
        raise ValueError("Publications must be a JSON array")
    dois, titles = set(), set()
    for pub in pubs:
        if not isinstance(pub, dict):
            raise ValueError("Publication must be an object")
        for field in ("title", "authors"):
            if not isinstance(pub.get(field), str) or not pub[field].strip():
                raise ValueError(f"Missing publication {field}")
        if not isinstance(pub.get("year"), int) or isinstance(pub["year"], bool):
            raise ValueError(f"Invalid year: {pub['title']}")
        doi = _norm_doi(pub.get("doi", ""))
        title_year = _title_year(pub)
        if doi and doi in dois:
            raise ValueError(f"Duplicate DOI: {doi}")
        if title_year in titles:
            raise ValueError(f"Duplicate title/year: {pub['title']}")
        if doi:
            dois.add(doi)
        titles.add(title_year)


def crossref_to_pub(entry):
    doi = _extract_doi(entry)
    scopus_title = entry.get("dc:title", "")
    if not re.fullmatch(r"10\.\d{4,9}/\S+", doi) or not isinstance(scopus_title, str) or not scopus_title.strip():
        raise ValueError(f"Scopus record missing DOI or title: {entry.get('eid', '?')}")
    data = _get(CROSSREF_URL + quote(doi, safe="/"))
    work = data.get("message")
    if not isinstance(work, dict) or _norm_doi(work.get("DOI", "")) != doi:
        raise ValueError(f"Crossref DOI mismatch: {doi}")
    titles = work.get("title")
    venues = work.get("container-title")
    authors = work.get("author")
    if not isinstance(titles, list) or not titles or not isinstance(titles[0], str) or not titles[0].strip():
        raise ValueError(f"Crossref title missing: {doi}")
    if difflib.SequenceMatcher(None, _norm_title(scopus_title), _norm_title(titles[0])).ratio() < 0.9:
        raise ValueError(f"Scopus/Crossref title mismatch: {doi}")
    if not isinstance(venues, list) or not venues or not isinstance(venues[0], str) or not venues[0].strip():
        raise ValueError(f"Crossref venue missing: {doi}")
    if not isinstance(authors, list) or not authors:
        raise ValueError(f"Crossref authors missing: {doi}")
    names = []
    target_found = False
    for author in authors:
        if not isinstance(author, dict):
            raise ValueError(f"Invalid Crossref author: {doi}")
        family = author.get("family", "")
        given = author.get("given", "")
        if not isinstance(family, str) or not family.strip() or not isinstance(given, str) or not given.strip():
            raise ValueError(f"Incomplete Crossref author: {doi}")
        family, given = family.strip(), given.strip()
        if family.casefold() == "lasaponara" and re.match(r"^stefano\b", given, re.I):
            target_found = True
        names.append(f"{family}, {given}")
    if not target_found:
        raise ValueError(f"Stefano Lasaponara not verified by Crossref: {doi}")
    creator = entry.get("dc:creator", "")
    first_family = authors[0]["family"]
    if creator and (not isinstance(creator, str) or
                    not _norm_title(creator).startswith(_norm_title(first_family))):
        raise ValueError(f"Scopus/Crossref first author mismatch: {doi}")
    scopus_authors = entry.get("author", [])
    if isinstance(scopus_authors, dict):
        scopus_authors = [scopus_authors]
    if not isinstance(scopus_authors, list):
        raise ValueError(f"Invalid Scopus authors: {doi}")
    crossref_families = [_norm_title(author["family"]) for author in authors]
    position = 0
    for author in scopus_authors:
        if not isinstance(author, dict):
            raise ValueError(f"Invalid Scopus author: {doi}")
        family = author.get("surname") or author.get("ce:surname") or ""
        if not family:
            family = (author.get("authname") or author.get("ce:indexed-name") or "").split(",")[0]
        family = _norm_title(family)
        if not family or family not in crossref_families[position:]:
            raise ValueError(f"Scopus/Crossref author mismatch: {doi}")
        position = crossref_families.index(family, position) + 1
    year = None
    for field in ("published-online", "published", "issued", "published-print"):
        date = work.get(field, {})
        try:
            year = date["date-parts"][0][0]
        except (KeyError, TypeError, IndexError):
            continue
        if isinstance(year, int) and not isinstance(year, bool) and 1800 <= year <= 2100:
            break
        year = None
    if year is None:
        raise ValueError(f"Crossref year missing: {doi}")
    scopus_year = _extract_year(entry)
    if scopus_year is not None:
        crossref_years = set()
        for field in ("published-online", "published", "issued", "published-print"):
            try:
                date_year = work[field]["date-parts"][0][0]
            except (KeyError, TypeError, IndexError):
                continue
            if isinstance(date_year, int) and not isinstance(date_year, bool):
                crossref_years.add(date_year)
        if scopus_year not in crossref_years:
            raise ValueError(f"Scopus/Crossref year mismatch: {doi}")
    return {
        "authors": "; ".join(names),
        "year": year,
        "title": titles[0].strip(),
        "venue": venues[0].strip(),
        "doi": doi,
        "link": f"https://doi.org/{doi}",
        "pdf": "",
        "tech": [],
        "project": "Miscellaneous",
    }


def merge_publications(existing, entries):
    validate_publications(existing)
    merged = list(existing)
    dois = {_norm_doi(pub.get("doi", "")) for pub in existing}
    titles = {_title_year(pub): _norm_doi(pub.get("doi", "")) for pub in existing}
    added = 0
    for entry in entries:
        doi = _extract_doi(entry)
        title_year = _title_year({"title": entry.get("dc:title", ""), "year": _extract_year(entry)})
        if doi and doi in dois:
            continue
        if title_year and title_year in titles:
            if not doi or not titles[title_year] or doi != titles[title_year]:
                raise ValueError(f"Conflicting DOIs for title: {entry.get('dc:title')}")
            continue
        pub = crossref_to_pub(entry)
        # Crossref's online year may differ from Scopus's print year.
        if _norm_doi(pub["doi"]) in dois:
            continue
        if _title_year(pub) in titles:
            if not titles[_title_year(pub)] or titles[_title_year(pub)] != doi:
                raise ValueError(f"Conflicting DOIs for title: {pub['title']}")
            continue
        merged.append(pub)
        dois.add(_norm_doi(pub["doi"]))
        titles[_title_year(pub)] = _norm_doi(pub["doi"])
        added += 1
        print(f"Adding: {pub['year']} — {pub['title']}")
    validate_publications(merged)
    return merged, added


def main():
    if not API_KEY:
        raise ValueError("SCOPUS_API_KEY environment variable is not set")
    with PUB_JSON_PATH.open(encoding="utf-8") as file:
        existing = json.load(file)
    merged, added = merge_publications(existing, fetch_all_documents())
    if added:
        merged.sort(key=lambda pub: (-pub["year"], pub["title"].lower()))
        with PUB_JSON_PATH.open("w", encoding="utf-8") as file:
            json.dump(merged, file, ensure_ascii=False, indent=2)
            file.write("\n")
    print(f"{added} new publication(s)")
    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as file:
            file.write(f"ADDED_COUNT={added}\n")


if __name__ == "__main__":
    main()
