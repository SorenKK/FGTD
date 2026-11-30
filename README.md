# Tutorial : FGTD - From GEO To Dataset 

FGTD (From GEO to Dataset) is a cross-platform desktop tool that integrates web scraping from the GEO DataSets portal with literature mining from PubMed. The app is built for researchers needing to retrieve, filter, and correlate experimental datasets and scientific publications quickly and interactively.

## v1.0.0 - Official Release

This marks the first ready-to-use release of **FGTD**. After extensive internal development, this version introduces major stability and performance upgrades:

### AI-Powered Core
- **Conceptual Ranking**: **AI-Powered Relevance Score**. Using **Qdrant vector search**, the system now ranks papers by conceptual similarity, understanding the context of your research.
- **Improved Similarity Map**: A refined algorithm for more accurate clustering and visualization of related works.

### Export & Visuals
- **Vector Graphics (SVG) and HTML**: You can now export your similarity maps and graphs in high-quality SVG format, ready for academic publications and presentations.
- **Focus Mode**: Introduced a distraction-free interface to help you concentrate on analysis without UI clutter.

### Technical Improvements
- **JSON Data Management**: Save and load your compilation data in JSON format for better portability and stability.
- **gotoGeo Navigation**: New direct access button to instantly jump to query check pages.
- **Deep Integration**: Added hyperlinks within the map to directly access similar papers and external tutorial resources.

## Architecture Overview
FGTD is structured in two main layers:

Frontend (React + Tailwind + Electron):
The user interface, built with React and styled with TailwindCSS, is packaged as a desktop app using Electron. It provides real-time interaction and displays results and statistics. 

**Backend (Python: Flask + Selenium + BeautifulSoup + Qdrant):**
The backend is a Python service responsible for scraping and parsing data. In v1.0, it now includes **Qdrant** and **Sentence Transformers** to perform neural network-based semantic analysis for the new scoring system.
The application workflow is summarized as follows: 



<img width="2244" height="3108" alt="workflow_fgtd" src="https://github.com/user-attachments/assets/bf91e956-ae45-471e-8357-a53e5ce41871" />


# How to install 
Once you have downloaded the Windows installer from the release section, simply run it as administrator to ensure proper installation.
After the installation is complete, the application will be available and ready to use. 
For the Linux version, simply download the `.AppImage` file and run it.  
Make sure that support for AppImage files is available on your system.  
For example, on Debian/Ubuntu-based systems you can install it with:

```bash
sudo apt install libfuse2

# If you encounter issues running the AppImage, try launching it using the no-sandbox mode:
./File.AppImage --no-sandbox

```

# Search Form Overview
Once the application is launched, you will be presented with the following **search form module**, which needs to be filled out to start the analysis:

<img width="786" height="1342" alt="Screenshot 2026-04-15 134213" src="https://github.com/user-attachments/assets/5ce22a9d-180e-4d90-b574-ab0bdb1c373a" />


At the top of the form, you are asked to enter an **email address**.  
This is required solely to access the **PubMed API**, as it is mandated by NCBI.  
No personal data is stored or collected — user privacy is fully respected.
Below the mail space, you can also provide your NCBI API key (optional) for faster data retrieval.
### New: Focus Mode
When interacting with the Search Form, FGTD v1.0 automatically engages **Focus Mode**. This highlights the active input field and dims the surrounding background, providing a distraction-free environment to minimize errors during query setup.
## Query section

Below that, you’ll find the **query input field**, where you can enter your search term (e.g. breast cancer).  
This is the core of your search and defines what will be queried on the GEO database.

Once the query is set, click on **"Check Query & Filter"**.  

![Screenshot 2025-06-18 083834](https://github.com/user-attachments/assets/269ddb19-7ff3-451b-b7f8-3a4160d68972)

This will open a **dropdown panel** (as shown in the screenshot below, from the pre-release version), allowing you to select **preliminary filters** such as:

- Organism  
- Study Type  
- Subset Variables
- Attribute Name (in pre-release version)
- Supplementary Files  
- Date Range

After choosing your filters, click **"Confirm and Check Query"**.  
The app will then check how many **GEO pages** and **PubMed articles** are available for that query-filter combination.  
It will also **suggest an appropriate number of pages** to analyze, which will be auto-filled in the page selection field.

## Keywords and MeSH Terms - exact terms research

In the next section, you can enter **keywords** and **MeSH terms** relevant to your research.

- **Keywords** are searched within the **GEO summary** and, if available, in the **abstract** of the linked PubMed article.
- **MeSH terms** are searched specifically in the **MeSH section** of the associated PubMed article.

>  **Important note:**  
> This application performs text mining based on **exact matches** of the strings you provide.  
> Variations in wording may lead to missed results.  
> 
> For example:  
> - Searching for `RNA sequencing` will **not** match `RNA-seq`  
> - Typing `ATP` will **not** match `Adenosine triphosphate`
> 
> To improve results, it is recommended to include **multiple variations** of key terms, such as acronyms, synonyms, or alternative spellings  
> *(e.g., `RNA sequencing`, `RNA-seq`, `transcriptome sequencing`)*.


During the analysis, each keyword or MeSH term you enter will be checked for presence.  
If a match is found, the corresponding column in the final results table will be marked with a `1`, otherwise `0`.

This binary system allows you to **easily filter** the papers or datasets that are most relevant to your research goals, directly from the final tabular output.

Below the MeSH Terms section, you can define the **number of GEO pages** to scrape.  
The higher the number of pages, the more datasets and associated papers will be analyzed — but this also increases the overall processing time.

Next, you can choose the **file format** for the **unfiltered output** (CSV or Excel), which will be automatically downloaded if you leave **"Yes"** selected in the *"Automatic download of unfiltered file?"* option.

You also have the option to **remove empty columns** from the final output, helping to keep your results clean and focused.

### Analysis Modes

The final setting is the **analysis mode**:

- **Normal Mode**: Only GSE entries that explicitly list a **PMID** (PubMed ID) are analyzed.  
  This makes the process faster — about **10% quicker** than Ultra Mode — and is ideal for large-scale queries.
  
- **Ultra Mode**: Bypasses the PMID restriction by scraping **all available papers** linked to the query results.  
  This offers a more comprehensive analysis, but takes slightly longer to complete.

Choose the mode based on the **depth vs speed** trade-off that suits your research.
Now it's possibile to click on "Start Scraping" to start the analysis. 
You can now save and load your queries in .json file-format
# Processing Phase

Once the analysis is launched, the app navigates to the **processing page**, where you can monitor the progress in real time.

![Screenshot 2025-06-18 091435](https://github.com/user-attachments/assets/d15b6fc3-b296-4086-ae57-c26a6cff592f)

This page provides:
- An **estimated processing time**, which depends on the size of the query, your internet connection, and the current load on external servers (e.g., GEO, PubMed).
- A **toggleable terminal view**, where you can inspect the live log output of the scraping process.

## Timing Breakdown

- Applying filters: ~**40 seconds**
- Scraping a single GEO page (20 papers) : ~**50 seconds to 1 minute**

These durations are indicative and may vary slightly depending on network speed and server responsiveness.

Since the application is lightweight, you can safely launch the analysis and continue working on other tasks —  
letting the program handle the bibliographic search for you.
Once processing is complete, the user is taken to the **Results Overview** page,  
where all findings are summarized in a clear, interactive dashboard.

# Results Overview

Once the processing is complete, the user is automatically redirected to the **Results Overview** page.

## Summary Panel

At the top of the page, a **summary panel** displays the details of the search:
- Query terms
- Keywords and MeSH terms used
- Applied filters (e.g., organism, study type, date range)

This gives a clear and immediate overview of the scope and criteria of your analysis.

##  GSE–PMID Associations

Immediately below, a **tabular list of GSE–PMID associations** is displayed.  
For each dataset, you can view:
- The study title (if the GSE does not have a PMID associated ) or The PubMed ID (PMID)
- The corresponding GSE accession code
  
![Screenshot 2025-06-18 092123](https://github.com/user-attachments/assets/ef6ef0cc-98f1-4d32-adae-b453b83ca651)

You can expand the table to show all results using the **"Show All Rows"** button.

Further down, the app shows a **preview of the complete dataset** generated after the scraping process.  

![Screenshot 2025-06-18 092310](https://github.com/user-attachments/assets/b7a4edb3-be05-4df2-8400-aa6e28db1f42)

> If **automatic download** is enabled, the raw table is saved in the app folder.  
> A filtered version will be available on the next page.

# Analysis Tools

By clicking **"Continue Analysis"**, you are redirected to the **interactive data table**, where all the collected information is organized into a detailed and filterable structure.

## Table Structure

The table is divided into **five macro-sections** (column groups) for easier navigation:

1. **Article Info**
2. **Procedure Info & Summary**
3. **Additional Info**
4. **First 3 Samples and Info**
5. **MeSH Term in Articles and Keywords**

Each group contains relevant columns, including:

- `Relevance` (New in v1.0: AI-calculated score 0.0 - 1.0)
- `Title/PMID`
- `GSE`
- `Date`
- `Platform`
- `Organisms`
- `Instrument_1`, `Instrument_2`, `Instrument_3`
- `Summary`
- `Series Matrix Link`, `SOFT formatted family file(s) Link`, `MINiML formatted family file(s) Link`
- `BioProject link`, `Geo2R`, `Other link and GDV`
- `SRA Run Selector`
- `Samples_1`, `Samples_2`, `Samples_3`, `Samples_Count`
- A column for each keyword or mesh term entered in the pre-analysis phase

##  Filtering and Interaction

Each column can be filtered by clicking the small arrow next to its name:
- You can type in a **search term** to filter specific values
- Or click on available options directly (e.g., `"Homo sapiens"`, `"Illumina"`)

The **keyword and MeSH term columns** (`0` or `1`) allow binary filtering:
- `1` = the term was found
- `0` = the term was not found

> 🔗 All **blue-highlighted strings** in the table are **clickable hyperlinks** that lead to the corresponding **GEO**, **PubMed**, or **SRA** pages.

---

<img width="3762" height="332" alt="Screenshot 2026-04-15 115841" src="https://github.com/user-attachments/assets/973c74e8-1ac2-4235-8f1a-eb14dbaad1ee" />


---

## Export Options

Once you've applied the desired filters, you can export the resulting data in:
- `.CSV` format
- `.XLSX` format

Use the **"Download Filtered Table"** button at the bottom of the page to save your results locally.

##  Statistics & Charts

By clicking **"Statistics & Charts"**, you can access an advanced module for statistical analysis and data visualization.

This section is dynamically built based on the filters applied in the previous table — meaning only the **selected studies** are analyzed, making the results more precise and relevant.

### Key Features:

- **Metric Indicators**: For each keyword or concept, FGTD computes:
  - `Total Max`: total occurrences across all selected papers
  - `Average`: average distribution per paper
  - `Count`: number of papers where the term appears
  
> **New:** All charts can now be exported as **Vector Graphics (SVG)** for high-quality use in scientific publications.
- **Bar Chart**: Visualizes the frequency of keywords across studies, helping to identify dominant or underrepresented topics.

- **Pie Chart**: Shows the relative importance of each term as a percentage of the total, offering a quick comparison of thematic weight.

- **Similarity Map**: Highlights relationships between scientific papers.
> **New:** In v1.0, the network graph uses a **"boosted" relative scoring algorithm**. This makes relationships between papers clearer, grouping conceptually similar studies more effectively than before.
- **Keyword Trend Over Publications**: Displays the **cumulative timeline** of keyword usage, revealing how scientific terms evolve over time.

  # Under the Hood: The Scoring Algorithm

FGTD v1.0 introduces a sophisticated ranking system that goes beyond simple keyword counting. The scraper uses a hybrid approach combining **NLP (Natural Language Processing)** and traditional bibliometrics.



The final `Relevance Score` is calculated as follows:

### 1. Textual Analysis ($T_{score}$) - 75% Weight
The content (Title + Summary) is analyzed via three vectors:
* **S_score (Semantic):** Uses `sentence-transformers` and **Qdrant** to calculate cosine similarity between your query and the paper's meaning.
* **K_score (Keyword Champion):** Uses a "Champion" logic, heavily rewarding papers with the highest density of your specific keywords.
* **M_score (MeSH):** A binary check for specific Medical Subject Headings.

### 2. Bibliographic Impact ($B_{score}$) - 25% Weight
Evaluates the paper's impact:
* **R_score (Recency):** Favors newer publications.
* **C_score (Citations):** Applies a logarithmic scale to citation counts to balance famous papers with niche findings.

### Final Formula
$$Relevance = (T_{score} \cdot 0.75) + (B_{score} \cdot 0.25)$$

This ensures that results are prioritized by **semantic relevance** to your specific query, rather than just popularity.

Below a representation of the displayed Reference score:

<img width="794" height="1188" alt="Screenshot from 2026-01-12 11-32-00" src="https://github.com/user-attachments/assets/fcdfc485-83e2-42c2-9225-a40534f90b2f" />

#### ( *Below placeholder images of the graphs*) 


![image](https://github.com/user-attachments/assets/16acabe5-196f-4d28-a77f-e1d7bffcb18e)

![image](https://github.com/user-attachments/assets/045a8654-d74c-4f9d-9c57-bc58a361ad01)

<img width="3705" height="1287" alt="Screenshot 2026-04-15 115815" src="https://github.com/user-attachments/assets/1bfc1da8-fd97-497e-8250-a4a4d9b8cb49" />

---

# How to cite

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.20731387.svg)](https://doi.org/10.5281/zenodo.20731387)

If you use FGTD, or software derived from it, please cite both the article and the software archive:

**Article (preprint, not yet peer reviewed)**

Orilio F, Turdo A, Angeloro F, Nigita G, Verona F, Stassi G, Todaro M, Di Bella S. FGTD: a desktop application for GEO dataset discovery with sample-level metadata extraction and local semantic relevance scoring. *Research Square* (2026). https://doi.org/10.21203/rs.3.rs-11430565/v1

**Software**

Orilio F, Turdo A, Angeloro F, Nigita G, Stassi G, Todaro M, Di Bella S. FGTD: From GEO To Dataset, version 1.0.0. *Zenodo* (2026). https://doi.org/10.5281/zenodo.23472013

```bibtex
@article{orilio2026fgtd,
  title   = {FGTD: a desktop application for GEO dataset discovery with sample-level metadata extraction and local semantic relevance scoring},
  author  = {Orilio, Francesco and Turdo, Alice and Angeloro, Francesca and Nigita, Giovanni and Verona, Francesco and Stassi, Giorgio and Todaro, Matilde and Di Bella, Sebastiano},
  journal = {Research Square},
  year    = {2026},
  note    = {Preprint},
  doi     = {10.21203/rs.3.rs-11430565/v1}
}

@software{orilio2026fgtd_software,
  title   = {FGTD: From GEO To Dataset},
  author  = {Orilio, Francesco and Turdo, Alice and Angeloro, Francesca and Nigita, Giovanni and Stassi, Giorgio and Todaro, Matilde and Di Bella, Sebastiano},
  version = {1.0.0},
  year    = {2026},
  publisher = {Zenodo},
  doi     = {10.5281/zenodo.23472013}
}
```

The same information is available from the **"Cite this repository"** button on the right of this page (file `CITATION.cff`).




![image](https://github.com/user-attachments/assets/58c10255-f0ce-4862-a881-af613ad1aa19)



