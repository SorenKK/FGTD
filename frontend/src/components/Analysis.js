import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Network, DataSet } from 'vis-network/standalone';

// --- HELPER LOGICA DOWNLOAD (SVG PURO PER GRAFICI) ---
const performDownload = (ref, fileName, isCanvas = false, networkInstance = null) => {
    if (!ref.current) return;

    if (isCanvas && networkInstance && networkInstance.current) {
        // --- LOGICA MAPPA (VIS.JS) -> PNG ---
        const canvas = ref.current.querySelector('canvas');
        if (!canvas) return;

        const originalScale = networkInstance.current.getScale();
        const originalPosition = networkInstance.current.getViewPosition();

        networkInstance.current.fit({ animation: false });

        setTimeout(() => {
            try {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = canvas.width;
                tempCanvas.height = canvas.height;
                const ctx = tempCanvas.getContext('2d');

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
                
                ctx.drawImage(canvas, 0, 0);

                const link = document.createElement('a');
                link.download = `${fileName}.png`;
                link.href = tempCanvas.toDataURL('image/png', 1.0);
                link.click();
            } catch (e) {
                console.error("Errore download mappa:", e);
                alert("Errore durante il salvataggio della mappa.");
            } finally {
                networkInstance.current.moveTo({
                    position: originalPosition,
                    scale: originalScale,
                    animation: false
                });
            }
        }, 100);

    } else {
        // --- LOGICA GRAFICI (RECHARTS) -> SVG ---
        const svgElement = ref.current.querySelector('svg');
        if (svgElement) {
            const serializer = new XMLSerializer();
            let source = serializer.serializeToString(svgElement);

            if(!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)){
                source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
            }
            if(!source.match(/^<svg[^>]+xmlns:xlink="http\:\/\/www\.w3\.org\/1999\/xlink"/)){
                source = source.replace(/^<svg/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
            }

            source = '<?xml version="1.0" standalone="no"?>\r\n' + source;

            const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
            
            const link = document.createElement('a');
            link.download = `${fileName}.svg`;
            link.href = url;
            link.click();
        }
    }
};

const DownloadMenu = ({ chartRef, fileName, isCanvas, btnStyle }) => {
    const handleSave = () => {
        performDownload(chartRef, fileName, isCanvas);
    };

    return (
        <button onClick={handleSave} style={btnStyle}>
            {isCanvas ? 'Download PNG (Map)' : 'Download SVG (Vector)'}
        </button>
    );
};

// --- COMPONENTI INTERNI ---

const DataVisualization = ({ tableData, isDarkMode }) => {
  const networkRef = useRef(null);
  const barChartRef = useRef(null);
  const pieChartRef = useRef(null);
  const lineChartRef = useRef(null);
  
  // Ref per l'istanza di Vis Network
  const visNetworkInstance = useRef(null);

  const [selectedPaper, setSelectedPaper] = useState(tableData.length > 0 ? tableData[0]['Title/PMID'] : null);
  const relevantColumns = Object.keys(tableData[0] || {}).slice(23);

  const statistics = useMemo(() => {
    if (!tableData.length) return {};
    const stats = {};
    relevantColumns.forEach((column) => {
      const { sum, count } = tableData.reduce(
        (acc, row) => {
          const text = new DOMParser().parseFromString(row[column], 'text/html').body.textContent.trim();
          const value = isNaN(text) ? 0 : Number(text);
          acc.sum += value;
          acc.count += 1;
          return acc;
        },
        { sum: 0, count: 0 }
      );
      stats[column] = { max: sum, avg: sum / count, count };
    });
    return stats;
  }, [tableData, relevantColumns]);

  const stopwords = new Set([
      "a", "about", "above", "across", "after", "afterwards", "again", "against", "all", "almost", "alone", "along", 
      "already", "also", "although", "always", "am", "among", "amongst", "amoungst", "amount", "an", "and", "another", 
      "any", "anyhow", "anyone", "anything", "anyway", "anywhere", "are", "around", "as", "at", "back", "be", "became", 
      "because", "become", "becomes", "becoming", "been", "before", "beforehand", "behind", "being", "below", "beside", 
      "besides", "between", "beyond", "bill", "both", "bottom", "but", "by", "call", "can", "cannot", "cant", "co", "con", 
      "could", "couldnt", "cry", "de", "describe", "detail", "do", "done", "down", "due", "during", "each", "eg", "eight", 
      "either", "eleven", "else", "elsewhere", "empty", "enough", "etc", "even", "ever", "every", "everyone", "everything", 
      "everywhere", "except", "few", "fifteen", "fifty", "fill", "find", "fire", "first", "five", "for", "former", 
      "formerly", "forty", "found", "four", "from", "front", "full", "further", "get", "give", "go", "had", "has", "hasnt", 
      "have", "he", "hence", "her", "here", "hereafter", "hereby", "herein", "hereupon", "hers", "herself", "him", 
      "himself", "his", "how", "however", "hundred", "ie", "if", "in", "inc", "indeed", "interest", "into", "is", "it", 
      "its", "itself", "keep", "last", "latter", "latterly", "least", "less", "ltd", "made", "many", "may", "me", 
      "meanwhile", "might", "mill", "mine", "more", "moreover", "most", "mostly", "move", "much", "must", "my", "myself", 
      "name", "namely", "neither", "never", "nevertheless", "next", "nine", "no", "nobody", "none", "noone", "nor", "not", 
      "nothing", "now", "nowhere", "of", "off", "often", "on", "once", "one", "only", "onto", "or", "other", "others", 
      "otherwise", "our", "ours", "ourselves", "out", "over", "own", "part", "per", "perhaps", "please", "put", "rather", 
      "re", "same", "see", "seem", "seemed", "seeming", "seems", "serious", "several", "she", "should", "show", "side", 
      "since", "sincere", "six", "sixty", "so", "some", "somehow", "someone", "something", "sometime", "sometimes", 
      "somewhere", "still", "such", "system", "take", "ten", "than", "that", "the", "their", "them", "themselves", "then", 
      "thence", "there", "thereafter", "thereby", "therefore", "therein", "thereupon", "these", "they", "thick", "thin", 
      "third", "this", "those", "though", "three", "through", "throughout", "thru", "thus", "to", "together", "too", 
      "top", "toward", "towards", "twelve", "twenty", "two", "un", "under", "until", "up", "upon", "us", "very", "via", 
      "was", "we", "well", "were", "what", "whatever", "when", "whence", "whenever", "where", "whereafter", "whereas", 
      "whereby", "wherein", "whereupon", "wherever", "whether", "which", "while", "whither", "who", "whoever", "whole", 
      "whom", "whose", "why", "will", "with", "within", "without", "would", "yet", "you", "your", "yours", "yourself", 
      "yourselves"
  ]);
  
  // Tokenizer simile a Python r'\b\w+\b'
  const tokenize = (text) => {
      return text.toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ') 
          .split(/\s+/)                
          .filter(word => word.length > 1 && !stopwords.has(word));
  };

  const calculateTFIDF = (documents) => {
    // 1. Term Frequency (TF)
    const termFrequencies = documents.map(doc => {
        const words = tokenize(doc);
        const freq = {};
        words.forEach(word => { freq[word] = (freq[word] || 0) + 1; });
        return freq; 
    });

    // 2. Inverse Document Frequency (IDF) - Formula sklearn smooth_idf=True
    const docCount = documents.length;
    const allWords = new Set(termFrequencies.flatMap(tf => Object.keys(tf)));
    const idf = {};

    allWords.forEach(word => {
        const docFreq = termFrequencies.filter(doc => doc[word]).length;
        idf[word] = Math.log((1 + docCount) / (1 + docFreq)) + 1;
    });

    // 3. TF-IDF Vectors
    const tfidf = termFrequencies.map(doc => {
        const docTFIDF = {};
        Object.keys(doc).forEach(word => {
            docTFIDF[word] = doc[word] * idf[word];
        });
        return docTFIDF;
    });

    return tfidf;
  };
  
  const cosineSimilarity = (vec1, vec2) => {
      const allWords = new Set([...Object.keys(vec1), ...Object.keys(vec2)]);
      const dotProduct = [...allWords].reduce((sum, word) => sum + (vec1[word] || 0) * (vec2[word] || 0), 0);
      const magnitude1 = Math.sqrt(Object.values(vec1).reduce((sum, val) => sum + val ** 2, 0));
      const magnitude2 = Math.sqrt(Object.values(vec2).reduce((sum, val) => sum + val ** 2, 0));
      return magnitude1 && magnitude2 ? dotProduct / (magnitude1 * magnitude2) : 0;
  };
  
  const calculateSimilarity = (papers, selectedIndex) => {
      if (!papers || !Array.isArray(papers) || selectedIndex < 0 || selectedIndex >= papers.length) return [];
      
      const texts = papers.map(paper => {
          const summary = new DOMParser().parseFromString(paper.Summary || '', 'text/html').body.textContent.trim();
          const keywords = relevantColumns
              .filter(key => parseInt(paper[key]) === 1)
              .join(' ');
          
          return `${summary} ${keywords}`;
      });

      const tfidfVectors = calculateTFIDF(texts);
      return tfidfVectors.map((vec, i) => cosineSimilarity(tfidfVectors[selectedIndex], vec));
  };

  function extractPMID(paper) {
    const htmlContent = paper["Title/PMID"] || "";
    const match = /PMID[:\s]*(\d+)/i.exec(htmlContent);
    return match ? match[1] : new DOMParser().parseFromString(htmlContent, "text/html").body.textContent.trim() || "No PMID";
  }
  function extractGSE(paper) {
    const htmlContent = paper["GSE"] || "";
    const match = /GSE[:\s]*(\d+)/i.exec(htmlContent);
    return match ? match[1] : new DOMParser().parseFromString(htmlContent, "text/html").body.textContent.trim() || "No GSE";
  }
  const cleanHTML = (htmlString) => {
    const doc = new DOMParser().parseFromString(htmlString, 'text/html');
    doc.querySelectorAll('button, script, style').forEach(el => el.remove());
    return doc.body.textContent.trim();
  };
  
// --- NUOVO USEEFFECT PER LA RETE (Boosted Scores) ---
  useEffect(() => {
    if (!networkRef.current || !tableData.length) return; 
    
    let selectedIndex = -1;
    if (selectedPaper) { 
        selectedIndex = tableData.findIndex(paper => paper['Title/PMID'] === selectedPaper); 
    } else if (tableData.length > 0) { 
        selectedIndex = 0; 
    }

    if (selectedIndex === -1) return;

    // 1. Calcola la similarità grezza (TF-IDF locale)
    const rawScores = calculateSimilarity(tableData, selectedIndex);

    // 2. Trova il punteggio massimo tra i vicini (escluso se stesso)
    let maxScoreFound = 0;
    rawScores.forEach((score, i) => {
        if (i !== selectedIndex && score > maxScoreFound) {
            maxScoreFound = score;
        }
    });

    // Fattore di scala: se il massimo è 0.18, divideremo tutti per 0.18
    // Se il massimo è troppo basso (< 0.01), evitiamo divisioni strane
    const scalingFactor = maxScoreFound > 0.01 ? maxScoreFound : 1;

    // 3. Calcola i punteggi "Boosted" (Relativi)
    const boostedScores = rawScores.map(s => {
        if (s >= 0.99) return 1; // Se stesso resta 1
        
        // Calcolo relativo: 0.09 su max 0.18 diventa 0.5
        let relative = s / scalingFactor; 
        
        // Spinta visiva: Radice quadrata per alzare i medi (0.25 -> 0.5)
        return Math.min(relative, 1.0); 
    });

    // Helper per il titolo del tooltip
    const formatNodeTitle = (paper, relevantColumns, score, originalScore) => {
      const pmid = extractPMID(paper);
      const gse = extractGSE(paper);
      const keywords = relevantColumns.filter(key => parseInt(paper[key]) === 1).join(', ');
      
      // Mostra percentuale relativa e score grezzo
      return `PMID: ${pmid}\nGSE: ${gse}\nMatch Score: ${(score * 100).toFixed(0)}% (Raw: ${originalScore.toFixed(3)})\nKeywords: ${keywords}`;
    };

    // 4. Crea i Nodi
    const nodes = new DataSet(tableData.map((paper, index) => {
        const boosted = boostedScores[index] || 0;
        const raw = rawScores[index] || 0;

        // Nodo Selezionato (Rosso)
        if (index === selectedIndex) {
             return { 
                 id: index, 
                 label: `MAIN`, 
                 title: formatNodeTitle(paper, relevantColumns, 1.0, 1.0), 
                 color: { background: '#ff4136', border: '#ff1100' }, 
                 x: 0, y: 0, size: 30 
             };
        }

        // Colore basato sullo score relativo (Boosted)
        let bgColor = '#1f77b4'; // Blu (Bassa somiglianza relativa)
        if (boosted >= 0.94) bgColor = '#808080'; // Grigio (Altissimo - Come prima)
        else if (boosted > 0.7) bgColor = '#FFD700'; // Verde (Alta somiglianza relativa)
        else if (boosted > 0.4) bgColor ='#2ca02c'; // Giallo (Media)

        // Distanza dal centro inversamente proporzionale alla somiglianza
        const distance = boosted > 0.7 ? 150 : (boosted > 0.4 ? 250 : 400);
        const angle = (index / tableData.length) * 2 * Math.PI;

        return { 
            id: index, 
            label: `${index + 1}`, 
            title: formatNodeTitle(paper, relevantColumns, boosted, raw), 
            color: { background: bgColor, border: '#2B7CE9' }, 
            x: Math.cos(angle) * distance, 
            y: Math.sin(angle) * distance,
            size: 15 + (boosted * 10) 
        };
    }));

    // 5. Crea gli Archi
    // Filtro più permissivo: mostriamo tutto ciò che ha almeno il 10% di somiglianza relativa
    const edges = boostedScores.map((score, i) => {
        if (i === selectedIndex || score < 0.1) return null; 
        return { 
            id: i, 
            from: selectedIndex, 
            to: i, 
            value: score, 
            // Colore arco coerente col nodo
            color: score >= 0.94 ? '#808080' : (score > 0.7 ? '#FFD700' : (score > 0.4 ? '#2ca02c' : '#1f77b4')),
            width: 1 + (score * 4) 
        };
    }).filter(e => e !== null);
    
    // 6. Inizializza Vis Network
    if(visNetworkInstance.current) {
        visNetworkInstance.current.destroy();
    }

    visNetworkInstance.current = new Network(networkRef.current, { nodes, edges }, { 
        nodes: { shape: 'dot', font: { size: 14, color: isDarkMode ? '#fff' : '#000' } }, 
        edges: { smooth: { type: 'continuous' } }, 
        layout: { improvedLayout: true }, 
        physics: { 
            enabled: true, 
            stabilization: { iterations: 200 },
            barnesHut: { gravitationalConstant: -3000, springLength: 200 }
        } 
    }); 
  }, [tableData, selectedPaper, isDarkMode]); // Aggiunto isDarkMode alle dipendenze

  const COLORS = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf'];
  const chartData = Object.entries(statistics).map(([key, value]) => ({ name: key, max: value.max, avg: value.avg }));
  const filteredPieData = Object.entries(statistics).map(([name, value]) => ({ name, value: value.max })).filter(({ value }) => value !== 0);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: isDarkMode ? '#333' : 'white', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', color: isDarkMode ? '#fff' : '#000' }}>
          <p style={{ fontWeight: 500 }}>{payload[0].name}</p>
          <p>Count: {payload[0].value.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  const btnStyle = { backgroundColor: '#4caf50', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' };
  const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: isDarkMode ? '#2365a9' : '#2365a9', color: isDarkMode ? '#000000' : '#ffffff', padding: '1.5rem' }}>
      
      {/* Statistical Analysis */}
      <div style={{ padding: '1.5rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.5rem', backgroundColor: isDarkMode ? '#000' : '#fff' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600', color: isDarkMode ? '#fff' : '#4a5568', marginBottom: '16px' }}>Statistical Analysis</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {Object.entries(statistics).map(([column, stats]) => (
            <div key={column} style={{ padding: '1rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.375rem', minWidth: '200px', backgroundColor: isDarkMode ? '#333' : '#fff', color: isDarkMode ? '#fff' : '#000' }}>
              <h3 style={{ fontWeight: 500 }}>{column}</h3>
              <p>Max: {stats.max.toFixed(2)}</p>
              <p>Avg: {stats.avg.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart */}
      <div style={{ padding: '1.5rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.5rem', backgroundColor: isDarkMode ? '#000' : '#fff' }}>
        <div style={headerStyle}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: isDarkMode ? '#fff' : '#000' }}>Distribution Analysis</h2>
            <DownloadMenu chartRef={barChartRef} fileName="Distribution_Analysis" btnStyle={btnStyle} isDarkMode={isDarkMode} />
        </div>
        <div style={{ height: '400px' }} ref={barChartRef}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke={isDarkMode ? '#fff' : '#000'} />
              <YAxis stroke={isDarkMode ? '#fff' : '#000'} />
              <Tooltip /> <Legend />
              <Bar dataKey="max" fill="#8884d8" name="Max (Total)" />
              <Bar dataKey="avg" fill="#82ca9d" name="Average" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Similarity Map WITH LEGEND */}
      <div style={{ padding: '1.5rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.5rem', backgroundColor: isDarkMode ? '#333' : 'white' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem', color: isDarkMode ? '#ffffff' : '#000000' }}>Similarity Map</h2>
          
          <div style={{ marginBottom: '1rem' }}>
              <label htmlFor="paper-select" style={{ marginRight: '0.5rem', color: isDarkMode ? '#ffffff' : '#000000' }}>Select a paper:</label>
              <select
                  id="paper-select"
                  value={selectedPaper || ''}
                  onChange={(e) => setSelectedPaper(e.target.value)}
                  style={{ 
                      padding: '0.5rem', 
                      color: isDarkMode ? '#ffffff' : '#000000', 
                      backgroundColor: isDarkMode ? '#222222' : '#ffffff', 
                      borderRadius: '4px', 
                      position:'relative',
                      maxWidth:'90%',
                      border: `1px solid ${isDarkMode ? '#ffffff' : '#000000'}`
                  }}
              >
                  <option value="">-- Select --</option>
                  {tableData.map((paper, index) => (
                      <option key={index} value={paper['Title/PMID']} style={{backgroundColor:index % 2 === 0 ? '#f0f0f0' : '#e0e0e0'}}>
                          {index + 1} - PMID/Title: {extractPMID(paper).slice(0, 150)}{extractPMID(paper).length > 150 ? '...' : ''}
                      </option>
                  ))}
              </select>
          </div>

          {/* Graph Container */}
          <div style={{ height: '600px' }} ref={networkRef} />

          {/* Legend */}
          <div style={{ marginTop: '1rem', padding: '1rem', borderRadius: '8px', backgroundColor: isDarkMode ? '#222222' : '#f8f9fa' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem', color: isDarkMode ? '#ffffff' : '#000000' }}>Legend</h3>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{width: '20px',height: '20px',backgroundColor: '#ff1100', borderRadius: '50%',marginRight: '10px' }}></span>
                  <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>Selected</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ width: '20px', height: '20px', backgroundColor: '#808080', borderRadius: '50%', marginRight: '10px' }}></span>
                  <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>same paper (with different GSE) or extremely similar paper</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ width: '20px', height: '20px', backgroundColor: '#FFD700', borderRadius: '50%', marginRight: '10px' }}></span>
                  <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>High similarity (&gt; 70%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ width: '20px', height: '20px', backgroundColor: '#2ca02c', borderRadius: '50%', marginRight: '10px' }}></span>
                  <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>Medium similarity (30% - 70%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ width: '20px', height: '20px', backgroundColor: '#1f77b4', borderRadius: '50%', marginRight: '10px' }}></span>
                  <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>Low similarity (&lt; 30%)</span>
              </div>
          </div>
      </div>

      {/* Pie Chart */}
      <div style={{ padding: '1.5rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.5rem', backgroundColor: isDarkMode ? '#333' : 'white' }}>
        <div style={headerStyle}>
             <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: isDarkMode ? '#fff' : '#000' }}>Keyword Distribution</h2>
             <DownloadMenu chartRef={pieChartRef} fileName="Keyword_Distribution" btnStyle={btnStyle} isDarkMode={isDarkMode} />
        </div>
        <div style={{ height: '400px' }} ref={pieChartRef}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={filteredPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({ name }) => name} labelLine={true}>
                {filteredPieData.map((entry, index) => ( <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} /> ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} /> <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line Chart */}
      <div style={{ padding: '1.5rem', border: `1px solid ${isDarkMode ? '#333' : '#e5e7eb'}`, borderRadius: '0.5rem', backgroundColor: isDarkMode ? '#333' : 'white' }}>
          <div style={headerStyle}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: isDarkMode ? '#fff' : '#000' }}>Keyword Trend</h2>
            <DownloadMenu chartRef={lineChartRef} fileName="Keyword_Trend" btnStyle={btnStyle} isDarkMode={isDarkMode} />
          </div>
          <div style={{ height: '400px' }} ref={lineChartRef}>
              <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(() => {
                        const sortedData = tableData.filter(row => row.Date && row.Date.match(/\d{2}\/\d{2}\/\d{4}/)).sort((a, b) => new Date(a.Date.split('/').reverse().join('-')) - new Date(b.Date.split('/').reverse().join('-')));
                        let cumulativeCounts = {}; 
                        return sortedData.map((row, index) => {
                            const currentRow = { period: row.Date };
                            Object.keys(row).slice(23).forEach(keyword => { 
                                    const k = keyword.trim().toLowerCase();
                                    const v = parseInt(row[keyword]) || 0;
                                    cumulativeCounts[k] = (index === 0 ? v : (cumulativeCounts[k] || 0) + v);
                                    currentRow[k] = cumulativeCounts[k]; 
                                });
                            return currentRow;
                        });
                    })()} margin={{ top: 10, right: 30, left: 10, bottom: 30 }}>
                      <XAxis dataKey="period" stroke={isDarkMode ? '#fff' : '#000'} angle={-45} textAnchor="end" height={70} />
                      <YAxis stroke={isDarkMode ? '#fff' : '#000'} />
                      <Tooltip contentStyle={{ backgroundColor: isDarkMode ? '#333' : 'white', color: isDarkMode ? '#fff' : '#000' }} /> <Legend />
                      {tableData[0] && Object.keys(tableData[0]).slice(23).map((keyword, index) => (
                            <Line key={keyword} type="monotone" dataKey={keyword.trim().toLowerCase()} stroke={COLORS[index % COLORS.length]} name={keyword} dot={false} strokeWidth={2} />
                          ))}
                  </LineChart>
              </ResponsiveContainer>
          </div>
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPALE ---

function Analysis() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tableHTML, isDarkMode } = location.state || {};
  const [showRelInfo, setShowRelInfo] = useState(false);
  
  const parseTableHTML = (html) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const rows = Array.from(doc.querySelectorAll('tbody tr'));
    const headers = Array.from(doc.querySelectorAll('thead th')).map((th) => th.textContent.trim());
    return rows.map((row) => {
      const cells = Array.from(row.cells);
      const rowData = {};
      cells.forEach((cell, i) => { rowData[headers[i]] = cell.innerHTML.trim(); });
      return rowData;
    });
  };

  const initialTableData = tableHTML ? parseTableHTML(tableHTML) : [];
  const [tableData, setTableData] = useState(initialTableData);
  const [filters, setFilters] = useState({});
  const [openFilter, setOpenFilter] = useState(null);
  const [expandedSummaries, setExpandedSummaries] = useState(new Set());
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
  const [filterSearchTerm, setFilterSearchTerm] = useState('');
  const [showStatistics, setShowStatistics] = useState(false);

  // --- ESTRAZIONE AGGRESSIVA SOLO NUMERI ---
  const cleanRelevance = (content) => {
    const cleanContent = content.replace(/<[^>]*>?/gm, ''); 
    const match = cleanContent.match(/^[\d\.]+/); 
    return match ? match[0] : cleanContent.substring(0, 6).trim(); 
  };

  const handleSort = (columnKey) => {
    let direction = 'ascending';
    if (sortConfig.key === columnKey && sortConfig.direction === 'ascending') direction = 'descending';
    setSortConfig({ key: columnKey, direction });
  };

  const sortedData = React.useMemo(() => {
    if (!sortConfig.key) return tableData;
    return [...tableData].sort((a, b) => {
      let aValue = new DOMParser().parseFromString(a[sortConfig.key], 'text/html').body.textContent.trim();
      let bValue = new DOMParser().parseFromString(b[sortConfig.key], 'text/html').body.textContent.trim();
      if(sortConfig.key.includes('Relevance')){ aValue = cleanRelevance(a[sortConfig.key]); bValue = cleanRelevance(b[sortConfig.key]); }
      if (!isNaN(aValue) && !isNaN(bValue)) return sortConfig.direction === 'ascending' ? Number(aValue) - Number(bValue) : Number(bValue) - Number(aValue);
      return sortConfig.direction === 'ascending' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    });
  }, [tableData, sortConfig]);

  const getCleanValuesForColumn = (columnName) => {
    const uniqueValues = new Set();
    tableData.forEach((row) => {
      // Se Relevance, pulisco PRIMA di aggiungere al filtro
      if(columnName.includes('Relevance')) {
         uniqueValues.add(cleanRelevance(row[columnName]));
      } else {
         const doc = new DOMParser().parseFromString(row[columnName], 'text/html');
         uniqueValues.add(doc.body.textContent.trim());
      }
    });
    return Array.from(uniqueValues).sort();
  };
  
  const getFilteredUniqueValues = (columnName, searchTerm) => {
    const uniqueValues = getCleanValuesForColumn(columnName);
    if (!searchTerm) return uniqueValues;
    return uniqueValues.filter((value) => value.toLowerCase().includes(searchTerm.toLowerCase()));
  };

  const updateFilter = (columnName, value, checked) => {
    setFilters((prev) => checked ? { ...prev, [columnName]: [...(prev[columnName]||[]), value] } : { ...prev, [columnName]: (prev[columnName]||[]).filter((v) => v !== value) });
  };

  const applyFilters = () => {
    const parser = new DOMParser();
    const filteredData = initialTableData.filter((row) =>
      Object.keys(filters).every((col) => {
        const filterValues = filters[col];
        if (!filterValues || !filterValues.length) return true;
        let cellText = parser.parseFromString(row[col], 'text/html').body.textContent.trim();
        // IMPORTANTE: Anche qui pulisco il valore della cella per il confronto
        if (col.includes('Relevance')) cellText = cleanRelevance(row[col]);
        return filterValues.includes(cellText);
      })
    );
    setTableData(filteredData);
    setOpenFilter(null);
  };

  const resetFilters = () => { setFilters({}); setTableData(initialTableData); };
  const toggleSummaryExpand = (rowIndex) => { setExpandedSummaries((prev) => { const newSet = new Set(prev); if (newSet.has(rowIndex)) newSet.delete(rowIndex); else newSet.add(rowIndex); return newSet; }); };
  const toggleAllSummaries = () => { if (expandedSummaries.size === sortedData.length) setExpandedSummaries(new Set()); else setExpandedSummaries(new Set(sortedData.map((_, i) => i))); };

  const exportToExcel = () => {
    const wsData = [Object.keys(tableData[0] || {})];
    tableData.forEach((row) => {
      const rowData = [];
      wsData[0].forEach((header) => {
        if(header.includes('Relevance')) rowData.push(cleanRelevance(row[header]));
        else {
            const doc = new DOMParser().parseFromString(row[header], 'text/html');
            const links = doc.querySelectorAll('a');
            if (links.length > 0) rowData.push({ f: `HYPERLINK("${links[0].href}", "${links[0].textContent}")`, s: { font: { color: { rgb: ' #0645AD' }, underline: true } } });
            else rowData.push(doc.body.textContent.trim());
        }
      });
      wsData.push(rowData);
    });
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = wsData[0].map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Filtered Data');
    XLSX.writeFile(wb, 'filtered_table.xlsx');
  };

  const exportToCSV = () => {
    const headers = Object.keys(tableData[0] || {});
    const csvContent = [headers.join(','), ...tableData.map((row) => headers.map((header) => {
            if(header.includes('Relevance')) return `"${cleanRelevance(row[header])}"`;
            const doc = new DOMParser().parseFromString(row[header], 'text/html');
            return `"${doc.body.textContent.trim().replace(/"/g, '""')}"`; 
          }).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'filtered_table.csv'; link.click(); URL.revokeObjectURL(link.href);
  };

  if (!tableHTML) return <div>No table available.</div>;

  return (
    <div style={{ backgroundColor: isDarkMode ? '#121212' : '#ffffff', color: isDarkMode ? '#ffffff' : '#000000', padding: '20px', minHeight: '100vh' }}>
      {showRelInfo && (
        <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', backgroundColor: isDarkMode ? '#333' : '#fff', color: isDarkMode ? '#fff' : '#000', padding: '20px', border: '2px solid #3182ce', borderRadius: '8px', zIndex: 9999, maxWidth: '600px', width: '90%', boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
            <h3 style={{marginBottom: '10px', fontSize: '1.2rem', fontWeight: 'bold'}}>Relevance Score Calculation</h3>
            <div style={{backgroundColor: isDarkMode ? '#111' : '#f4f4f4', padding: '10px', borderRadius: '4px', marginBottom:'10px', fontSize:'0.9rem'}}>
                <p><strong>calcT:</strong> Weigh Semantic (50%), Keyword (30%) and MeSH (20%).</p>
                <p><strong>calcB:</strong> Exact average between Recency (50%) and Citations (50%).</p>
            </div>
            <div style={{backgroundColor: isDarkMode ? '#222' : '#e0e0e0', padding: '10px', borderRadius: '4px', fontSize:'1rem', fontWeight: 'bold', textAlign: 'center', fontFamily: 'monospace'}}>Relevance = 0.75 * T + 0.25 * B</div>
            <div style={{textAlign:'right', marginTop:'15px'}}><button onClick={() => setShowRelInfo(false)} style={{backgroundColor: '#3182ce', color:'white', border:'none', padding:'5px 15px', borderRadius:'4px', cursor:'pointer'}}>Close</button></div>
        </div>
      )}
      {showRelInfo && <div onClick={() => setShowRelInfo(false)} style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9998}}></div>}

      <h1 style={{ fontSize: '24px', fontWeight: '600', color: '#4a5568', marginBottom: '16px' }}> <span style={{ color: isDarkMode ? '#ffffff' : '#000000' }}>Analysis</span>{' '}<span style={{ color: '#3182ce' }}>Tools</span> </h1>
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ position: 'fixed', bottom: '20px', right: '20px', width: '50px', height: '50px', borderRadius: '50%', backgroundColor: '#3182ce', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' }}><span style={{ color: isDarkMode ? '#000000' : '#ffffff', fontSize: '24px' }}>↑</span></button>
      
      <div style={{ overflowX: 'auto', overflowY: 'scroll', maxHeight: '80vh', marginTop: '20px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', height:'90%' }}>
          <thead>
            <tr>
              <th colSpan="3" style={{ textAlign: 'center', background: isDarkMode ? '#333' : '#f5f5f5', border: '1px solid #ccc', paddingBottom: '10px' }}>Article Info</th>
              <th colSpan="6" style={{ textAlign: 'center', background: isDarkMode ? '#333' : '#f5f5f5', border: '1px solid #ccc', paddingBottom: '10px' }}>Procedure Info & Summary</th>
              <th colSpan="7" style={{ textAlign: 'center', background: isDarkMode ? '#333' : '#f5f5f5', border: '1px solid #ccc', paddingBottom: '10px' }}>Additional Info</th>
              <th colSpan="6" style={{ textAlign: 'center', background: isDarkMode ? '#333' : '#f5f5f5', border: '1px solid #ccc', paddingBottom: '20px' }}>First 3 Samples and Info</th>
              <th colSpan={Object.keys(initialTableData[0] || {}).length - 22} style={{ textAlign: 'center', background: isDarkMode ? '#333' : '#f5f5f5', border: '1px solid #ccc', paddingBottom: '10px' }}>MeSH Term in Articles and Keywords</th>
            </tr>
            <tr>
              {Object.keys(initialTableData[0] || {}).map((columnName) => (
                <th key={columnName} style={{ position: 'sticky', top: 0, padding: '10px', cursor: 'pointer', zIndex: 1, border: '1px solid black', background:isDarkMode ? '#333' : '#f5f5f5' }} onClick={() => { setOpenFilter((prevOpen) => (prevOpen === columnName ? null : columnName)); setFilterSearchTerm(''); }}>
                 <div style={{display:'flex', alignItems:'center', justifyContent:'center', width:'100%'}}>
                      <span>{columnName}</span>
                      {columnName.includes('Relevance') && (
                        <div onClick={(e) => { e.stopPropagation(); setShowRelInfo(true); }} style={{ display:'flex', alignItems:'center', justifyContent:'center', marginLeft: '8px', borderRadius: '50%', border: '1px solid #3182ce', background: '#3182ce', color: 'white', width: '18px', height: '18px', flexShrink: 0, fontSize: '11px', cursor: 'pointer', fontWeight:'bold', zIndex: 5 }}>?</div>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); setOpenFilter((prevOpen) => (prevOpen === columnName ? null : columnName)); setFilterSearchTerm(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: '8px', fontSize: '12px' }}>▼</button>
                  </div>
                  {columnName === 'Summary' && ( <button onClick={(e) => { e.stopPropagation(); toggleAllSummaries(); }} style={{ backgroundColor: '#1e90ff', color: '#ffffff', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: '10px', fontSize: '10px', width: '100%', maxWidth: '100px' }}>{expandedSummaries.size === sortedData.length ? 'Reduce All' : 'Show All'}</button> )}
                  {openFilter === columnName && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, display: 'flex', gap: '10px', zIndex: 10 }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ background: isDarkMode ? '#333' : '#fff', color: isDarkMode ? '#fff' : '#000', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)', padding: '10px', border: `1px solid ${isDarkMode ? '#555' : '#ccc'}`, borderRadius: '4px', display: 'flex', flexDirection: 'column' }}>
                        <input type="text" placeholder="Search..." value={filterSearchTerm} onChange={(e) => { e.stopPropagation(); setFilterSearchTerm(e.target.value); }} style={{ padding: '5px', marginBottom: '10px', borderRadius: '4px', border: `1px solid ${isDarkMode ? '#555' : '#ccc'}`, background: isDarkMode ? '#444' : '#fff', color: isDarkMode ? '#fff' : '#000' }} />
                        <div style={{ maxHeight: '200px', overflowY: 'scroll', paddingBottom: '10px', borderBottom: `1px solid ${isDarkMode ? '#555' : '#ccc'}` }}>
                          {getFilteredUniqueValues(columnName, filterSearchTerm).map((value) => (
                            <div key={value} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); updateFilter(columnName, value, !(filters[columnName]?.includes(value) || false)); }}>
                              <input type="checkbox" checked={filters[columnName]?.includes(value)} onChange={(e) => { e.stopPropagation(); updateFilter(columnName, value, e.target.checked); }} />
                              <span style={{ marginLeft: '10px' }}>{value}</span>
                            </div>
                          ))}
                        </div>
                        <div style={{ padding: '5px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                          <button onClick={(e) => { e.stopPropagation(); applyFilters(); }} style={{ backgroundColor: isDarkMode ? '#1e90ff' : '#0066cc', color: '#ffffff', fontSize: '12px', padding: '5px 15px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Apply</button>
                        </div>
                      </div>
                      <div style={{ background: isDarkMode ? '#333' : '#fff', color: isDarkMode ? '#fff' : '#000', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)', padding: '10px', border: `1px solid ${isDarkMode ? '#555' : '#ccc'}`, borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                        <span>Order:</span>
                        <button onClick={(e) => { e.stopPropagation(); handleSort(columnName); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '32px', color: isDarkMode ? '#fff' : '#000' }}>{sortConfig.key === columnName && sortConfig.direction === 'ascending' ? '↑' : '↓'}</button>
                          <button onClick={(e) => { e.stopPropagation(); const filteredValues = getFilteredUniqueValues(columnName, filterSearchTerm); const areAllSelected = filteredValues.every((value) => filters[columnName]?.includes(value)); if (areAllSelected) { setFilters((prevFilters) => ({ ...prevFilters, [columnName]: prevFilters[columnName]?.filter((value) => !filteredValues.includes(value)) || [], })); } else { setFilters((prevFilters) => ({ ...prevFilters, [columnName]: [...new Set([...(prevFilters[columnName] || []), ...filteredValues])], })); } }} style={{ backgroundColor: isDarkMode ? '#32cd32' : '#4caf50', color: '#ffffff', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>{filters[columnName]?.length === getFilteredUniqueValues(columnName, filterSearchTerm).length ? 'Deselect All' : 'Select All'}</button>
                      </div>
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {Object.entries(row).map(([columnName, cellContent], cellIndex) => {
                  // RIMOSSO IL BLOCCO "IF RELEVANCE" QUI, COSI' MOSTRA TUTTO
                  if (columnName === 'Summary') {
                    const cleanSummary = cellContent.replace(/<button.*?<\/button>/g, '').trim();
                    const isExpanded = expandedSummaries.has(rowIndex);
                    return (<td key={cellIndex} style={{ padding: '10px', border: '1px solid #ccc' }}><div><span dangerouslySetInnerHTML={{ __html: isExpanded ? cleanSummary : `${cleanSummary.slice(0, 100)}...` }} />{cleanSummary.length > 100 && (<button onClick={() => toggleSummaryExpand(rowIndex)} style={{ marginLeft: '10px', backgroundColor: isDarkMode ? '#1e90ff' : '#0066cc', color: '#ffffff', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>{isExpanded ? 'Show Less' : 'Show More'}</button>)}</div></td>);
                  }
                  return <td key={cellIndex} style={{ padding: '10px', border: '1px solid #ccc' }} dangerouslySetInnerHTML={{ __html: cellContent }} />;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div style={{ textAlign: 'center', marginTop: '20px', marginBottom : '20px',display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button onClick={() => navigate('/')} style={{ backgroundColor: isDarkMode ? '#1e90ff' : '#0066cc', color: '#ffffff', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>New Analysis</button>
        <button onClick={resetFilters} style={{ backgroundColor: isDarkMode ? '#228b22' : '#4caf50', color: '#ffffff', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Reset Filters</button>
        <button onClick={exportToExcel} style={{ backgroundColor: isDarkMode ? '#ffd700' : '#ffc107', color: '#000000', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Download Filtered Table (Excel)</button>
        <button onClick={exportToCSV} style={{ backgroundColor: isDarkMode ? '#6a5acd' : '#7b68ee', color: '#ffffff', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Download Filtered Table (CSV)</button>
        <button onClick={() => setShowStatistics(!showStatistics)} style={{ backgroundColor: isDarkMode ? '#ff6347' : '#ff7f50', color: '#ffffff', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Statistics & Charts</button>
      </div>
      {showStatistics && <DataVisualization tableData={tableData} />}
    </div>
  );
};

export default Analysis;