# Guide to MeSH Terms in FGTD

MeSH terms are an optional field. They contribute to the **M** component of the relevance score (weight 0.20 when active alongside keywords).

## How Matching Works

FGTD reads MeSH terms from the PubMed record linked to the dataset. PubMed does not annotate records with the bare descriptor: it annotates them with qualifiers and with an asterisk indicating the major topic. A real record contains entries like:

```text
Breast Neoplasms/genetics/metabolism/*pathology
*Drug Resistance, Neoplasm
Receptors, Estrogen/*antagonists & inhibitors
Female
Humans
```

Before matching, FGTD reduces each entry to the descriptor alone (`Breast Neoplasms/genetics/*pathology` becomes `Breast Neoplasms`, `*Drug Resistance, Neoplasm` becomes `Drug Resistance, Neoplasm`) and matches them **case-insensitively**. Therefore, you just need to type the descriptor: `breast neoplasms`, `Breast Neoplasms`, and `BREAST NEOPLASMS` will yield the same result.

## Choosing a Term

The term must be an existing MeSH descriptor. The MeSH field dropdown menu suggests the entire vocabulary, **30,954 descriptors** (source: NLM, `mtrees2025.bin`), prioritizing terms that start with your input at the top, followed by terms containing it — which is useful because many descriptors are inverted (`Neoplasms, Breast Male`).

The vocabulary is also available in [`mesh_terms_2025.txt`](mesh_terms_2025.txt):

```bash
grep -ix "breast neoplasms" docs/mesh_terms_2025.txt
```

Alternatively, check <https://meshb.nlm.nih.gov/search> under the *MeSH Heading* field.

Commercial or clinical names are not descriptors: `Breast Cancer` does not exist, the descriptor is `Breast Neoplasms`; `TNBC` does not exist, the descriptor is `Triple Negative Breast Neoplasms`.

## What to Expect

Two limitations remain, and they are not user errors:

1. **Only datasets with a linked PubMed record can match.** In the baseline run of 1,264 Series, 937 (74%) had a PMID; for the rest, the M component is 0 regardless of the term entered.
2. **The descriptor must be chosen at the right specificity.** PubMed assigns the most specific relevant descriptor, not the entire chain of ancestors: an article indexed with `Triple Negative Breast Neoplasms` might not also carry `Breast Neoplasms`. It is advisable to enter multiple descriptors from the same branch instead of just one.

Very general terms (`Humans`, `Female`) match almost everywhere and thus offer no discrimination: they increase the score of all records equally. Terms that are too rare will match very few records. Intermediate-level descriptors, specific to the disease or biological process, are the ones that truly differentiate the ranking.